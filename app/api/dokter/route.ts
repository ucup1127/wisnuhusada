import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

// GET: Gabungkan otomatis data dari tabel `dokter` + tabel `pegawai` yang bergelar `dr.`
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode");

    // Mode dropdown modal: semua pegawai bergelar dr. / kategori dokter
    if (mode === "pegawai-dokter") {
      const resPegawai = await pool.query(
        `SELECT id, nip, nik, gelar_depan, nama_lengkap, gelar_belakang,
                jenis_kelamin, alamat, nomor_hp, sip, ruang_kerja, pas_foto, kategori_pegawai
         FROM pegawai
         WHERE TRIM(COALESCE(gelar_depan, '')) ~* '^dr\\.?'
            OR TRIM(COALESCE(nama_lengkap, '')) ~* '^dr\\.'
            OR COALESCE(kategori_pegawai, '') ILIKE '%dokter%'
         ORDER BY nama_lengkap ASC`
      );
      return NextResponse.json(resPegawai.rows);
    }

    // Mode Default DataTable Dokter:
    // 1. Ambil semua yang sudah tersimpan di tabel `dokter`
    // 2. Gabungkan otomatis dengan pegawai bergelar `dr.` di `pegawai` yang belum masuk ke `dokter`
    const result = await pool.query(
      `SELECT
          nip_dokter,
          nm_dokter,
          jenis_kelamin,
          kd_spesialis,
          alamat,
          no_telp,
          TO_CHAR(tgl_masuk, 'YYYY-MM-DD') AS tgl_masuk,
          foto,
          keterangan
       FROM dokter

       UNION ALL

       SELECT
          COALESCE(NULLIF(TRIM(p.nip), ''), 'PEG-' || p.id::text) AS nip_dokter,
          TRIM(
            CONCAT_WS(' ',
              NULLIF(TRIM(p.gelar_depan), ''),
              TRIM(p.nama_lengkap),
              CASE
                WHEN NULLIF(TRIM(p.gelar_belakang), '') IS NOT NULL
                THEN ', ' || TRIM(p.gelar_belakang)
                ELSE NULL
              END
            )
          ) AS nm_dokter,
          COALESCE(NULLIF(TRIM(p.jenis_kelamin), ''), 'Laki-laki') AS jenis_kelamin,
          'SP04' AS kd_spesialis,
          COALESCE(p.alamat, '') AS alamat,
          COALESCE(p.nomor_hp, '') AS no_telp,
          TO_CHAR(p.created_at, 'YYYY-MM-DD') AS tgl_masuk,
          p.pas_foto AS foto,
          COALESCE(
            NULLIF('SIP: ' || TRIM(p.sip), 'SIP: '),
            'Sinkron dari Master Pegawai (' || COALESCE(p.ruang_kerja, 'Umum') || ')'
          ) AS keterangan
       FROM pegawai p
       WHERE (
              TRIM(COALESCE(p.gelar_depan, '')) ~* '^dr\\.?'
           OR TRIM(COALESCE(p.nama_lengkap, '')) ~* '^dr\\.'
           OR COALESCE(p.kategori_pegawai, '') ILIKE '%dokter%'
       )
       AND NOT EXISTS (
          SELECT 1 FROM dokter d
          WHERE TRIM(d.nip_dokter) = COALESCE(NULLIF(TRIM(p.nip), ''), 'PEG-' || p.id::text)
             OR LOWER(TRIM(d.nm_dokter)) = LOWER(TRIM(CONCAT_WS(' ', NULLIF(TRIM(p.gelar_depan), ''), TRIM(p.nama_lengkap))))
       )

       ORDER BY nip_dokter DESC`
    );

    return NextResponse.json(result.rows);
  } catch (error: unknown) {
    const err = error as { message?: string; code?: string };
    console.error("GET /api/dokter error:", err);
    return NextResponse.json(
      { error: "Gagal mengambil data dokter", detail: err.message, code: err.code },
      { status: 500 }
    );
  }
}

