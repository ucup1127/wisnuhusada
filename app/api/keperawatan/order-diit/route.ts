import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan } from "@/lib/auth-role";

export type OrderDiitItem = {
    id: number;
    pasien_ranap_id: number | null;
    no_admisi: string;
    nama_pasien: string;
    dpjp: string;
    tanggal: string;
    waktu: string;
    diagnosa_primary: string;
    diagnosa_sekunder: string;
    jenis_diit: string;
    bentuk_makanan: string;
    frekuensi: string;
    volume: string;
    keterangan: string;
};

export type RanapPatientOption = {
    id: number;
    no_admisi: string;
    nomor_rm: string;
    nama_pasien: string;
    dpjp: string;
    diagnosa_primary: string;
    diagnosa_sekunder: string;
};

export type DiitMasterOption = {
    id: number;
    diit: string;
    keterangan: string;
    diagnosa_medis: string;
};

let orderDiitSchemaPromise: Promise<void> | null = null;

function ensureOrderDiitSchema(): Promise<void> {
    if (!orderDiitSchemaPromise) {
        orderDiitSchemaPromise = runEnsureOrderDiitSchema().catch((err) => {
            orderDiitSchemaPromise = null;
            throw err;
        });
    }
    return orderDiitSchemaPromise;
}

async function runEnsureOrderDiitSchema() {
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
        ADD COLUMN IF NOT EXISTS diagnosa_primary TEXT DEFAULT '',
        ADD COLUMN IF NOT EXISTS diagnosa_sekunder TEXT DEFAULT ''
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS master_diit (
            id SERIAL PRIMARY KEY,
            diit VARCHAR(100) NOT NULL,
            keterangan VARCHAR(255) DEFAULT '',
            diagnosa_medis TEXT DEFAULT '',
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
        )
    `);

    const extraDiits: [string, string, string][] = [
        ["DJ", "Diet Jantung", "CHF/JANTUNG"],
        ["DJ RG", "Diet Jantung Rendah Garam", "CHF dg HHD, IHD Oedema, Acites"],
        ["DS", "Diet Serat", "Febris, vertigo, LBP"],
        ["RG", "Rendah Garam", "Hipertensi, Stroke"],
        ["RKH", "Rendah Karbohidrat", "PPOK, Dispneu, BRPN"],
    ];
    for (const [code, ket, diag] of extraDiits) {
        const exists = await pool.query<{ id: number }>(
            `SELECT id FROM master_diit WHERE LOWER(diit) = LOWER($1) LIMIT 1`,
            [code]
        );
        if (exists.rows.length === 0) {
            await pool.query(
                `INSERT INTO master_diit (diit, keterangan, diagnosa_medis) VALUES ($1, $2, $3)`,
                [code, ket, diag]
            );
        }
    }

    await pool.query(`
        CREATE TABLE IF NOT EXISTS order_diit (
            id SERIAL PRIMARY KEY,
            pasien_ranap_id INTEGER REFERENCES pasien_ranap(id) ON DELETE SET NULL,
            no_admisi VARCHAR(30) NOT NULL,
            nama_pasien VARCHAR(255) NOT NULL,
            dpjp VARCHAR(255) DEFAULT '',
            tanggal TIMESTAMP NOT NULL DEFAULT NOW(),
            waktu VARCHAR(30) NOT NULL,
            diagnosa_primary TEXT DEFAULT '',
            diagnosa_sekunder TEXT DEFAULT '',
            jenis_diit VARCHAR(100) NOT NULL,
            bentuk_makanan VARCHAR(100) NOT NULL,
            frekuensi VARCHAR(100) DEFAULT '',
            volume VARCHAR(100) DEFAULT '',
            keterangan TEXT DEFAULT '',
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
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
        await ensureOrderDiitSchema();

        const { searchParams } = new URL(request.url);
        const tanggal = (searchParams.get("tanggal") || "").trim();
        const waktu = (searchParams.get("waktu") || "").trim();
        const jenisDiit = (searchParams.get("jenis_diit") || "").trim();

        const conditions: string[] = [];
        const params: string[] = [];

        if (tanggal) {
            params.push(tanggal);
            conditions.push(`tanggal::date = $${params.length}::date`);
        }
        if (waktu) {
            params.push(`${waktu}%`);
            conditions.push(`waktu ILIKE $${params.length}`);
        }
        if (jenisDiit) {
            params.push(jenisDiit);
            conditions.push(`LOWER(jenis_diit) = LOWER($${params.length})`);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

        const [ordersRes, patientsRes, diitsRes] = await Promise.all([
            pool.query<OrderDiitItem>(
                `SELECT id, pasien_ranap_id, no_admisi, nama_pasien, dpjp,
                        TO_CHAR(tanggal, 'DD-MM-YYYY HH24:MI:SS') AS tanggal,
                        waktu, diagnosa_primary, diagnosa_sekunder,
                        jenis_diit, bentuk_makanan, frekuensi, volume, keterangan
                 FROM order_diit
                 ${whereClause}
                 ORDER BY id DESC`,
                params
            ),
            pool.query<RanapPatientOption>(
                `SELECT id, no_admisi, nomor_rm, nama_pasien, dokter AS dpjp,
                        COALESCE(diagnosa_primary, '') AS diagnosa_primary,
                        COALESCE(diagnosa_sekunder, '') AS diagnosa_sekunder
                 FROM pasien_ranap
                 WHERE status_ranap = 'Dirawat'
                 ORDER BY nama_pasien ASC`
            ),
            pool.query<DiitMasterOption>(
                `SELECT id, diit, keterangan, COALESCE(diagnosa_medis, '') AS diagnosa_medis
                 FROM master_diit ORDER BY diit ASC, id ASC`
            ),
        ]);

        return NextResponse.json({
            items: ordersRes.rows,
            ranapPatients: patientsRes.rows,
            diitOptions: diitsRes.rows,
        });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/order-diit error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data order diit", detail: err.message },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    const authError = authorizePerawat(request);
    if (authError) return authError;

    try {
        await ensureOrderDiitSchema();
        const b = await request.json();

        const pasien_ranap_id = b.pasien_ranap_id ? Number(b.pasien_ranap_id) : null;
        const no_admisi = (b.no_admisi || "").trim();
        const nama_pasien = (b.nama_pasien || "").trim();
        const waktu = (b.waktu || "").trim();
        const jenis_diit = (b.jenis_diit || "").trim();
        const bentuk_makanan = (b.bentuk_makanan || "").trim();

        if (!no_admisi || !nama_pasien || !waktu || !jenis_diit || !bentuk_makanan) {
            return NextResponse.json(
                {
                    error: "Pasien Rawat Inap, Waktu, Jenis Diit, dan Bentuk Makanan wajib diisi!",
                },
                { status: 400 }
            );
        }

        const result = await pool.query<OrderDiitItem>(
            `INSERT INTO order_diit (
                pasien_ranap_id, no_admisi, nama_pasien, dpjp, tanggal, waktu,
                diagnosa_primary, diagnosa_sekunder, jenis_diit, bentuk_makanan,
                frekuensi, volume, keterangan, created_at, updated_at
            ) VALUES (
                $1, $2, $3, $4, COALESCE($5::timestamp, NOW()), $6,
                $7, $8, $9, $10, $11, $12, $13, NOW(), NOW()
            )
            RETURNING id, pasien_ranap_id, no_admisi, nama_pasien, dpjp,
                      TO_CHAR(tanggal, 'DD-MM-YYYY HH24:MI:SS') AS tanggal,
                      waktu, diagnosa_primary, diagnosa_sekunder,
                      jenis_diit, bentuk_makanan, frekuensi, volume, keterangan`,
            [
                pasien_ranap_id,
                no_admisi,
                nama_pasien,
                (b.dpjp || "").trim(),
                b.tanggal_iso ? String(b.tanggal_iso) : null,
                waktu,
                (b.diagnosa_primary || "").trim(),
                (b.diagnosa_sekunder || "").trim(),
                jenis_diit,
                bentuk_makanan,
                (b.frekuensi || "").trim(),
                (b.volume || "").trim(),
                (b.keterangan || "").trim(),
            ]
        );

        return NextResponse.json(result.rows[0], { status: 201 });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("POST /api/keperawatan/order-diit error:", err);
        return NextResponse.json(
            { error: "Gagal menyimpan order diit", detail: err.message },
            { status: 500 }
        );
    }
}

export async function PUT(request: NextRequest) {
    const authError = authorizePerawat(request);
    if (authError) return authError;

    try {
        await ensureOrderDiitSchema();
        const b = await request.json();
        const id = Number(b.id);
        const waktu = (b.waktu || "").trim();
        const jenis_diit = (b.jenis_diit || "").trim();
        const bentuk_makanan = (b.bentuk_makanan || "").trim();

        if (!id || !waktu || !jenis_diit || !bentuk_makanan) {
            return NextResponse.json(
                { error: "ID, Waktu, Jenis Diit, dan Bentuk Makanan wajib diisi!" },
                { status: 400 }
            );
        }

        const result = await pool.query<OrderDiitItem>(
            `UPDATE order_diit
             SET waktu = $1,
                 diagnosa_primary = $2,
                 diagnosa_sekunder = $3,
                 jenis_diit = $4,
                 bentuk_makanan = $5,
                 frekuensi = $6,
                 volume = $7,
                 keterangan = $8,
                 updated_at = NOW()
             WHERE id = $9
             RETURNING id, pasien_ranap_id, no_admisi, nama_pasien, dpjp,
                       TO_CHAR(tanggal, 'DD-MM-YYYY HH24:MI:SS') AS tanggal,
                       waktu, diagnosa_primary, diagnosa_sekunder,
                       jenis_diit, bentuk_makanan, frekuensi, volume, keterangan`,
            [
                waktu,
                (b.diagnosa_primary || "").trim(),
                (b.diagnosa_sekunder || "").trim(),
                jenis_diit,
                bentuk_makanan,
                (b.frekuensi || "").trim(),
                (b.volume || "").trim(),
                (b.keterangan || "").trim(),
                id,
            ]
        );

        if (result.rows.length === 0) {
            return NextResponse.json({ error: "Order diit tidak ditemukan" }, { status: 404 });
        }

        return NextResponse.json(result.rows[0]);
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("PUT /api/keperawatan/order-diit error:", err);
        return NextResponse.json(
            { error: "Gagal memperbarui order diit", detail: err.message },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest) {
    const authError = authorizePerawat(request);
    if (authError) return authError;

    try {
        await ensureOrderDiitSchema();
        const { searchParams } = new URL(request.url);
        const id = Number(searchParams.get("id"));

        if (!id) {
            return NextResponse.json({ error: "Parameter id wajib diisi" }, { status: 400 });
        }

        await pool.query(`DELETE FROM order_diit WHERE id = $1`, [id]);
        return NextResponse.json({ message: "Order diit berhasil dihapus" });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("DELETE /api/keperawatan/order-diit error:", err);
        return NextResponse.json(
            { error: "Gagal menghapus order diit", detail: err.message },
            { status: 500 }
        );
    }
}
