import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan } from "@/lib/auth-role";

export type SurveilansFlags = {
    rawat_inap: boolean;
    bedah_umum: boolean;
    obsgyn: boolean;
    uc_ps: boolean;
    uc_ls: boolean;
    cvl_ps: boolean;
    cvl_ls: boolean;
    ett_ps: boolean;
    ett_ls: boolean;
    ivl_ps: boolean;
    ivl_ls: boolean;
    isk: boolean;
    iadp: boolean;
    vap: boolean;
    plebitis: boolean;
    ido: boolean;
    dekubitus: boolean;
};

export type SurveilansChecklistRow = SurveilansFlags & {
    pasien_ranap_id: number;
    nomor_rm: string;
    nama_pasien: string;
    umur_tahun: number;
    tanggal: string;
};

export type SurveilansMonthlyRow = {
    hari: number;
    jml_pasien: number;
    rawat_inap: number;
    uc: number;
    cvl: number;
    ett: number;
    ivl: number;
    isk: number;
    iadp: number;
    vap: number;
    plebitis: number;
    ido: number;
    dekubitus: number;
    operasi: number;
};

let surveilansSchemaPromise: Promise<void> | null = null;

function ensureSurveilansSchemaAndSeed(): Promise<void> {
    if (!surveilansSchemaPromise) {
        surveilansSchemaPromise = runEnsureSurveilansSchemaAndSeed().catch((err) => {
            surveilansSchemaPromise = null;
            throw err;
        });
    }
    return surveilansSchemaPromise;
}

