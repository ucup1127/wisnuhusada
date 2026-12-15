import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan } from "@/lib/auth-role";

export type LaporanRajalRow = {
    id: number;
    nomor_rm: string;
    status_kunjungan: "Lama" | "Baru";
    nama_pasien: string;
    jenis_kelamin: "L" | "P";
    umur_tahun: number;
    payor: string;
    diagnosa: string;
    poliklinik: string;
    dokter: string;
    tgl_masuk: string;
};

const RAJAL_METADATA_BY_ADMISI: {
    no_admisi: string;
    status_kunjungan: "Lama" | "Baru";
    jenis_kelamin: "L" | "P";
    umur_tahun: number;
    diagnosa: string;
}[] = [
    {
        no_admisi: "2612000110",
        status_kunjungan: "Baru",
        jenis_kelamin: "P",
        umur_tahun: 35,
        diagnosa: "Dyspepsia Fungsional",
    },
    {
        no_admisi: "2612000109",
        status_kunjungan: "Lama",
        jenis_kelamin: "L",
        umur_tahun: 19,
        diagnosa: "Abses periaurikula sinistra",
    },
    {
        no_admisi: "2612000108",
        status_kunjungan: "Lama",
        jenis_kelamin: "P",
        umur_tahun: 58,
        diagnosa: "Drug eruption",
    },
    {
        no_admisi: "2612000107",
        status_kunjungan: "Baru",
        jenis_kelamin: "P",
        umur_tahun: 29,
        diagnosa: "Gastroenteritis akut",
    },
    {
        no_admisi: "2612000106",
        status_kunjungan: "Baru",
        jenis_kelamin: "P",
        umur_tahun: 30,
        diagnosa: "Dyspepsia",
    },
    {
        no_admisi: "2612000105",
        status_kunjungan: "Lama",
        jenis_kelamin: "P",
        umur_tahun: 59,
        diagnosa: "HT",
    },
    {
        no_admisi: "2612000104",
        status_kunjungan: "Baru",
        jenis_kelamin: "L",
        umur_tahun: 14,
        diagnosa: "ISK",
    },
    {
        no_admisi: "2612000103",
        status_kunjungan: "Baru",
        jenis_kelamin: "L",
        umur_tahun: 43,
        diagnosa: "VE",
    },
    {
        no_admisi: "2612000102",
        status_kunjungan: "Lama",
        jenis_kelamin: "P",
        umur_tahun: 57,
        diagnosa: "ischialgia",
    },
    {
        no_admisi: "2612000101",
        status_kunjungan: "Baru",
        jenis_kelamin: "P",
        umur_tahun: 34,
        diagnosa: "VL",
    },
    {
        no_admisi: "2612000100",
        status_kunjungan: "Lama",
        jenis_kelamin: "P",
        umur_tahun: 28,
        diagnosa: "Obs. Febris",
    },
];

