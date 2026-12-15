import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan } from "@/lib/auth-role";

export type HistoriPemeriksaanItem = {
    id: number;
    kode_ruang: string;
    nama_ruang: string;
    nomor_rm: string;
    nama: string;
    tgl_periksa: string;
    alamat: string;
    dokter: string;
    shift: string;
    antrian: number;
    payor: string;
    permintaan: string;
    is_konsul: boolean;
};

export type PoliRoomOption = {
    id: number;
    kode_ruang: string;
    nama_ruang: string;
};

async function ensureHistoriTable() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS histori_pemeriksaan (
            id SERIAL PRIMARY KEY,
            kode_ruang VARCHAR(50) NOT NULL DEFAULT '',
            nama_ruang VARCHAR(100) NOT NULL DEFAULT '',
            nomor_rm VARCHAR(30) DEFAULT '',
            nama VARCHAR(255) NOT NULL,
            tgl_periksa TIMESTAMP NOT NULL DEFAULT NOW(),
            alamat TEXT DEFAULT '',
            dokter VARCHAR(255) DEFAULT '',
            shift VARCHAR(20) DEFAULT 'PAGI',
            antrian INTEGER DEFAULT 0,
            payor VARCHAR(50) DEFAULT 'UMUM',
            permintaan TEXT DEFAULT '',
            is_konsul BOOLEAN DEFAULT FALSE,
            created_at TIMESTAMP DEFAULT NOW()
        )
    `);
}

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
        await ensureHistoriTable();

        const { searchParams } = new URL(request.url);
        const kode_ruang = (searchParams.get("kode_ruang") || "").trim();
        const tanggal = (searchParams.get("tanggal") || "").trim();
        const shift = (searchParams.get("shift") || "").trim();
        const payor = (searchParams.get("payor") || "").trim();
        const isKonsul = searchParams.get("konsul") === "true";

        const conditions: string[] = [];
        const params: (string | boolean)[] = [];

        if (kode_ruang) {
            params.push(kode_ruang);
            conditions.push(`kode_ruang = $${params.length}`);
        }
        if (tanggal) {
            params.push(tanggal);
            conditions.push(`tgl_periksa::date = $${params.length}::date`);
        }
        if (shift) {
            params.push(shift);
            conditions.push(`UPPER(shift) = UPPER($${params.length})`);
        }
        if (payor) {
            params.push(payor);
            conditions.push(`UPPER(payor) = UPPER($${params.length})`);
        }
        if (isKonsul) {
            params.push(true);
            conditions.push(`is_konsul = $${params.length}`);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

        const [rowsRes, roomsRes] = await Promise.all([
            pool.query<HistoriPemeriksaanItem>(
                `SELECT id, kode_ruang, nama_ruang, nomor_rm, nama,
                        TO_CHAR(tgl_periksa, 'YYYY-MM-DD HH24:MI:SS') AS tgl_periksa,
                        alamat, dokter, shift, antrian, payor, permintaan, is_konsul
                 FROM histori_pemeriksaan
                 ${whereClause}
                 ORDER BY tgl_periksa DESC, id DESC`,
                params
            ),
            pool.query<PoliRoomOption>(
                `SELECT id, kode_ruang, nama_ruang
                 FROM ruang_layanan
                 WHERE kode_jenis_pelayanan = 'Rawat Jalan'
                 ORDER BY CASE WHEN LOWER(nama_ruang) = 'poliklinik dalam' THEN 0 ELSE 1 END, id ASC`
            ),
        ]);

        return NextResponse.json({
            items: rowsRes.rows,
            rooms: roomsRes.rows,
        });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/histori-pasien error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data riwayat pemeriksaan", detail: err.message },
            { status: 500 }
        );
    }
}
