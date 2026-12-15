import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan } from "@/lib/auth-role";

export type TagihanPasienVisitRow = {
    uid: string;
    sumber: "RANAP" | "IGD";
    source_id: number;
    no_admisi: string;
    tanggal_kunjungan: string;
    nomor_rm: string;
    no_identitas: string;
    nama_lengkap: string;
    ttl: string;
    desa: string;
    rt: string;
    rw: string;
    kecamatan: string;
    kabupaten: string;
    provinsi: string;
    create_date_linked: string;
    unit_layanan: string;
    payor: string;
    dokter: string;
    status_billing: string;
    no_sep: string;
};

export type TagihanDetailItem = {
    kode: string;
    nama_item: string;
    kategori: string;
    qty: number;
    tarif: number;
    subtotal: number;
    petugas: string;
    tanggal: string;
};

function extractRtRw(alamat: string | null | undefined): { rt: string; rw: string } {
    if (!alamat) return { rt: "-", rw: "-" };
    const rtMatch = alamat.match(/\bRT\s*0*(\d{1,3})/i);
    const rwMatch = alamat.match(/\bRW\s*0*(\d{1,3})/i);
    return {
        rt: rtMatch ? rtMatch[1].padStart(2, "0") : "-",
        rw: rwMatch ? rwMatch[1].padStart(2, "0") : "-",
    };
}