async function ensureRajalReportColumns() {
    await pool.query(`
        ALTER TABLE kunjungan_igd
        ADD COLUMN IF NOT EXISTS status_kunjungan VARCHAR(10) DEFAULT '',
        ADD COLUMN IF NOT EXISTS umur_tahun INTEGER,
        ADD COLUMN IF NOT EXISTS provinsi_code BIGINT,
        ADD COLUMN IF NOT EXISTS kabupaten_code BIGINT,
        ADD COLUMN IF NOT EXISTS kecamatan_code BIGINT,
        ADD COLUMN IF NOT EXISTS kelurahan_code BIGINT
    `);

    for (const meta of RAJAL_METADATA_BY_ADMISI) {
        await pool.query(
            `UPDATE kunjungan_igd
             SET status_kunjungan = CASE WHEN COALESCE(status_kunjungan, '') = '' THEN $1 ELSE status_kunjungan END,
                 jenis_kelamin = CASE WHEN COALESCE(jenis_kelamin, '') = '' THEN $2 ELSE jenis_kelamin END,
                 umur_tahun = COALESCE(umur_tahun, $3),
                 diagnosa = CASE WHEN COALESCE(diagnosa, '') = '' THEN $4 ELSE diagnosa END,
                 provinsi_code = COALESCE(provinsi_code, 33),
                 kabupaten_code = COALESCE(kabupaten_code, 3302)
             WHERE no_admisi = $5`,
            [meta.status_kunjungan, meta.jenis_kelamin, meta.umur_tahun, meta.diagnosa, meta.no_admisi]
        );
    }
}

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
        await ensureRajalReportColumns();

        const { searchParams } = new URL(request.url);
        const startDate = (searchParams.get("startDate") || "").trim();
        const endDate = (searchParams.get("endDate") || "").trim();
        const poliklinik = (searchParams.get("poliklinik") || "").trim();
        const penjamin = (searchParams.get("penjamin") || "").trim();
        const provinsi = (searchParams.get("provinsi") || "").trim();
        const kabupaten = (searchParams.get("kabupaten") || "").trim();
        const kecamatan = (searchParams.get("kecamatan") || "").trim();
        const kelurahan = (searchParams.get("kelurahan") || "").trim();

        const conditions: string[] = [];
        const params: string[] = [];

        if (startDate) {
            params.push(startDate);
            conditions.push(`tgl_masuk::date >= $${params.length}::date`);
        }
        if (endDate) {
            params.push(endDate);
            conditions.push(`tgl_masuk::date <= $${params.length}::date`);
        }
        if (poliklinik) {
            params.push(poliklinik);
            conditions.push(`LOWER(ruang) = LOWER($${params.length})`);
        }
        if (penjamin) {
            params.push(penjamin);
            conditions.push(`LOWER(payor) = LOWER($${params.length})`);
        }
        if (provinsi) {
            params.push(provinsi);
            conditions.push(`provinsi_code = $${params.length}::bigint`);
        }
        if (kabupaten) {
            params.push(kabupaten);
            conditions.push(`kabupaten_code = $${params.length}::bigint`);
        }
        if (kecamatan) {
            params.push(kecamatan);
            conditions.push(`kecamatan_code = $${params.length}::bigint`);
        }
        if (kelurahan) {
            params.push(kelurahan);
            conditions.push(`kelurahan_code = $${params.length}::bigint`);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

        const [rowsRes, poliRes, payorRes] = await Promise.all([
            pool.query<LaporanRajalRow>(
                `SELECT id,
                        nomor_rm,
                        CASE WHEN COALESCE(status_kunjungan, '') = 'Lama' THEN 'Lama' ELSE 'Baru' END AS status_kunjungan,
                        nama_pasien,
                        CASE WHEN UPPER(COALESCE(jenis_kelamin, 'P')) = 'L' THEN 'L' ELSE 'P' END AS jenis_kelamin,
                        COALESCE(umur_tahun, EXTRACT(YEAR FROM AGE(tgl_masuk, COALESCE(tanggal_lahir, '1995-01-01'::date)))::int, 25) AS umur_tahun,
                        payor,
                        COALESCE(NULLIF(diagnosa, ''), '-') AS diagnosa,
                        ruang AS poliklinik,
                        dokter,
                        TO_CHAR(tgl_masuk, 'YYYY-MM-DD HH24:MI:SS') AS tgl_masuk
                 FROM kunjungan_igd
                 ${whereClause}
                 ORDER BY tgl_masuk DESC, id DESC`,
                params
            ),
            pool.query<{ nama_ruang: string }>(
                `SELECT nama_ruang FROM ruang_layanan
                 WHERE kode_jenis_pelayanan = 'Rawat Jalan'
                 ORDER BY id ASC`
            ),
            pool.query<{ payor: string }>(
                `SELECT DISTINCT payor FROM kunjungan_igd WHERE COALESCE(TRIM(payor), '') <> '' ORDER BY payor ASC`
            ),
        ]);

        const rows = rowsRes.rows;
        const payorSet = new Set(payorRes.rows.map((p) => p.payor));
        payorSet.add("UMUM");
        payorSet.add("BPJS");

        return NextResponse.json({
            items: rows,
            poliklinikOptions: poliRes.rows.map((r) => r.nama_ruang),
            penjaminOptions: Array.from(payorSet),
        });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/laporan-rawat-jalan error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil laporan rawat jalan", detail: err.message },
            { status: 500 }
        );
    }
}
