import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan } from "@/lib/auth-role";

export type TarifMasterItem = {
    id: number;
    tarif_id: string;
    nama_tindakan: string;
    kelas: string;
    jasa_sarana: number;
    jasa_pelayanan: number;
    total: number;
};

export type TarifRuangItem = TarifMasterItem & {
    kode_ruang: string;
};

export type RoomOption = {
    id: number;
    kode_ruang: string;
    nama_ruang: string;
};

const MASTER_TARIF_SEED: Omit<TarifMasterItem, "id">[] = [
    // 10 item awal di IGD
    {
        tarif_id: "03900",
        nama_tindakan: "Pemeriksaan Dokter Spesialis (Umum)",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 100000,
        total: 100000,
    },
    {
        tarif_id: "03903",
        nama_tindakan: "Pemeriksaan Dokter Umum Poliklinik/IGD (umum)",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 40000,
        total: 40000,
    },
    {
        tarif_id: "03916",
        nama_tindakan: "GV sedang (Bpjs)",
        kelas: "3",
        jasa_sarana: 0,
        jasa_pelayanan: 50000,
        total: 50000,
    },
    {
        tarif_id: "03922",
        nama_tindakan: "GV kecil (umum)",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 30000,
        total: 30000,
    },
    {
        tarif_id: "03923",
        nama_tindakan: "GV sedang (Umum)",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 50000,
        total: 50000,
    },
    {
        tarif_id: "03924",
        nama_tindakan: "GV besar (Umum)",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 75000,
        total: 75000,
    },
    {
        tarif_id: "03925",
        nama_tindakan: "Aff hecting 1-5 (Umum)",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 25000,
        total: 25000,
    },
    {
        tarif_id: "03926",
        nama_tindakan: "Aff hecting 6-10 (Umum)",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 30000,
        total: 30000,
    },
    {
        tarif_id: "03927",
        nama_tindakan: "Aff hecting 11 dst (Umum)",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 35000,
        total: 35000,
    },
    {
        tarif_id: "03928",
        nama_tindakan: "Debridement (Umum)",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 30000,
        total: 30000,
    },
    // 10 item tersedia di modal Pilih Tarif Layanan
    {
        tarif_id: "04908",
        nama_tindakan: "Paket Imun Booster",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 195000,
        total: 195000,
    },
    {
        tarif_id: "04906",
        nama_tindakan: "Kalium",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 65000,
        total: 65000,
    },
    {
        tarif_id: "04905",
        nama_tindakan: "Chlorida",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 65000,
        total: 65000,
    },
    {
        tarif_id: "04904",
        nama_tindakan: "Insisi dan Drainage abses (Umum)",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 80000,
        total: 80000,
    },
    {
        tarif_id: "04903",
        nama_tindakan: "Cervical AP/Lat",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 300000,
        total: 300000,
    },
    {
        tarif_id: "04900",
        nama_tindakan: "Injeksi Intra Articular (BPJS)",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 125000,
        total: 125000,
    },
    {
        tarif_id: "04899",
        nama_tindakan: "Paket Khitan",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 750000,
        total: 750000,
    },
    {
        tarif_id: "04898",
        nama_tindakan: "Paket Khitan dengan Penyulit",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 850000,
        total: 850000,
    },
    {
        tarif_id: "04895",
        nama_tindakan: "CT SCAN",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 800000,
        total: 800000,
    },
    {
        tarif_id: "04894",
        nama_tindakan: "Injeksi Intra Articular",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 250000,
        total: 250000,
    },
    // Item tambahan untuk Rawat Inap & modal Pilih Tarif Layanan
    {
        tarif_id: "04067",
        nama_tindakan: "Pemeriksaaan Dokter Umum Poliklinik/IGD (Bpjs)",
        kelas: "3",
        jasa_sarana: 0,
        jasa_pelayanan: 20000,
        total: 20000,
    },
    {
        tarif_id: "04850",
        nama_tindakan: "Tranfusi Darah",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 505000,
        total: 505000,
    },
    {
        tarif_id: "04846",
        nama_tindakan: "Pemberian O2",
        kelas: "3",
        jasa_sarana: 0,
        jasa_pelayanan: 20000,
        total: 20000,
    },
    {
        tarif_id: "04048",
        nama_tindakan: "Administrasi dan Pendaftaran Rawat Inap (Bpjs)",
        kelas: "3",
        jasa_sarana: 50000,
        jasa_pelayanan: 0,
        total: 50000,
    },
    {
        tarif_id: "04845",
        nama_tindakan: "Pemberian O2",
        kelas: "3",
        jasa_sarana: 0,
        jasa_pelayanan: 20000,
        total: 20000,
    },
    {
        tarif_id: "03958",
        nama_tindakan: "BHP kecil (Umum)",
        kelas: "0",
        jasa_sarana: 15000,
        jasa_pelayanan: 0,
        total: 15000,
    },
    {
        tarif_id: "04016",
        nama_tindakan: "Administrasi dan Pendaftaran Rawat Inap (Umum)",
        kelas: "3",
        jasa_sarana: 50000,
        jasa_pelayanan: 0,
        total: 50000,
    },
    {
        tarif_id: "04182",
        nama_tindakan: "Visite dokter umum (umum)",
        kelas: "3",
        jasa_sarana: 0,
        jasa_pelayanan: 25000,
        total: 25000,
    },
    {
        tarif_id: "04902",
        nama_tindakan: "RJP",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 50000,
        total: 50000,
    },
    {
        tarif_id: "04897",
        nama_tindakan: "tampon",
        kelas: "0",
        jasa_sarana: 0,
        jasa_pelayanan: 30000,
        total: 30000,
    },
];

