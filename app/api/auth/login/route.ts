import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import crypto from "crypto";

function verifyPassword(password: string, storedHash: string): boolean {
    const [salt, key] = storedHash.split(":");
    if (!salt || !key) return false;
    const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
    return crypto.timingSafeEqual(Buffer.from(key, "hex"), Buffer.from(derivedKey, "hex"));
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const username = (body.username || "").trim().toLowerCase();
        const password = (body.password || "").trim();

        if (!username || !password) {
            return NextResponse.json(
                { error: "Username dan Password wajib diisi." },
                { status: 400 }
            );
        }

        // Ambil data user JOIN pegawai (mengambil ruang_kerja sebagai unit role)
        const result = await pool.query(
            `SELECT
          u.id AS user_id,
          u.username,
          u.password_hash,
          u.is_superadmin,
          u.is_active,
          p.id AS pegawai_id,
          p.nip,
          p.gelar_depan,
          p.nama_lengkap,
          p.gelar_belakang,
          p.ruang_kerja,
          p.kategori_pegawai,
          p.pas_foto
       FROM users u
       JOIN pegawai p ON u.pegawai_id = p.id
       WHERE LOWER(u.username) = $1
       LIMIT 1`,
            [username]
        );

        if (result.rows.length === 0) {
            return NextResponse.json(
                { error: "Username tidak ditemukan di sistem." },
                { status: 401 }
            );
        }

        const user = result.rows[0];

        if (!user.is_active) {
            return NextResponse.json(
                { error: "Akun Anda berstatus Non-Aktif. Hubungi Admin IT." },
                { status: 403 }
            );
        }

        const isValid = verifyPassword(password, user.password_hash);
        if (!isValid) {
            return NextResponse.json(
                { error: "Password yang Anda masukkan salah." },
                { status: 401 }
            );
        }

        // Update waktu last_login
        await pool.query(`UPDATE users SET last_login = NOW() WHERE id = $1`, [user.user_id]);

        const depan = user.gelar_depan ? `${user.gelar_depan} ` : "";
        const belakang = user.gelar_belakang ? `, ${user.gelar_belakang}` : "";
        const namaLengkapGelar = `${depan}${user.nama_lengkap}${belakang}`.trim();
        const unitKerja = user.is_superadmin
            ? "SUPERADMIN"
            : user.ruang_kerja || "Umum";

        const sessionPayload = {
            user_id: user.user_id,
            pegawai_id: user.pegawai_id,
            username: user.username,
            nip: user.nip || "-",
            nama: namaLengkapGelar,
            unit: unitKerja,
            ruang_kerja: user.ruang_kerja || "Umum",
            kategori_pegawai: user.kategori_pegawai || "Pegawai",
            is_superadmin: Boolean(user.is_superadmin),
            pas_foto: user.pas_foto || null,
            loginTime: new Date().toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
            }),
        };

        const response = NextResponse.json({
            message: "Login berhasil",
            user: sessionPayload,
        });

        // Simpan juga di cookie HttpOnly untuk keamanan sesi
        response.cookies.set("rswisnu_session", JSON.stringify(sessionPayload), {
            httpOnly: true,
            sameSite: "lax",
            path: "/",
            maxAge: 60 * 60 * 12, // 12 jam
        });

        return response;
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("POST /api/auth/login error:", err);
        return NextResponse.json(
            { error: "Terjadi kesalahan pada server autentikasi", detail: err.message },
            { status: 500 }
        );
    }
}