import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan } from "@/lib/auth-role";

export type PasienSearchItem = {
    no_rm: string;
    no_identitas: string | null;
    nama_lengkap: string;
    jenis_kelamin: string | null;
    tempat_lahir: string | null;
    tanggal_lahir: string | null;
    alamat: string | null;
    no_telepon: string | null;
    golongan_darah: string | null;
    agama: string | null;
    status_pernikahan: string | null;
    pekerjaan: string | null;
    nama_pj: string | null;
    hubungan_pj: string | null;
};

function authorizePerawat(request: NextRequest): NextResponse | null {
    const sessionCookie = request.cookies.get("rswisnu_session")?.value;
    if (!sessionCookie) {
        return NextResponse.json({ error: "Tidak ada sesi aktif" }, { status: 401 });
    }
    try {
        const user = JSON.parse(sessionCookie);
        if (!isPerawatKeperawatan(user)) {
            return NextResponse.json(
                { error: "Akses ditolak. Khusus role Perawat." },
                { status: 403 }
            );
        }
        return null;
    } catch {
        return NextResponse.json({ error: "Sesi tidak valid" }, { status: 401 });
    }
}

export async function GET(request: NextRequest) {
    const authError = authorizePerawat(request);
    if (authError) return authError;

    try {
        const { searchParams } = new URL(request.url);
        const q = (searchParams.get("q") || "").trim();
        const likePattern = `%${q}%`;

        const result = await pool.query<PasienSearchItem>(
            `SELECT
                no_rm,
                no_identitas,
                nama_lengkap,
                jenis_kelamin,
                tempat_lahir,
                TO_CHAR(tanggal_lahir, 'YYYY-MM-DD') AS tanggal_lahir,
                alamat,
                no_telepon,
                golongan_darah,
                agama,
                status_pernikahan,
                pekerjaan,
                nama_pj,
                hubungan_pj
             FROM pasien
             WHERE ($1 = '' OR no_rm ILIKE $2 OR nama_lengkap ILIKE $2 OR COALESCE(no_identitas, '') ILIKE $2)
             ORDER BY nama_lengkap ASC
             LIMIT 30`,
            [q, likePattern]
        );

        return NextResponse.json({ items: result.rows });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/pasien-search error:", err);
        return NextResponse.json(
            { error: "Gagal mencari data pasien", detail: err.message },
            { status: 500 }
        );
    }
}