const INITIAL_IGD_TARIF_IDS = [
    "03900",
    "03903",
    "03916",
    "03922",
    "03923",
    "03924",
    "03925",
    "03926",
    "03927",
    "03928",
];

const INITIAL_DAHLIA_TARIF_IDS = [
    "03927",
    "03926",
    "04067",
    "04850",
    "04846",
    "04048",
    "04845",
    "03958",
    "04016",
    "04182",
];

let tarifSchemaPromise: Promise<void> | null = null;

function ensureTarifTablesAndSeed(): Promise<void> {
    if (!tarifSchemaPromise) {
        tarifSchemaPromise = runEnsureTarifTablesAndSeed().catch((err) => {
            tarifSchemaPromise = null;
            throw err;
        });
    }
    return tarifSchemaPromise;
}

async function runEnsureTarifTablesAndSeed() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS master_tarif_layanan (
            id SERIAL PRIMARY KEY,
            tarif_id VARCHAR(20) UNIQUE NOT NULL,
            nama_tindakan VARCHAR(255) NOT NULL,
            kelas VARCHAR(20) DEFAULT '0',
            jasa_sarana INTEGER DEFAULT 0,
            jasa_pelayanan INTEGER DEFAULT 0,
            total INTEGER DEFAULT 0
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS tarif_ruang_layanan (
            id SERIAL PRIMARY KEY,
            kode_ruang VARCHAR(50) NOT NULL,
            tarif_id VARCHAR(20) NOT NULL,
            created_at TIMESTAMP DEFAULT NOW(),
            UNIQUE (kode_ruang, tarif_id)
        )
    `);

    const ranapSeedCheck = await pool.query<{ id: number }>(
        `SELECT id FROM master_tarif_layanan WHERE tarif_id = '04182' LIMIT 1`
    );

    if (ranapSeedCheck.rows.length === 0) {
        for (const t of MASTER_TARIF_SEED) {
            await pool.query(
                `INSERT INTO master_tarif_layanan (
                    tarif_id, nama_tindakan, kelas, jasa_sarana, jasa_pelayanan, total
                ) VALUES ($1, $2, $3, $4, $5, $6)
                ON CONFLICT (tarif_id) DO NOTHING`,
                [t.tarif_id, t.nama_tindakan, t.kelas, t.jasa_sarana, t.jasa_pelayanan, t.total]
            );
        }

        for (const tarifId of INITIAL_DAHLIA_TARIF_IDS) {
            await pool.query(
                `INSERT INTO tarif_ruang_layanan (kode_ruang, tarif_id)
                 VALUES ('104', $1)
                 ON CONFLICT (kode_ruang, tarif_id) DO NOTHING`,
                [tarifId]
            );
        }
    }

    const ruangCountRes = await pool.query<{ total: string }>(
        `SELECT COUNT(*)::text AS total FROM tarif_ruang_layanan WHERE kode_ruang = '114'`
    );

    if (Number(ruangCountRes.rows[0]?.total || 0) === 0) {
        for (const tarifId of INITIAL_IGD_TARIF_IDS) {
            await pool.query(
                `INSERT INTO tarif_ruang_layanan (kode_ruang, tarif_id)
                 VALUES ('114', $1)
                 ON CONFLICT (kode_ruang, tarif_id) DO NOTHING`,
                [tarifId]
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
        await ensureTarifTablesAndSeed();

        const { searchParams } = new URL(request.url);
        const scope = searchParams.get("scope") === "ranap" ? "ranap" : "rajal";

        const roomQuery =
            scope === "ranap"
                ? `SELECT id, kode_ruang, nama_ruang FROM ruang_layanan
                   WHERE instalasi_bidang = 'Instalasi Rawat Inap'
                     AND kode_jenis_pelayanan = 'Rawat Inap'
                   ORDER BY CASE WHEN kode_ruang = '104' THEN 0 ELSE 1 END, id ASC`
                : `SELECT id, kode_ruang, nama_ruang FROM ruang_layanan
                   WHERE kode_jenis_pelayanan = 'Rawat Jalan'
                   ORDER BY CASE WHEN kode_ruang = '114' THEN 0 ELSE 1 END, id ASC`;

        const roomsRes = await pool.query<RoomOption>(roomQuery);
        const rooms = roomsRes.rows;

        const requestedRoom = (searchParams.get("kode_ruang") || "").trim();
        const activeKodeRuang =
            requestedRoom && rooms.some((r) => r.kode_ruang === requestedRoom)
                ? requestedRoom
                : rooms[0]?.kode_ruang || "114";

        const [assignedRes, availableRes] = await Promise.all([
            pool.query<TarifRuangItem>(
                `SELECT tr.id, tr.kode_ruang, m.tarif_id, m.nama_tindakan, m.kelas,
                        m.jasa_sarana, m.jasa_pelayanan, m.total
                 FROM tarif_ruang_layanan tr
                 JOIN master_tarif_layanan m ON m.tarif_id = tr.tarif_id
                 WHERE tr.kode_ruang = $1
                 ORDER BY m.tarif_id ASC`,
                [activeKodeRuang]
            ),
            pool.query<TarifMasterItem>(
                `SELECT m.id, m.tarif_id, m.nama_tindakan, m.kelas,
                        m.jasa_sarana, m.jasa_pelayanan, m.total
                 FROM master_tarif_layanan m
                 WHERE NOT EXISTS (
                     SELECT 1 FROM tarif_ruang_layanan tr
                     WHERE tr.kode_ruang = $1 AND tr.tarif_id = m.tarif_id
                 )
                 ORDER BY m.tarif_id DESC`,
                [activeKodeRuang]
            ),
        ]);

        return NextResponse.json({
            rooms,
            activeKodeRuang,
            items: assignedRes.rows,
            availableTarifs: availableRes.rows,
        });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/tarif-ruangan error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data tarif ruangan", detail: err.message },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    const authError = authorizePerawat(request);
    if (authError) return authError;

    try {
        await ensureTarifTablesAndSeed();
        const b = await request.json();
        const kode_ruang = (b.kode_ruang || "").trim();
        const tarif_ids: string[] = Array.isArray(b.tarif_ids) ? b.tarif_ids : [];

        if (!kode_ruang || tarif_ids.length === 0) {
            return NextResponse.json(
                { error: "Ruangan dan minimal 1 tarif layanan wajib dipilih!" },
                { status: 400 }
            );
        }

        for (const tarifId of tarif_ids) {
            await pool.query(
                `INSERT INTO tarif_ruang_layanan (kode_ruang, tarif_id)
                 VALUES ($1, $2)
                 ON CONFLICT (kode_ruang, tarif_id) DO NOTHING`,
                [kode_ruang, String(tarifId).trim()]
            );
        }

        return NextResponse.json(
            { message: `${tarif_ids.length} tarif layanan berhasil ditambahkan.` },
            { status: 201 }
        );
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("POST /api/keperawatan/tarif-ruangan error:", err);
        return NextResponse.json(
            { error: "Gagal menyimpan tarif layanan ruangan", detail: err.message },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest) {
    const authError = authorizePerawat(request);
    if (authError) return authError;

    try {
        await ensureTarifTablesAndSeed();
        const { searchParams } = new URL(request.url);
        const id = Number(searchParams.get("id"));

        if (!id) {
            return NextResponse.json({ error: "Parameter id wajib diisi" }, { status: 400 });
        }

        await pool.query(`DELETE FROM tarif_ruang_layanan WHERE id = $1`, [id]);
        return NextResponse.json({ message: "Tarif ruangan berhasil dihapus" });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("DELETE /api/keperawatan/tarif-ruangan error:", err);
        return NextResponse.json(
            { error: "Gagal menghapus tarif ruangan", detail: err.message },
            { status: 500 }
        );
    }
}
