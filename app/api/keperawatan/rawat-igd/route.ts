import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan } from "@/lib/auth-role";

export type RawatIgdPatient = {
    id: number;
    nomor_rm: string;
    no_admisi: string;
    tgl_masuk: string;
    nama_pasien: string;
    no_identitas: string;
    jenis_kelamin: string;
    tanggal_lahir: string;
    alamat: string;
    noka: string;
    keluhan: string;
    diagnosa: string;
    ruang: string;
    payor: string;
    dokter: string;
    status_keluar: "Belum Keluar IGD" | "Sudah Keluar IGD";
    jumlah_tindakan: number;
};

export type TindakanMasterOption = {
    kd_tindakan: string;
    nm_tindakan: string;
    tarif: number;
};

export type RawatIgdTindakanRow = {
    id: number;
    kunjungan_id: number;
    kd_tindakan: string;
    nm_tindakan: string;
    tarif: number;
    petugas: string;
    created_at: string;
};

let rawatIgdSchemaPromise: Promise<void> | null = null;

function ensureRawatIgdSchema(): Promise<void> {
    if (!rawatIgdSchemaPromise) {
        rawatIgdSchemaPromise = runEnsureRawatIgdSchema().catch((err) => {
            rawatIgdSchemaPromise = null;
            throw err;
        });
    }
    return rawatIgdSchemaPromise;
}

