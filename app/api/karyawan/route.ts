import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

// GET: Ambil semua data dari tabel pegawai
export async function GET() {
  try {
    const result = await pool.query(
      `SELECT id, nik, nip, ruang_kerja, nama_lengkap, gelar_depan, gelar_belakang,
              kategori_pegawai, sip, tempat_lahir,
              TO_CHAR(tanggal_lahir, 'YYYY-MM-DD') AS tanggal_lahir,
              jenis_kelamin, provinsi, kabupaten, kecamatan, desa, alamat,
              agama, pendidikan_terakhir, status_nikah, golongan_darah,
              nomor_hp, email, npwp, status_keaktifan, pas_foto,
              created_at, updated_at
       FROM pegawai
       ORDER BY id DESC`
    );
    return NextResponse.json(result.rows);
  } catch (error: unknown) {
    const err = error as { message?: string; code?: string };
    console.error("GET /api/karyawan error:", err);
    return NextResponse.json(
      {
        error: "Gagal mengambil data pegawai",
        detail: err.message,
        code: err.code,
      },
      { status: 500 }
    );
  }
}

// POST: Tambah data ke tabel pegawai
export async function POST(request: Request) {
  try {
    const b = await request.json();
    const result = await pool.query(
      `INSERT INTO pegawai (
        nik, nip, ruang_kerja, nama_lengkap, gelar_depan, gelar_belakang,
        kategori_pegawai, sip, tempat_lahir, tanggal_lahir, jenis_kelamin,
        provinsi, kabupaten, kecamatan, desa, alamat,
        agama, pendidikan_terakhir, status_nikah, golongan_darah,
        nomor_hp, email, npwp, status_keaktifan, pas_foto, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11,
        $12, $13, $14, $15, $16,
        $17, $18, $19, $20,
        $21, $22, $23, $24, $25, NOW(), NOW()
      ) RETURNING *`,
      [
        b.nik || null,
        b.nip || null,
        b.ruang_kerja || null,
        b.nama_lengkap,
        b.gelar_depan || null,
        b.gelar_belakang || null,
        b.kategori_pegawai || null,
        b.sip || null,
        b.tempat_lahir || null,
        b.tanggal_lahir || null,
        b.jenis_kelamin || "Laki-laki",
        b.provinsi || null,
        b.kabupaten || null,
        b.kecamatan || null,
        b.desa || null,
        b.alamat || null,
        b.agama || null,
        b.pendidikan_terakhir || null,
        b.status_nikah || null,
        b.golongan_darah || null,
        b.nomor_hp || null,
        b.email || null,
        b.npwp || null,
        b.status_keaktifan || "Aktif",
        b.pas_foto || null,
      ]
    );
    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (error: unknown) {
    const err = error as { message?: string; code?: string };
    console.error("POST /api/karyawan error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan data pegawai", detail: err.message },
      { status: 500 }
    );
  }
}

// PUT: Update data di tabel pegawai berdasarkan id
export async function PUT(request: Request) {
  try {
    const b = await request.json();
    if (!b.id) {
      return NextResponse.json({ error: "ID pegawai wajib diisi" }, { status: 400 });
    }

    const result = await pool.query(
      `UPDATE pegawai SET
        nik = $1, nip = $2, ruang_kerja = $3, nama_lengkap = $4,
        gelar_depan = $5, gelar_belakang = $6, kategori_pegawai = $7, sip = $8,
        tempat_lahir = $9, tanggal_lahir = $10, jenis_kelamin = $11,
        provinsi = $12, kabupaten = $13, kecamatan = $14, desa = $15, alamat = $16,
        agama = $17, pendidikan_terakhir = $18, status_nikah = $19, golongan_darah = $20,
        nomor_hp = $21, email = $22, npwp = $23, status_keaktifan = $24,
        pas_foto = $25, updated_at = NOW()
       WHERE id = $26
       RETURNING *`,
      [
        b.nik || null,
        b.nip || null,
        b.ruang_kerja || null,
        b.nama_lengkap,
        b.gelar_depan || null,
        b.gelar_belakang || null,
        b.kategori_pegawai || null,
        b.sip || null,
        b.tempat_lahir || null,
        b.tanggal_lahir || null,
        b.jenis_kelamin || "Laki-laki",
        b.provinsi || null,
        b.kabupaten || null,
        b.kecamatan || null,
        b.desa || null,
        b.alamat || null,
        b.agama || null,
        b.pendidikan_terakhir || null,
        b.status_nikah || null,
        b.golongan_darah || null,
        b.nomor_hp || null,
        b.email || null,
        b.npwp || null,
        b.status_keaktifan || "Aktif",
        b.pas_foto || null,
        b.id,
      ]
    );
    return NextResponse.json(result.rows[0]);
  } catch (error: unknown) {
    const err = error as { message?: string; code?: string };
    console.error("PUT /api/karyawan error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui data pegawai", detail: err.message },
      { status: 500 }
    );
  }
}

// DELETE: Hapus data di tabel pegawai berdasarkan id
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Parameter id wajib diisi" }, { status: 400 });
    }
    await pool.query(`DELETE FROM pegawai WHERE id = $1`, [id]);
    return NextResponse.json({ message: "Berhasil dihapus" });
  } catch (error) {
    console.error("DELETE /api/karyawan error:", error);
    return NextResponse.json({ error: "Gagal menghapus data pegawai" }, { status: 500 });
  }
}