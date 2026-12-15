import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

// GET: Ambil semua data dari tabel satuan
export async function GET() {
    try {
        const result = await pool.query(
            `SELECT id, nama_satuan,
              TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
              TO_CHAR(updated_at, 'YYYY-MM-DD HH24:MI') AS updated_at
       FROM satuan
       ORDER BY id DESC`
        );
        return NextResponse.json(result.rows);
    } catch (error: unknown) {
        const err = error as { message?: string; code?: string };
        console.error("GET /api/satuan error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data satuan", detail: err.message, code: err.code },
            { status: 500 }
        );
    }
}

// POST: Tambah data satuan baru ke PostgreSQL
export async function POST(request: Request) {
    try {
        const body = await request.json();
        const nama_satuan = (body.nama_satuan || "").trim();

        if (!nama_satuan) {
            return NextResponse.json({ error: "Nama satuan wajib diisi!" }, { status: 400 });
        }

        const result = await pool.query(
            `INSERT INTO satuan (nama_satuan, created_at, updated_at)
       VALUES ($1, NOW(), NOW())
       RETURNING id, nama_satuan,
                 TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
                 TO_CHAR(updated_at, 'YYYY-MM-DD HH24:MI') AS updated_at`,
            [nama_satuan]
        );

        return NextResponse.json(result.rows[0], { status: 201 });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("POST /api/satuan error:", err);
        return NextResponse.json(
            { error: "Gagal menyimpan data satuan", detail: err.message },
            { status: 500 }
        );
    }
}

// PUT: Update nama_satuan berdasarkan id
export async function PUT(request: Request) {
    try {
        const body = await request.json();
        const id = body.id;
        const nama_satuan = (body.nama_satuan || "").trim();

        if (!id || !nama_satuan) {
            return NextResponse.json({ error: "ID dan Nama satuan wajib diisi!" }, { status: 400 });
        }

        const result = await pool.query(
            `UPDATE satuan
       SET nama_satuan = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, nama_satuan,
                 TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
                 TO_CHAR(updated_at, 'YYYY-MM-DD HH24:MI') AS updated_at`,
            [nama_satuan, id]
        );

        return NextResponse.json(result.rows[0]);
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("PUT /api/satuan error:", err);
        return NextResponse.json(
            { error: "Gagal memperbarui data satuan", detail: err.message },
            { status: 500 }
        );
    }
}

// DELETE: Hapus satuan berdasarkan id
export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const id = searchParams.get("id");

        if (!id) {
            return NextResponse.json({ error: "Parameter id wajib diisi" }, { status: 400 });
        }

        await pool.query(`DELETE FROM satuan WHERE id = $1`, [id]);
        return NextResponse.json({ message: "Satuan berhasil dihapus" });
    } catch (error) {
        console.error("DELETE /api/satuan error:", error);
        return NextResponse.json({ error: "Gagal menghapus data satuan" }, { status: 500 });
    }
}