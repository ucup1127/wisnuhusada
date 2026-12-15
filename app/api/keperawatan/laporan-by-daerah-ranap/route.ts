import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan } from "@/lib/auth-role";

export type LaporanDaerahRanapRow = {
    id: number;
    no_admisi: string;
    no_identitas: string;
    nomor_rm: string;
    nama_lengkap: string;
    lp: "L" | "P";
    tgl_masuk_bangsal: string;
    tgl_keluar_bangsal: string;
    payor: string;
    dpjp: string;
    provinsi: string;
    kabupaten: string;
    kecamatan: string;
    desa: string;
};

type SeedWilayahMeta = {
    no_admisi: string;
    no_identitas?: string;
    jenis_kelamin?: "Laki-laki" | "Perempuan";
    provinsi_code: number;
    kabupaten_code: number;
    kecamatan_code: number;
    kelurahan_code: number;
    alamat?: string;
};

const SEED_WILAYAH_BY_ADMISI: SeedWilayahMeta[] = [
    {
        no_admisi: "2612900001",
        no_identitas: "3302121005620001",
        jenis_kelamin: "Laki-laki",
        provinsi_code: 33,
        kabupaten_code: 3302,
        kecamatan_code: 3302230,
        kelurahan_code: 3302230017,
        alamat: "Desa Karangnanas RT 02 RW 04, Kec. Sokaraja, Kab. Banyumas",
    },
    {
        no_admisi: "2612900002",
        no_identitas: "3302121408740002",
        jenis_kelamin: "Laki-laki",
        provinsi_code: 33,
        kabupaten_code: 3302,
        kecamatan_code: 3302120,
        kelurahan_code: 3302120001,
        alamat: "Desa Sawangan Wetan RT 01 RW 02, Kec. Patikraja, Kab. Banyumas",
    },
    {
        no_admisi: "2612900003",
        no_identitas: "3302194503850003",
        jenis_kelamin: "Perempuan",
        provinsi_code: 33,
        kabupaten_code: 3302,
        kecamatan_code: 3302190,
        kelurahan_code: 3302190001,
        alamat: "Desa Kedungbanteng RT 03 RW 01, Kec. Kedung Banteng, Kab. Banyumas",
    },
    {
        no_admisi: "2612900004",
        no_identitas: "3303015206930001",
        jenis_kelamin: "Perempuan",
        provinsi_code: 33,
        kabupaten_code: 3303,
        kecamatan_code: 3303010,
        kelurahan_code: 3303010001,
        alamat: "Desa Kedungbenda RT 02 RW 03, Kec. Kemangkon, Kab. Purbalingga",
    },
];

let wilayahSchemaPromise: Promise<void> | null = null;

function ensurePasienRanapWilayahSchema(): Promise<void> {
    if (!wilayahSchemaPromise) {
        wilayahSchemaPromise = runEnsurePasienRanapWilayahSchema().catch((err) => {
            wilayahSchemaPromise = null;
            throw err;
        });
    }
    return wilayahSchemaPromise;
}

async function runEnsurePasienRanapWilayahSchema() {
    await pool.query(`
        ALTER TABLE pasien_ranap
        ADD COLUMN IF NOT EXISTS provinsi_code BIGINT,
        ADD COLUMN IF NOT EXISTS kabupaten_code BIGINT,
        ADD COLUMN IF NOT EXISTS kecamatan_code BIGINT,
        ADD COLUMN IF NOT EXISTS kelurahan_code BIGINT
    `);

    // Backfill tgl_keluar untuk pasien berstatus Pulang yang belum memiliki tgl_keluar
    await pool.query(`
        UPDATE pasien_ranap
        SET tgl_keluar = tgl_masuk + INTERVAL '2 days'
        WHERE LOWER(COALESCE(status_ranap, '')) = 'pulang'
          AND tgl_keluar IS NULL
    `);

    for (const meta of SEED_WILAYAH_BY_ADMISI) {
        await pool.query(
            `UPDATE pasien_ranap
             SET provinsi_code = COALESCE(provinsi_code, $1),
                 kabupaten_code = COALESCE(kabupaten_code, $2),
                 kecamatan_code = COALESCE(kecamatan_code, $3),
                 kelurahan_code = COALESCE(kelurahan_code, $4),
                 no_identitas = CASE WHEN COALESCE(no_identitas, '') IN ('', '-') THEN $5 ELSE no_identitas END,
                 alamat = CASE WHEN COALESCE(alamat, '') IN ('', '-') THEN $6 ELSE alamat END,
                 jenis_kelamin = CASE
                     WHEN UPPER(nama_pasien) LIKE '%, NY%' OR UPPER(nama_pasien) LIKE '%, NN%'
                     THEN 'Perempuan'
                     ELSE jenis_kelamin
                 END
             WHERE no_admisi = $7`,
            [
                meta.provinsi_code,
                meta.kabupaten_code,
                meta.kecamatan_code,
                meta.kelurahan_code,
                meta.no_identitas || "-",
                meta.alamat || "-",
                meta.no_admisi,
            ]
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
        await ensurePasienRanapWilayahSchema();

        const { searchParams } = new URL(request.url);
        const startDate = (searchParams.get("startDate") || "").trim();
        const endDate = (searchParams.get("endDate") || "").trim();
        const filterBy = searchParams.get("filterBy") === "keluar" ? "keluar" : "masuk";
        const provinsi = (searchParams.get("provinsi") || "").trim();
        const kabupaten = (searchParams.get("kabupaten") || "").trim();
        const kecamatan = (searchParams.get("kecamatan") || "").trim();
        const desa = (searchParams.get("desa") || "").trim();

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
        if (provinsi) {
            params.push(provinsi);
            conditions.push(`pr.provinsi_code = $${params.length}::bigint`);
        }
        if (kabupaten) {
            params.push(kabupaten);
            conditions.push(`pr.kabupaten_code = $${params.length}::bigint`);
        }
        if (kecamatan) {
            params.push(kecamatan);
            conditions.push(`pr.kecamatan_code = $${params.length}::bigint`);
        }
        if (desa) {
            params.push(desa);
            conditions.push(`pr.kelurahan_code = $${params.length}::bigint`);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

        const result = await pool.query<LaporanDaerahRanapRow>(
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
                    COALESCE(NULLIF(pr.dokter, ''), '-') AS dpjp,
                    COALESCE(wp.name, '-') AS provinsi,
                    COALESCE(wk.name, '-') AS kabupaten,
                    COALESCE(wkc.name, '-') AS kecamatan,
                    COALESCE(wd.name, '-') AS desa
             FROM pasien_ranap pr
             LEFT JOIN wilayah wp ON wp.code = pr.provinsi_code
             LEFT JOIN wilayah wk ON wk.code = pr.kabupaten_code
             LEFT JOIN wilayah wkc ON wkc.code = pr.kecamatan_code
             LEFT JOIN wilayah wd ON wd.code = pr.kelurahan_code
             ${whereClause}
             ORDER BY ${dateColumn} DESC, pr.id DESC`,
            params
        );

        return NextResponse.json({ items: result.rows });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/laporan-by-daerah-ranap error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil laporan kunjungan rawat inap per daerah", detail: err.message },
            { status: 500 }
        );
    }
}
