import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan } from "@/lib/auth-role";

export type TemplatePersetujuanTindakan = {
    id: number;
    nama_tindakan: string;
    diagnosa: string;
    dasar_diagnosa: string;
    tindakan_kedokteran: string;
    indikasi_tindakan: string;
    tata_cara: string;
    tujuan: string;
    resiko: string;
    komplikasi: string;
    prognosis: string;
    alternatif: string;
    lain_lain: string;
    created_at?: string;
    updated_at?: string;
};

const INITIAL_TEMPLATES: Omit<TemplatePersetujuanTindakan, "id" | "created_at" | "updated_at">[] = [
    {
        nama_tindakan: "Rawat Inap",
        diagnosa: "Rawat Inap",
        dasar_diagnosa: "Anamnesa, Pemeriksaan Fisik, Pemeriksaan Penunjang",
        tindakan_kedokteran: "",
        indikasi_tindakan: "Sesuai diagnosa",
        tata_cara: "SOP rawat inap",
        tujuan: "Observasi, pemeriksaan penunjang, dan tatalaksana lanjutan",
        resiko: "Perburukan",
        komplikasi: "Kematian",
        prognosis: "Dubia",
        alternatif: "",
        lain_lain: "-",
    },
    {
        nama_tindakan: "Rujuk",
        diagnosa: "Rujuk",
        dasar_diagnosa: "Anamnesa, Pemeriksaan Fisik, Pemeriksaan Penunjang",
        tindakan_kedokteran: "Rujukan ke Fasilitas Kesehatan Lanjutan",
        indikasi_tindakan: "Membutuhkan penanganan spesialistik / fasilitas lanjutan",
        tata_cara: "SOP rujukan pasien",
        tujuan: "Mendapatkan penanganan medis yang lebih optimal",
        resiko: "Perubahan kondisi selama transportasi",
        komplikasi: "Perburukan kondisi klinis",
        prognosis: "Dubia",
        alternatif: "Menunggu stabilisasi di ruang observasi",
        lain_lain: "-",
    },
    {
        nama_tindakan: "PEMBERIAN SURFAKTAN",
        diagnosa: "-",
        dasar_diagnosa: "Pemeriksaan fisik & foto thorax",
        tindakan_kedokteran: "Pemberian Surfaktan Eksogen",
        indikasi_tindakan: "Respiratory Distress Syndrome (RDS)",
        tata_cara: "Instilasi melalui ETT sesuai SOP NICU",
        tujuan: "Meningkatkan compliance paru dan oksigenasi",
        resiko: "Desaturasi sementara, bradikardia",
        komplikasi: "Perdarahan paru, pneumothorax",
        prognosis: "Dubia ad bonam",
        alternatif: "Dukungan ventilasi mekanik / CPAP",
        lain_lain: "-",
    },
    {
        nama_tindakan: "PEMASANGAN CPAP",
        diagnosa: "-",
        dasar_diagnosa: "Evaluasi klinis pernapasan & SpO2",
        tindakan_kedokteran: "Continuous Positive Airway Pressure (CPAP)",
        indikasi_tindakan: "Distress napas ringan hingga sedang",
        tata_cara: "Pemasangan nasal prong & pengaturan PEEP",
        tujuan: "Mempertahankan jalan napas tetap terbuka saat ekspirasi",
        resiko: "Iritasi mukosa hidung, distensi lambung",
        komplikasi: "Barotrauma, pneumothorax",
        prognosis: "Bonam",
        alternatif: "Oksigen nasal kanul / intubasi jika gagal",
        lain_lain: "-",
    },
    {
        nama_tindakan: "PEMASANGAN OROGASTRICTUBE / NASOGASTRICTUBE",
        diagnosa: "-",
        dasar_diagnosa: "Evaluasi refleks hisap / kondisi saluran cerna",
        tindakan_kedokteran: "Pemasangan OGT / NGT",
        indikasi_tindakan: "Kebutuhan nutrisi enteral atau dekompresi lambung",
        tata_cara: "Insersi selang melalui mulut atau hidung hingga lambung",
        tujuan: "Pemenuhan nutrisi atau pengeluaran cairan/udara lambung",
        resiko: "Mual, epistaksis ringan, iritasi mukosa",
        komplikasi: "Salah posisi ke saluran napas, aspirasi",
        prognosis: "Bonam",
        alternatif: "Nutrisi parenteral",
        lain_lain: "-",
    },
    {
        nama_tindakan: "PEMASANGAN UVC",
        diagnosa: "-",
        dasar_diagnosa: "Evaluasi akses vaskular neonatus",
        tindakan_kedokteran: "Umbilical Venous Catheter (UVC)",
        indikasi_tindakan: "Akses vena sentral segera pada neonatus",
        tata_cara: "Kanulasi vena umbilikalis secara steril",
        tujuan: "Pemberian cairan, obat-obatan, dan nutrisi parenteral",
        resiko: "Perdarahan ringan, malposisi kateter",
        komplikasi: "Infeksi, trombosis, emboli",
        prognosis: "Dubia ad bonam",
        alternatif: "Akses vena perifer",
        lain_lain: "-",
    },
    {
        nama_tindakan: "FOTOTERAPI",
        diagnosa: "NEONATAL JAUNDICE",
        dasar_diagnosa: "Pemeriksaan fisik ikterus & kadar bilirubin serum",
        tindakan_kedokteran: "Terapi Sinar (Fototerapi)",
        indikasi_tindakan: "Hiperbilirubinemia neonatorum",
        tata_cara: "Penyinaran dengan lampu fototerapi & pelindung mata",
        tujuan: "Menurunkan kadar bilirubin indirek dalam darah",
        resiko: "Dehidrasi ringan, ruam kulit, perubahan suhu",
        komplikasi: "Bronze baby syndrome, kerusakan retina bila pelindung lepas",
        prognosis: "Bonam",
        alternatif: "Transfusi tukar bila indikasi",
        lain_lain: "-",
    },
    {
        nama_tindakan: "INTUBASI ETT",
        diagnosa: "GAGAL NAFAS",
        dasar_diagnosa: "Pemeriksaan klinis & analisa gas darah",
        tindakan_kedokteran: "Intubasi Endotracheal Tube (ETT)",
        indikasi_tindakan: "Gagal napas akut / proteksi jalan napas",
        tata_cara: "Pemasangan pipa endotrakeal dengan laringoskopi",
        tujuan: "Menjamin patensi jalan napas dan ventilasi adekuat",
        resiko: "Trauma mukosa jalan napas, hipoksia sementara",
        komplikasi: "Intubasi esofagus, spasme laring, barotrauma",
        prognosis: "Dubia",
        alternatif: "Ventilasi non-invasif (NIV / CPAP)",
        lain_lain: "-",
    },
    {
        nama_tindakan: "PEMASANGAN VENTILATOR",
        diagnosa: "-",
        dasar_diagnosa: "Gagal napas berat / hasil AGD",
        tindakan_kedokteran: "Ventilasi Mekanik",
        indikasi_tindakan: "Ketidakmampuan mempertahankan ventilasi & oksigenasi spontan",
        tata_cara: "Menghubungkan ETT ke mesin ventilator sesuai parameter",
        tujuan: "Menunjang fungsi pernapasan hingga kondisi membaik",
        resiko: "Infeksi saluran napas, ketergantungan ventilator",
        komplikasi: "VAP, pneumothorax, hipotensi",
        prognosis: "Dubia",
        alternatif: "Bag-valve-mask sementara",
        lain_lain: "-",
    },
    {
        nama_tindakan: "INSERSI INTRAVENA",
        diagnosa: "-",
        dasar_diagnosa: "Kebutuhan terapi cairan / obat intravena",
        tindakan_kedokteran: "Pemasangan Infus / Kateter Vena Perifer",
        indikasi_tindakan: "Dehidrasi, pemberian obat injeksi, atau akses emergensi",
        tata_cara: "Pungsi vena perifer dengan IV catheter secara aseptik",
        tujuan: "Menyediakan akses cairan dan medikasi intravena",
        resiko: "Nyeri lokal, hematoma",
        komplikasi: "Flebitis, ekstravasasi, infeksi lokal",
        prognosis: "Bonam",
        alternatif: "Pemberian obat per oral / intramuskular",
        lain_lain: "-",
    },
];

