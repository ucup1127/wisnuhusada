import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan, type SessionUser } from "@/lib/auth-role";

export type MasterSdkiItem = {
    id: number;
    kode_sdki: string;
    nama_diagnosa: string;
    kategori: string;
    definisi: string;
    gejala_tanda_mayor: string;
    kode_slki: string;
    nama_luaran: string;
    kriteria_hasil_default: string;
    kode_siki: string;
    nama_intervensi: string;
    intervensi_default: string;
};

export type AskepPatientOption = {
    key: string;
    sumber_layanan: "IGD" | "Rawat Inap";
    no_admisi: string;
    nomor_rm: string;
    nama_pasien: string;
    unit_layanan: string;
    keluhan_awal: string;
    diagnosa_medis: string;
};

export type AsuhanKeperawatanItem = {
    id: number;
    sumber_layanan: string;
    no_admisi: string;
    nomor_rm: string;
    nama_pasien: string;
    unit_layanan: string;
    tanggal: string;
    tanggal_iso: string;
    jam_catat: string;
    shift: "Pagi" | "Siang" | "Malam";
    nama_perawat: string;
    nip_perawat: string;
    keluhan_utama: string;
    tekanan_darah: string;
    nadi: string;
    suhu: string;
    rr: string;
    spo2: string;
    pengkajian_ringkas: string;
    sdki_id: number | null;
    kode_sdki: string;
    nama_diagnosa: string;
    kode_slki: string;
    nama_luaran: string;
    target_luaran: string;
    skala_awal: number;
    skala_target: number;
    skala_capaian: number;
    kode_siki: string;
    nama_intervensi: string;
    intervensi_siki: string;
    implementasi: string;
    soap_s: string;
    soap_o: string;
    soap_a: string;
    soap_p: string;
    status_masalah: "Teratasi" | "Teratasi Sebagian" | "Belum Teratasi";
    created_at: string;
    updated_at: string;
};

export type AskepDashboardSummary = {
    currentShift: "Pagi" | "Siang" | "Malam";
    shiftCount: number;
    todayCount: number;
    totalCount: number;
};

type SdkiSeedRow = Omit<MasterSdkiItem, "id">;

