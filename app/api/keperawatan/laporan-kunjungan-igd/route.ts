import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan } from "@/lib/auth-role";

export type KunjunganIgdItem = {
    id: number;
    nomor_rm: string;
    no_admisi: string;
    tgl_masuk: string;
    nama_pasien: string;
    ruang: string;
    payor: string;
    dokter: string;
};

const INITIAL_KUNJUNGAN_IGD: Omit<KunjunganIgdItem, "id">[] = [
    {
        nomor_rm: "058103",
        no_admisi: "2612000100",
        tgl_masuk: "2026-12-13 08:02:29",
        nama_pasien: "NY.TITA NOVITA WATI",
        ruang: "IGD",
        payor: "UMUM",
        dokter: "dr. PURWANTO",
    },
    {
        nomor_rm: "060431",
        no_admisi: "2612000101",
        tgl_masuk: "2026-12-13 08:52:41",
        nama_pasien: "NY.LAILATUL KHOTIMAH",
        ruang: "IGD",
        payor: "UMUM",
        dokter: "dr. PURWANTO",
    },
    {
        nomor_rm: "056931",
        no_admisi: "2612000102",
        tgl_masuk: "2026-12-13 09:22:33",
        nama_pasien: "NY.KIRSEM",
        ruang: "IGD",
        payor: "UMUM",
        dokter: "dr. PURWANTO",
    },
    {
        nomor_rm: "060432",
        no_admisi: "2612000103",
        tgl_masuk: "2026-12-13 10:32:04",
        nama_pasien: "TN.SUWARNO",
        ruang: "IGD",
        payor: "UMUM",
        dokter: "dr. PURWANTO",
    },
    {
        nomor_rm: "060433",
        no_admisi: "2612000104",
        tgl_masuk: "2026-12-13 12:46:38",
        nama_pasien: "AN.PUTRA ADITYA AL FAROBI",
        ruang: "IGD",
        payor: "UMUM",
        dokter: "dr. PURWANTO",
    },
    {
        nomor_rm: "058925",
        no_admisi: "2612000105",
        tgl_masuk: "2026-12-13 13:54:50",
        nama_pasien: "NY. MISWATI",
        ruang: "IGD",
        payor: "UMUM",
        dokter: "dr. PURWANTO",
    },
    {
        nomor_rm: "060434",
        no_admisi: "2612000106",
        tgl_masuk: "2026-12-13 17:05:03",
        nama_pasien: "NN. MEISITA ADITYASTUTI",
        ruang: "IGD",
        payor: "UMUM",
        dokter: "dr. Puspita Arum",
    },
    {
        nomor_rm: "060435",
        no_admisi: "2612000107",
        tgl_masuk: "2026-12-13 17:37:39",
        nama_pasien: "NY. ZAKIYAH FATMILUDYA",
        ruang: "IGD",
        payor: "UMUM",
        dokter: "dr. Puspita Arum",
    },
    {
        nomor_rm: "056817",
        no_admisi: "2612000108",
        tgl_masuk: "2026-12-13 18:57:07",
        nama_pasien: "NY.NARYATI",
        ruang: "IGD",
        payor: "UMUM",
        dokter: "dr. Puspita Arum",
    },
    {
        nomor_rm: "059251",
        no_admisi: "2612000109",
        tgl_masuk: "2026-12-13 20:43:33",
        nama_pasien: "SDRA. PENDI KURNIAWAN",
        ruang: "IGD",
        payor: "UMUM",
        dokter: "dr. Puspita Arum",
    },
    {
        nomor_rm: "060436",
        no_admisi: "2612000110",
        tgl_masuk: "2026-12-13 21:15:12",
        nama_pasien: "TN. HENDRA WIJAYA",
        ruang: "IGD",
        payor: "UMUM",
        dokter: "dr. Puspita Arum",
    },
];

async function ensureTableAndSeed() {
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

    const countRes = await pool.query<{ total: string }>(
        `SELECT COUNT(*)::text AS total FROM kunjungan_igd`
    );

    if (Number(countRes.rows[0]?.total || 0) === 0) {
        for (const row of INITIAL_KUNJUNGAN_IGD) {
            await pool.query(
                `INSERT INTO kunjungan_igd (
                    nomor_rm, no_admisi, tgl_masuk, nama_pasien, ruang, payor, dokter
                ) VALUES ($1, $2, $3::timestamp, $4, $5, $6, $7)`,
                [
                    row.nomor_rm,
                    row.no_admisi,
                    row.tgl_masuk,
                    row.nama_pasien,
                    row.ruang,
                    row.payor,
                    row.dokter,
                ]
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
        await ensureTableAndSeed();

        const { searchParams } = new URL(request.url);
        const startDate = (searchParams.get("startDate") || "").trim();
        const endDate = (searchParams.get("endDate") || "").trim();
        const dokter = (searchParams.get("dokter") || "").trim();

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
        if (dokter) {
            params.push(dokter);
            conditions.push(`LOWER(dokter) = LOWER($${params.length})`);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

        const [rowsRes, dokterRes] = await Promise.all([
            pool.query<KunjunganIgdItem>(
                `SELECT id, nomor_rm, no_admisi,
                        TO_CHAR(tgl_masuk, 'YYYY-MM-DD HH24:MI:SS') AS tgl_masuk,
                        nama_pasien, ruang, payor, dokter
                 FROM kunjungan_igd
                 ${whereClause}
                 ORDER BY tgl_masuk ASC, id ASC`,
                params
            ),
            pool.query<{ nama_dokter: string }>(
                `SELECT DISTINCT nama_dokter FROM (
                    SELECT nm_dokter AS nama_dokter FROM dokter
                    UNION
                    SELECT dokter AS nama_dokter FROM kunjungan_igd
                 ) d
                 WHERE COALESCE(TRIM(nama_dokter), '') <> ''
                 ORDER BY nama_dokter ASC`
            ),
        ]);

        return NextResponse.json({
            items: rowsRes.rows,
            dokterOptions: dokterRes.rows.map((d) => d.nama_dokter),
        });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/laporan-kunjungan-igd error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data laporan kunjungan IGD", detail: err.message },
            { status: 500 }
        );
    }
}
