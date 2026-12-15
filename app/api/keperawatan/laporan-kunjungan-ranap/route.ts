import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan } from "@/lib/auth-role";

export type LaporanKunjunganRanapRow = {
    id: number;
    no_admisi: string;
    no_identitas: string;
    nomor_rm: string;
    nama_lengkap: string;
    lp: "L" | "P";
    tgl_masuk_bangsal: string;
    tgl_keluar_bangsal: string;
    payor: string;
    nama_ruang: string;
    nomor_kartu: string;
    jenis_bed: string;
    dpjp: string;
};

export type RuanganRanapOption = {
    kode_ruang: string;
    nama_ruang: string;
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
        const { searchParams } = new URL(request.url);
        const startDate = (searchParams.get("startDate") || "").trim();
        const endDate = (searchParams.get("endDate") || "").trim();
        const filterBy = searchParams.get("filterBy") === "keluar" ? "keluar" : "masuk";
        const dokter = (searchParams.get("dokter") || "").trim();
        const kodeRuang = (searchParams.get("kode_ruang") || "").trim();

        const conditions: string[] = [];
        const params: string[] = [];
        const dateColumn = filterBy === "keluar" ? "pr.tgl_keluar" : "pr.tgl_masuk";

        if (filterBy === "keluar") {
            conditions.push(`pr.tgl_keluar IS NOT NULL`);
        }

        if (startDate) {
            params.push(startDate);
            conditions.push(`${dateColumn}::date >= $${params.length}::date`);
        }
        if (endDate) {
            params.push(endDate);
            conditions.push(`${dateColumn}::date <= $${params.length}::date`);
        }
        if (dokter) {
            params.push(dokter);
            conditions.push(`LOWER(TRIM(COALESCE(pr.dokter, ''))) = LOWER(TRIM($${params.length}))`);
        }
        if (kodeRuang) {
            params.push(kodeRuang);
            conditions.push(`pr.kode_ruang = $${params.length}`);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

        const [rowsRes, dokterRes, ruangRes] = await Promise.all([
            pool.query<LaporanKunjunganRanapRow>(
                `SELECT pr.id,
                        pr.no_admisi,
                        COALESCE(NULLIF(pr.no_identitas, ''), '-') AS no_identitas,
                        pr.nomor_rm,
                        pr.nama_pasien AS nama_lengkap,
                        CASE
                            WHEN UPPER(COALESCE(pr.jenis_kelamin, 'L')) LIKE 'P%' THEN 'P'
                            ELSE 'L'
                        END AS lp,
                        TO_CHAR(pr.tgl_masuk, 'YYYY-MM-DD HH24:MI:SS') AS tgl_masuk_bangsal,
                        COALESCE(TO_CHAR(pr.tgl_keluar, 'YYYY-MM-DD HH24:MI:SS'), '-') AS tgl_keluar_bangsal,
                        COALESCE(NULLIF(pr.payor, ''), '-') AS payor,
                        COALESCE(NULLIF(rl.nama_ruang, ''), NULLIF(pr.kode_ruang, ''), '-') AS nama_ruang,
                        COALESCE(NULLIF(pr.noka_payor, ''), '-') AS nomor_kartu,
                        COALESCE(NULLIF(pr.jenis_bed, ''), '-') AS jenis_bed,
                        COALESCE(NULLIF(pr.dokter, ''), '-') AS dpjp
                 FROM pasien_ranap pr
                 LEFT JOIN ruang_layanan rl ON rl.kode_ruang = pr.kode_ruang
                 ${whereClause}
                 ORDER BY ${dateColumn} DESC, pr.id DESC`,
                params
            ),
            pool.query<{ dokter_name: string }>(
                `SELECT DISTINCT dokter_name
                 FROM (
                     SELECT TRIM(dokter) AS dokter_name FROM pasien_ranap WHERE COALESCE(TRIM(dokter), '') <> ''
                     UNION
                     SELECT TRIM(nm_dokter) AS dokter_name FROM dokter WHERE COALESCE(TRIM(nm_dokter), '') <> ''
                 ) d
                 ORDER BY dokter_name ASC`
            ),
            pool.query<RuanganRanapOption>(
                `SELECT kode_ruang, nama_ruang
                 FROM ruang_layanan
                 WHERE instalasi_bidang = 'Instalasi Rawat Inap'
                   AND kode_jenis_pelayanan = 'Rawat Inap'
                 ORDER BY CASE WHEN kode_ruang = '104' THEN 0 ELSE 1 END, id ASC`
            ),
        ]);

        return NextResponse.json({
            items: rowsRes.rows,
            dokterOptions: dokterRes.rows.map((d) => d.dokter_name),
            ruanganOptions: ruangRes.rows,
        });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/laporan-kunjungan-ranap error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil laporan kunjungan rawat inap", detail: err.message },
            { status: 500 }
        );
    }
}
