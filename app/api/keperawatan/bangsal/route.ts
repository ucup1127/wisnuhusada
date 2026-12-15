import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan } from "@/lib/auth-role";

export type BangsalRoom = {
    id: number;
    kode_ruang: string;
    nama_ruang: string;
};

export type BangsalBed = {
    id: number;
    kode_ruang: string;
    kode_bed: string;
    kelas: string;
    nama_bed: string;
    status: "Kosong" | "Terisi" | "Diboking";
    pasien_ranap_id: number | null;
    nama_pasien?: string;
    nomor_rm?: string;
};

export type BangsalPatient = {
    id: number;
    no_admisi: string;
    tgl_admisi: string;
    dph: string;
    nomor_rm: string;
    status_billing: string;
    nama_pasien: string;
    tgl_lahir: string;
    umur_tahun: number;
    jenis_kelamin: string;
    bed_terakhir: string;
    kiriman: string;
    dpjp: string;
    idpayor: string;
    noka_payor: string;
    an_payor: string;
    no_sep: string;
    alamat: string;
    no_identitas: string;
    jenis_bed?: string;
    kode_ruang: string;
    status_ranap: string;
};

export type PermintaanRanapRow = {
    id: number;
    no_admisi: string;
    nomor_rm: string;
    nama_pasien: string;
    tgl_admisi: string;
    payor: string;
    nomor_kartu: string;
    dpjp: string;
    kode_ruang_tujuan: string;
    jenis_permintaan: "rawat_inap" | "pindah_bed";
    status_terima: string;
};

export type HistoriBangsalRow = {
    id: number;
    no_admisi: string;
    nama_lengkap: string;
    no_identitas: string;
    nomor_rm: string;
    tgl_masuk_bangsal: string;
    tgl_keluar_bangsal: string;
    payor: string;
    nomor_kartu: string;
    jenis_bed: string;
    dpjp: string;
};

let bangsalSchemaPromise: Promise<void> | null = null;

function ensureBangsalSchemaAndSeed(): Promise<void> {
    if (!bangsalSchemaPromise) {
        bangsalSchemaPromise = runEnsureBangsalSchemaAndSeed().catch((err) => {
            bangsalSchemaPromise = null;
            throw err;
        });
    }
    return bangsalSchemaPromise;
}