const SDKI_SLKI_SIKI_SEED: SdkiSeedRow[] = [
    {
        kode_sdki: "D.0001",
        nama_diagnosa: "Bersihan Jalan Napas Tidak Efektif",
        kategori: "Fisiologis - Respirasi",
        definisi: "Ketidakmampuan membersihkan sekret atau obstruksi jalan napas untuk mempertahankan jalan napas tetap paten.",
        gejala_tanda_mayor: "Batuk tidak efektif, tidak mampu batuk, sputum berlebih, mengi/wheezing atau ronkhi kering.",
        kode_slki: "L.01001",
        nama_luaran: "Bersihan Jalan Napas",
        kriteria_hasil_default:
            "1. Batuk efektif meningkat (skala 5)\n2. Produksi sputum menurun (skala 5)\n3. Mengi / wheezing / ronkhi menurun (skala 5)\n4. Dispnea dan frekuensi napas membaik (16-20 x/menit)",
        kode_siki: "I.01011",
        nama_intervensi: "Manajemen Jalan Napas",
        intervensi_default:
            "Observasi:\n- Monitor pola napas (frekuensi, kedalaman, usaha napas)\n- Monitor bunyi napas tambahan dan karakteristik sputum\nTerapeutik:\n- Posisikan semi-Fowler atau Fowler\n- Berikan minum hangat & lakukan fisioterapi dada / suction jika perlu\n- Berikan oksigen sesuai indikasi\nEdukasi:\n- Ajarkan teknik batuk efektif\nKolaborasi:\n- Kolaborasi pemberian bronkodilator, ekspektoran, atau mukolitik",
    },
    {
        kode_sdki: "D.0003",
        nama_diagnosa: "Gangguan Pertukaran Gas",
        kategori: "Fisiologis - Respirasi",
        definisi: "Kelebihan atau kekurangan oksigenasi dan/atau eliminasi karbondioksida pada membran alveolus-kapiler.",
        gejala_tanda_mayor: "Dispnea, PCO2 meningkat/menurun, PO2 menurun, takikardia, pH arteri abnormal, bunyi napas tambahan.",
        kode_slki: "L.01003",
        nama_luaran: "Pertukaran Gas",
        kriteria_hasil_default:
            "1. Dispnea menurun (skala 5)\n2. Bunyi napas tambahan menurun (skala 5)\n3. SpO2 meningkat (>= 95%) dan PO2/PCO2 membaik\n4. Takikardia dan sianosis membaik",
        kode_siki: "I.01014",
        nama_intervensi: "Pemantauan Respirasi",
        intervensi_default:
            "Observasi:\n- Monitor frekuensi, irama, kedalaman, dan upaya napas\n- Monitor saturasi oksigen (SpO2) dan nilai AGD\n- Auskultasi bunyi napas secara berkala\nTerapeutik:\n- Atur interval pemantauan respirasi sesuai kondisi pasien\n- Pertahankan kepatenan jalan napas & terapi oksigen\nEdukasi:\n- Jelaskan tujuan dan prosedur pemantauan kepada pasien/keluarga\nKolaborasi:\n- Kolaborasi penentuan dosis oksigen dan pemeriksaan AGD",
    },
    {
        kode_sdki: "D.0005",
        nama_diagnosa: "Pola Napas Tidak Efektif",
        kategori: "Fisiologis - Respirasi",
        definisi: "Inspirasi dan/atau ekspirasi yang tidak memberikan ventilasi adekuat.",
        gejala_tanda_mayor: "Dispnea, penggunaan otot bantu pernapasan, fase ekspirasi memanjang, pola napas abnormal.",
        kode_slki: "L.01004",
        nama_luaran: "Pola Napas",
        kriteria_hasil_default:
            "1. Dispnea menurun (skala 5)\n2. Penggunaan otot bantu napas menurun (skala 5)\n3. Frekuensi napas membaik (16-20 x/menit)\n4. Kedalaman napas membaik (skala 5)",
        kode_siki: "I.01011",
        nama_intervensi: "Manajemen Jalan Napas",
        intervensi_default:
            "Observasi:\n- Monitor frekuensi, irama, kedalaman, dan penggunaan otot bantu napas\n- Monitor saturasi oksigen\nTerapeutik:\n- Posisikan semi-Fowler / Fowler untuk memaksimalkan ekspansi paru\n- Berikan oksigen sesuai program terapi\nEdukasi:\n- Ajarkan teknik pernapasan dalam (deep breathing)\nKolaborasi:\n- Kolaborasi pemberian terapi oksigen atau nebulisasi",
    },
    {
        kode_sdki: "D.0019",
        nama_diagnosa: "Defisit Nutrisi",
        kategori: "Fisiologis - Nutrisi dan Cairan",
        definisi: "Asupan nutrisi tidak cukup untuk memenuhi kebutuhan metabolisme.",
        gejala_tanda_mayor: "Berat badan menurun minimal 10% di bawah rentang ideal, nafsu makan menurun, cepat kenyang.",
        kode_slki: "L.03030",
        nama_luaran: "Status Nutrisi",
        kriteria_hasil_default:
            "1. Porsi makan yang dihabiskan meningkat (skala 5)\n2. Nafsu makan membaik (skala 5)\n3. Frekuensi makan membaik\n4. Berat badan / IMT membaik",
        kode_siki: "I.03119",
        nama_intervensi: "Manajemen Nutrisi",
        intervensi_default:
            "Observasi:\n- Identifikasi status nutrisi, alergi makanan, dan asupan makanan\n- Monitor berat badan secara berkala\nTerapeutik:\n- Sajikan makanan secara menarik dan suhu yang sesuai\n- Berikan makanan tinggi kalori dan tinggi protein sesuai diit\nEdukasi:\n- Anjurkan posisi duduk saat makan dan edukasi keluarga mengenai diit\nKolaborasi:\n- Kolaborasi dengan ahli gizi untuk penentuan jumlah kalori dan jenis nutrisi",
    },
    {
        kode_sdki: "D.0022",
        nama_diagnosa: "Hipervolemia",
        kategori: "Fisiologis - Nutrisi dan Cairan",
        definisi: "Peningkatan volume cairan intravaskular, interstisial, dan/atau intraselular.",
        gejala_tanda_mayor: "Ortopnea, dispnea, edema anasarka/perifer, berat badan meningkat cepat, JVP/CVP meningkat.",
        kode_slki: "L.03020",
        nama_luaran: "Keseimbangan Cairan",
        kriteria_hasil_default:
            "1. Edema menurun (skala 5)\n2. Haluaran urin meningkat / seimbang (skala 5)\n3. Asupan cairan terkontrol dan tekanan darah membaik\n4. Turgor kulit dan berat badan stabil",
        kode_siki: "I.03114",
        nama_intervensi: "Manajemen Hipervolemia",
        intervensi_default:
            "Observasi:\n- Periksa tanda dan gejala hipervolemia (edema, dispnea, ronkhi)\n- Monitor intake dan output cairan per shift\nTerapeutik:\n- Timbang berat badan setiap hari pada waktu yang sama\n- Batasi asupan cairan dan garam sesuai instruksi medis\nEdukasi:\n- Ajarkan cara mengukur dan mencatat asupan serta haluaran cairan\nKolaborasi:\n- Kolaborasi pemberian diuretik dan pemantauan elektrolit",
    },
    {
        kode_sdki: "D.0023",
        nama_diagnosa: "Hipovolemia",
        kategori: "Fisiologis - Nutrisi dan Cairan",
        definisi: "Penurunan volume cairan intravaskular, interstisial, dan/atau intraselular.",
        gejala_tanda_mayor: "Frekuensi nadi meningkat, nadi teraba lemah, tekanan darah menurun, turgor kulit menurun, membran mukosa kering.",
        kode_slki: "L.03028",
        nama_luaran: "Status Cairan",
        kriteria_hasil_default:
            "1. Kekuatan nadi meningkat (skala 5)\n2. Turgor kulit membaik dan membran mukosa lembab (skala 5)\n3. Tekanan darah membaik dalam batas normal\n4. Output urine adekuat (>= 0.5 ml/kgBB/jam)",
        kode_siki: "I.03116",
        nama_intervensi: "Manajemen Hipovolemia",
        intervensi_default:
            "Observasi:\n- Periksa tanda dan gejala hipovolemia (nadi lemah, TD turun, turgor turun)\n- Monitor intake dan output cairan\nTerapeutik:\n- Hitung kebutuhan cairan dan berikan asupan cairan oral jika memungkinkan\n- Pertahankan akses intravena yang paten\nEdukasi:\n- Anjurkan memperbanyak asupan cairan oral sesuai toleransi\nKolaborasi:\n- Kolaborasi pemberian cairan IV isotonis (NaCl 0.9% / RL) sesuai program",
    },
    {
        kode_sdki: "D.0054",
        nama_diagnosa: "Gangguan Mobilitas Fisik",
        kategori: "Fisiologis - Aktivitas dan Istirahat",
        definisi: "Keterbatasan dalam gerakan fisik dari satu atau lebih ekstremitas secara mandiri.",
        gejala_tanda_mayor: "Mengeluh sulit menggerakkan ekstremitas, kekuatan otot menurun, rentang gerak (ROM) menurun.",
        kode_slki: "L.05042",
        nama_luaran: "Mobilitas Fisik",
        kriteria_hasil_default:
            "1. Pergerakan ekstremitas meningkat (skala 5)\n2. Kekuatan otot meningkat (skala 5)\n3. Rentang gerak (ROM) meningkat (skala 5)\n4. Nyeri atau kecemasan saat bergerak menurun",
        kode_siki: "I.05173",
        nama_intervensi: "Dukungan Mobilisasi",
        intervensi_default:
            "Observasi:\n- Identifikasi adanya nyeri atau keluhan fisik lainnya saat mobilisasi\n- Monitor frekuensi jantung dan tekanan darah sebelum memulai mobilisasi\nTerapeutik:\n- Fasilitasi aktivitas mobilisasi dengan alat bantu (pagar tempat tidur/kursi roda)\n- Libatkan keluarga membantu pasien melakukan latihan ROM pasif/aktif\nEdukasi:\n- Jelaskan tujuan dan prosedur mobilisasi bertahap\nKolaborasi:\n- Kolaborasi dengan fisioterapi jika diperlukan",
    },
    {
        kode_sdki: "D.0055",
        nama_diagnosa: "Gangguan Pola Tidur",
        kategori: "Fisiologis - Aktivitas dan Istirahat",
        definisi: "Gangguan kualitas dan kuantitas waktu tidur akibat faktor eksternal.",
        gejala_tanda_mayor: "Mengeluh sulit tidur, sering terjaga, tidak puas tidur, pola tidur berubah, istirahat tidak cukup.",
        kode_slki: "L.05045",
        nama_luaran: "Pola Tidur",
        kriteria_hasil_default:
            "1. Keluhan sulit tidur menurun (skala 5)\n2. Keluhan sering terjaga menurun (skala 5)\n3. Keluhan tidak puas tidur menurun (skala 5)\n4. Kemampuan beraktivitas membaik",
        kode_siki: "I.05174",
        nama_intervensi: "Dukungan Tidur",
        intervensi_default:
            "Observasi:\n- Identifikasi pola aktivitas, tidur, dan faktor pengganggu tidur\nTerapeutik:\n- Modifikasi lingkungan (pencahayaan redup, kurangi kebisingan, suhu nyaman)\n- Sesuaikan jadwal pemberian obat/tindakan agar tidak mengganggu siklus tidur\nEdukasi:\n- Jelaskan pentingnya tidur cukup selama sakit dan anjurkan teknik relaksasi\nKolaborasi:\n- Kolaborasi penanganan keluhan fisik pengganggu tidur (nyeri/sesak)",
    },
    {
        kode_sdki: "D.0076",
        nama_diagnosa: "Nausea",
        kategori: "Psikologis - Nyeri dan Kenyamanan",
        definisi: "Perasaan tidak nyaman pada bagian belakang tenggorok atau lambung yang dapat mengakibatkan muntah.",
        gejala_tanda_mayor: "Mengeluh mual, merasa ingin muntah, tidak berminat makan.",
        kode_slki: "L.08065",
        nama_luaran: "Tingkat Nausea",
        kriteria_hasil_default:
            "1. Keluhan mual menurun (skala 5)\n2. Perasaan ingin muntah menurun (skala 5)\n3. Nafsu makan membaik (skala 5)\n4. Frekuensi menelan/salivasi membaik",
        kode_siki: "I.03117",
        nama_intervensi: "Manajemen Mual",
        intervensi_default:
            "Observasi:\n- Identifikasi pengalaman, dampak, dan faktor penyebab mual\n- Monitor asupan nutrisi dan frekuensi muntah\nTerapeutik:\n- Kendalikan faktor lingkungan penyebab mual (bau menyengat)\n- Berikan makanan dalam jumlah kecil tapi sering dan tidak berminyak\nEdukasi:\n- Anjurkan istirahat dan teknik napas dalam saat mual\nKolaborasi:\n- Kolaborasi pemberian antiemetik sesuai indikasi dokter",
    },
    {
        kode_sdki: "D.0077",
        nama_diagnosa: "Nyeri Akut",
        kategori: "Psikologis - Nyeri dan Kenyamanan",
        definisi: "Pengalaman sensorik atau emosional yang berkaitan dengan kerusakan jaringan aktual atau fungsional dengan durasi < 3 bulan.",
        gejala_tanda_mayor: "Mengeluh nyeri, tampak meringis, bersikap protektif, gelisah, frekuensi nadi meningkat, sulit tidur.",
        kode_slki: "L.08066",
        nama_luaran: "Tingkat Nyeri",
        kriteria_hasil_default:
            "1. Keluhan nyeri menurun dari skala awal ke skala <= 2 (skala 5)\n2. Meringis dan sikap protektif menurun (skala 5)\n3. Gelisah dan kesulitan tidur menurun (skala 5)\n4. Frekuensi nadi dan tekanan darah membaik",
        kode_siki: "I.08238",
        nama_intervensi: "Manajemen Nyeri",
        intervensi_default:
            "Observasi:\n- Identifikasi lokasi, karakteristik, durasi, frekuensi, kualitas, dan intensitas nyeri (PQRST)\n- Identifikasi respons nyeri nonverbal dan faktor pemberat/peringan\nTerapeutik:\n- Berikan teknik nonfarmakologis untuk mengurangi nyeri (relaksasi napas dalam, kompres hangat/dingin)\n- Kontrol lingkungan yang memperberat nyeri\nEdukasi:\n- Ajarkan teknik nonfarmakologis dan strategi meredakan nyeri secara mandiri\nKolaborasi:\n- Kolaborasi pemberian analgetik sesuai indikasi medis",
    },
    {
        kode_sdki: "D.0080",
        nama_diagnosa: "Ansietas",
        kategori: "Psikologis - Integritas Ego",
        definisi: "Kondisi emosi dan pengalaman subjektif individu terhadap objek yang tidak jelas dan spesifik akibat antisipasi bahaya.",
        gejala_tanda_mayor: "Merasa bingung, merasa khawatir dengan akibat kondisi yang dihadapi, tampak gelisah, tampak tegang, sulit tidur.",
        kode_slki: "L.09093",
        nama_luaran: "Tingkat Ansietas",
        kriteria_hasil_default:
            "1. Verbalisasi kebingungan dan khawatir menurun (skala 5)\n2. Perilaku gelisah dan tegang menurun (skala 5)\n3. Pola tidur dan konsentrasi membaik\n4. Frekuensi nadi dan pernapasan dalam batas normal",
        kode_siki: "I.09314",
        nama_intervensi: "Reduksi Ansietas",
        intervensi_default:
            "Observasi:\n- Identifikasi saat tingkat ansietas berubah dan monitor tanda verbal/nonverbal\nTerapeutik:\n- Ciptakan suasana terapeutik untuk menumbuhkan kepercayaan\n- Temani pasien dan dengarkan keluhan dengan penuh perhatian\nEdukasi:\n- Informasikan secara faktual mengenai diagnosis, pengobatan, dan prognosis\n- Latih teknik relaksasi napas dalam\nKolaborasi:\n- Kolaborasi pemberian obat antiansietas bila diperlukan",
    },
    {
        kode_sdki: "D.0129",
        nama_diagnosa: "Gangguan Integritas Kulit/Jaringan",
        kategori: "Lingkungan - Keamanan dan Proteksi",
        definisi: "Kerusakan kulit (dermis dan/atau epidermis) atau jaringan (membran mukosa, kornea, fasia, otot, tendon, tulang).",
        gejala_tanda_mayor: "Kerusakan jaringan dan/atau lapisan kulit, nyeri, perdarahan, kemerahan, hematoma.",
        kode_slki: "L.14125",
        nama_luaran: "Integritas Kulit dan Jaringan",
        kriteria_hasil_default:
            "1. Kerusakan jaringan dan lapisan kulit menurun (skala 5)\n2. Kemerahan, perdarahan, dan nyeri luka menurun (skala 5)\n3. Perfusi jaringan dan granulasi luka membaik",
        kode_siki: "I.11353",
        nama_intervensi: "Perawatan Integritas Kulit",
        intervensi_default:
            "Observasi:\n- Identifikasi penyebab gangguan integritas kulit dan kondisi luka\nTerapeutik:\n- Ubah posisi tiap 2 jam jika tirah baring\n- Lakukan perawatan luka dengan teknik aseptik dan gunakan balutan yang sesuai\nEdukasi:\n- Anjurkan menjaga kebersihan area luka dan asupan nutrisi tinggi protein\nKolaborasi:\n- Kolaborasi pemberian salep/antibiotik topikal atau debridement",
    },
    {
        kode_sdki: "D.0130",
        nama_diagnosa: "Hipertermia",
        kategori: "Lingkungan - Keamanan dan Proteksi",
        definisi: "Suhu tubuh meningkat di atas rentang normal tubuh.",
        gejala_tanda_mayor: "Suhu tubuh di atas nilai normal (> 37.5 C), kulit merah, kejang, takikardi, takipnea, kulit terasa hangat.",
        kode_slki: "L.14134",
        nama_luaran: "Termoregulasi",
        kriteria_hasil_default:
            "1. Suhu tubuh membaik dalam rentang normal (36.5 - 37.5 C) (skala 5)\n2. Suhu kulit membaik dan menggigil/kulit merah menurun (skala 5)\n3. Frekuensi nadi dan napas dalam batas normal",
        kode_siki: "I.15506",
        nama_intervensi: "Manajemen Hipertermia",
        intervensi_default:
            "Observasi:\n- Identifikasi penyebab hipertermia dan monitor suhu tubuh secara berkala\n- Monitor kadar elektrolit dan komplikasi akibat hipertermia\nTerapeutik:\n- Longgarkan atau lepaskan pakaian berlebih dan berikan cairan oral adekuat\n- Lakukan kompres hangat pada lipatan tubuh (aksila/inguinal)\nEdukasi:\n- Anjurkan tirah baring dan asupan cairan cukup\nKolaborasi:\n- Kolaborasi pemberian antipiretik dan cairan intravena sesuai indikasi",
    },
    {
        kode_sdki: "D.0142",
        nama_diagnosa: "Risiko Infeksi",
        kategori: "Lingkungan - Keamanan dan Proteksi",
        definisi: "Berisiko mengalami peningkatan terserang organisme patogenik.",
        gejala_tanda_mayor: "Faktor risiko: efek prosedur invasif, ketidakadekuatan pertahanan tubuh primer/sekunder, peningkatan paparan patogen.",
        kode_slki: "L.14137",
        nama_luaran: "Tingkat Infeksi",
        kriteria_hasil_default:
            "1. Demam, kemerahan, nyeri, dan bengkak tidak terjadi/menurun (skala 5)\n2. Kadar sel darah putih (leukosit) membaik\n3. Area insersi infus/luka tetap bersih tanpa pus",
        kode_siki: "I.14539",
        nama_intervensi: "Pencegahan Infeksi",
        intervensi_default:
            "Observasi:\n- Monitor tanda dan gejala infeksi lokal dan sistemik (rubor, kalor, dolor, tumor)\nTerapeutik:\n- Pertahankan teknik aseptik pada setiap tindakan invasif (infus, kateter, perawatan luka)\n- Cuci tangan sebelum dan sesudah kontak dengan pasien dan lingkungan pasien\nEdukasi:\n- Jelaskan tanda gejala infeksi dan ajarkan etika batuk/cuci tangan\nKolaborasi:\n- Kolaborasi pemeriksaan laboratorium darah dan pemberian antibiotik profilaksis/terapi",
    },
    {
        kode_sdki: "D.0143",
        nama_diagnosa: "Risiko Jatuh",
        kategori: "Lingkungan - Keamanan dan Proteksi",
        definisi: "Berisiko mengalami kerusakan fisik dan gangguan kesehatan akibat terjatuh.",
        gejala_tanda_mayor: "Faktor risiko: usia >= 65 tahun, riwayat jatuh, penurunan tingkat kesadaran, gangguan mobilitas/keseimbangan.",
        kode_slki: "L.14138",
        nama_luaran: "Tingkat Jatuh",
        kriteria_hasil_default:
            "1. Kejadian jatuh dari tempat tidur / saat berjalan tidak terjadi (skala 5)\n2. Pengamanan tempat tidur (side rail) terpasang adekuat\n3. Pasien dan keluarga memahami pencegahan jatuh",
        kode_siki: "I.14540",
        nama_intervensi: "Pencegahan Jatuh",
        intervensi_default:
            "Observasi:\n- Identifikasi faktor risiko jatuh dan hitung skor risiko jatuh (Morse/Humpty Dumpty)\n- Monitor kemampuan berpindah dari tempat tidur ke kursi roda\nTerapeutik:\n- Pasang handrail/pagar tempat tidur dan kunci roda tempat tidur\n- Pasang penanda risiko jatuh (gelang kuning / segitiga kuning) dan dekatkan bel perawat\nEdukasi:\n- Anjurkan memanggil perawat jika membutuhkan bantuan berpindah",
    },
];

