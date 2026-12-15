import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan } from "@/lib/auth-role";

export type ObatBhpItem = {
    id: number;
    unit_scope: "rajal" | "igd" | "ranap";
    kode_ruang: string;
    nama_ruang?: string;
    item_code: string;
    nama_barang: string;
    satuan: string;
    stok: number;
    keterangan: string;
    created_at?: string;
    updated_at?: string;
};

export type MasterObatBhpItem = {
    id: number;
    item_code: string;
    nama_barang: string;
    satuan: string;
};

export type RoomOption = {
    id: number;
    kode_ruang: string;
    nama_ruang: string;
};

const MASTER_OBAT_BHP_SEED: { item_code: string; nama_barang: string; satuan: string }[] = [
    { item_code: "B0000000332", nama_barang: "benang CATGUT chromic 3/0", satuan: "PCS" },
    { item_code: "B0000000139", nama_barang: "Handscoon On Steril", satuan: "PCS" },
    { item_code: "B0000000163", nama_barang: "Kassa gulung 10 cm", satuan: "PCS" },
    { item_code: "B0000000164", nama_barang: "Kassa gulung 5cm", satuan: "PCS" },
    { item_code: "B0000000156", nama_barang: "Jarum sayap 23", satuan: "PCS" },
    { item_code: "B0000000344", nama_barang: "Hypafix", satuan: "PCS" },
    { item_code: "B0000000333", nama_barang: "benang", satuan: "PCS" },
    { item_code: "B0000000401", nama_barang: "Infus RL 500 ml", satuan: "SOFTBAG" },
    { item_code: "B0000000402", nama_barang: "Infus NaCl 0.9% 500 ml", satuan: "SOFTBAG" },
    { item_code: "B0000000403", nama_barang: "Spuit 3 cc", satuan: "PCS" },
    { item_code: "B0000000404", nama_barang: "Spuit 5 cc", satuan: "PCS" },
    { item_code: "B0000000405", nama_barang: "IV Catheter No. 20G", satuan: "PCS" },
    { item_code: "B0000000406", nama_barang: "IV Catheter No. 22G", satuan: "PCS" },
    { item_code: "B0000000407", nama_barang: "Alkohol Swab", satuan: "PCS" },
    { item_code: "B0000000408", nama_barang: "Nasal Canul Dewasa", satuan: "PCS" },
    { item_code: "O0000000101", nama_barang: "Ranitidine Injeksi 50mg/2ml", satuan: "AMPUL" },
    { item_code: "O0000000102", nama_barang: "Ketorolac Injeksi 30mg/ml", satuan: "AMPUL" },
    { item_code: "O0000000103", nama_barang: "Paracetamol 500mg", satuan: "TABLET" },
];

const INITIAL_OBAT_BHP: { item_code: string; nama_barang: string; satuan: string; stok: number }[] = [
    { item_code: "B0000000332", nama_barang: "benang CATGUT chromic 3/0", satuan: "PCS", stok: 25 },
    { item_code: "B0000000139", nama_barang: "Handscoon On Steril", satuan: "PCS", stok: 100 },
    { item_code: "B0000000163", nama_barang: "Kassa gulung 10 cm", satuan: "PCS", stok: 40 },
    { item_code: "B0000000164", nama_barang: "Kassa gulung 5cm", satuan: "PCS", stok: 50 },
    { item_code: "B0000000156", nama_barang: "Jarum sayap 23", satuan: "PCS", stok: 60 },
    { item_code: "B0000000344", nama_barang: "Hypafix", satuan: "PCS", stok: 30 },
    { item_code: "B0000000333", nama_barang: "benang", satuan: "PCS", stok: 20 },
];

let obatBhpSchemaPromise: Promise<void> | null = null;

function ensureTableAndSeed(): Promise<void> {
    if (!obatBhpSchemaPromise) {
        obatBhpSchemaPromise = runEnsureTableAndSeed().catch((err) => {
            obatBhpSchemaPromise = null;
            throw err;
        });
    }
    return obatBhpSchemaPromise;
}