// POST: Simpan data dokter baru ke tabel `dokter`
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      nip_dokter,
      nm_dokter,
      jenis_kelamin,
      kd_spesialis,
      alamat,
      no_telp,
      tgl_masuk,
      foto,
      keterangan,
    } = body;

    const result = await pool.query(
      `INSERT INTO dokter (nip_dokter, nm_dokter, jenis_kelamin, kd_spesialis, alamat, no_telp, tgl_masuk, foto, keterangan)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (nip_dokter) DO UPDATE SET
         nm_dokter = EXCLUDED.nm_dokter,
         jenis_kelamin = EXCLUDED.jenis_kelamin,
         kd_spesialis = EXCLUDED.kd_spesialis,
         alamat = EXCLUDED.alamat,
         no_telp = EXCLUDED.no_telp,
         tgl_masuk = EXCLUDED.tgl_masuk,
         foto = EXCLUDED.foto,
         keterangan = EXCLUDED.keterangan
       RETURNING nip_dokter, nm_dokter, jenis_kelamin, kd_spesialis, alamat, no_telp,
                 TO_CHAR(tgl_masuk, 'YYYY-MM-DD') AS tgl_masuk, foto, keterangan`,
      [
        nip_dokter,
        nm_dokter,
        jenis_kelamin,
        kd_spesialis,
        alamat,
        no_telp,
        tgl_masuk || null,
        foto || null,
        keterangan,
      ]
    );

    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (error: unknown) {
    const err = error as { message?: string };
    console.error("POST /api/dokter error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan data dokter", detail: err.message },
      { status: 500 }
    );
  }
}

// PUT: Update (atau otomatis insert jika data berasal dari sync pegawai yang baru diedit spesialisnya)
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const {
      nip_dokter,
      nm_dokter,
      jenis_kelamin,
      kd_spesialis,
      alamat,
      no_telp,
      tgl_masuk,
      foto,
      keterangan,
    } = body;

    const result = await pool.query(
      `INSERT INTO dokter (nip_dokter, nm_dokter, jenis_kelamin, kd_spesialis, alamat, no_telp, tgl_masuk, foto, keterangan)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (nip_dokter) DO UPDATE SET
         nm_dokter = EXCLUDED.nm_dokter,
         jenis_kelamin = EXCLUDED.jenis_kelamin,
         kd_spesialis = EXCLUDED.kd_spesialis,
         alamat = EXCLUDED.alamat,
         no_telp = EXCLUDED.no_telp,
         tgl_masuk = EXCLUDED.tgl_masuk,
         foto = EXCLUDED.foto,
         keterangan = EXCLUDED.keterangan
       RETURNING nip_dokter, nm_dokter, jenis_kelamin, kd_spesialis, alamat, no_telp,
                 TO_CHAR(tgl_masuk, 'YYYY-MM-DD') AS tgl_masuk, foto, keterangan`,
      [
        nip_dokter,
        nm_dokter,
        jenis_kelamin,
        kd_spesialis,
        alamat,
        no_telp,
        tgl_masuk || null,
        foto || null,
        keterangan,
      ]
    );

    return NextResponse.json(result.rows[0]);
  } catch (error: unknown) {
    const err = error as { message?: string };
    console.error("PUT /api/dokter error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui data dokter", detail: err.message },
      { status: 500 }
    );
  }
}

// DELETE: Hapus data dokter dari tabel `dokter`
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const nip = searchParams.get("nip");
    if (!nip) return NextResponse.json({ error: "Parameter nip wajib diisi" }, { status: 400 });

    await pool.query(`DELETE FROM dokter WHERE nip_dokter = $1`, [nip]);
    return NextResponse.json({ message: "Berhasil dihapus" });
  } catch (error) {
    console.error("DELETE /api/dokter error:", error);
    return NextResponse.json({ error: "Gagal menghapus data dokter" }, { status: 500 });
  }
}