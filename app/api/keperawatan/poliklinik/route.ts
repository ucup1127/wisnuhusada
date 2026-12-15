import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan } from "@/lib/auth-role";

export type PoliOption = {
    id: number;
    kode_ruang: string;
    kode_bpjs: string | null;
    nama_ruang: string;
};

export type AntreanPoliItem = {
    id: number;
    no_antrian: number;
    no_rm: string;
    nama: string;
    ttl: string;
    umur: string;
    telp: string;
    alamat: string;
    payor: string;
    no_sep: string;
    no_ruj: string;
    status_periksa: string;
    dokter: string;
    kode_ruang: string;
    nama_poli: string;
    shift: "Pagi" | "Siang" | "Sore";
    sudah_periksa_dokter: boolean;
};

export async function GET(request: NextRequest) {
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
    } catch {
        return NextResponse.json({ error: "Sesi tidak valid" }, { status: 401 });
    }

    try {
        const poliResult = await pool.query<PoliOption>(
            `SELECT id, kode_ruang, kode_bpjs, nama_ruang
             FROM ruang_layanan
             WHERE instalasi_bidang = 'Instalasi Rawat Jalan'
               AND kode_jenis_pelayanan = 'Rawat Jalan'
               AND LOWER(nama_ruang) LIKE '%poli%'
             ORDER BY id ASC`
        );

        return NextResponse.json({
            polis: poliResult.rows,
            antrean: [] as AntreanPoliItem[],
        });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/poliklinik error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data poliklinik", detail: err.message },
            { status: 500 }
        );
    }
}