async function ensureTagihanWilayahDefaults() {
    // Backfill kecamatan & kelurahan untuk pasien IGD 2612000110 (Kedungrandu, Patikraja) bila belum terisi
    await pool.query(`
        UPDATE kunjungan_igd
        SET kecamatan_code = COALESCE(kecamatan_code, 3302120),
            kelurahan_code = COALESCE(kelurahan_code, 3302120008)
        WHERE no_admisi = '2612000110'
          AND (kecamatan_code IS NULL OR kelurahan_code IS NULL)
    `);
}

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
        await ensureTagihanWilayahDefaults();

        const { searchParams } = new URL(request.url);
        const detailAdmisi = (searchParams.get("detail_admisi") || "").trim();
        const detailSumber = searchParams.get("sumber") === "RANAP" ? "RANAP" : "IGD";

        // Mode detail rincian tagihan per admisi
        if (detailAdmisi) {
            if (detailSumber === "IGD") {
                const visitRes = await pool.query<{
                    id: number;
                    no_admisi: string;
                    nomor_rm: string;
                    nama_pasien: string;
                    ruang: string;
                    payor: string;
                    dokter: string;
                    tgl_masuk: string;
                    no_identitas: string;
                }>(
                    `SELECT id, no_admisi, nomor_rm, nama_pasien, ruang, payor, dokter,
                            TO_CHAR(tgl_masuk, 'YYYY-MM-DD HH24:MI:SS') AS tgl_masuk,
                            COALESCE(NULLIF(no_identitas, ''), '-') AS no_identitas
                     FROM kunjungan_igd
                     WHERE no_admisi = $1
                     LIMIT 1`,
                    [detailAdmisi]
                );
                const visit = visitRes.rows[0];
                if (!visit) {
                    return NextResponse.json({ error: "Data kunjungan tidak ditemukan" }, { status: 404 });
                }

                const tindakanRes = await pool.query<{
                    kd_tindakan: string;
                    nm_tindakan: string;
                    tarif: string;
                    petugas: string;
                    created_at: string;
                }>(
                    `SELECT kd_tindakan, nm_tindakan, tarif::text AS tarif,
                            COALESCE(NULLIF(petugas, ''), '-') AS petugas,
                            TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS created_at
                     FROM rawat_igd_tindakan
                     WHERE kunjungan_id = $1
                     ORDER BY id ASC`,
                    [visit.id]
                );

                const detailItems: TagihanDetailItem[] = tindakanRes.rows.map((t) => {
                    const tarif = Number(t.tarif || 0);
                    return {
                        kode: t.kd_tindakan,
                        nama_item: t.nm_tindakan,
                        kategori: "Tindakan IGD / Rajal",
                        qty: 1,
                        tarif,
                        subtotal: tarif,
                        petugas: t.petugas,
                        tanggal: t.created_at,
                    };
                });

                const totalTagihan = detailItems.reduce((sum, item) => sum + item.subtotal, 0);

                return NextResponse.json({
                    summary: {
                        no_admisi: visit.no_admisi,
                        nomor_rm: visit.nomor_rm,
                        no_identitas: visit.no_identitas,
                        nama_lengkap: visit.nama_pasien,
                        unit_layanan: visit.ruang,
                        payor: visit.payor,
                        dokter: visit.dokter,
                        tgl_masuk: visit.tgl_masuk,
                        status_billing: detailItems.length > 0 ? "Menunggu Pembayaran" : "Belum Ada Tagihan",
                        no_sep: "-",
                    },
                    items: detailItems,
                    totalTagihan,
                });
            } else {
                const ranapRes = await pool.query<{
                    id: number;
                    no_admisi: string;
                    nomor_rm: string;
                    nama_pasien: string;
                    kode_ruang: string;
                    nama_ruang: string;
                    payor: string;
                    dokter: string;
                    tgl_masuk: string;
                    status_billing: string;
                    no_sep: string;
                    no_identitas: string;
                    jenis_bed: string;
                    bed_terakhir: string;
                }>(
                    `SELECT pr.id, pr.no_admisi, pr.nomor_rm, pr.nama_pasien, pr.kode_ruang,
                            COALESCE(NULLIF(rl.nama_ruang, ''), pr.kode_ruang) AS nama_ruang,
                            pr.payor, pr.dokter,
                            TO_CHAR(pr.tgl_masuk, 'YYYY-MM-DD HH24:MI:SS') AS tgl_masuk,
                            COALESCE(NULLIF(pr.status_billing, ''), 'Belum Lunas') AS status_billing,
                            COALESCE(NULLIF(pr.no_sep, ''), '-') AS no_sep,
                            COALESCE(NULLIF(pr.no_identitas, ''), '-') AS no_identitas,
                            COALESCE(NULLIF(pr.jenis_bed, ''), 'Kelas 3') AS jenis_bed,
                            COALESCE(NULLIF(pr.bed_terakhir, ''), '-') AS bed_terakhir
                     FROM pasien_ranap pr
                     LEFT JOIN ruang_layanan rl ON rl.kode_ruang = pr.kode_ruang
                     WHERE pr.no_admisi = $1
                     LIMIT 1`,
                    [detailAdmisi]
                );
                const ranap = ranapRes.rows[0];
                if (!ranap) {
                    return NextResponse.json({ error: "Data rawat inap tidak ditemukan" }, { status: 404 });
                }

                const tarifRes = await pool.query<{
                    tarif_id: string;
                    nama_tindakan: string;
                    kelas: string;
                    total: number;
                    created_at: string;
                }>(
                    `SELECT mtl.tarif_id, mtl.nama_tindakan, mtl.kelas, mtl.total,
                            TO_CHAR(trl.created_at, 'YYYY-MM-DD HH24:MI') AS created_at
                     FROM tarif_ruang_layanan trl
                     JOIN master_tarif_layanan mtl ON mtl.tarif_id = trl.tarif_id
                     WHERE trl.kode_ruang = $1
                     ORDER BY trl.id ASC`,
                    [ranap.kode_ruang]
                );

                const detailItems: TagihanDetailItem[] = tarifRes.rows.map((tr) => ({
                    kode: tr.tarif_id,
                    nama_item: `${tr.nama_tindakan} (${tr.kelas})`,
                    kategori: `Tarif Ruangan ${ranap.nama_ruang}`,
                    qty: 1,
                    tarif: Number(tr.total || 0),
                    subtotal: Number(tr.total || 0),
                    petugas: ranap.dokter || "-",
                    tanggal: ranap.tgl_masuk,
                }));

                const totalTagihan = detailItems.reduce((sum, item) => sum + item.subtotal, 0);

                return NextResponse.json({
                    summary: {
                        no_admisi: ranap.no_admisi,
                        nomor_rm: ranap.nomor_rm,
                        no_identitas: ranap.no_identitas,
                        nama_lengkap: ranap.nama_pasien,
                        unit_layanan: `${ranap.nama_ruang} / ${ranap.bed_terakhir} (${ranap.jenis_bed})`,
                        payor: ranap.payor,
                        dokter: ranap.dokter,
                        tgl_masuk: ranap.tgl_masuk,
                        status_billing: ranap.status_billing,
                        no_sep: ranap.no_sep,
                    },
                    items: detailItems,
                    totalTagihan,
                });
            }
        }

        // Mode pencarian daftar pasien / admisi
        const q = (searchParams.get("q") || "").trim();
        const likePattern = `%${q}%`;

        const [ranapRowsRes, igdRowsRes] = await Promise.all([
            pool.query<{
                id: number;
                no_admisi: string;
                tanggal_kunjungan: string;
                nomor_rm: string;
                no_identitas: string;
                nama_lengkap: string;
                ttl: string;
                alamat: string;
                desa: string;
                kecamatan: string;
                kabupaten: string;
                provinsi: string;
                create_date_linked: string;
                unit_layanan: string;
                payor: string;
                dokter: string;
                status_billing: string;
                no_sep: string;
            }>(
                `SELECT pr.id,
                        pr.no_admisi,
                        TO_CHAR(pr.tgl_masuk, 'YYYY-MM-DD HH24:MI:SS') AS tanggal_kunjungan,
                        pr.nomor_rm,
                        COALESCE(NULLIF(pr.no_identitas, ''), '-') AS no_identitas,
                        pr.nama_pasien AS nama_lengkap,
                        COALESCE(TO_CHAR(pr.tgl_lahir, 'YYYY-MM-DD'), '-') AS ttl,
                        COALESCE(pr.alamat, '') AS alamat,
                        COALESCE(wd.name, '-') AS desa,
                        COALESCE(wkc.name, '-') AS kecamatan,
                        COALESCE(wk.name, '-') AS kabupaten,
                        COALESCE(wp.name, '-') AS provinsi,
                        TO_CHAR(pr.tgl_masuk, 'YYYY-MM-DD HH24:MI:SS') AS create_date_linked,
                        COALESCE(NULLIF(rl.nama_ruang, ''), pr.kode_ruang) AS unit_layanan,
                        COALESCE(NULLIF(pr.payor, ''), '-') AS payor,
                        COALESCE(NULLIF(pr.dokter, ''), '-') AS dokter,
                        COALESCE(NULLIF(pr.status_billing, ''), 'Belum Lunas') AS status_billing,
                        COALESCE(NULLIF(pr.no_sep, ''), '-') AS no_sep
                 FROM pasien_ranap pr
                 LEFT JOIN ruang_layanan rl ON rl.kode_ruang = pr.kode_ruang
                 LEFT JOIN wilayah wp ON wp.code = pr.provinsi_code
                 LEFT JOIN wilayah wk ON wk.code = pr.kabupaten_code
                 LEFT JOIN wilayah wkc ON wkc.code = pr.kecamatan_code
                 LEFT JOIN wilayah wd ON wd.code = pr.kelurahan_code
                 WHERE ($1 = ''
                    OR COALESCE(pr.no_identitas, '') ILIKE $2
                    OR pr.nomor_rm ILIKE $2
                    OR pr.nama_pasien ILIKE $2
                    OR pr.no_admisi ILIKE $2)
                 ORDER BY pr.tgl_masuk DESC`,
                [q, likePattern]
            ),
            pool.query<{
                id: number;
                no_admisi: string;
                tanggal_kunjungan: string;
                nomor_rm: string;
                no_identitas: string;
                nama_lengkap: string;
                ttl: string;
                alamat: string;
                desa: string;
                kecamatan: string;
                kabupaten: string;
                provinsi: string;
                create_date_linked: string;
                unit_layanan: string;
                payor: string;
                dokter: string;
            }>(
                `SELECT ki.id,
                        ki.no_admisi,
                        TO_CHAR(ki.tgl_masuk, 'YYYY-MM-DD HH24:MI:SS') AS tanggal_kunjungan,
                        ki.nomor_rm,
                        COALESCE(NULLIF(ki.no_identitas, ''), '-') AS no_identitas,
                        ki.nama_pasien AS nama_lengkap,
                        COALESCE(TO_CHAR(ki.tanggal_lahir, 'YYYY-MM-DD'), '-') AS ttl,
                        COALESCE(ki.alamat, '') AS alamat,
                        COALESCE(wd.name, '-') AS desa,
                        COALESCE(wkc.name, '-') AS kecamatan,
                        COALESCE(wk.name, '-') AS kabupaten,
                        COALESCE(wp.name, '-') AS provinsi,
                        COALESCE(TO_CHAR(ki.created_at, 'YYYY-MM-DD HH24:MI:SS'), TO_CHAR(ki.tgl_masuk, 'YYYY-MM-DD HH24:MI:SS')) AS create_date_linked,
                        COALESCE(NULLIF(ki.ruang, ''), 'IGD') AS unit_layanan,
                        COALESCE(NULLIF(ki.payor, ''), '-') AS payor,
                        COALESCE(NULLIF(ki.dokter, ''), '-') AS dokter
                 FROM kunjungan_igd ki
                 LEFT JOIN wilayah wp ON wp.code = ki.provinsi_code
                 LEFT JOIN wilayah wk ON wk.code = ki.kabupaten_code
                 LEFT JOIN wilayah wkc ON wkc.code = ki.kecamatan_code
                 LEFT JOIN wilayah wd ON wd.code = ki.kelurahan_code
                 WHERE ($1 = ''
                    OR COALESCE(ki.no_identitas, '') ILIKE $2
                    OR ki.nomor_rm ILIKE $2
                    OR ki.nama_pasien ILIKE $2
                    OR ki.no_admisi ILIKE $2)
                 ORDER BY ki.tgl_masuk DESC`,
                [q, likePattern]
            ),
        ]);

        const combined: TagihanPasienVisitRow[] = [
            ...ranapRowsRes.rows.map((r) => {
                const { rt, rw } = extractRtRw(r.alamat);
                return {
                    uid: `RANAP-${r.id}`,
                    sumber: "RANAP" as const,
                    source_id: r.id,
                    no_admisi: r.no_admisi,
                    tanggal_kunjungan: r.tanggal_kunjungan,
                    nomor_rm: r.nomor_rm,
                    no_identitas: r.no_identitas,
                    nama_lengkap: r.nama_lengkap,
                    ttl: r.ttl,
                    desa: r.desa,
                    rt,
                    rw,
                    kecamatan: r.kecamatan,
                    kabupaten: r.kabupaten,
                    provinsi: r.provinsi,
                    create_date_linked: r.create_date_linked,
                    unit_layanan: r.unit_layanan,
                    payor: r.payor,
                    dokter: r.dokter,
                    status_billing: r.status_billing,
                    no_sep: r.no_sep,
                };
            }),
            ...igdRowsRes.rows.map((r) => {
                const { rt, rw } = extractRtRw(r.alamat);
                return {
                    uid: `IGD-${r.id}`,
                    sumber: "IGD" as const,
                    source_id: r.id,
                    no_admisi: r.no_admisi,
                    tanggal_kunjungan: r.tanggal_kunjungan,
                    nomor_rm: r.nomor_rm,
                    no_identitas: r.no_identitas,
                    nama_lengkap: r.nama_lengkap,
                    ttl: r.ttl,
                    desa: r.desa,
                    rt,
                    rw,
                    kecamatan: r.kecamatan,
                    kabupaten: r.kabupaten,
                    provinsi: r.provinsi,
                    create_date_linked: r.create_date_linked,
                    unit_layanan: r.unit_layanan,
                    payor: r.payor,
                    dokter: r.dokter,
                    status_billing: "Cek Rincian",
                    no_sep: "-",
                };
            }),
        ].sort((a, b) => b.tanggal_kunjungan.localeCompare(a.tanggal_kunjungan));

        return NextResponse.json({ items: combined });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/info-tagihan-pasien error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data tagihan pasien", detail: err.message },
            { status: 500 }
        );
    }
}