function getJakartaDateAndShift(): { todayIso: string; currentShift: "Pagi" | "Siang" | "Malam"; jamNow: string } {
    const now = new Date();
    const todayIso = now.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
    const timeStr = now.toLocaleTimeString("en-GB", {
        timeZone: "Asia/Jakarta",
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
    });
    const hourStr = now.toLocaleTimeString("en-GB", {
        timeZone: "Asia/Jakarta",
        hour12: false,
        hour: "2-digit",
    });
    const hour = Number(hourStr);
    let currentShift: "Pagi" | "Siang" | "Malam" = "Pagi";
    if (hour >= 7 && hour < 14) {
        currentShift = "Pagi";
    } else if (hour >= 14 && hour < 21) {
        currentShift = "Siang";
    } else {
        currentShift = "Malam";
    }
    return { todayIso, currentShift, jamNow: timeStr };
}

function authorizePerawat(request: NextRequest): { user?: SessionUser; error?: NextResponse } {
    const sessionCookie = request.cookies.get("rswisnu_session")?.value;
    if (!sessionCookie) {
        return { error: NextResponse.json({ error: "Tidak ada sesi aktif" }, { status: 401 }) };
    }
    try {
        const user = JSON.parse(sessionCookie) as SessionUser;
        if (!isPerawatKeperawatan(user)) {
            return {
                error: NextResponse.json(
                    { error: "Akses ditolak. Khusus role Perawat." },
                    { status: 403 }
                ),
            };
        }
        return { user };
    } catch {
        return { error: NextResponse.json({ error: "Sesi tidak valid" }, { status: 401 }) };
    }
}

