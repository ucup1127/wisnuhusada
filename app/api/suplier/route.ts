import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

// GET: Ambil semua data dari tabel supplier
export async function GET() {
    try {
        const result = await pool.query(
            `SELECT id, kode_supplier, nama_supplier, alamat, telepon, kota,
              npwp, memo, tempo, jenis, status,
              TO_CHAR(tgl, 'YYYY-MM-DD') AS tgl,
              TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
              TO_CHAR(updated_at, 'YYYY-MM-DD HH24:MI') AS updated_at
       FROM supplier
       ORDER BY id DESC`
        );
        return NextResponse.json(result.rows);
    } catch (error: unknown) {
        const err = error as { message?: string; code?: string };
        console.error("GET /api/suplier error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data supplier", detail: err.message, code: err.code },
            { status: 500 }
        );
    }
}

// POST: Tambah data supplier baru ke PostgreSQL
export async function POST(request: Request) {
    try {
        const b = await request.json();
        if (!b.nama_supplier || !b.nama_supplier.trim()) {
            return NextResponse.json({ error: "Nama supplier wajib diisi!" }, { status: 400 });
        }

        const result = await pool.query(
            `INSERT INTO supplier (
        kode_supplier, nama_supplier, alamat, telepon, kota,
        npwp, memo, tempo, jenis, status, tgl, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10, $11, NOW(), NOW()
      )
      RETURNING id, kode_supplier, nama_supplier, alamat, telepon, kota,
                npwp, memo, tempo, jenis, status,
                TO_CHAR(tgl, 'YYYY-MM-DD') AS tgl`,
            [
                b.kode_supplier || null,
                b.nama_supplier.trim(),
                b.alamat || null,
                b.telepon || null,
                b.kota || null,
                b.npwp || null,
                b.memo || null,
                b.tempo !== "" && b.tempo !== null ? Number(b.tempo) : 0,
                b.jenis || null,
                b.status || "Aktif",
                b.tgl || null,
            ]
        );

        return NextResponse.json(result.rows[0], { status: 201 });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("POST /api/suplier error:", err);
        return NextResponse.json(
            { error: "Gagal menyimpan data supplier", detail: err.message },
            { status: 500 }
        );
    }
}

// PUT: Update data supplier berdasarkan id
export async function PUT(request: Request) {
    try {
        const b = await request.json();
        if (!b.id || !b.nama_supplier) {
            return NextResponse.json({ error: "ID dan Nama supplier wajib diisi!" }, { status: 400 });
        }

        const result = await pool.query(
            `UPDATE supplier SET
        kode_supplier = $1, nama_supplier = $2, alamat = $3, telepon = $4,
        kota = $5, npwp = $6, memo = $7, tempo = $8,
        jenis = $9, status = $10, tgl = $11, updated_at = NOW()
       WHERE id = $12
       RETURNING id, kode_supplier, nama_supplier, alamat, telepon, kota,
                 npwp, memo, tempo, jenis, status,
                 TO_CHAR(tgl, 'YYYY-MM-DD') AS tgl`,
            [
                b.kode_supplier || null,
                b.nama_supplier.trim(),
                b.alamat || null,
                b.telepon || null,
                b.kota || null,
                b.npwp || null,
                b.memo || null,
                b.tempo !== "" && b.tempo !== null ? Number(b.tempo) : 0,
                b.jenis || null,
                b.status || "Aktif",
                b.tgl || null,
                b.id,
            ]
        );

        return NextResponse.json(result.rows[0]);
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("PUT /api/suplier error:", err);
        return NextResponse.json(
            { error: "Gagal memperbarui data supplier", detail: err.message },
            { status: 500 }
        );
    }
}

// DELETE: Hapus data supplier berdasarkan id
export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");
        if (!id) {
            return NextResponse.json({ error: "Parameter id wajib diisi" }, { status: 400 });
        }

        await pool.query(`DELETE FROM supplier WHERE id = $1`, [id]);
        return NextResponse.json({ message: "Supplier berhasil dihapus" });
    } catch (error) {
        console.error("DELETE /api/suplier error:", error);
        return NextResponse.json({ error: "Gagal menghapus data supplier" }, { status: 500 });
    }
}