async function runEnsureTableAndSeed() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS master_obat_bhp (
            id SERIAL PRIMARY KEY,
            item_code VARCHAR(50) UNIQUE NOT NULL,
            nama_barang VARCHAR(255) NOT NULL,
            satuan VARCHAR(50) DEFAULT 'PCS',
            created_at TIMESTAMP DEFAULT NOW()
        )
    `);

    const masterCountRes = await pool.query<{ total: string }>(
        `SELECT COUNT(*)::text AS total FROM master_obat_bhp`
    );
    if (Number(masterCountRes.rows[0]?.total || 0) === 0) {
        for (const m of MASTER_OBAT_BHP_SEED) {
            await pool.query(
                `INSERT INTO master_obat_bhp (item_code, nama_barang, satuan)
                 VALUES ($1, $2, $3)
                 ON CONFLICT (item_code) DO NOTHING`,
                [m.item_code, m.nama_barang, m.satuan]
            );
        }
    }

    await pool.query(`
        CREATE TABLE IF NOT EXISTS obat_bhp_ruangan (
            id SERIAL PRIMARY KEY,
            unit_scope VARCHAR(20) NOT NULL DEFAULT 'rajal',
            kode_ruang VARCHAR(50) DEFAULT '',
            item_code VARCHAR(50) NOT NULL,
            nama_barang VARCHAR(255) NOT NULL,
            satuan VARCHAR(50) DEFAULT 'PCS',
            stok INTEGER DEFAULT 0,
            keterangan TEXT DEFAULT '',
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
        )
    `);

    const countRes = await pool.query<{ total: string }>(
        `SELECT COUNT(*)::text AS total FROM obat_bhp_ruangan`
    );

    if (Number(countRes.rows[0]?.total || 0) === 0) {
        for (const item of INITIAL_OBAT_BHP) {
            await pool.query(
                `INSERT INTO obat_bhp_ruangan (
                    unit_scope, kode_ruang, item_code, nama_barang, satuan, stok, keterangan
                ) VALUES ('rajal', '', $1, $2, $3, $4, '')`,
                [item.item_code, item.nama_barang, item.satuan, item.stok]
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

function normalizeScope(raw: string | null): "rajal" | "igd" | "ranap" {
    if (raw === "igd" || raw === "ranap") return raw;
    return "rajal";
}

export async function GET(request: NextRequest) {
    const authError = authorizePerawat(request);
    if (authError) return authError;

    try {
        await ensureTableAndSeed();
        const { searchParams } = new URL(request.url);
        const scope = normalizeScope(searchParams.get("scope"));
        const requestedRoom = (searchParams.get("kode_ruang") || "").trim();

        let roomQuery = `SELECT id, kode_ruang, nama_ruang FROM ruang_layanan
                         WHERE instalasi_bidang = 'Instalasi Rawat Jalan'
                           AND kode_jenis_pelayanan = 'Rawat Jalan'
                           AND LOWER(nama_ruang) LIKE '%poli%'
                         ORDER BY id ASC`;
        if (scope === "igd") {
            roomQuery = `SELECT id, kode_ruang, nama_ruang FROM ruang_layanan
                         WHERE instalasi_bidang = 'Instalasi Gawat Darurat'
                           AND LOWER(nama_ruang) NOT LIKE '%farmasi%'
                         ORDER BY id ASC`;
        } else if (scope === "ranap") {
            roomQuery = `SELECT id, kode_ruang, nama_ruang FROM ruang_layanan
                         WHERE instalasi_bidang = 'Instalasi Rawat Inap'
                           AND kode_jenis_pelayanan = 'Rawat Inap'
                         ORDER BY CASE WHEN kode_ruang = '104' THEN 0 ELSE 1 END, id ASC`;
        }

        const roomsRes = await pool.query<RoomOption>(roomQuery);
        const rooms = roomsRes.rows;
        const activeKodeRuang =
            requestedRoom && rooms.some((r) => r.kode_ruang === requestedRoom)
                ? requestedRoom
                : scope === "ranap"
                  ? rooms[0]?.kode_ruang || "104"
                  : "";

        const itemsParams: string[] = [scope];
        let roomFilterSql = "";
        if (activeKodeRuang) {
            itemsParams.push(activeKodeRuang);
            roomFilterSql = `AND o.kode_ruang = $2`;
        }

        const [itemsRes, satuanRes, masterRes] = await Promise.all([
            pool.query<ObatBhpItem>(
                `SELECT o.id, o.unit_scope, o.kode_ruang,
                        COALESCE(r.nama_ruang, '') AS nama_ruang,
                        o.item_code, o.nama_barang, o.satuan, o.stok, o.keterangan,
                        TO_CHAR(o.created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
                        TO_CHAR(o.updated_at, 'YYYY-MM-DD HH24:MI') AS updated_at
                 FROM obat_bhp_ruangan o
                 LEFT JOIN ruang_layanan r ON r.kode_ruang = o.kode_ruang
                 WHERE o.unit_scope = $1 ${roomFilterSql}
                 ORDER BY o.id ASC`,
                itemsParams
            ),
            pool.query<{ nama_satuan: string }>(
                `SELECT nama_satuan FROM satuan ORDER BY nama_satuan ASC`
            ),
            pool.query<MasterObatBhpItem>(
                `SELECT id, item_code, nama_barang, satuan
                 FROM master_obat_bhp
                 ORDER BY nama_barang ASC`
            ),
        ]);

        return NextResponse.json({
            items: itemsRes.rows,
            rooms,
            activeKodeRuang,
            satuanOptions: satuanRes.rows.map((s) => s.nama_satuan),
            masterItems: masterRes.rows,
        });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/obat-bhp error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data Obat/BHP ruangan", detail: err.message },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    const authError = authorizePerawat(request);
    if (authError) return authError;

    try {
        await ensureTableAndSeed();
        const b = await request.json();
        const scope = normalizeScope(b.unit_scope || null);
        const item_code = (b.item_code || "").trim();
        const nama_barang = (b.nama_barang || "").trim();

        if (!item_code || !nama_barang) {
            return NextResponse.json(
                { error: "Item Code dan Nama Barang wajib diisi!" },
                { status: 400 }
            );
        }

        const satuan = (b.satuan || "PCS").trim();

        // Sinkronkan ke master_obat_bhp jika item baru dimasukkan manual
        await pool.query(
            `INSERT INTO master_obat_bhp (item_code, nama_barang, satuan)
             VALUES ($1, $2, $3)
             ON CONFLICT (item_code) DO NOTHING`,
            [item_code, nama_barang, satuan]
        );

        const result = await pool.query<ObatBhpItem>(
            `INSERT INTO obat_bhp_ruangan (
                unit_scope, kode_ruang, item_code, nama_barang, satuan, stok, keterangan, created_at, updated_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
            RETURNING id, unit_scope, kode_ruang, item_code, nama_barang, satuan, stok, keterangan`,
            [
                scope,
                (b.kode_ruang || "").trim(),
                item_code,
                nama_barang,
                satuan,
                Number(b.stok) || 0,
                (b.keterangan || "").trim(),
            ]
        );

        return NextResponse.json(result.rows[0], { status: 201 });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("POST /api/keperawatan/obat-bhp error:", err);
        return NextResponse.json(
            { error: "Gagal menyimpan item Obat/BHP", detail: err.message },
            { status: 500 }
        );
    }
}

export async function PUT(request: NextRequest) {
    const authError = authorizePerawat(request);
    if (authError) return authError;

    try {
        await ensureTableAndSeed();
        const b = await request.json();
        const id = Number(b.id);
        const item_code = (b.item_code || "").trim();
        const nama_barang = (b.nama_barang || "").trim();

        if (!id || !item_code || !nama_barang) {
            return NextResponse.json(
                { error: "ID, Item Code, dan Nama Barang wajib diisi!" },
                { status: 400 }
            );
        }

        const result = await pool.query<ObatBhpItem>(
            `UPDATE obat_bhp_ruangan SET
                kode_ruang = $1,
                item_code = $2,
                nama_barang = $3,
                satuan = $4,
                stok = $5,
                keterangan = $6,
                updated_at = NOW()
             WHERE id = $7
             RETURNING id, unit_scope, kode_ruang, item_code, nama_barang, satuan, stok, keterangan`,
            [
                (b.kode_ruang || "").trim(),
                item_code,
                nama_barang,
                (b.satuan || "PCS").trim(),
                Number(b.stok) || 0,
                (b.keterangan || "").trim(),
                id,
            ]
        );

        if (result.rows.length === 0) {
            return NextResponse.json({ error: "Data item tidak ditemukan" }, { status: 404 });
        }

        return NextResponse.json(result.rows[0]);
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("PUT /api/keperawatan/obat-bhp error:", err);
        return NextResponse.json(
            { error: "Gagal memperbarui item Obat/BHP", detail: err.message },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest) {
    const authError = authorizePerawat(request);
    if (authError) return authError;

    try {
        await ensureTableAndSeed();
        const { searchParams } = new URL(request.url);
        const id = Number(searchParams.get("id"));

        if (!id) {
            return NextResponse.json({ error: "Parameter id wajib diisi" }, { status: 400 });
        }

        await pool.query(`DELETE FROM obat_bhp_ruangan WHERE id = $1`, [id]);
        return NextResponse.json({ message: "Item Obat/BHP berhasil dihapus" });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("DELETE /api/keperawatan/obat-bhp error:", err);
        return NextResponse.json(
            { error: "Gagal menghapus item Obat/BHP", detail: err.message },
            { status: 500 }
        );
    }
}