let askepSchemaPromise: Promise<void> | null = null;

function ensureAskepSchema(): Promise<void> {
    if (!askepSchemaPromise) {
        askepSchemaPromise = runEnsureAskepSchema().catch((err) => {
            askepSchemaPromise = null;
            throw err;
        });
    }
    return askepSchemaPromise;
}

async function runEnsureAskepSchema() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS master_sdki_slki_siki (
            id SERIAL PRIMARY KEY,
            kode_sdki VARCHAR(20) UNIQUE NOT NULL,
            nama_diagnosa VARCHAR(255) NOT NULL,
            kategori VARCHAR(100) DEFAULT '',
            definisi TEXT DEFAULT '',
            gejala_tanda_mayor TEXT DEFAULT '',
            kode_slki VARCHAR(20) NOT NULL,
            nama_luaran VARCHAR(255) NOT NULL,
            kriteria_hasil_default TEXT NOT NULL,
            kode_siki VARCHAR(20) NOT NULL,
            nama_intervensi VARCHAR(255) NOT NULL,
            intervensi_default TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT NOW()
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS asuhan_keperawatan (
            id SERIAL PRIMARY KEY,
            sumber_layanan VARCHAR(30) NOT NULL DEFAULT 'Rawat Inap',
            no_admisi VARCHAR(30) NOT NULL,
            nomor_rm VARCHAR(30) NOT NULL,
            nama_pasien VARCHAR(255) NOT NULL,
            unit_layanan VARCHAR(150) NOT NULL,
            tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
            jam_catat VARCHAR(10) NOT NULL DEFAULT '',
            shift VARCHAR(20) NOT NULL,
            nama_perawat VARCHAR(255) NOT NULL,
            nip_perawat VARCHAR(100) DEFAULT '',
            keluhan_utama TEXT DEFAULT '',
            tekanan_darah VARCHAR(30) DEFAULT '',
            nadi VARCHAR(20) DEFAULT '',
            suhu VARCHAR(20) DEFAULT '',
            rr VARCHAR(20) DEFAULT '',
            spo2 VARCHAR(20) DEFAULT '',
            pengkajian_ringkas TEXT DEFAULT '',
            sdki_id INTEGER REFERENCES master_sdki_slki_siki(id) ON DELETE SET NULL,
            kode_sdki VARCHAR(20) NOT NULL,
            nama_diagnosa VARCHAR(255) NOT NULL,
            kode_slki VARCHAR(20) DEFAULT '',
            nama_luaran VARCHAR(255) NOT NULL,
            target_luaran TEXT NOT NULL,
            skala_awal SMALLINT NOT NULL DEFAULT 2,
            skala_target SMALLINT NOT NULL DEFAULT 5,
            skala_capaian SMALLINT NOT NULL DEFAULT 3,
            kode_siki VARCHAR(20) DEFAULT '',
            nama_intervensi VARCHAR(255) NOT NULL,
            intervensi_siki TEXT NOT NULL,
            implementasi TEXT DEFAULT '',
            soap_s TEXT DEFAULT '',
            soap_o TEXT DEFAULT '',
            soap_a TEXT DEFAULT '',
            soap_p TEXT DEFAULT '',
            status_masalah VARCHAR(30) NOT NULL DEFAULT 'Teratasi Sebagian',
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
        )
    `);

    await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_askep_tanggal_shift
        ON asuhan_keperawatan (tanggal DESC, shift)
    `);
    await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_askep_no_admisi
        ON asuhan_keperawatan (no_admisi)
    `);

    const masterCountRes = await pool.query<{ total: string }>(
        `SELECT COUNT(*)::text AS total FROM master_sdki_slki_siki`
    );
    const wasMasterEmpty = Number(masterCountRes.rows[0]?.total || 0) === 0;

    if (Number(masterCountRes.rows[0]?.total || 0) < SDKI_SLKI_SIKI_SEED.length) {
        await pool.query(
            `INSERT INTO master_sdki_slki_siki (
                kode_sdki, nama_diagnosa, kategori, definisi, gejala_tanda_mayor,
                kode_slki, nama_luaran, kriteria_hasil_default,
                kode_siki, nama_intervensi, intervensi_default
            )
            SELECT * FROM UNNEST(
                $1::varchar[], $2::varchar[], $3::varchar[], $4::text[], $5::text[],
                $6::varchar[], $7::varchar[], $8::text[],
                $9::varchar[], $10::varchar[], $11::text[]
            )
            ON CONFLICT (kode_sdki) DO NOTHING`,
            [
                SDKI_SLKI_SIKI_SEED.map((i) => i.kode_sdki),
                SDKI_SLKI_SIKI_SEED.map((i) => i.nama_diagnosa),
                SDKI_SLKI_SIKI_SEED.map((i) => i.kategori),
                SDKI_SLKI_SIKI_SEED.map((i) => i.definisi),
                SDKI_SLKI_SIKI_SEED.map((i) => i.gejala_tanda_mayor),
                SDKI_SLKI_SIKI_SEED.map((i) => i.kode_slki),
                SDKI_SLKI_SIKI_SEED.map((i) => i.nama_luaran),
                SDKI_SLKI_SIKI_SEED.map((i) => i.kriteria_hasil_default),
                SDKI_SLKI_SIKI_SEED.map((i) => i.kode_siki),
                SDKI_SLKI_SIKI_SEED.map((i) => i.nama_intervensi),
                SDKI_SLKI_SIKI_SEED.map((i) => i.intervensi_default),
            ]
        );
    }

    if (wasMasterEmpty) {
        const askepCountRes = await pool.query<{ total: string }>(
            `SELECT COUNT(*)::text AS total FROM asuhan_keperawatan`
        );
        if (Number(askepCountRes.rows[0]?.total || 0) === 0) {
            const { todayIso, currentShift, jamNow } = getJakartaDateAndShift();
            const sdkiRows = await pool.query<MasterSdkiItem>(
                `SELECT id, kode_sdki, nama_diagnosa, kategori, definisi, gejala_tanda_mayor,
                        kode_slki, nama_luaran, kriteria_hasil_default,
                        kode_siki, nama_intervensi, intervensi_default
                 FROM master_sdki_slki_siki
                 WHERE kode_sdki IN ('D.0077', 'D.0130')
                 ORDER BY kode_sdki ASC`
            );
            const nyeri = sdkiRows.rows.find((r) => r.kode_sdki === "D.0077");
            const hipertermia = sdkiRows.rows.find((r) => r.kode_sdki === "D.0130");

            if (nyeri) {
                await pool.query(
                    `INSERT INTO asuhan_keperawatan (
                        sumber_layanan, no_admisi, nomor_rm, nama_pasien, unit_layanan,
                        tanggal, jam_catat, shift, nama_perawat, nip_perawat,
                        keluhan_utama, tekanan_darah, nadi, suhu, rr, spo2, pengkajian_ringkas,
                        sdki_id, kode_sdki, nama_diagnosa, kode_slki, nama_luaran, target_luaran,
                        skala_awal, skala_target, skala_capaian,
                        kode_siki, nama_intervensi, intervensi_siki, implementasi,
                        soap_s, soap_o, soap_a, soap_p, status_masalah
                    ) VALUES (
                        'IGD', '2612000110', '060436', 'NY. YENI WAGINAH', 'IGD',
                        $1::date, $2, $3, 'Ns. Wisnu Pratama, S.Kep', '1991041201',
                        'Nyeri ulu hati skala 6, panas dingin, pusing, mual', '118/76', '92', '37.9', '22', '98',
                        'Pasien tampak meringis memegangi epigastrium, akral hangat, kesadaran compos mentis (GCS 15).',
                        $4, $5, $6, $7, $8, $9,
                        2, 5, 4,
                        $10, $11, $12,
                        'Melakukan pengkajian nyeri PQRST, mengajarkan teknik relaksasi napas dalam, kolaborasi pemberian analgetik & antipiretik IV.',
                        'Pasien mengatakan nyeri ulu hati berkurang menjadi skala 3, mual berkurang.',
                        'TD 120/78 mmHg, Nadi 84 x/mnt, Suhu 37.2 C, RR 20 x/mnt, SpO2 99%, ekspresi lebih tenang.',
                        'Nyeri Akut teratasi sebagian.',
                        'Lanjutkan observasi tanda vital, monitor skala nyeri tiap 4 jam, dan pertahankan teknik relaksasi.',
                        'Teratasi Sebagian'
                    )`,
                    [
                        todayIso,
                        jamNow,
                        currentShift,
                        nyeri.id,
                        nyeri.kode_sdki,
                        nyeri.nama_diagnosa,
                        nyeri.kode_slki,
                        nyeri.nama_luaran,
                        nyeri.kriteria_hasil_default,
                        nyeri.kode_siki,
                        nyeri.nama_intervensi,
                        nyeri.intervensi_default,
                    ]
                );
            }

            if (hipertermia) {
                await pool.query(
                    `INSERT INTO asuhan_keperawatan (
                        sumber_layanan, no_admisi, nomor_rm, nama_pasien, unit_layanan,
                        tanggal, jam_catat, shift, nama_perawat, nip_perawat,
                        keluhan_utama, tekanan_darah, nadi, suhu, rr, spo2, pengkajian_ringkas,
                        sdki_id, kode_sdki, nama_diagnosa, kode_slki, nama_luaran, target_luaran,
                        skala_awal, skala_target, skala_capaian,
                        kode_siki, nama_intervensi, intervensi_siki, implementasi,
                        soap_s, soap_o, soap_a, soap_p, status_masalah
                    ) VALUES (
                        'Rawat Inap', '2612900001', '060429', 'DASLIM PARTONI, TN', 'Kelas 3 Ruang Dahlia',
                        $1::date, $2, $3, 'Ns. Wisnu Pratama, S.Kep', '1991041201',
                        'Demam sejak semalam disertai badan lemas', '130/82', '88', '38.3', '20', '97',
                        'Kulit teraba hangat, mukosa bibir agak kering, infus RL 20 tpm menetes lancar.',
                        $4, $5, $6, $7, $8, $9,
                        2, 5, 4,
                        $10, $11, $12,
                        'Mengukur suhu aksila, melakukan kompres hangat, menganjurkan asupan cairan oral, kolaborasi paracetamol 1g IV.',
                        'Pasien mengatakan demam mulai turun dan tubuh terasa lebih nyaman.',
                        'TD 126/80 mmHg, Nadi 80 x/mnt, Suhu 37.1 C, RR 19 x/mnt, SpO2 98%.',
                        'Hipertermia teratasi sebagian.',
                        'Monitor suhu tubuh tiap shift, pertahankan hidrasi adekuat, evaluasi tanda infeksi.',
                        'Teratasi Sebagian'
                    )`,
                    [
                        todayIso,
                        jamNow,
                        currentShift,
                        hipertermia.id,
                        hipertermia.kode_sdki,
                        hipertermia.nama_diagnosa,
                        hipertermia.kode_slki,
                        hipertermia.nama_luaran,
                        hipertermia.kriteria_hasil_default,
                        hipertermia.kode_siki,
                        hipertermia.nama_intervensi,
                        hipertermia.intervensi_default,
                    ]
                );
            }
        }
    }
}

async function getAskepSummary(): Promise<AskepDashboardSummary> {
    const { todayIso, currentShift } = getJakartaDateAndShift();
    const res = await pool.query<{
        shift_count: string;
        today_count: string;
        total_count: string;
    }>(
        `SELECT
            COUNT(*) FILTER (WHERE tanggal = $1::date AND shift = $2)::text AS shift_count,
            COUNT(*) FILTER (WHERE tanggal = $1::date)::text AS today_count,
            COUNT(*)::text AS total_count
         FROM asuhan_keperawatan`,
        [todayIso, currentShift]
    );

    const row = res.rows[0];
    return {
        currentShift,
        shiftCount: Number(row?.shift_count || 0),
        todayCount: Number(row?.today_count || 0),
        totalCount: Number(row?.total_count || 0),
    };
}

function clampScale(val: unknown, fallback: number): number {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(5, Math.max(1, Math.round(n)));
}

const VALID_SHIFTS = new Set(["Pagi", "Siang", "Malam"]);
const VALID_STATUS = new Set(["Teratasi", "Teratasi Sebagian", "Belum Teratasi"]);

export async function GET(request: NextRequest) {
    const auth = authorizePerawat(request);
    if (auth.error) return auth.error;

    try {
        await ensureAskepSchema();

        const { searchParams } = new URL(request.url);
        const summaryOnly = searchParams.get("summary") === "1";
        const summary = await getAskepSummary();

        if (summaryOnly) {
            return NextResponse.json({ summary });
        }

        const tanggalDari = (searchParams.get("tanggal_dari") || "").trim();
        const tanggalSampai = (searchParams.get("tanggal_sampai") || "").trim();
        const shift = (searchParams.get("shift") || "").trim();
        const unitFilter = (searchParams.get("unit") || "").trim();
        const pasienQuery = (searchParams.get("pasien") || "").trim();

        const conditions: string[] = [];
        const params: string[] = [];

        if (tanggalDari) {
            params.push(tanggalDari);
            conditions.push(`tanggal >= $${params.length}::date`);
        }
        if (tanggalSampai) {
            params.push(tanggalSampai);
            conditions.push(`tanggal <= $${params.length}::date`);
        }
        if (shift && VALID_SHIFTS.has(shift)) {
            params.push(shift);
            conditions.push(`shift = $${params.length}`);
        }
        if (unitFilter) {
            params.push(`%${unitFilter}%`);
            conditions.push(`unit_layanan ILIKE $${params.length}`);
        }
        if (pasienQuery) {
            params.push(`%${pasienQuery}%`);
            const idx = params.length;
            conditions.push(
                `(nama_pasien ILIKE $${idx} OR nomor_rm ILIKE $${idx} OR no_admisi ILIKE $${idx} OR unit_layanan ILIKE $${idx})`
            );
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

        const [itemsRes, sdkiRes, ranapRes, igdRes] = await Promise.all([
            pool.query<AsuhanKeperawatanItem>(
                `SELECT id, sumber_layanan, no_admisi, nomor_rm, nama_pasien, unit_layanan,
                        TO_CHAR(tanggal, 'DD-MM-YYYY') AS tanggal,
                        TO_CHAR(tanggal, 'YYYY-MM-DD') AS tanggal_iso,
                        jam_catat, shift, nama_perawat, nip_perawat,
                        keluhan_utama, tekanan_darah, nadi, suhu, rr, spo2, pengkajian_ringkas,
                        sdki_id, kode_sdki, nama_diagnosa, kode_slki, nama_luaran, target_luaran,
                        skala_awal, skala_target, skala_capaian,
                        kode_siki, nama_intervensi, intervensi_siki, implementasi,
                        soap_s, soap_o, soap_a, soap_p, status_masalah,
                        TO_CHAR(created_at, 'DD-MM-YYYY HH24:MI') AS created_at,
                        TO_CHAR(updated_at, 'DD-MM-YYYY HH24:MI') AS updated_at
                 FROM asuhan_keperawatan
                 ${whereClause}
                 ORDER BY tanggal DESC, id DESC`,
                params
            ),
            pool.query<MasterSdkiItem>(
                `SELECT id, kode_sdki, nama_diagnosa, kategori, definisi, gejala_tanda_mayor,
                        kode_slki, nama_luaran, kriteria_hasil_default,
                        kode_siki, nama_intervensi, intervensi_default
                 FROM master_sdki_slki_siki
                 ORDER BY kode_sdki ASC`
            ),
            pool.query<{
                no_admisi: string;
                nomor_rm: string;
                nama_pasien: string;
                unit_layanan: string;
                diagnosa_primary: string;
            }>(
                `SELECT pr.no_admisi, pr.nomor_rm, pr.nama_pasien,
                        COALESCE(NULLIF(rl.nama_ruang, ''), NULLIF(pr.kode_ruang, ''), 'Rawat Inap') AS unit_layanan,
                        COALESCE(pr.diagnosa_primary, '') AS diagnosa_primary
                 FROM pasien_ranap pr
                 LEFT JOIN ruang_layanan rl ON rl.kode_ruang = pr.kode_ruang
                 WHERE COALESCE(pr.status_ranap, 'Dirawat') = 'Dirawat'
                 ORDER BY pr.tgl_masuk DESC, pr.id DESC`
            ),
            pool.query<{
                no_admisi: string;
                nomor_rm: string;
                nama_pasien: string;
                unit_layanan: string;
                keluhan: string;
                diagnosa: string;
            }>(
                `SELECT no_admisi, nomor_rm, nama_pasien,
                        COALESCE(NULLIF(ruang, ''), 'IGD') AS unit_layanan,
                        COALESCE(keluhan, '') AS keluhan,
                        COALESCE(diagnosa, '') AS diagnosa
                 FROM kunjungan_igd
                 WHERE COALESCE(status_keluar, 'Belum Keluar IGD') = 'Belum Keluar IGD'
                 ORDER BY tgl_masuk DESC, id DESC`
            ),
        ]);

        const patientOptions: AskepPatientOption[] = [
            ...igdRes.rows.map((p) => ({
                key: `IGD::${p.no_admisi}`,
                sumber_layanan: "IGD" as const,
                no_admisi: p.no_admisi,
                nomor_rm: p.nomor_rm,
                nama_pasien: p.nama_pasien,
                unit_layanan: p.unit_layanan,
                keluhan_awal: p.keluhan,
                diagnosa_medis: p.diagnosa,
            })),
            ...ranapRes.rows.map((p) => ({
                key: `RANAP::${p.no_admisi}`,
                sumber_layanan: "Rawat Inap" as const,
                no_admisi: p.no_admisi,
                nomor_rm: p.nomor_rm,
                nama_pasien: p.nama_pasien,
                unit_layanan: p.unit_layanan,
                keluhan_awal: "",
                diagnosa_medis: p.diagnosa_primary,
            })),
        ];

        return NextResponse.json({
            items: itemsRes.rows,
            sdkiOptions: sdkiRes.rows,
            patientOptions,
            summary,
        });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/asuhan-keperawatan error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data asuhan keperawatan", detail: err.message },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    const auth = authorizePerawat(request);
    if (auth.error) return auth.error;
    const sessionUser = auth.user!;

    try {
        await ensureAskepSchema();
        const b = await request.json();

        const { todayIso, currentShift, jamNow } = getJakartaDateAndShift();

        const sumber_layanan = String(b.sumber_layanan || "Rawat Inap").trim() || "Rawat Inap";
        const no_admisi = String(b.no_admisi || "").trim();
        const nomor_rm = String(b.nomor_rm || "").trim();
        const nama_pasien = String(b.nama_pasien || "").trim();
        const unit_layanan = String(b.unit_layanan || "").trim();
        const tanggal_iso = String(b.tanggal_iso || todayIso).trim() || todayIso;
        const jam_catat = String(b.jam_catat || jamNow).trim() || jamNow;
        const shift = VALID_SHIFTS.has(String(b.shift || "")) ? String(b.shift) : currentShift;
        const nama_perawat = (sessionUser.nama || "").trim() || "Perawat";
        const nip_perawat = (sessionUser.nip || "").trim();

        const sdki_id = b.sdki_id ? Number(b.sdki_id) : null;
        const kode_sdki = String(b.kode_sdki || "").trim();
        const nama_diagnosa = String(b.nama_diagnosa || "").trim();
        const kode_slki = String(b.kode_slki || "").trim();
        const nama_luaran = String(b.nama_luaran || "").trim();
        const target_luaran = String(b.target_luaran || "").trim();
        const kode_siki = String(b.kode_siki || "").trim();
        const nama_intervensi = String(b.nama_intervensi || "").trim();
        const intervensi_siki = String(b.intervensi_siki || "").trim();
        const status_masalah = VALID_STATUS.has(String(b.status_masalah || ""))
            ? String(b.status_masalah)
            : "Teratasi Sebagian";

        if (
            !no_admisi ||
            !nomor_rm ||
            !nama_pasien ||
            !unit_layanan ||
            !kode_sdki ||
            !nama_diagnosa ||
            !nama_luaran ||
            !target_luaran ||
            !nama_intervensi ||
            !intervensi_siki
        ) {
            return NextResponse.json(
                {
                    error: "Pasien, Diagnosa SDKI, Target Luaran SLKI, dan Intervensi SIKI wajib dilengkapi!",
                },
                { status: 400 }
            );
        }

        const result = await pool.query<AsuhanKeperawatanItem>(
            `INSERT INTO asuhan_keperawatan (
                sumber_layanan, no_admisi, nomor_rm, nama_pasien, unit_layanan,
                tanggal, jam_catat, shift, nama_perawat, nip_perawat,
                keluhan_utama, tekanan_darah, nadi, suhu, rr, spo2, pengkajian_ringkas,
                sdki_id, kode_sdki, nama_diagnosa, kode_slki, nama_luaran, target_luaran,
                skala_awal, skala_target, skala_capaian,
                kode_siki, nama_intervensi, intervensi_siki, implementasi,
                soap_s, soap_o, soap_a, soap_p, status_masalah,
                created_at, updated_at
            ) VALUES (
                $1, $2, $3, $4, $5,
                $6::date, $7, $8, $9, $10,
                $11, $12, $13, $14, $15, $16, $17,
                $18, $19, $20, $21, $22, $23,
                $24, $25, $26,
                $27, $28, $29, $30,
                $31, $32, $33, $34, $35,
                NOW(), NOW()
            )
            RETURNING id, sumber_layanan, no_admisi, nomor_rm, nama_pasien, unit_layanan,
                      TO_CHAR(tanggal, 'DD-MM-YYYY') AS tanggal,
                      TO_CHAR(tanggal, 'YYYY-MM-DD') AS tanggal_iso,
                      jam_catat, shift, nama_perawat, nip_perawat,
                      keluhan_utama, tekanan_darah, nadi, suhu, rr, spo2, pengkajian_ringkas,
                      sdki_id, kode_sdki, nama_diagnosa, kode_slki, nama_luaran, target_luaran,
                      skala_awal, skala_target, skala_capaian,
                      kode_siki, nama_intervensi, intervensi_siki, implementasi,
                      soap_s, soap_o, soap_a, soap_p, status_masalah,
                      TO_CHAR(created_at, 'DD-MM-YYYY HH24:MI') AS created_at,
                      TO_CHAR(updated_at, 'DD-MM-YYYY HH24:MI') AS updated_at`,
            [
                sumber_layanan,
                no_admisi,
                nomor_rm,
                nama_pasien,
                unit_layanan,
                tanggal_iso,
                jam_catat,
                shift,
                nama_perawat,
                nip_perawat,
                String(b.keluhan_utama || "").trim(),
                String(b.tekanan_darah || "").trim(),
                String(b.nadi || "").trim(),
                String(b.suhu || "").trim(),
                String(b.rr || "").trim(),
                String(b.spo2 || "").trim(),
                String(b.pengkajian_ringkas || "").trim(),
                sdki_id,
                kode_sdki,
                nama_diagnosa,
                kode_slki,
                nama_luaran,
                target_luaran,
                clampScale(b.skala_awal, 2),
                clampScale(b.skala_target, 5),
                clampScale(b.skala_capaian, 3),
                kode_siki,
                nama_intervensi,
                intervensi_siki,
                String(b.implementasi || "").trim(),
                String(b.soap_s || "").trim(),
                String(b.soap_o || "").trim(),
                String(b.soap_a || "").trim(),
                String(b.soap_p || "").trim(),
                status_masalah,
            ]
        );

        const summary = await getAskepSummary();
        return NextResponse.json({ item: result.rows[0], summary }, { status: 201 });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("POST /api/keperawatan/asuhan-keperawatan error:", err);
        return NextResponse.json(
            { error: "Gagal menyimpan asuhan keperawatan", detail: err.message },
            { status: 500 }
        );
    }
}

export async function PUT(request: NextRequest) {
    const auth = authorizePerawat(request);
    if (auth.error) return auth.error;

    try {
        await ensureAskepSchema();
        const b = await request.json();
        const id = Number(b.id);

        const shift = VALID_SHIFTS.has(String(b.shift || "")) ? String(b.shift) : "Pagi";
        const kode_sdki = String(b.kode_sdki || "").trim();
        const nama_diagnosa = String(b.nama_diagnosa || "").trim();
        const nama_luaran = String(b.nama_luaran || "").trim();
        const target_luaran = String(b.target_luaran || "").trim();
        const nama_intervensi = String(b.nama_intervensi || "").trim();
        const intervensi_siki = String(b.intervensi_siki || "").trim();
        const status_masalah = VALID_STATUS.has(String(b.status_masalah || ""))
            ? String(b.status_masalah)
            : "Teratasi Sebagian";

        if (
            !id ||
            !kode_sdki ||
            !nama_diagnosa ||
            !nama_luaran ||
            !target_luaran ||
            !nama_intervensi ||
            !intervensi_siki
        ) {
            return NextResponse.json(
                {
                    error: "ID, Diagnosa SDKI, Target Luaran SLKI, dan Intervensi SIKI wajib diisi!",
                },
                { status: 400 }
            );
        }

        const result = await pool.query<AsuhanKeperawatanItem>(
            `UPDATE asuhan_keperawatan
             SET tanggal = COALESCE(NULLIF($1, '')::date, tanggal),
                 jam_catat = $2,
                 shift = $3,
                 keluhan_utama = $4,
                 tekanan_darah = $5,
                 nadi = $6,
                 suhu = $7,
                 rr = $8,
                 spo2 = $9,
                 pengkajian_ringkas = $10,
                 sdki_id = $11,
                 kode_sdki = $12,
                 nama_diagnosa = $13,
                 kode_slki = $14,
                 nama_luaran = $15,
                 target_luaran = $16,
                 skala_awal = $17,
                 skala_target = $18,
                 skala_capaian = $19,
                 kode_siki = $20,
                 nama_intervensi = $21,
                 intervensi_siki = $22,
                 implementasi = $23,
                 soap_s = $24,
                 soap_o = $25,
                 soap_a = $26,
                 soap_p = $27,
                 status_masalah = $28,
                 updated_at = NOW()
             WHERE id = $29
             RETURNING id, sumber_layanan, no_admisi, nomor_rm, nama_pasien, unit_layanan,
                       TO_CHAR(tanggal, 'DD-MM-YYYY') AS tanggal,
                       TO_CHAR(tanggal, 'YYYY-MM-DD') AS tanggal_iso,
                       jam_catat, shift, nama_perawat, nip_perawat,
                       keluhan_utama, tekanan_darah, nadi, suhu, rr, spo2, pengkajian_ringkas,
                       sdki_id, kode_sdki, nama_diagnosa, kode_slki, nama_luaran, target_luaran,
                       skala_awal, skala_target, skala_capaian,
                       kode_siki, nama_intervensi, intervensi_siki, implementasi,
                       soap_s, soap_o, soap_a, soap_p, status_masalah,
                       TO_CHAR(created_at, 'DD-MM-YYYY HH24:MI') AS created_at,
                       TO_CHAR(updated_at, 'DD-MM-YYYY HH24:MI') AS updated_at`,
            [
                String(b.tanggal_iso || "").trim(),
                String(b.jam_catat || "").trim(),
                shift,
                String(b.keluhan_utama || "").trim(),
                String(b.tekanan_darah || "").trim(),
                String(b.nadi || "").trim(),
                String(b.suhu || "").trim(),
                String(b.rr || "").trim(),
                String(b.spo2 || "").trim(),
                String(b.pengkajian_ringkas || "").trim(),
                b.sdki_id ? Number(b.sdki_id) : null,
                kode_sdki,
                nama_diagnosa,
                String(b.kode_slki || "").trim(),
                nama_luaran,
                target_luaran,
                clampScale(b.skala_awal, 2),
                clampScale(b.skala_target, 5),
                clampScale(b.skala_capaian, 3),
                String(b.kode_siki || "").trim(),
                nama_intervensi,
                intervensi_siki,
                String(b.implementasi || "").trim(),
                String(b.soap_s || "").trim(),
                String(b.soap_o || "").trim(),
                String(b.soap_a || "").trim(),
                String(b.soap_p || "").trim(),
                status_masalah,
                id,
            ]
        );

        if (result.rows.length === 0) {
            return NextResponse.json(
                { error: "Catatan asuhan keperawatan tidak ditemukan" },
                { status: 404 }
            );
        }

        const summary = await getAskepSummary();
        return NextResponse.json({ item: result.rows[0], summary });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("PUT /api/keperawatan/asuhan-keperawatan error:", err);
        return NextResponse.json(
            { error: "Gagal memperbarui asuhan keperawatan", detail: err.message },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest) {
    const auth = authorizePerawat(request);
    if (auth.error) return auth.error;

    try {
        await ensureAskepSchema();
        const { searchParams } = new URL(request.url);
        const id = Number(searchParams.get("id"));

        if (!id) {
            return NextResponse.json({ error: "Parameter id wajib diisi" }, { status: 400 });
        }

        const delRes = await pool.query(
            `DELETE FROM asuhan_keperawatan WHERE id = $1 RETURNING id`,
            [id]
        );
        if (delRes.rows.length === 0) {
            return NextResponse.json(
                { error: "Catatan asuhan keperawatan tidak ditemukan" },
                { status: 404 }
            );
        }

        const summary = await getAskepSummary();
        return NextResponse.json({ message: "Catatan asuhan keperawatan berhasil dihapus", summary });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("DELETE /api/keperawatan/asuhan-keperawatan error:", err);
        return NextResponse.json(
            { error: "Gagal menghapus asuhan keperawatan", detail: err.message },
            { status: 500 }
        );
    }
}