async function runEnsureRawatIgdSchema() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS kunjungan_igd (
            id SERIAL PRIMARY KEY,
            nomor_rm VARCHAR(30) NOT NULL,
            no_admisi VARCHAR(30) NOT NULL,
            tgl_masuk TIMESTAMP NOT NULL,
            nama_pasien VARCHAR(255) NOT NULL,
            ruang VARCHAR(100) DEFAULT 'IGD',
            payor VARCHAR(100) DEFAULT 'UMUM',
            dokter VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT NOW()
        )
    `);

    await pool.query(`
        ALTER TABLE kunjungan_igd
        ADD COLUMN IF NOT EXISTS diagnosa TEXT DEFAULT '',
        ADD COLUMN IF NOT EXISTS status_keluar VARCHAR(30) DEFAULT 'Sudah Keluar IGD',
        ADD COLUMN IF NOT EXISTS no_identitas VARCHAR(50) DEFAULT '',
        ADD COLUMN IF NOT EXISTS jenis_kelamin VARCHAR(10) DEFAULT 'P',
        ADD COLUMN IF NOT EXISTS tanggal_lahir DATE,
        ADD COLUMN IF NOT EXISTS alamat TEXT DEFAULT '',
        ADD COLUMN IF NOT EXISTS noka VARCHAR(50) DEFAULT '-',
        ADD COLUMN IF NOT EXISTS keluhan TEXT DEFAULT ''
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS rawat_igd_tindakan (
            id SERIAL PRIMARY KEY,
            kunjungan_id INTEGER NOT NULL REFERENCES kunjungan_igd(id) ON DELETE CASCADE,
            kd_tindakan VARCHAR(50) NOT NULL,
            nm_tindakan VARCHAR(255) NOT NULL,
            tarif NUMERIC(14,2) DEFAULT 0,
            petugas VARCHAR(255) DEFAULT '',
            created_at TIMESTAMP DEFAULT NOW()
        )
    `);

    // Pastikan data pasien aktif 2612000110 memiliki detail lengkap seperti contoh
    await pool.query(`
        UPDATE kunjungan_igd
        SET no_identitas = CASE WHEN COALESCE(no_identitas, '') = '' THEN '3302125408910003' ELSE no_identitas END,
            jenis_kelamin = CASE WHEN COALESCE(jenis_kelamin, '') = '' THEN 'P' ELSE jenis_kelamin END,
            tanggal_lahir = COALESCE(tanggal_lahir, '1991-08-14'::date),
            alamat = CASE WHEN COALESCE(alamat, '') = '' THEN 'Kedungrandu, Desa Kedungrandu RT 002 RW 006, Kec. Patikraja, Kab. BANYUMAS, JAWA TENGAH' ELSE alamat END,
            noka = CASE WHEN COALESCE(noka, '') = '' THEN '-' ELSE noka END,
            keluhan = CASE WHEN COALESCE(keluhan, '') = '' THEN 'panas dingin, Pusing, Mual' ELSE keluhan END
        WHERE no_admisi = '2612000110'
    `);

    const tindakanCountRes = await pool.query<{ total: string }>(
        `SELECT COUNT(*)::text AS total FROM rawat_igd_tindakan`
    );

    if (Number(tindakanCountRes.rows[0]?.total || 0) === 0) {
        const existingAdmisi = await pool.query<{ id: number }>(
            `SELECT id FROM kunjungan_igd WHERE no_admisi = '2612000110' LIMIT 1`
        );

        let targetId: number;
        if (existingAdmisi.rows.length > 0) {
            targetId = existingAdmisi.rows[0].id;
            await pool.query(
                `UPDATE kunjungan_igd
                 SET nama_pasien = 'NY. YENI WAGINAH',
                     tgl_masuk = '2026-12-13 21:38:21'::timestamp,
                     dokter = 'dr. Puspita Arum',
                     diagnosa = 'Dyspepsia Fungsional',
                     status_keluar = 'Belum Keluar IGD',
                     no_identitas = '3302125408910003',
                     jenis_kelamin = 'P',
                     tanggal_lahir = '1991-08-14'::date,
                     alamat = 'Kedungrandu, Desa Kedungrandu RT 002 RW 006, Kec. Patikraja, Kab. BANYUMAS, JAWA TENGAH',
                     noka = '-',
                     keluhan = 'panas dingin, Pusing, Mual'
                 WHERE id = $1`,
                [targetId]
            );
        } else {
            const inserted = await pool.query<{ id: number }>(
                `INSERT INTO kunjungan_igd (
                    nomor_rm, no_admisi, tgl_masuk, nama_pasien, ruang, payor, dokter,
                    diagnosa, status_keluar, no_identitas, jenis_kelamin, tanggal_lahir,
                    alamat, noka, keluhan
                ) VALUES (
                    '060436', '2612000110', '2026-12-13 21:38:21'::timestamp,
                    'NY. YENI WAGINAH', 'IGD', 'UMUM', 'dr. Puspita Arum',
                    'Dyspepsia Fungsional', 'Belum Keluar IGD',
                    '3302125408910003', 'P', '1991-08-14'::date,
                    'Kedungrandu, Desa Kedungrandu RT 002 RW 006, Kec. Patikraja, Kab. BANYUMAS, JAWA TENGAH',
                    '-', 'panas dingin, Pusing, Mual'
                ) RETURNING id`
            );
            targetId = inserted.rows[0].id;
        }

        const masterTindakan = await pool.query<{
            kd_tindakan: string;
            nm_tindakan: string;
            tarif: string;
        }>(`SELECT kd_tindakan, nm_tindakan, tarif FROM tindakan ORDER BY kd_tindakan ASC LIMIT 5`);

        for (const t of masterTindakan.rows) {
            await pool.query(
                `INSERT INTO rawat_igd_tindakan (kunjungan_id, kd_tindakan, nm_tindakan, tarif, petugas)
                 VALUES ($1, $2, $3, $4, 'Perawat IGD')`,
                [targetId, t.kd_tindakan, t.nm_tindakan, Number(t.tarif) || 0]
            );
        }
    }
}

function authorizePerawat(
    request: NextRequest
): { error: NextResponse } | { nama: string } {
    const sessionCookie = request.cookies.get("rswisnu_session")?.value;
    if (!sessionCookie) {
        return { error: NextResponse.json({ error: "Tidak ada sesi aktif" }, { status: 401 }) };
    }
    try {
        const user = JSON.parse(sessionCookie);
        if (!isPerawatKeperawatan(user)) {
            return {
                error: NextResponse.json(
                    { error: "Akses ditolak. Khusus role Perawat." },
                    { status: 403 }
                ),
            };
        }
        return { nama: user.nama || "Perawat" };
    } catch {
        return { error: NextResponse.json({ error: "Sesi tidak valid" }, { status: 401 }) };
    }
}

export async function GET(request: NextRequest) {
    const auth = authorizePerawat(request);
    if ("error" in auth) return auth.error;

    try {
        await ensureRawatIgdSchema();

        const { searchParams } = new URL(request.url);
        const kunjunganId = searchParams.get("kunjunganId");
        const tanggal = (searchParams.get("tanggal") || "").trim();

        if (kunjunganId) {
            const detailRes = await pool.query<RawatIgdTindakanRow>(
                `SELECT id, kunjungan_id, kd_tindakan, nm_tindakan, tarif::float8 AS tarif, petugas,
                        TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS created_at
                 FROM rawat_igd_tindakan
                 WHERE kunjungan_id = $1
                 ORDER BY id DESC`,
                [Number(kunjunganId)]
            );
            return NextResponse.json({ tindakanRows: detailRes.rows });
        }

        const params: string[] = [];
        let whereClause = "";
        if (tanggal) {
            params.push(tanggal);
            whereClause = `WHERE k.tgl_masuk::date = $1::date`;
        }

        const [patientsRes, masterRes] = await Promise.all([
            pool.query<RawatIgdPatient>(
                `SELECT k.id, k.nomor_rm, k.no_admisi,
                        TO_CHAR(k.tgl_masuk, 'YYYY-MM-DD HH24:MI:SS') AS tgl_masuk,
                        k.nama_pasien,
                        COALESCE(NULLIF(k.no_identitas, ''), '-') AS no_identitas,
                        COALESCE(NULLIF(k.jenis_kelamin, ''), '-') AS jenis_kelamin,
                        COALESCE(TO_CHAR(k.tanggal_lahir, 'YYYY-MM-DD'), '') AS tanggal_lahir,
                        COALESCE(NULLIF(k.alamat, ''), '-') AS alamat,
                        COALESCE(NULLIF(k.noka, ''), '-') AS noka,
                        COALESCE(k.keluhan, '') AS keluhan,
                        COALESCE(k.diagnosa, '') AS diagnosa,
                        k.ruang, k.payor, k.dokter,
                        COALESCE(NULLIF(k.status_keluar, ''), 'Sudah Keluar IGD') AS status_keluar,
                        COUNT(t.id)::int AS jumlah_tindakan
                 FROM kunjungan_igd k
                 LEFT JOIN rawat_igd_tindakan t ON t.kunjungan_id = k.id
                 ${whereClause}
                 GROUP BY k.id
                 ORDER BY k.tgl_masuk DESC, k.id DESC`,
                params
            ),
            pool.query<TindakanMasterOption>(
                `SELECT kd_tindakan, nm_tindakan, tarif::float8 AS tarif
                 FROM tindakan
                 ORDER BY nm_tindakan ASC`
            ),
        ]);

        return NextResponse.json({
            items: patientsRes.rows,
            tindakanOptions: masterRes.rows,
        });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/rawat-igd error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data Rawat IGD", detail: err.message },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    const auth = authorizePerawat(request);
    if ("error" in auth) return auth.error;

    try {
        await ensureRawatIgdSchema();
        const b = await request.json();
        const kunjungan_id = Number(b.kunjungan_id);
        const kd_tindakan = (b.kd_tindakan || "").trim();

        if (!kunjungan_id || !kd_tindakan) {
            return NextResponse.json(
                { error: "Pasien dan Tindakan wajib dipilih!" },
                { status: 400 }
            );
        }

        const masterRes = await pool.query<TindakanMasterOption>(
            `SELECT kd_tindakan, nm_tindakan, tarif::float8 AS tarif
             FROM tindakan WHERE kd_tindakan = $1 LIMIT 1`,
            [kd_tindakan]
        );

        const nm_tindakan = masterRes.rows[0]?.nm_tindakan || (b.nm_tindakan || "").trim();
        const tarif = masterRes.rows[0]?.tarif ?? (Number(b.tarif) || 0);

        if (!nm_tindakan) {
            return NextResponse.json({ error: "Data tindakan tidak valid" }, { status: 400 });
        }

        const inserted = await pool.query<RawatIgdTindakanRow>(
            `INSERT INTO rawat_igd_tindakan (kunjungan_id, kd_tindakan, nm_tindakan, tarif, petugas)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, kunjungan_id, kd_tindakan, nm_tindakan, tarif::float8 AS tarif, petugas,
                       TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS created_at`,
            [kunjungan_id, kd_tindakan, nm_tindakan, tarif, auth.nama]
        );

        return NextResponse.json(inserted.rows[0], { status: 201 });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("POST /api/keperawatan/rawat-igd error:", err);
        return NextResponse.json(
            { error: "Gagal menambahkan tindakan IGD", detail: err.message },
            { status: 500 }
        );
    }
}

export async function PUT(request: NextRequest) {
    const auth = authorizePerawat(request);
    if ("error" in auth) return auth.error;

    try {
        await ensureRawatIgdSchema();
        const b = await request.json();
        const id = Number(b.id);
        if (!id) {
            return NextResponse.json({ error: "ID pasien IGD wajib diisi" }, { status: 400 });
        }

        const statusValue =
            b.status_keluar === "Sudah Keluar IGD"
                ? "Sudah Keluar IGD"
                : b.status_keluar === "Belum Keluar IGD"
                  ? "Belum Keluar IGD"
                  : null;

        const result = await pool.query(
            `UPDATE kunjungan_igd
             SET diagnosa = COALESCE($1, diagnosa),
                 keluhan = COALESCE($2, keluhan),
                 status_keluar = COALESCE($3, status_keluar)
             WHERE id = $4
             RETURNING id, diagnosa, keluhan, status_keluar`,
            [
                b.diagnosa !== undefined ? String(b.diagnosa) : null,
                b.keluhan !== undefined ? String(b.keluhan) : null,
                statusValue,
                id,
            ]
        );

        if (result.rows.length === 0) {
            return NextResponse.json({ error: "Pasien IGD tidak ditemukan" }, { status: 404 });
        }

        return NextResponse.json(result.rows[0]);
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("PUT /api/keperawatan/rawat-igd error:", err);
        return NextResponse.json(
            { error: "Gagal memperbarui data Rawat IGD", detail: err.message },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest) {
    const auth = authorizePerawat(request);
    if ("error" in auth) return auth.error;

    try {
        await ensureRawatIgdSchema();
        const { searchParams } = new URL(request.url);
        const tindakanId = Number(searchParams.get("tindakanId"));

        if (!tindakanId) {
            return NextResponse.json(
                { error: "Parameter tindakanId wajib diisi" },
                { status: 400 }
            );
        }

        await pool.query(`DELETE FROM rawat_igd_tindakan WHERE id = $1`, [tindakanId]);
        return NextResponse.json({ message: "Tindakan berhasil dihapus" });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("DELETE /api/keperawatan/rawat-igd error:", err);
        return NextResponse.json(
            { error: "Gagal menghapus tindakan IGD", detail: err.message },
            { status: 500 }
        );
    }
}
