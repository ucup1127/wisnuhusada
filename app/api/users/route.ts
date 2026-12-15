import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import crypto from "crypto";

function hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(password, salt, 64).toString("hex");
    return `${salt}:${hash}`;
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const mode = searchParams.get("mode");

        // Mode dropdown pegawai (tampilkan semua pegawai yang belum punya akun user)
        if (mode === "available-pegawai") {
            const currentPegawaiId = searchParams.get("include_id");
            const resPegawai = await pool.query(
                `SELECT p.id, p.nip, p.nik, p.gelar_depan, p.nama_lengkap, p.gelar_belakang,
                p.ruang_kerja, p.kategori_pegawai, p.email, p.status_keaktifan
         FROM pegawai p
         LEFT JOIN users u ON u.pegawai_id = p.id
         WHERE u.id IS NULL OR p.id = $1
         ORDER BY p.nama_lengkap ASC`,
                [currentPegawaiId ? Number(currentPegawaiId) : -1]
            );
            return NextResponse.json(resPegawai.rows);
        }

        // Mode default DataTable User
        const result = await pool.query(
            `SELECT
          u.id,
          u.pegawai_id,
          u.username,
          u.is_superadmin,
          u.is_active,
          TO_CHAR(u.last_login, 'YYYY-MM-DD HH24:MI') AS last_login,
          TO_CHAR(u.created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
          p.nip,
          p.gelar_depan,
          p.nama_lengkap,
          p.gelar_belakang,
          p.ruang_kerja,
          p.kategori_pegawai,
          p.pas_foto
       FROM users u
       JOIN pegawai p ON u.pegawai_id = p.id
       ORDER BY u.id DESC`
        );

        return NextResponse.json(result.rows);
    } catch (error: unknown) {
        const err = error as { message?: string; code?: string };
        console.error("GET /api/users error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data user", detail: err.message, code: err.code },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const b = await request.json();
        const pegawai_id = Number(b.pegawai_id);
        const username = (b.username || "").trim().toLowerCase();
        const password = (b.password || "").trim();

        if (!pegawai_id || !username || !password) {
            return NextResponse.json(
                { error: "Pegawai, Username, dan Password wajib diisi!" },
                { status: 400 }
            );
        }

        const password_hash = hashPassword(password);

        const result = await pool.query(
            `INSERT INTO users (
        pegawai_id, username, password_hash, is_superadmin, is_active, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
      RETURNING id, pegawai_id, username, is_superadmin, is_active`,
            [
                pegawai_id,
                username,
                password_hash,
                Boolean(b.is_superadmin),
                b.is_active !== false,
            ]
        );

        return NextResponse.json(result.rows[0], { status: 201 });
    } catch (error: unknown) {
        const pgErr = error as { code?: string; message?: string };
        if (pgErr.code === "23505") {
            return NextResponse.json(
                { error: "Username atau Pegawai tersebut sudah memiliki akun login!" },
                { status: 409 }
            );
        }
        return NextResponse.json(
            { error: "Gagal menyimpan akun user", detail: pgErr.message },
            { status: 500 }
        );
    }
}

export async function PUT(request: Request) {
    try {
        const b = await request.json();
        const id = Number(b.id);
        const pegawai_id = Number(b.pegawai_id);
        const username = (b.username || "").trim().toLowerCase();
        const newPassword = (b.password || "").trim();

        if (!id || !pegawai_id || !username) {
            return NextResponse.json(
                { error: "ID, Pegawai, dan Username wajib diisi!" },
                { status: 400 }
            );
        }

        if (newPassword) {
            const password_hash = hashPassword(newPassword);
            const result = await pool.query(
                `UPDATE users SET
          pegawai_id = $1, username = $2, password_hash = $3,
          is_superadmin = $4, is_active = $5, updated_at = NOW()
         WHERE id = $6
         RETURNING id, pegawai_id, username, is_superadmin, is_active`,
                [pegawai_id, username, password_hash, Boolean(b.is_superadmin), Boolean(b.is_active), id]
            );
            return NextResponse.json(result.rows[0]);
        } else {
            const result = await pool.query(
                `UPDATE users SET
          pegawai_id = $1, username = $2,
          is_superadmin = $3, is_active = $4, updated_at = NOW()
         WHERE id = $5
         RETURNING id, pegawai_id, username, is_superadmin, is_active`,
                [pegawai_id, username, Boolean(b.is_superadmin), Boolean(b.is_active), id]
            );
            return NextResponse.json(result.rows[0]);
        }
    } catch (error: unknown) {
        const pgErr = error as { code?: string; message?: string };
        if (pgErr.code === "23505") {
            return NextResponse.json(
                { error: "Username sudah dipakai user lain!" },
                { status: 409 }
            );
        }
        return NextResponse.json(
            { error: "Gagal memperbarui akun user", detail: pgErr.message },
            { status: 500 }
        );
    }
}

export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");
        if (!id) {
            return NextResponse.json({ error: "Parameter id wajib diisi" }, { status: 400 });
        }

        await pool.query(`DELETE FROM users WHERE id = $1`, [id]);
        return NextResponse.json({ message: "Akun user berhasil dihapus" });
    } catch (error) {
        console.error("DELETE /api/users error:", error);
        return NextResponse.json({ error: "Gagal menghapus akun user" }, { status: 500 });
    }
}