let templateSchemaPromise: Promise<void> | null = null;

function ensureTableAndSeed(): Promise<void> {
    if (!templateSchemaPromise) {
        templateSchemaPromise = runEnsureTableAndSeed().catch((err) => {
            templateSchemaPromise = null;
            throw err;
        });
    }
    return templateSchemaPromise;
}

async function runEnsureTableAndSeed() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS template_persetujuan_tindakan (
            id SERIAL PRIMARY KEY,
            nama_tindakan VARCHAR(255) NOT NULL,
            diagnosa TEXT DEFAULT '',
            dasar_diagnosa TEXT DEFAULT '',
            tindakan_kedokteran TEXT DEFAULT '',
            indikasi_tindakan TEXT DEFAULT '',
            tata_cara TEXT DEFAULT '',
            tujuan TEXT DEFAULT '',
            resiko TEXT DEFAULT '',
            komplikasi TEXT DEFAULT '',
            prognosis TEXT DEFAULT '',
            alternatif TEXT DEFAULT '',
            lain_lain TEXT DEFAULT '',
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
        )
    `);

    const countRes = await pool.query<{ total: string }>(
        `SELECT COUNT(*)::text AS total FROM template_persetujuan_tindakan`
    );

    if (Number(countRes.rows[0]?.total || 0) === 0) {
        for (const item of INITIAL_TEMPLATES) {
            await pool.query(
                `INSERT INTO template_persetujuan_tindakan (
                    nama_tindakan, diagnosa, dasar_diagnosa, tindakan_kedokteran,
                    indikasi_tindakan, tata_cara, tujuan, resiko,
                    komplikasi, prognosis, alternatif, lain_lain
                ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
                [
                    item.nama_tindakan,
                    item.diagnosa,
                    item.dasar_diagnosa,
                    item.tindakan_kedokteran,
                    item.indikasi_tindakan,
                    item.tata_cara,
                    item.tujuan,
                    item.resiko,
                    item.komplikasi,
                    item.prognosis,
                    item.alternatif,
                    item.lain_lain,
                ]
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

export async function GET(request: NextRequest) {
    const authError = authorizePerawat(request);
    if (authError) return authError;

    try {
        await ensureTableAndSeed();
        const result = await pool.query<TemplatePersetujuanTindakan>(
            `SELECT id, nama_tindakan, diagnosa, dasar_diagnosa, tindakan_kedokteran,
                    indikasi_tindakan, tata_cara, tujuan, resiko, komplikasi,
                    prognosis, alternatif, lain_lain,
                    TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
                    TO_CHAR(updated_at, 'YYYY-MM-DD HH24:MI') AS updated_at
             FROM template_persetujuan_tindakan
             ORDER BY id ASC`
        );
        return NextResponse.json(result.rows);
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/template-persetujuan-tindakan error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data template persetujuan tindakan", detail: err.message },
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
        const nama_tindakan = (b.nama_tindakan || "").trim();
        if (!nama_tindakan) {
            return NextResponse.json({ error: "Nama Tindakan wajib diisi!" }, { status: 400 });
        }

        const result = await pool.query<TemplatePersetujuanTindakan>(
            `INSERT INTO template_persetujuan_tindakan (
                nama_tindakan, diagnosa, dasar_diagnosa, tindakan_kedokteran,
                indikasi_tindakan, tata_cara, tujuan, resiko,
                komplikasi, prognosis, alternatif, lain_lain, created_at, updated_at
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12, NOW(), NOW())
            RETURNING id, nama_tindakan, diagnosa, dasar_diagnosa, tindakan_kedokteran,
                      indikasi_tindakan, tata_cara, tujuan, resiko, komplikasi,
                      prognosis, alternatif, lain_lain,
                      TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
                      TO_CHAR(updated_at, 'YYYY-MM-DD HH24:MI') AS updated_at`,
            [
                nama_tindakan,
                b.diagnosa ?? "",
                b.dasar_diagnosa ?? "",
                b.tindakan_kedokteran ?? "",
                b.indikasi_tindakan ?? "",
                b.tata_cara ?? "",
                b.tujuan ?? "",
                b.resiko ?? "",
                b.komplikasi ?? "",
                b.prognosis ?? "",
                b.alternatif ?? "",
                b.lain_lain ?? "",
            ]
        );

        return NextResponse.json(result.rows[0], { status: 201 });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("POST /api/keperawatan/template-persetujuan-tindakan error:", err);
        return NextResponse.json(
            { error: "Gagal menyimpan template persetujuan tindakan", detail: err.message },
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
        const nama_tindakan = (b.nama_tindakan || "").trim();

        if (!id || !nama_tindakan) {
            return NextResponse.json(
                { error: "ID dan Nama Tindakan wajib diisi!" },
                { status: 400 }
            );
        }

        const result = await pool.query<TemplatePersetujuanTindakan>(
            `UPDATE template_persetujuan_tindakan SET
                nama_tindakan = $1,
                diagnosa = $2,
                dasar_diagnosa = $3,
                tindakan_kedokteran = $4,
                indikasi_tindakan = $5,
                tata_cara = $6,
                tujuan = $7,
                resiko = $8,
                komplikasi = $9,
                prognosis = $10,
                alternatif = $11,
                lain_lain = $12,
                updated_at = NOW()
             WHERE id = $13
             RETURNING id, nama_tindakan, diagnosa, dasar_diagnosa, tindakan_kedokteran,
                       indikasi_tindakan, tata_cara, tujuan, resiko, komplikasi,
                       prognosis, alternatif, lain_lain,
                       TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS created_at,
                       TO_CHAR(updated_at, 'YYYY-MM-DD HH24:MI') AS updated_at`,
            [
                nama_tindakan,
                b.diagnosa ?? "",
                b.dasar_diagnosa ?? "",
                b.tindakan_kedokteran ?? "",
                b.indikasi_tindakan ?? "",
                b.tata_cara ?? "",
                b.tujuan ?? "",
                b.resiko ?? "",
                b.komplikasi ?? "",
                b.prognosis ?? "",
                b.alternatif ?? "",
                b.lain_lain ?? "",
                id,
            ]
        );

        if (result.rows.length === 0) {
            return NextResponse.json({ error: "Data template tidak ditemukan" }, { status: 404 });
        }

        return NextResponse.json(result.rows[0]);
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("PUT /api/keperawatan/template-persetujuan-tindakan error:", err);
        return NextResponse.json(
            { error: "Gagal memperbarui template persetujuan tindakan", detail: err.message },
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

        await pool.query(`DELETE FROM template_persetujuan_tindakan WHERE id = $1`, [id]);
        return NextResponse.json({ message: "Template berhasil dihapus" });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("DELETE /api/keperawatan/template-persetujuan-tindakan error:", err);
        return NextResponse.json(
            { error: "Gagal menghapus template persetujuan tindakan", detail: err.message },
            { status: 500 }
        );
    }
}
