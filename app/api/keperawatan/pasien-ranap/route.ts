import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan } from "@/lib/auth-role";

export type PasienRanapRoomOption = {
    id: number;
    kode_ruang: string;
    nama_ruang: string;
};

export type PasienRanapItem = {
    id: number;
    no_admisi: string;
    nomor_rm: string;
    no_identitas: string;
    nama_pasien: string;
    jenis_kelamin: string;
    umur_tahun: number;
    tgl_lahir: string;
    tgl_masuk: string;
    tgl_keluar: string;
    kode_ruang: string;
    nama_ruang: string;
    bed_terakhir: string;
    jenis_bed: string;
    dpjp: string;
    payor: string;
    noka_payor: string;
    an_payor: string;
    no_sep: string;
    kiriman: string;
    dph: string;
    status_billing: string;
    status_ranap: string;
    diagnosa_primary: string;
    diagnosa_sekunder: string;
    alamat: string;
};

export type PasienRanapBedSummary = {
    id: number;
    kode_bed: string;
    nama_bed: string;
    kelas: string;
    status: "Kosong" | "Terisi" | "Diboking";
    nama_pasien: string | null;
    nomor_rm: string | null;
};

export async function GET(request: NextRequest) {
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
    } catch {
        return NextResponse.json({ error: "Sesi tidak valid" }, { status: 401 });
    }

    try {
        const { searchParams } = new URL(request.url);
        const kodeRuang = (searchParams.get("kode_ruang") || "").trim();
        const statusFilter = (searchParams.get("status") || "Dirawat").trim();

        const roomsRes = await pool.query<PasienRanapRoomOption>(
            `SELECT id, kode_ruang, nama_ruang
             FROM ruang_layanan
             WHERE instalasi_bidang = 'Instalasi Rawat Inap'
               AND kode_jenis_pelayanan = 'Rawat Inap'
             ORDER BY CASE kode_ruang
                 WHEN '103' THEN 0
                 WHEN '102' THEN 1
                 WHEN '104' THEN 2
                 WHEN 'iso' THEN 3
                 ELSE 4
             END, id ASC`
        );

        if (!kodeRuang) {
            return NextResponse.json({
                rooms: roomsRes.rows,
                patients: [],
                beds: [],
            });
        }

        const conditions: string[] = ["pr.kode_ruang = $1"];
        const params: string[] = [kodeRuang];

        if (statusFilter && statusFilter !== "Semua") {
            params.push(statusFilter);
            conditions.push(`LOWER(COALESCE(pr.status_ranap, '')) = LOWER($${params.length})`);
        }

        const [patientsRes, bedsRes] = await Promise.all([
            pool.query<PasienRanapItem>(
                `SELECT pr.id,
                        pr.no_admisi,
                        pr.nomor_rm,
                        COALESCE(NULLIF(pr.no_identitas, ''), '-') AS no_identitas,
                        pr.nama_pasien,
                        COALESCE(NULLIF(pr.jenis_kelamin, ''), '-') AS jenis_kelamin,
                        COALESCE(pr.umur_tahun, 0) AS umur_tahun,
                        COALESCE(TO_CHAR(pr.tgl_lahir, 'YYYY-MM-DD'), '-') AS tgl_lahir,
                        TO_CHAR(pr.tgl_masuk, 'YYYY-MM-DD HH24:MI') AS tgl_masuk,
                        COALESCE(TO_CHAR(pr.tgl_keluar, 'YYYY-MM-DD HH24:MI'), '-') AS tgl_keluar,
                        pr.kode_ruang,
                        COALESCE(NULLIF(rl.nama_ruang, ''), pr.kode_ruang) AS nama_ruang,
                        COALESCE(NULLIF(pr.bed_terakhir, ''), '-') AS bed_terakhir,
                        COALESCE(NULLIF(pr.jenis_bed, ''), '-') AS jenis_bed,
                        COALESCE(NULLIF(pr.dokter, ''), '-') AS dpjp,
                        COALESCE(NULLIF(pr.payor, ''), '-') AS payor,
                        COALESCE(NULLIF(pr.noka_payor, ''), '-') AS noka_payor,
                        COALESCE(NULLIF(pr.an_payor, ''), '-') AS an_payor,
                        COALESCE(NULLIF(pr.no_sep, ''), '-') AS no_sep,
                        COALESCE(NULLIF(pr.kiriman, ''), '-') AS kiriman,
                        COALESCE(NULLIF(pr.dph, ''), '-') AS dph,
                        COALESCE(NULLIF(pr.status_billing, ''), '-') AS status_billing,
                        COALESCE(NULLIF(pr.status_ranap, ''), '-') AS status_ranap,
                        COALESCE(NULLIF(pr.diagnosa_primary, ''), '-') AS diagnosa_primary,
                        COALESCE(NULLIF(pr.diagnosa_sekunder, ''), '-') AS diagnosa_sekunder,
                        COALESCE(NULLIF(pr.alamat, ''), '-') AS alamat
                 FROM pasien_ranap pr
                 LEFT JOIN ruang_layanan rl ON rl.kode_ruang = pr.kode_ruang
                 WHERE ${conditions.join(" AND ")}
                 ORDER BY pr.tgl_masuk DESC, pr.id DESC`,
                params
            ),
            pool.query<PasienRanapBedSummary>(
                `SELECT b.id, b.kode_bed, b.nama_bed, b.kelas, b.status,
                        p.nama_pasien, p.nomor_rm
                 FROM bangsal_bed b
                 LEFT JOIN pasien_ranap p ON p.id = b.pasien_ranap_id
                 WHERE b.kode_ruang = $1
                 ORDER BY b.id ASC`,
                [kodeRuang]
            ),
        ]);

        return NextResponse.json({
            rooms: roomsRes.rows,
            patients: patientsRes.rows,
            beds: bedsRes.rows,
        });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/pasien-ranap error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data pasien rawat inap", detail: err.message },
            { status: 500 }
        );
    }
}