async function runEnsureBangsalSchemaAndSeed() {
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
        ALTER TABLE pasien_ranap
        ADD COLUMN IF NOT EXISTS dph VARCHAR(100) DEFAULT '-',
        ADD COLUMN IF NOT EXISTS status_billing VARCHAR(50) DEFAULT 'Belum Lunas',
        ADD COLUMN IF NOT EXISTS tgl_lahir DATE,
        ADD COLUMN IF NOT EXISTS jenis_kelamin VARCHAR(20) DEFAULT 'Laki-laki',
        ADD COLUMN IF NOT EXISTS bed_terakhir VARCHAR(50) DEFAULT 'Bed 1',
        ADD COLUMN IF NOT EXISTS kiriman VARCHAR(100) DEFAULT 'IGD',
        ADD COLUMN IF NOT EXISTS noka_payor VARCHAR(50) DEFAULT '-',
        ADD COLUMN IF NOT EXISTS an_payor VARCHAR(150) DEFAULT '-',
        ADD COLUMN IF NOT EXISTS no_sep VARCHAR(50) DEFAULT '-',
        ADD COLUMN IF NOT EXISTS alamat TEXT DEFAULT '-',
        ADD COLUMN IF NOT EXISTS no_identitas VARCHAR(50) DEFAULT '-',
        ADD COLUMN IF NOT EXISTS tgl_keluar TIMESTAMP,
        ADD COLUMN IF NOT EXISTS jenis_bed VARCHAR(50) DEFAULT 'Kelas 3'
    `);

    await pool.query(`
        UPDATE pasien_ranap
        SET tgl_lahir = COALESCE(tgl_lahir, '1962-05-10'::date),
            jenis_kelamin = CASE WHEN COALESCE(jenis_kelamin, '') = '' THEN 'Laki-laki' ELSE jenis_kelamin END,
            bed_terakhir = CASE WHEN COALESCE(bed_terakhir, '') = '' THEN 'Bed 1' ELSE bed_terakhir END,
            kiriman = CASE WHEN COALESCE(kiriman, '') = '' THEN 'IGD' ELSE kiriman END,
            noka_payor = CASE WHEN COALESCE(noka_payor, '') IN ('', '-') THEN '0001482910234' ELSE noka_payor END,
            an_payor = CASE WHEN COALESCE(an_payor, '') IN ('', '-') THEN 'DASLIM PARTONI' ELSE an_payor END,
            no_sep = CASE WHEN COALESCE(no_sep, '') IN ('', '-') THEN '1110R0011226V000101' ELSE no_sep END,
            no_identitas = CASE WHEN COALESCE(no_identitas, '') IN ('', '-') THEN '3302121005620001' ELSE no_identitas END,
            alamat = CASE WHEN COALESCE(alamat, '') IN ('', '-') THEN 'Desa Karangnanas RT 02 RW 04, Kec. Sokaraja, Kab. Banyumas' ELSE alamat END
        WHERE nomor_rm = '060429'
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS bangsal_bed (
            id SERIAL PRIMARY KEY,
            kode_ruang VARCHAR(50) NOT NULL,
            kode_bed VARCHAR(50) NOT NULL,
            kelas VARCHAR(50) NOT NULL,
            nama_bed VARCHAR(50) NOT NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'Kosong',
            pasien_ranap_id INTEGER REFERENCES pasien_ranap(id) ON DELETE SET NULL,
            UNIQUE (kode_ruang, kode_bed)
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS permintaan_ranap (
            id SERIAL PRIMARY KEY,
            no_admisi VARCHAR(30) NOT NULL,
            nomor_rm VARCHAR(30) NOT NULL,
            nama_pasien VARCHAR(255) NOT NULL,
            tgl_admisi TIMESTAMP NOT NULL DEFAULT NOW(),
            payor VARCHAR(50) DEFAULT 'UMUM',
            nomor_kartu VARCHAR(50) DEFAULT '-',
            dpjp VARCHAR(255) DEFAULT '',
            kode_ruang_tujuan VARCHAR(50) NOT NULL,
            jenis_permintaan VARCHAR(20) NOT NULL DEFAULT 'rawat_inap',
            status_terima VARCHAR(20) NOT NULL DEFAULT 'Menunggu'
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS riwayat_pindah_bed (
            id SERIAL PRIMARY KEY,
            no_admisi VARCHAR(30) NOT NULL,
            nama_lengkap VARCHAR(255) NOT NULL,
            no_identitas VARCHAR(50) DEFAULT '-',
            nomor_rm VARCHAR(30) NOT NULL,
            tgl_masuk_bangsal TIMESTAMP NOT NULL DEFAULT NOW(),
            tgl_keluar_bangsal TIMESTAMP,
            payor VARCHAR(50) DEFAULT 'UMUM',
            nomor_kartu VARCHAR(50) DEFAULT '-',
            jenis_bed VARCHAR(50) DEFAULT '-',
            dpjp VARCHAR(255) DEFAULT '',
            kode_ruang VARCHAR(50) DEFAULT ''
        )
    `);

    const bedCountRes = await pool.query<{ total: string }>(
        `SELECT COUNT(*)::text AS total FROM bangsal_bed`
    );

    if (Number(bedCountRes.rows[0]?.total || 0) === 0) {
        const activeDahlia = await pool.query<{ id: number }>(
            `SELECT id FROM pasien_ranap WHERE kode_ruang = '104' AND status_ranap = 'Dirawat' LIMIT 1`
        );
        const occupiedId = activeDahlia.rows[0]?.id ?? null;

        const seedBeds: {
            kode_ruang: string;
            kode_bed: string;
            kelas: string;
            nama_bed: string;
            status: "Kosong" | "Terisi" | "Diboking";
            pasien_ranap_id: number | null;
        }[] = [
            {
                kode_ruang: "103",
                kode_bed: "Bed2 R",
                kelas: "Kelas 2",
                nama_bed: "Bed 2",
                status: "Kosong",
                pasien_ranap_id: null,
            },
            {
                kode_ruang: "103",
                kode_bed: "Bed1 R",
                kelas: "Kelas 2",
                nama_bed: "Bed 1",
                status: "Kosong",
                pasien_ranap_id: null,
            },
            {
                kode_ruang: "104",
                kode_bed: "Bed1 D",
                kelas: "Kelas 3",
                nama_bed: "Bed 1",
                status: occupiedId ? "Terisi" : "Kosong",
                pasien_ranap_id: occupiedId,
            },
            {
                kode_ruang: "104",
                kode_bed: "Bed2 D",
                kelas: "Kelas 3",
                nama_bed: "Bed 2",
                status: "Kosong",
                pasien_ranap_id: null,
            },
            {
                kode_ruang: "104",
                kode_bed: "Bed3 D",
                kelas: "Kelas 3",
                nama_bed: "Bed 3",
                status: "Kosong",
                pasien_ranap_id: null,
            },
            {
                kode_ruang: "102",
                kode_bed: "Bed1 B",
                kelas: "Kelas 1",
                nama_bed: "Bed 1",
                status: "Kosong",
                pasien_ranap_id: null,
            },
            {
                kode_ruang: "102",
                kode_bed: "Bed2 B",
                kelas: "Kelas 1",
                nama_bed: "Bed 2",
                status: "Kosong",
                pasien_ranap_id: null,
            },
            {
                kode_ruang: "iso",
                kode_bed: "Bed1 ISO",
                kelas: "Isolasi",
                nama_bed: "Bed 1",
                status: "Kosong",
                pasien_ranap_id: null,
            },
        ];

        for (const b of seedBeds) {
            await pool.query(
                `INSERT INTO bangsal_bed (kode_ruang, kode_bed, kelas, nama_bed, status, pasien_ranap_id)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 ON CONFLICT (kode_ruang, kode_bed) DO NOTHING`,
                [b.kode_ruang, b.kode_bed, b.kelas, b.nama_bed, b.status, b.pasien_ranap_id]
            );
        }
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
        await ensureBangsalSchemaAndSeed();

        const { searchParams } = new URL(request.url);
        const mode = searchParams.get("mode") || "main";
        const kodeRuang = (searchParams.get("kode_ruang") || "").trim();

        // Mode Info Bangsal (modal daftar bed per bangsal)
        if (mode === "beds") {
            const targetRoom = kodeRuang || "103";
            const bedsRes = await pool.query<BangsalBed>(
                `SELECT b.id, b.kode_ruang, b.kode_bed, b.kelas, b.nama_bed, b.status,
                        b.pasien_ranap_id, p.nama_pasien, p.nomor_rm
                 FROM bangsal_bed b
                 LEFT JOIN pasien_ranap p ON p.id = b.pasien_ranap_id
                 WHERE b.kode_ruang = $1
                 ORDER BY b.id ASC`,
                [targetRoom]
            );
            return NextResponse.json({ beds: bedsRes.rows });
        }

        // Mode Permintaan Rawat Inap / Pindah Bed belum diterima
        if (mode === "permintaan") {
            const jenis =
                searchParams.get("jenis") === "pindah_bed" ? "pindah_bed" : "rawat_inap";
            const resPerm = await pool.query<PermintaanRanapRow>(
                `SELECT id, no_admisi, nomor_rm, nama_pasien,
                        TO_CHAR(tgl_admisi, 'YYYY-MM-DD HH24:MI') AS tgl_admisi,
                        payor, nomor_kartu, dpjp, kode_ruang_tujuan, jenis_permintaan, status_terima
                 FROM permintaan_ranap
                 WHERE jenis_permintaan = $1 AND status_terima = 'Menunggu'
                 ORDER BY tgl_admisi DESC`,
                [jenis]
            );
            return NextResponse.json({ items: resPerm.rows });
        }

        // Mode Histori Pasien / Histori Pasien Pindah Ruang
        if (mode === "histori" || mode === "histori_pindah") {
            const startDate = (searchParams.get("startDate") || "").trim();
            const endDate = (searchParams.get("endDate") || "").trim();
            const filterBy =
                searchParams.get("filterBy") === "masuk" ? "masuk" : "keluar";

            const params: string[] = [];
            const conditions: string[] = [];

            if (kodeRuang) {
                params.push(kodeRuang);
                conditions.push(`kode_ruang = $${params.length}`);
            }

            if (mode === "histori") {
                conditions.push(`status_ranap <> 'Dirawat'`);
                const dateCol = filterBy === "masuk" ? "tgl_masuk" : "tgl_keluar";
                if (startDate) {
                    params.push(startDate);
                    conditions.push(`${dateCol}::date >= $${params.length}::date`);
                }
                if (endDate) {
                    params.push(endDate);
                    conditions.push(`${dateCol}::date <= $${params.length}::date`);
                }

                const whereClause =
                    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
                const resHist = await pool.query<HistoriBangsalRow>(
                    `SELECT id, no_admisi, nama_pasien AS nama_lengkap,
                            COALESCE(no_identitas, '-') AS no_identitas,
                            nomor_rm,
                            TO_CHAR(tgl_masuk, 'YYYY-MM-DD HH24:MI') AS tgl_masuk_bangsal,
                            COALESCE(TO_CHAR(tgl_keluar, 'YYYY-MM-DD HH24:MI'), '-') AS tgl_keluar_bangsal,
                            payor,
                            COALESCE(noka_payor, '-') AS nomor_kartu,
                            COALESCE(jenis_bed, '-') AS jenis_bed,
                            dokter AS dpjp
                     FROM pasien_ranap
                     ${whereClause}
                     ORDER BY tgl_masuk DESC`,
                    params
                );
                return NextResponse.json({ items: resHist.rows });
            } else {
                const dateCol =
                    filterBy === "masuk" ? "tgl_masuk_bangsal" : "tgl_keluar_bangsal";
                if (startDate) {
                    params.push(startDate);
                    conditions.push(`${dateCol}::date >= $${params.length}::date`);
                }
                if (endDate) {
                    params.push(endDate);
                    conditions.push(`${dateCol}::date <= $${params.length}::date`);
                }

                const whereClause =
                    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
                const resPindah = await pool.query<HistoriBangsalRow>(
                    `SELECT id, no_admisi, nama_lengkap, no_identitas, nomor_rm,
                            TO_CHAR(tgl_masuk_bangsal, 'YYYY-MM-DD HH24:MI') AS tgl_masuk_bangsal,
                            COALESCE(TO_CHAR(tgl_keluar_bangsal, 'YYYY-MM-DD HH24:MI'), '-') AS tgl_keluar_bangsal,
                            payor, nomor_kartu, jenis_bed, dpjp
                     FROM riwayat_pindah_bed
                     ${whereClause}
                     ORDER BY tgl_masuk_bangsal DESC`,
                    params
                );
                return NextResponse.json({ items: resPindah.rows });
            }
        }

        // Mode default: rooms + active patients di ruangan terpilih
        const roomsRes = await pool.query<BangsalRoom>(
            `SELECT id, kode_ruang, nama_ruang
             FROM ruang_layanan
             WHERE instalasi_bidang = 'Instalasi Rawat Inap'
               AND kode_jenis_pelayanan = 'Rawat Inap'
             ORDER BY CASE WHEN kode_ruang = '104' THEN 0 ELSE 1 END, id ASC`
        );
        const rooms = roomsRes.rows;
        const activeKodeRuang =
            kodeRuang && rooms.some((r) => r.kode_ruang === kodeRuang)
                ? kodeRuang
                : rooms[0]?.kode_ruang || "104";

        const [patientsRes, bedsRes] = await Promise.all([
            pool.query<BangsalPatient>(
                `SELECT id, no_admisi,
                        TO_CHAR(tgl_masuk, 'YYYY-MM-DD HH24:MI') AS tgl_admisi,
                        COALESCE(dph, '-') AS dph,
                        nomor_rm,
                        COALESCE(status_billing, 'Belum Lunas') AS status_billing,
                        nama_pasien,
                        COALESCE(TO_CHAR(tgl_lahir, 'YYYY-MM-DD'), '-') AS tgl_lahir,
                        COALESCE(umur_tahun, 0) AS umur_tahun,
                        COALESCE(jenis_kelamin, '-') AS jenis_kelamin,
                        COALESCE(bed_terakhir, '-') AS bed_terakhir,
                        COALESCE(kiriman, '-') AS kiriman,
                        dokter AS dpjp,
                        payor AS idpayor,
                        COALESCE(noka_payor, '-') AS noka_payor,
                        COALESCE(an_payor, '-') AS an_payor,
                        COALESCE(no_sep, '-') AS no_sep,
                        COALESCE(alamat, '-') AS alamat,
                        COALESCE(no_identitas, '-') AS no_identitas,
                        kode_ruang,
                        status_ranap
                 FROM pasien_ranap
                 WHERE kode_ruang = $1 AND status_ranap = 'Dirawat'
                 ORDER BY nama_pasien ASC`,
                [activeKodeRuang]
            ),
            pool.query<BangsalBed>(
                `SELECT b.id, b.kode_ruang, b.kode_bed, b.kelas, b.nama_bed, b.status,
                        b.pasien_ranap_id, p.nama_pasien, p.nomor_rm
                 FROM bangsal_bed b
                 LEFT JOIN pasien_ranap p ON p.id = b.pasien_ranap_id
                 WHERE b.kode_ruang = $1
                 ORDER BY b.id ASC`,
                [activeKodeRuang]
            ),
        ]);

        return NextResponse.json({
            rooms,
            activeKodeRuang,
            patients: patientsRes.rows,
            beds: bedsRes.rows,
        });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/bangsal error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data bangsal", detail: err.message },
            { status: 500 }
        );
    }
}

// PUT: Aksi pasien di bangsal (pindah bed / ruangan atau pulangkan)
export async function PUT(request: NextRequest) {
    const authError = authorizePerawat(request);
    if (authError) return authError;

    try {
        await ensureBangsalSchemaAndSeed();
        const b = await request.json();
        const action = b.action as "pulangkan" | "pindah_ruang" | "terima_permintaan";

        if (action === "pulangkan") {
            const patientId = Number(b.patientId);
            if (!patientId) {
                return NextResponse.json({ error: "ID pasien wajib diisi" }, { status: 400 });
            }
            await pool.query(
                `UPDATE pasien_ranap SET status_ranap = 'Pulang', tgl_keluar = NOW() WHERE id = $1`,
                [patientId]
            );
            await pool.query(
                `UPDATE bangsal_bed SET status = 'Kosong', pasien_ranap_id = NULL WHERE pasien_ranap_id = $1`,
                [patientId]
            );
            return NextResponse.json({ message: "Pasien berhasil dipulangkan dari bangsal" });
        }

        if (action === "pindah_ruang") {
            const patientId = Number(b.patientId);
            const targetKodeRuang = (b.targetKodeRuang || "").trim();
            const targetBedName = (b.targetBedName || "Bed 1").trim();
            if (!patientId || !targetKodeRuang) {
                return NextResponse.json(
                    { error: "Pasien dan ruangan tujuan wajib dipilih" },
                    { status: 400 }
                );
            }

            const pRes = await pool.query<BangsalPatient>(
                `SELECT id, no_admisi, nama_pasien, no_identitas, nomor_rm, tgl_masuk::text AS tgl_admisi,
                        payor AS idpayor, noka_payor, jenis_bed, dokter AS dpjp, kode_ruang
                 FROM pasien_ranap WHERE id = $1 LIMIT 1`,
                [patientId]
            );
            if (pRes.rows.length === 0) {
                return NextResponse.json({ error: "Pasien tidak ditemukan" }, { status: 404 });
            }
            const p = pRes.rows[0];

            await pool.query(
                `INSERT INTO riwayat_pindah_bed (
                    no_admisi, nama_lengkap, no_identitas, nomor_rm, tgl_masuk_bangsal,
                    tgl_keluar_bangsal, payor, nomor_kartu, jenis_bed, dpjp, kode_ruang
                ) VALUES ($1,$2,$3,$4,$5::timestamp,NOW(),$6,$7,$8,$9,$10)`,
                [
                    p.no_admisi,
                    p.nama_pasien,
                    p.no_identitas || "-",
                    p.nomor_rm,
                    p.tgl_admisi,
                    p.idpayor || "UMUM",
                    p.noka_payor || "-",
                    p.jenis_bed || "-",
                    p.dpjp || "-",
                    p.kode_ruang,
                ]
            );

            await pool.query(
                `UPDATE bangsal_bed SET status = 'Kosong', pasien_ranap_id = NULL WHERE pasien_ranap_id = $1`,
                [patientId]
            );
            await pool.query(
                `UPDATE pasien_ranap SET kode_ruang = $1, bed_terakhir = $2 WHERE id = $3`,
                [targetKodeRuang, targetBedName, patientId]
            );
            await pool.query(
                `UPDATE bangsal_bed
                 SET status = 'Terisi', pasien_ranap_id = $1
                 WHERE kode_ruang = $2 AND nama_bed = $3`,
                [patientId, targetKodeRuang, targetBedName]
            );

            return NextResponse.json({ message: "Pasien berhasil dipindahkan ke ruang baru" });
        }

        if (action === "terima_permintaan") {
            const permintaanId = Number(b.permintaanId);
            if (!permintaanId) {
                return NextResponse.json({ error: "ID permintaan wajib diisi" }, { status: 400 });
            }

            const permRes = await pool.query<PermintaanRanapRow>(
                `SELECT * FROM permintaan_ranap WHERE id = $1 LIMIT 1`,
                [permintaanId]
            );
            if (permRes.rows.length === 0) {
                return NextResponse.json({ error: "Permintaan tidak ditemukan" }, { status: 404 });
            }
            const pr = permRes.rows[0];

            await pool.query(
                `UPDATE permintaan_ranap SET status_terima = 'Diterima' WHERE id = $1`,
                [permintaanId]
            );
            await pool.query(
                `INSERT INTO pasien_ranap (
                    no_admisi, nomor_rm, nama_pasien, kode_ruang, dokter, payor, noka_payor, tgl_masuk, status_ranap
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), 'Dirawat')
                ON CONFLICT (no_admisi) DO UPDATE
                SET kode_ruang = EXCLUDED.kode_ruang, status_ranap = 'Dirawat'`,
                [
                    pr.no_admisi,
                    pr.nomor_rm,
                    pr.nama_pasien,
                    pr.kode_ruang_tujuan || "104",
                    pr.dpjp,
                    pr.payor,
                    pr.nomor_kartu,
                ]
            );
            return NextResponse.json({ message: "Permintaan pasien berhasil diterima" });
        }

        return NextResponse.json({ error: "Aksi tidak dikenali" }, { status: 400 });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("PUT /api/keperawatan/bangsal error:", err);
        return NextResponse.json(
            { error: "Gagal memproses aksi bangsal", detail: err.message },
            { status: 500 }
        );
    }
}
