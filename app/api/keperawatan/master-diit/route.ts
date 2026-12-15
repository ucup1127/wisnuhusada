import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan } from "@/lib/auth-role";

export type MasterDiitItem = {
    id: number;
    diit: string;
    keterangan: string;
    diagnosa_medis: string;
    created_at?: string;
    updated_at?: string;
};

const INITIAL_DIIT_SEED: Omit<MasterDiitItem, "id" | "created_at" | "updated_at">[] = [
    { diit: "cair", keterangan: "3x1500 kkl", diagnosa_medis: "stroke" },
    { diit: "RG/DM", keterangan: "RENDAH GARAM & DIABETES", diagnosa_medis: "HT, DM" },
    { diit: "P", keterangan: "PUASA", diagnosa_medis: "PRO OP" },
    { diit: "Rpur", keterangan: "Rendah Purin", diagnosa_medis: "Asam urat" },
    { diit: "TETP", keterangan: "Tinggi Energi Protein", diagnosa_medis: "Covid19 tanpa Komorbid" },
    { diit: "RG", keterangan: "Rendah Garam", diagnosa_medis: "Hipertensi, Gagal Jantung" },
    { diit: "RL", keterangan: "Rendah Lemak", diagnosa_medis: "Cholesistitis, Cholelithiasis Dislipid" },
    { diit: "TETP", keterangan: "Tinggi Energi Protein", diagnosa_medis: "Post operasi, partus, anemia, kanker" },
    { diit: "DM", keterangan: "Diabetes Melitus", diagnosa_medis: "Diabetes Melitus" },
    { diit: "RS", keterangan: "Rendah Serat", diagnosa_medis: "Diare, Disentri, GERD" },
    { diit: "TKTP", keterangan: "Tinggi Kalori Tinggi Protein", diagnosa_medis: "KEP, TBC, Luka Bakar" },
    { diit: "RP", keterangan: "Rendah Protein", diagnosa_medis: "CKD / Gagal Ginjal Kronik" },
    { diit: "DJ", keterangan: "Diet Jantung", diagnosa_medis: "Penyakit Jantung Koroner, CHF" },
    { diit: "DH", keterangan: "Diet Hati", diagnosa_medis: "Hepatitis, Sirosis Hepatis" },
    { diit: "DL", keterangan: "Diet Lambung", diagnosa_medis: "Gastritis, Tukak Peptik, Dyspepsia" },
    { diit: "NB", keterangan: "Nasi Biasa", diagnosa_medis: "Tanpa pantangan diet khusus" },
    { diit: "NL", keterangan: "Nasi Lunak / Tim", diagnosa_medis: "Gangguan mengunyah, Lansia" },
    { diit: "B", keterangan: "Bubur Saring / Halus", diagnosa_medis: "Post op saluran cerna, Disfagia" },
    { diit: "KV", keterangan: "Kardiovaskular", diagnosa_medis: "Hipertensi, Dislipidemia" },
];

let masterDiitSchemaPromise: Promise<void> | null = null;

function ensureDiitTableAndSeed(): Promise<void> {
    if (!masterDiitSchemaPromise) {
        masterDiitSchemaPromise = runEnsureDiitTableAndSeed().catch((err) => {
            masterDiitSchemaPromise = null;
            throw err;
        });
    }
    return masterDiitSchemaPromise;
}

async function runEnsureDiitTableAndSeed() {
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

    const countRes = await pool.query<{ total: string }>(
        `SELECT COUNT(*)::text AS total FROM master_diit`
    );

    if (Number(countRes.rows[0]?.total || 0) === 0) {
        for (const row of INITIAL_DIIT_SEED) {
            await pool.query(
                `INSERT INTO master_diit (diit, keterangan, diagnosa_medis)
                 VALUES ($1, $2, $3)`,
                [row.diit, row.keterangan, row.diagnosa_medis]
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
        await ensureDiitTableAndSeed();
        const result = await pool.query<MasterDiitItem>(
            `SELECT id, diit, keterangan, diagnosa_medis,
                    TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
                    TO_CHAR(updated_at, 'YYYY-MM-DD HH24:MI') AS updated_at
             FROM master_diit
             ORDER BY id ASC`
        );
        return NextResponse.json(result.rows);
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/master-diit error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data master diit", detail: err.message },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    const authError = authorizePerawat(request);
    if (authError) return authError;

    try {
        await ensureDiitTableAndSeed();
        const b = await request.json();
        const diit = (b.diit || "").trim();
        const keterangan = (b.keterangan || "").trim();
        const diagnosa_medis = (b.diagnosa_medis || "").trim();

        if (!diit) {
            return NextResponse.json({ error: "Kode Diit wajib diisi!" }, { status: 400 });
        }

        const result = await pool.query<MasterDiitItem>(
            `INSERT INTO master_diit (diit, keterangan, diagnosa_medis, created_at, updated_at)
             VALUES ($1, $2, $3, NOW(), NOW())
             RETURNING id, diit, keterangan, diagnosa_medis,
                       TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
                       TO_CHAR(updated_at, 'YYYY-MM-DD HH24:MI') AS updated_at`,
            [diit, keterangan, diagnosa_medis]
        );

        return NextResponse.json(result.rows[0], { status: 201 });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("POST /api/keperawatan/master-diit error:", err);
        return NextResponse.json(
            { error: "Gagal menyimpan data diit", detail: err.message },
            { status: 500 }
        );
    }
}

export async function PUT(request: NextRequest) {
    const authError = authorizePerawat(request);
    if (authError) return authError;

    try {
        await ensureDiitTableAndSeed();
        const b = await request.json();
        const id = Number(b.id);
        const diit = (b.diit || "").trim();
        const keterangan = (b.keterangan || "").trim();
        const diagnosa_medis = (b.diagnosa_medis || "").trim();

        if (!id || !diit) {
            return NextResponse.json(
                { error: "ID dan Kode Diit wajib diisi!" },
                { status: 400 }
            );
        }

        const result = await pool.query<MasterDiitItem>(
            `UPDATE master_diit
             SET diit = $1, keterangan = $2, diagnosa_medis = $3, updated_at = NOW()
             WHERE id = $4
             RETURNING id, diit, keterangan, diagnosa_medis,
                       TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
                       TO_CHAR(updated_at, 'YYYY-MM-DD HH24:MI') AS updated_at`,
            [diit, keterangan, diagnosa_medis, id]
        );

        if (result.rows.length === 0) {
            return NextResponse.json({ error: "Data diit tidak ditemukan" }, { status: 404 });
        }

        return NextResponse.json(result.rows[0]);
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("PUT /api/keperawatan/master-diit error:", err);
        return NextResponse.json(
            { error: "Gagal memperbarui data diit", detail: err.message },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest) {
    const authError = authorizePerawat(request);
    if (authError) return authError;

    try {
        await ensureDiitTableAndSeed();
        const { searchParams } = new URL(request.url);
        const id = Number(searchParams.get("id"));

        if (!id) {
            return NextResponse.json({ error: "Parameter id wajib diisi" }, { status: 400 });
        }

        await pool.query(`DELETE FROM master_diit WHERE id = $1`, [id]);
        return NextResponse.json({ message: "Data diit berhasil dihapus" });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("DELETE /api/keperawatan/master-diit error:", err);
        return NextResponse.json(
            { error: "Gagal menghapus data diit", detail: err.message },
            { status: 500 }
        );
    }
}