async function runEnsureSurveilansSchemaAndSeed() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS pasien_ranap (
            id SERIAL PRIMARY KEY,
            no_admisi VARCHAR(30) UNIQUE NOT NULL,
            nomor_rm VARCHAR(30) NOT NULL,
            nama_pasien VARCHAR(255) NOT NULL,
            umur_tahun INTEGER DEFAULT 0,
            kode_ruang VARCHAR(50) DEFAULT '104',
            dokter VARCHAR(255) DEFAULT '',
            payor VARCHAR(50) DEFAULT 'UMUM',
            tgl_masuk TIMESTAMP DEFAULT NOW(),
            status_ranap VARCHAR(30) DEFAULT 'Dirawat'
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS surveilans_ranap (
            id SERIAL PRIMARY KEY,
            tanggal DATE NOT NULL,
            pasien_ranap_id INTEGER NOT NULL REFERENCES pasien_ranap(id) ON DELETE CASCADE,
            rawat_inap BOOLEAN DEFAULT FALSE,
            bedah_umum BOOLEAN DEFAULT FALSE,
            obsgyn BOOLEAN DEFAULT FALSE,
            uc_ps BOOLEAN DEFAULT FALSE,
            uc_ls BOOLEAN DEFAULT FALSE,
            cvl_ps BOOLEAN DEFAULT FALSE,
            cvl_ls BOOLEAN DEFAULT FALSE,
            ett_ps BOOLEAN DEFAULT FALSE,
            ett_ls BOOLEAN DEFAULT FALSE,
            ivl_ps BOOLEAN DEFAULT FALSE,
            ivl_ls BOOLEAN DEFAULT FALSE,
            isk BOOLEAN DEFAULT FALSE,
            iadp BOOLEAN DEFAULT FALSE,
            vap BOOLEAN DEFAULT FALSE,
            plebitis BOOLEAN DEFAULT FALSE,
            ido BOOLEAN DEFAULT FALSE,
            dekubitus BOOLEAN DEFAULT FALSE,
            updated_at TIMESTAMP DEFAULT NOW(),
            UNIQUE (tanggal, pasien_ranap_id)
        )
    `);

    const pasienCountRes = await pool.query<{ total: string }>(
        `SELECT COUNT(*)::text AS total FROM pasien_ranap`
    );

    if (Number(pasienCountRes.rows[0]?.total || 0) === 0) {
        const p1 = await pool.query<{ id: number }>(
            `INSERT INTO pasien_ranap (no_admisi, nomor_rm, nama_pasien, umur_tahun, kode_ruang, dokter, payor, tgl_masuk, status_ranap)
             VALUES ('2612900001', '060429', 'DASLIM PARTONI, TN', 64, '104', 'dr. PURWANTO', 'BPJS', '2026-12-14 07:30:00'::timestamp, 'Dirawat')
             RETURNING id`
        );
        const p2 = await pool.query<{ id: number }>(
            `INSERT INTO pasien_ranap (no_admisi, nomor_rm, nama_pasien, umur_tahun, kode_ruang, dokter, payor, tgl_masuk, status_ranap)
             VALUES ('2612900002', '058210', 'SUKIRMAN, TN', 52, '104', 'dr. PURWANTO', 'UMUM', '2026-12-12 09:00:00'::timestamp, 'Pulang')
             RETURNING id`
        );
        const p3 = await pool.query<{ id: number }>(
            `INSERT INTO pasien_ranap (no_admisi, nomor_rm, nama_pasien, umur_tahun, kode_ruang, dokter, payor, tgl_masuk, status_ranap)
             VALUES ('2612900003', '059102', 'SITI FATIMAH, NY', 41, '103', 'dr. Puspita Arum', 'BPJS', '2026-12-12 11:15:00'::timestamp, 'Pulang')
             RETURNING id`
        );
        const p4 = await pool.query<{ id: number }>(
            `INSERT INTO pasien_ranap (no_admisi, nomor_rm, nama_pasien, umur_tahun, kode_ruang, dokter, payor, tgl_masuk, status_ranap)
             VALUES ('2612900004', '059445', 'RINA WIJAYANTI, NY', 33, '102', 'dr. Puspita Arum', 'UMUM', '2026-12-12 14:20:00'::timestamp, 'Pulang')
             RETURNING id`
        );

        // Seed 3 checklist tanggal 2026-12-12 dan 1 checklist tanggal 2026-12-14 sesuai contoh laporan bulanan
        for (const pid of [p2.rows[0].id, p3.rows[0].id, p4.rows[0].id]) {
            await pool.query(
                `INSERT INTO surveilans_ranap (tanggal, pasien_ranap_id)
                 VALUES ('2026-12-12'::date, $1)
                 ON CONFLICT (tanggal, pasien_ranap_id) DO NOTHING`,
                [pid]
            );
        }
        await pool.query(
            `INSERT INTO surveilans_ranap (tanggal, pasien_ranap_id)
             VALUES ('2026-12-14'::date, $1)
             ON CONFLICT (tanggal, pasien_ranap_id) DO NOTHING`,
            [p1.rows[0].id]
        );
    }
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
        await ensureSurveilansSchemaAndSeed();

        const { searchParams } = new URL(request.url);
        const mode = searchParams.get("mode") || "checklist";
        const tanggal = (searchParams.get("tanggal") || "2026-12-14").trim();
        const bulan = (searchParams.get("bulan") || "2026-12").trim();

        if (mode === "monthly") {
            const [yearStr, monthStr] = bulan.split("-");
            const year = Number(yearStr) || 2026;
            const month = Number(monthStr) || 12;

            const monthlyRes = await pool.query<SurveilansMonthlyRow>(
                `SELECT EXTRACT(DAY FROM tanggal)::int AS hari,
                        COUNT(DISTINCT pasien_ranap_id)::int AS jml_pasien,
                        SUM(CASE WHEN rawat_inap THEN 1 ELSE 0 END)::int AS rawat_inap,
                        SUM(CASE WHEN uc_ps THEN 1 ELSE 0 END)::int AS uc,
                        SUM(CASE WHEN cvl_ps THEN 1 ELSE 0 END)::int AS cvl,
                        SUM(CASE WHEN ett_ps THEN 1 ELSE 0 END)::int AS ett,
                        SUM(CASE WHEN ivl_ps THEN 1 ELSE 0 END)::int AS ivl,
                        SUM(CASE WHEN isk THEN 1 ELSE 0 END)::int AS isk,
                        SUM(CASE WHEN iadp THEN 1 ELSE 0 END)::int AS iadp,
                        SUM(CASE WHEN vap THEN 1 ELSE 0 END)::int AS vap,
                        SUM(CASE WHEN plebitis THEN 1 ELSE 0 END)::int AS plebitis,
                        SUM(CASE WHEN ido THEN 1 ELSE 0 END)::int AS ido,
                        SUM(CASE WHEN dekubitus THEN 1 ELSE 0 END)::int AS dekubitus,
                        SUM(CASE WHEN bedah_umum OR obsgyn THEN 1 ELSE 0 END)::int AS operasi
                 FROM surveilans_ranap
                 WHERE EXTRACT(YEAR FROM tanggal) = $1
                   AND EXTRACT(MONTH FROM tanggal) = $2
                 GROUP BY EXTRACT(DAY FROM tanggal)
                 ORDER BY hari ASC`,
                [year, month]
            );

            return NextResponse.json({ monthlyRows: monthlyRes.rows });
        }

        if (mode === "history") {
            const historyRes = await pool.query<SurveilansChecklistRow>(
                `SELECT p.id AS pasien_ranap_id,
                        p.nomor_rm,
                        p.nama_pasien,
                        p.umur_tahun,
                        TO_CHAR(s.tanggal, 'DD-MM-YYYY') AS tanggal,
                        s.rawat_inap, s.bedah_umum, s.obsgyn,
                        s.uc_ps, s.uc_ls, s.cvl_ps, s.cvl_ls,
                        s.ett_ps, s.ett_ls, s.ivl_ps, s.ivl_ls,
                        s.isk, s.iadp, s.vap, s.plebitis, s.ido, s.dekubitus
                 FROM surveilans_ranap s
                 JOIN pasien_ranap p ON p.id = s.pasien_ranap_id
                 WHERE s.tanggal = $1::date
                 ORDER BY p.nama_pasien ASC`,
                [tanggal]
            );

            return NextResponse.json({ historyRows: historyRes.rows });
        }

        // Mode default: checklist (tampilkan pasien aktif dirawat + status checklist pada tanggal terpilih)
        const checklistRes = await pool.query<SurveilansChecklistRow>(
            `SELECT p.id AS pasien_ranap_id,
                    p.nomor_rm,
                    p.nama_pasien,
                    p.umur_tahun,
                    $1::text AS tanggal,
                    COALESCE(s.rawat_inap, FALSE) AS rawat_inap,
                    COALESCE(s.bedah_umum, FALSE) AS bedah_umum,
                    COALESCE(s.obsgyn, FALSE) AS obsgyn,
                    COALESCE(s.uc_ps, FALSE) AS uc_ps,
                    COALESCE(s.uc_ls, FALSE) AS uc_ls,
                    COALESCE(s.cvl_ps, FALSE) AS cvl_ps,
                    COALESCE(s.cvl_ls, FALSE) AS cvl_ls,
                    COALESCE(s.ett_ps, FALSE) AS ett_ps,
                    COALESCE(s.ett_ls, FALSE) AS ett_ls,
                    COALESCE(s.ivl_ps, FALSE) AS ivl_ps,
                    COALESCE(s.ivl_ls, FALSE) AS ivl_ls,
                    COALESCE(s.isk, FALSE) AS isk,
                    COALESCE(s.iadp, FALSE) AS iadp,
                    COALESCE(s.vap, FALSE) AS vap,
                    COALESCE(s.plebitis, FALSE) AS plebitis,
                    COALESCE(s.ido, FALSE) AS ido,
                    COALESCE(s.dekubitus, FALSE) AS dekubitus
             FROM pasien_ranap p
             LEFT JOIN surveilans_ranap s
               ON s.pasien_ranap_id = p.id AND s.tanggal = $1::date
             WHERE p.status_ranap = 'Dirawat' OR s.id IS NOT NULL
             ORDER BY p.id ASC`,
            [tanggal]
        );

        return NextResponse.json({ checklistRows: checklistRes.rows });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/surveilans-ranap error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data surveilans ranap", detail: err.message },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    const authError = authorizePerawat(request);
    if (authError) return authError;

    try {
        await ensureSurveilansSchemaAndSeed();
        const b = await request.json();
        const tanggal = (b.tanggal || "").trim();
        const rows: SurveilansChecklistRow[] = Array.isArray(b.rows) ? b.rows : [];

        if (!tanggal || rows.length === 0) {
            return NextResponse.json(
                { error: "Tanggal dan data checklist wajib diisi!" },
                { status: 400 }
            );
        }

        for (const r of rows) {
            await pool.query(
                `INSERT INTO surveilans_ranap (
                    tanggal, pasien_ranap_id,
                    rawat_inap, bedah_umum, obsgyn,
                    uc_ps, uc_ls, cvl_ps, cvl_ls,
                    ett_ps, ett_ls, ivl_ps, ivl_ls,
                    isk, iadp, vap, plebitis, ido, dekubitus, updated_at
                ) VALUES (
                    $1::date, $2,
                    $3, $4, $5,
                    $6, $7, $8, $9,
                    $10, $11, $12, $13,
                    $14, $15, $16, $17, $18, $19, NOW()
                )
                ON CONFLICT (tanggal, pasien_ranap_id) DO UPDATE SET
                    rawat_inap = EXCLUDED.rawat_inap,
                    bedah_umum = EXCLUDED.bedah_umum,
                    obsgyn = EXCLUDED.obsgyn,
                    uc_ps = EXCLUDED.uc_ps,
                    uc_ls = EXCLUDED.uc_ls,
                    cvl_ps = EXCLUDED.cvl_ps,
                    cvl_ls = EXCLUDED.cvl_ls,
                    ett_ps = EXCLUDED.ett_ps,
                    ett_ls = EXCLUDED.ett_ls,
                    ivl_ps = EXCLUDED.ivl_ps,
                    ivl_ls = EXCLUDED.ivl_ls,
                    isk = EXCLUDED.isk,
                    iadp = EXCLUDED.iadp,
                    vap = EXCLUDED.vap,
                    plebitis = EXCLUDED.plebitis,
                    ido = EXCLUDED.ido,
                    dekubitus = EXCLUDED.dekubitus,
                    updated_at = NOW()`,
                [
                    tanggal,
                    Number(r.pasien_ranap_id),
                    Boolean(r.rawat_inap),
                    Boolean(r.bedah_umum),
                    Boolean(r.obsgyn),
                    Boolean(r.uc_ps),
                    Boolean(r.uc_ls),
                    Boolean(r.cvl_ps),
                    Boolean(r.cvl_ls),
                    Boolean(r.ett_ps),
                    Boolean(r.ett_ls),
                    Boolean(r.ivl_ps),
                    Boolean(r.ivl_ls),
                    Boolean(r.isk),
                    Boolean(r.iadp),
                    Boolean(r.vap),
                    Boolean(r.plebitis),
                    Boolean(r.ido),
                    Boolean(r.dekubitus),
                ]
            );
        }

        return NextResponse.json({ message: "Checklist surveilans berhasil disimpan" });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("POST /api/keperawatan/surveilans-ranap error:", err);
        return NextResponse.json(
            { error: "Gagal menyimpan checklist surveilans", detail: err.message },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest) {
    const authError = authorizePerawat(request);
    if (authError) return authError;

    try {
        await ensureSurveilansSchemaAndSeed();
        const { searchParams } = new URL(request.url);
        const tanggal = (searchParams.get("tanggal") || "").trim();

        if (!tanggal) {
            return NextResponse.json({ error: "Parameter tanggal wajib diisi" }, { status: 400 });
        }

        await pool.query(
            `UPDATE surveilans_ranap
             SET rawat_inap = FALSE, bedah_umum = FALSE, obsgyn = FALSE,
                 uc_ps = FALSE, uc_ls = FALSE, cvl_ps = FALSE, cvl_ls = FALSE,
                 ett_ps = FALSE, ett_ls = FALSE, ivl_ps = FALSE, ivl_ls = FALSE,
                 isk = FALSE, iadp = FALSE, vap = FALSE, plebitis = FALSE,
                 ido = FALSE, dekubitus = FALSE, updated_at = NOW()
             WHERE tanggal = $1::date`,
            [tanggal]
        );

        return NextResponse.json({ message: "Data checklist berhasil direset" });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("DELETE /api/keperawatan/surveilans-ranap error:", err);
        return NextResponse.json(
            { error: "Gagal mereset data checklist surveilans", detail: err.message },
            { status: 500 }
        );
    }
}
