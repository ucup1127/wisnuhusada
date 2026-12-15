import React from "react";
import {
    Home,
    PersonStanding,
    BedDouble,
    Signpost,
    User,
    Banknote,
    ClipboardList,
} from "lucide-react";

export type KeperawatanSubMenuItem = {
    id: string;
    label: string;
    description: string;
    columns: string[];
};

export type KeperawatanMenuItem = {
    id: string;
    label: string;
    icon: React.ElementType;
    description?: string;
    columns?: string[];
    subItems?: KeperawatanSubMenuItem[];
};

export const KEPERAWATAN_MENUS: KeperawatanMenuItem[] = [
    {
        id: "dashboard",
        label: "Dashboard",
        icon: Home,
        description: "Ringkasan pelayanan keperawatan shift aktif, antrean poli, IGD, dan rawat inap.",
    },
    {
        id: "rawat-jalan",
        label: "Rawat Jalan",
        icon: PersonStanding,
        subItems: [
            {
                id: "poliklinik",
                label: "Poliklinik",
                description: "Daftar kunjungan pasien poliklinik rawat jalan & pengkajian awal keperawatan.",
                columns: ["No. Antrean", "No. RM", "Nama Pasien", "Poliklinik", "Dokter", "Status"],
            },
            {
                id: "template-persetujuan-tindakan",
                label: "Template Persetujuan Tindakan",
                description: "Manajemen template formulir informed consent / persetujuan tindakan medis & keperawatan.",
                columns: ["Kode Template", "Nama Tindakan", "Kategori", "Revisi", "Status"],
            },
            {
                id: "obat-bhp-rajal",
                label: "Obat/BHP diruang (Rajal)",
                description: "Pemakaian dan stok obat serta bahan habis pakai (BHP) di ruang poliklinik rawat jalan.",
                columns: ["Kode Barang", "Nama Obat / BHP", "Ruangan", "Stok Tersedia", "Satuan"],
            },
            {
                id: "laporan-kunjungan-igd",
                label: "Laporan kunjungan IGD",
                description: "Rekapitulasi kunjungan pasien Instalasi Gawat Darurat berdasarkan triase dan waktu kedatangan.",
                columns: ["Tanggal", "No. RM", "Nama Pasien", "Triase", "Tindak Lanjut", "Petugas"],
            },
            {
                id: "sep",
                label: "SEP",
                description: "Monitoring dan verifikasi Surat Eligibilitas Peserta (SEP) BPJS pasien rawat jalan & IGD.",
                columns: ["No. SEP", "No. RM", "Nama Pasien", "Poli Tujuan", "Tgl SEP", "Status"],
            },
            {
                id: "obat-bhp-igd",
                label: "Obat/BHP diruang (IGD)",
                description: "Pemakaian dan monitoring stok obat emergency serta BHP di ruang IGD.",
                columns: ["Kode Barang", "Nama Obat / BHP", "Lokasi IGD", "Stok Tersedia", "Satuan"],
            },
            {
                id: "rawat-igd",
                label: "Rawat IGD",
                description: "Pelayanan asuhan keperawatan gawat darurat, triase, observasi, dan tindakan IGD.",
                columns: ["No. Registrasi", "No. RM", "Nama Pasien", "Triase", "DPJP", "Status"],
            },
            {
                id: "laporan-rawat-jalan",
                label: "Laporan Rawat Jalan",
                description: "Laporan rekap pelayanan keperawatan dan kunjungan poliklinik rawat jalan.",
                columns: ["Periode", "Poliklinik", "Total Kunjungan", "Baru", "Lama"],
            },
            {
                id: "tarif-ruangan-rajal",
                label: "Tarif di ruangan",
                description: "Daftar tarif tindakan keperawatan dan fasilitas di ruangan rawat jalan / IGD.",
                columns: ["Kode Tarif", "Nama Tindakan", "Ruangan", "Tarif (Rp)", "Status"],
            },
            {
                id: "histori-pasien",
                label: "Histori pasien",
                description: "Riwayat kunjungan, catatan keperawatan, tanda vital, dan tindakan pasien sebelumnya.",
                columns: ["Tgl Kunjungan", "No. RM", "Nama Pasien", "Unit Layanan", "Ringkasan"],
            },
        ],
    },
    {
        id: "rawat-inap",
        label: "Rawat Inap",
        icon: BedDouble,
        subItems: [
            {
                id: "tarif-ruang-ranap",
                label: "Tarif Ruang Ranap",
                description: "Daftar tarif tindakan keperawatan dan layanan pada ruangan rawat inap.",
                columns: ["No", "ID", "Nama Tindakan", "Kelas", "Jasa Sarana", "Jasa Pelayanan", "Total", "Aksi"],
            },
            {
                id: "obat-bhp-ranap",
                label: "Obat/BHP diruang (Ranap)",
                description: "Pemakaian dan permintaan stok obat serta BHP di ruangan bangsal rawat inap.",
                columns: ["Kode Barang", "Nama Obat / BHP", "Bangsal", "Stok Tersedia", "Satuan"],
            },
            {
                id: "surveilans-ranap",
                label: "Surveilans Ranap",
                description: "Pemantauan dan pencatatan surveilans infeksi (PPI) pasien rawat inap.",
                columns: ["Tanggal", "No. RM", "Nama Pasien", "Bangsal", "Jenis Surveilans", "Status"],
            },
            {
                id: "master-data-diit",
                label: "Master Data Diit",
                description: "Pengelolaan master jenis diit dan kebutuhan nutrisi pasien rawat inap.",
                columns: ["Kode Diit", "Nama Diit", "Kategori", "Keterangan", "Aksi"],
            },
            {
                id: "bangsal",
                label: "Bangsal",
                description: "Monitoring ketersediaan tempat tidur (TT), kelas perawatan, dan kondisi bangsal rawat inap.",
                columns: ["Bangsal", "Kamar / Bed", "Kelas", "Pasien Terisi", "Status Bed"],
            },
            {
                id: "order-diit",
                label: "Order Diit",
                description: "Permintaan dan jadwal pemberian diit pasien rawat inap per waktu makan.",
                columns: ["Tanggal", "No. RM", "Nama Pasien", "Bangsal", "Jenis Diit", "Status"],
            },
            {
                id: "laporan-by-daerah-ranap",
                label: "Laporan By Daerah (Ranap)",
                description: "Laporan data kunjungan rawat inap berdasarkan wilayah asal (Provinsi/Kabupaten/Kecamatan/Desa).",
                columns: [
                    "No",
                    "No Admisi",
                    "No Identitas",
                    "Nomor RM",
                    "Nama Lengkap",
                    "L/P",
                    "Tgl Masuk Bangsal",
                    "Tgl Keluar Bangsal",
                    "Payor",
                    "DPJP",
                    "Provinsi",
                    "Kabupaten",
                    "Kecamatan",
                    "Desa",
                ],
            },
            {
                id: "laporan-kunjungan-ranap",
                label: "Laporan Kunjungan Ranap",
                description: "Rekapitulasi data kunjungan pasien rawat inap per dokter dan ruangan bangsal.",
                columns: [
                    "No",
                    "No Admisi",
                    "No Identitas",
                    "Nomor RM",
                    "Nama Lengkap",
                    "L/P",
                    "Tgl Masuk Bangsal",
                    "Tgl Keluar Bangsal",
                    "Payor",
                    "Nama Ruang",
                    "Nomor Kartu",
                    "Jenis Bed",
                    "DPJP",
                ],
            },
        ],
    },
    {
        id: "pasien-ranap",
        label: "Pasien Ranap",
        icon: Signpost,
        description: "Daftar pasien yang sedang dirawat inap aktif per ruang layanan beserta DPJP, bed, dan detail admisi.",
        columns: [
            "No",
            "No. Admisi",
            "No. RM",
            "Nama Pasien",
            "L/P",
            "Bangsal / Bed",
            "Tgl Masuk",
            "DPJP",
            "Payor",
            "Status",
            "Aksi",
        ],
    },
    {
        id: "info-pasien",
        label: "Info Pasien",
        icon: User,
        description: "Pencarian informasi demografi pasien, penanggung jawab, alergi, dan rekam medis ringkas.",
        columns: ["No. RM", "NIK", "Nama Pasien", "Tgl Lahir", "Alamat", "No. Telepon"],
    },
    {
        id: "info-tagihan-pasien",
        label: "Info Tagihan Pasien",
        icon: Banknote,
        description: "Pencarian data pasien dan rincian estimasi tagihan tindakan keperawatan serta tarif layanan.",
        columns: [
            "No",
            "Aksi",
            "No Admisi",
            "Tanggal Kunjungan",
            "No.RM",
            "Nama Lengkap",
            "TTL",
            "Desa",
            "Rt",
            "Rw",
            "Kecamatan",
            "Kabupaten",
            "Provinsi",
            "CreateDate Linked",
        ],
    },
    {
        id: "asuhan-keperawatan",
        label: "Asuhan Keperawatan (SDKI - SLKI - SIKI)",
        icon: ClipboardList,
        description: "Dokumentasi Asuhan Keperawatan terstandar PPNI meliputi pengkajian TTV, Diagnosa SDKI, Luaran SLKI, Intervensi SIKI, dan Evaluasi SOAP.",
        columns: [
            "No",
            "Tanggal / Shift",
            "Pasien",
            "Unit",
            "Diagnosa (SDKI)",
            "Luaran (SLKI)",
            "Intervensi (SIKI)",
            "Status",
            "Perawat",
            "Aksi",
        ],
    },
];

export type ActiveMenuMeta = {
    id: string;
    label: string;
    parentLabel?: string;
    description: string;
    columns: string[];
};

export function findMenuMeta(menuId: string): ActiveMenuMeta {
    for (const item of KEPERAWATAN_MENUS) {
        if (item.id === menuId) {
            return {
                id: item.id,
                label: item.label,
                description: item.description || "",
                columns: item.columns || [],
            };
        }
        const sub = item.subItems?.find((s) => s.id === menuId);
        if (sub) {
            return {
                id: sub.id,
                label: sub.label,
                parentLabel: item.label,
                description: sub.description,
                columns: sub.columns,
            };
        }
    }
    return {
        id: "dashboard",
        label: "Dashboard",
        description: KEPERAWATAN_MENUS[0].description || "",
        columns: [],
    };
}
