import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

// GET: Ambil semua data dari tabel pabrik
export async function GET() {
    try {
        const result = await pool.query(
            `SELECT kode_pabrik, nama_pabrik, alamat, no_telp, kota, keterangan,
              TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
              TO_CHAR(updated_at, 'YYYY-MM-DD HH24:MI') AS updated_at
       FROM pabrik
       ORDER BY kode_pabrik DESC`
        );
        return NextResponse.json(result.rows);
    } catch (error: unknown) {
        const err = error as { message?: string; code?: string };
        console.error("GET /api/pabrik error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data pabrik", detail: err.message, code: err.code },
            { status: 500 }
        );
    }
}

// POST: Tambah data pabrik baru ke PostgreSQL
export async function POST(request: Request) {
    try {
        const b = await request.json();
        const kode_pabrik = (b.kode_pabrik || "").trim();
        const nama_pabrik = (b.nama_pabrik || "").trim();

        if (!kode_pabrik || !nama_pabrik) {
            return NextResponse.json(
                { error: "Kode Pabrik dan Nama Pabrik wajib diisi!" },
                { status: 400 }
            );
        }

        const result = await pool.query(
            `INSERT INTO pabrik (
        kode_pabrik, nama_pabrik, alamat, no_telp, kota, keterangan, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
      RETURNING kode_pabrik, nama_pabrik, alamat, no_telp, kota, keterangan,
                TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
                TO_CHAR(updated_at, 'YYYY-MM-DD HH24:MI') AS updated_at`,
            [
                kode_pabrik,
                nama_pabrik,
                b.alamat || null,
                b.no_telp || null,
                b.kota || null,
                b.keterangan || null,
            ]
        );

        return NextResponse.json(result.rows[0], { status: 201 });
    } catch (error: unknown) {
        const pgErr = error as { code?: string; message?: string };
        if (pgErr.code === "23505") {
            return NextResponse.json({ error: "Kode Pabrik sudah terdaftar!" }, { status: 409 });
        }
        console.error("POST /api/pabrik error:", pgErr);
        return NextResponse.json(
            { error: "Gagal menyimpan data pabrik", detail: pgErr.message },
            { status: 500 }
        );
    }
}

// PUT: Update data pabrik berdasarkan kode_pabrik
export async function PUT(request: Request) {
    try {
        const b = await request.json();
        const kode_pabrik = (b.kode_pabrik || "").trim();
        const nama_pabrik = (b.nama_pabrik || "").trim();

        if (!kode_pabrik || !nama_pabrik) {
            return NextResponse.json(
                { error: "Kode Pabrik dan Nama Pabrik wajib diisi!" },
                { status: 400 }
            );
        }

        const result = await pool.query(
            `UPDATE pabrik SET
        nama_pabrik = $1, alamat = $2, no_telp = $3, kota = $4,
        keterangan = $5, updated_at = NOW()
       WHERE kode_pabrik = $6
       RETURNING kode_pabrik, nama_pabrik, alamat, no_telp, kota, keterangan,
                 TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
                 TO_CHAR(updated_at, 'YYYY-MM-DD HH24:MI') AS updated_at`,
            [
                nama_pabrik,
                b.alamat || null,
                b.no_telp || null,
                b.kota || null,
                b.keterangan || null,
                kode_pabrik,
            ]
        );

        return NextResponse.json(result.rows[0]);
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("PUT /api/pabrik error:", err);
        return NextResponse.json(
            { error: "Gagal memperbarui data pabrik", detail: err.message },
            { status: 500 }
        );
    }
}

// DELETE: Hapus data pabrik berdasarkan kode_pabrik
export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const kode = searchParams.get("kode");
        if (!kode) {
            return NextResponse.json({ error: "Parameter kode wajib diisi" }, { status: 400 });
        }

        await pool.query(`DELETE FROM pabrik WHERE kode_pabrik = $1`, [kode]);
        return NextResponse.json({ message: "Pabrik berhasil dihapus" });
    } catch (error) {
        console.error("DELETE /api/pabrik error:", error);
        return NextResponse.json({ error: "Gagal menghapus data pabrik" }, { status: 500 });
    }
}
