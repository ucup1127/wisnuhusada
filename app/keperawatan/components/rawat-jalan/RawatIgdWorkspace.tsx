"use client";

import React, { useState, useEffect } from "react";
import { fireSkeuoSwal } from "../../utils/swalSkeuo";
import { Send, CheckSquare, Plus, Save, Trash2, FileText } from "lucide-react";
import type {
    RawatIgdPatient,
    RawatIgdTindakanRow,
    TindakanMasterOption,
} from "@/app/api/keperawatan/rawat-igd/route";

type RawatIgdWorkspaceProps = {
    patient: RawatIgdPatient;
    tindakanOptions: TindakanMasterOption[];
    initialTab?: string;
    isNight: boolean;
    onBack: () => void;
    onUpdated: () => Promise<void>;
};

const TOP_ACTIONS = [
    { id: "kirim-rawat-inap", label: "Kirim Rawat Inap", variant: "indigo" as const },
    { id: "resep-obat", label: "Resep Obat", variant: "green" as const },
    { id: "penunjang-medis", label: "Penunjang Medis", variant: "indigo" as const },
    { id: "tindakan-medis", label: "Tindakan Medis", variant: "indigo" as const },
];

const CLINICAL_TABS = [
    { id: "anamnesa", label: "Anamnesa" },
    { id: "cppt", label: "CPPT" },
    { id: "diagnosa", label: "Diagnosa" },
    { id: "pelayanan", label: "Pelayanan" },
    { id: "bhp-bmhp", label: "BHP/BMHP" },
    { id: "hasil-radiologi", label: "Hasil Radiologi" },
    { id: "hasil-laboratorium", label: "Hasil Laboratorium" },
    { id: "berkas-uploads", label: "Berkas Uploads" },
    { id: "surat", label: "Surat" },
    { id: "persetujuan-tindakan", label: "Persetujuan Tindakan" },
    { id: "penolakan-tindakan", label: "Penolakan Tindakan" },
    { id: "resume-igd", label: "Resume IGD" },
];

function formatAgeText(birthDateStr: string, refDateStr: string): string {
    if (!birthDateStr) return "";
    const birth = new Date(`${birthDateStr}T00:00:00`);
    const ref = refDateStr
        ? new Date(refDateStr.replace(" ", "T"))
        : new Date("2026-12-13T00:00:00");
    if (Number.isNaN(birth.getTime()) || Number.isNaN(ref.getTime())) return "";

    let years = ref.getFullYear() - birth.getFullYear();
    let months = ref.getMonth() - birth.getMonth();
    let days = ref.getDate() - birth.getDate();

    if (days < 0) {
        months -= 1;
        const prevMonthDays = new Date(ref.getFullYear(), ref.getMonth(), 0).getDate();
        days += prevMonthDays;
    }
    if (months < 0) {
        years -= 1;
        months += 12;
    }
    return `${years} Tahun ${months} Bulan ${days} Hari`;
}

function formatIndoDateTime(tglMasuk: string): string {
    if (!tglMasuk) return "-";
    const [datePart, timePart] = tglMasuk.split(" ");
    const months = [
        "Januari",
        "Februari",
        "Maret",
        "April",
        "Mei",
        "Juni",
        "Juli",
        "Agustus",
        "September",
        "Oktober",
        "November",
        "Desember",
    ];
    const [y, m, d] = (datePart || "").split("-").map(Number);
    if (!y || !m || !d) return tglMasuk;
    const hm = (timePart || "").slice(0, 5);
    return `${d} ${months[m - 1]} ${y}${hm ? ` / ${hm}` : ""}`;
}

export default function RawatIgdWorkspace({
    patient,
    tindakanOptions,
    initialTab = "pelayanan",
    isNight,
    onBack,
    onUpdated,
}: RawatIgdWorkspaceProps) {
    const [activeSubTab, setActiveSubTab] = useState<string>(initialTab);
    const [keluhan, setKeluhan] = useState(patient.keluhan || "");
    const [diagnosa, setDiagnosa] = useState(patient.diagnosa || "");
    const [selectedKode, setSelectedKode] = useState(
        tindakanOptions[0]?.kd_tindakan || ""
    );
    const [tindakanRows, setTindakanRows] = useState<RawatIgdTindakanRow[]>([]);
    const [loadingTindakan, setLoadingTindakan] = useState(true);
    const [saving, setSaving] = useState(false);

    const refreshTindakan = async () => {
        try {
            const res = await fetch(
                `/api/keperawatan/rawat-igd?kunjunganId=${patient.id}`,
                { cache: "no-store" }
            );
            if (!res.ok) return;
            const data = (await res.json()) as { tindakanRows?: RawatIgdTindakanRow[] };
            if (Array.isArray(data.tindakanRows)) {
                setTindakanRows(data.tindakanRows);
            }
        } catch (err) {
            console.error("Gagal memuat tindakan IGD:", err);
        } finally {
            setLoadingTindakan(false);
        }
    };

    useEffect(() => {
        let active = true;
        fetch(`/api/keperawatan/rawat-igd?kunjunganId=${patient.id}`, {
            cache: "no-store",
        })
            .then((res) => (res.ok ? res.json() : null))
            .then((data: { tindakanRows?: RawatIgdTindakanRow[] } | null) => {
                if (!active || !data) return;
                if (Array.isArray(data.tindakanRows)) {
                    setTindakanRows(data.tindakanRows);
                }
            })
            .catch((err) => {
                console.error("Gagal memuat tindakan IGD:", err);
            })
            .finally(() => {
                if (active) setLoadingTindakan(false);
            });
        return () => {
            active = false;
        };
    }, [patient.id]);

    const handleAddTindakan = async () => {
        if (!selectedKode) return;
        setSaving(true);
        try {
            const res = await fetch("/api/keperawatan/rawat-igd", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    kunjungan_id: patient.id,
                    kd_tindakan: selectedKode,
                }),
            });
            if (!res.ok) {
                const errData = await res.json();
                await fireSkeuoSwal(isNight, {
                    icon: "error",
                    title: "Gagal Menambah Tindakan",
                    text: errData.error || "Terjadi kesalahan.",
                });
                return;
            }
            await refreshTindakan();
            await onUpdated();
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteTindakan = async (row: RawatIgdTindakanRow) => {
        const confirm = await fireSkeuoSwal(isNight, {
            title: "Hapus Tindakan IGD?",
            html: `Apakah Anda yakin ingin menghapus tindakan <b>${row.nm_tindakan}</b>?`,
            icon: "warning",
            tone: "danger",
            showCancelButton: true,
            confirmButtonText: "Ya, Hapus!",
            cancelButtonText: "Batal",
            reverseButtons: true,
        });

        if (!confirm.isConfirmed) return;

        const res = await fetch(`/api/keperawatan/rawat-igd?tindakanId=${row.id}`, {
            method: "DELETE",
        });
        if (res.ok) {
            await refreshTindakan();
            await onUpdated();
            await fireSkeuoSwal(isNight, {
                icon: "success",
                title: "Terhapus!",
                text: `Tindakan "${row.nm_tindakan}" berhasil dihapus.`,
                timer: 1500,
                showConfirmButton: false,
            });
        }
    };

    const handleSaveClinicalNote = async (field: "keluhan" | "diagnosa") => {
        setSaving(true);
        try {
            const payload =
                field === "keluhan"
                    ? { id: patient.id, keluhan }
                    : { id: patient.id, diagnosa };
            const res = await fetch("/api/keperawatan/rawat-igd", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            if (!res.ok) return;
            await onUpdated();
            await fireSkeuoSwal(isNight, {
                icon: "success",
                title: "Tersimpan",
                text:
                    field === "keluhan"
                        ? "Data anamnesa / keluhan diperbarui."
                        : "Diagnosa pasien diperbarui.",
                timer: 1500,
                showConfirmButton: false,
            });
        } finally {
            setSaving(false);
        }
    };

    const handleKeluarIgd = async () => {
        const confirm = await fireSkeuoSwal(isNight, {
            title: "Konfirmasi Keluar IGD?",
            html: `Tandai pasien <b>${patient.nama_pasien}</b> (${patient.nomor_rm}) sebagai <b>Sudah Keluar IGD</b>?`,
            icon: "question",
            tone: "amber",
            showCancelButton: true,
            confirmButtonText: "Ya, Keluar IGD",
            cancelButtonText: "Batal",
            reverseButtons: true,
        });

        if (!confirm.isConfirmed) return;

        setSaving(true);
        try {
            const res = await fetch("/api/keperawatan/rawat-igd", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: patient.id,
                    status_keluar: "Sudah Keluar IGD",
                }),
            });
            if (res.ok) {
                await onUpdated();
                await fireSkeuoSwal(isNight, {
                    icon: "success",
                    title: "Pasien Keluar IGD",
                    text: `${patient.nama_pasien} telah dipindahkan ke tab Sudah Keluar IGD.`,
                    timer: 1700,
                    showConfirmButton: false,
                });
                onBack();
            }
        } finally {
            setSaving(false);
        }
    };

    const panelClass = isNight
        ? "skeuo-metal-dark text-stone-200 border border-stone-800"
        : "skeuo-metal-light text-stone-800 border border-stone-400";

    const boxClass = isNight
        ? "bg-[#171b1f] text-stone-100 border-stone-700"
        : "bg-white text-stone-800 border-stone-300";

    const ageText = formatAgeText(patient.tanggal_lahir, patient.tgl_masuk);
    const activeTabLabel =
        TOP_ACTIONS.find((a) => a.id === activeSubTab)?.label ||
        CLINICAL_TABS.find((t) => t.id === activeSubTab)?.label ||
        "Pelayanan";

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* KOLOM KIRI: DATA PASIEN & INFO PASIEN */}
            <div className={`lg:col-span-4 rounded-xl p-4 space-y-5 ${panelClass}`}>
                {/* Box 1: Data Pasien */}
                <div className={`rounded-lg overflow-hidden border ${boxClass}`}>
                    <div className="bg-stone-500 text-white px-3.5 py-2 text-sm font-semibold">
                        Data Pasien
                    </div>
                    <table className="w-full text-xs border-collapse">
                        <tbody>
                            {[
                                { label: "No. Admisi", value: patient.no_admisi },
                                { label: "Nomor RM", value: patient.nomor_rm },
                                { label: "Nama Pasien", value: patient.nama_pasien },
                                { label: "No. Identitas Diri", value: patient.no_identitas || "-" },
                                { label: "Jenis Kelamin", value: patient.jenis_kelamin || "-" },
                                {
                                    label: "Tanggal Lahir",
                                    value: patient.tanggal_lahir || "-",
                                    subValue: ageText,
                                },
                                { label: "Alamat", value: patient.alamat || "-" },
                                { label: "Payor", value: patient.payor || "UMUM" },
                                { label: "Noka", value: patient.noka || "-" },
                            ].map((row) => (
                                <tr
                                    key={row.label}
                                    className={`border-b last:border-b-0 ${
                                        isNight ? "border-stone-800" : "border-stone-200"
                                    }`}
                                >
                                    <td className="w-36 px-3 py-2 font-bold align-top">
                                        {row.label}
                                    </td>
                                    <td className="px-3 py-2 align-top">
                                        <div>{row.value}</div>
                                        {row.subValue && (
                                            <div className="text-[11px] opacity-85 mt-0.5">
                                                {row.subValue}
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Box 2: Info Pasien */}
                <div className={`rounded-lg overflow-hidden border ${boxClass}`}>
                    <div className="bg-slate-800 text-white px-3.5 py-2 text-sm font-semibold">
                        Info Pasien
                    </div>
                    <table className="w-full text-xs border-collapse">
                        <tbody>
                            {[
                                { label: "Keluhan", value: keluhan || "-" },
                                { label: "Tgl. Masuk", value: formatIndoDateTime(patient.tgl_masuk) },
                                { label: "Dokter", value: patient.dokter },
                            ].map((row) => (
                                <tr
                                    key={row.label}
                                    className={`border-b last:border-b-0 ${
                                        isNight ? "border-stone-800" : "border-stone-200"
                                    }`}
                                >
                                    <td className="w-36 px-3 py-2 font-bold align-top">
                                        {row.label}
                                    </td>
                                    <td className="px-3 py-2 align-top">{row.value}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* KOLOM KANAN: AKSI UTAMA, 12 SUB-MENU KLINIS, KONTEN & GANTI PASIEN / KELUAR IGD */}
            <div className="lg:col-span-8 space-y-4">
                {/* Bar 4 Tombol Aksi Atas */}
                <div className={`rounded-xl p-3.5 ${panelClass}`}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                        {TOP_ACTIONS.map((btn) => {
                            const isSelected = activeSubTab === btn.id;
                            return (
                                <button
                                    key={btn.id}
                                    type="button"
                                    onClick={() => setActiveSubTab(btn.id)}
                                    className={`py-2.5 px-3 rounded text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow cursor-pointer transition-all ${
                                        btn.variant === "green"
                                            ? "bg-emerald-600 hover:bg-emerald-500"
                                            : "bg-[#5567c9] hover:bg-[#4758b5]"
                                    } ${isSelected ? "ring-2 ring-[#5bc0eb]" : ""}`}
                                >
                                    {btn.variant === "green" ? (
                                        <CheckSquare className="w-3.5 h-3.5 shrink-0" />
                                    ) : (
                                        <Send className="w-3.5 h-3.5 shrink-0" />
                                    )}
                                    <span className="truncate">{btn.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Container Menu Klinis + Workspace + Tombol Bawah */}
                <div className={`rounded-xl p-4 space-y-5 ${panelClass}`}>
                    {/* Grid 12 Tombol Tab Klinis */}
                    <div
                        className={`rounded-lg p-3 border ${
                            isNight
                                ? "bg-[#171b1f] border-stone-800"
                                : "bg-[#edf2f7] border-stone-300"
                        }`}
                    >
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                            {CLINICAL_TABS.map((tab) => {
                                const isActive = activeSubTab === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setActiveSubTab(tab.id)}
                                        className={`py-2 px-2.5 rounded text-xs font-medium text-center border transition-colors cursor-pointer ${
                                            isActive
                                                ? "bg-[#2b7bba] text-white border-[#2469a0] font-bold shadow-sm"
                                                : isNight
                                                  ? "bg-stone-900 text-stone-200 border-stone-700 hover:bg-stone-800"
                                                  : "bg-[#dce6f2] text-slate-700 border-slate-300 hover:bg-[#cfdceb]"
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Panel Konten Aktif */}
                    <div className={`rounded-lg border p-4 space-y-3 min-h-[220px] ${boxClass}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 border-stone-500/20">
                            <h4 className="text-xs font-bold uppercase tracking-wide flex items-center gap-1.5">
                                <FileText className="w-4 h-4 text-[#5567c9]" />
                                <span>{activeTabLabel}</span>
                            </h4>
                            <span className="text-[11px] font-mono opacity-75">
                                {patient.nama_pasien} ({patient.nomor_rm})
                            </span>
                        </div>

                        {activeSubTab === "anamnesa" ? (
                            <div className="space-y-3">
                                <label className="block text-xs font-bold">
                                    Keluhan / Anamnesa Awal
                                </label>
                                <textarea
                                    rows={3}
                                    value={keluhan}
                                    onChange={(e) => setKeluhan(e.target.value)}
                                    className={`w-full rounded border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/50 ${boxClass}`}
                                />
                                <div className="flex justify-end">
                                    <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() => handleSaveClinicalNote("keluhan")}
                                        className="px-4 py-2 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                    >
                                        <Save className="w-3.5 h-3.5" />
                                        <span>Simpan Anamnesa</span>
                                    </button>
                                </div>
                            </div>
                        ) : activeSubTab === "diagnosa" ? (
                            <div className="space-y-3">
                                <label className="block text-xs font-bold">
                                    Diagnosa Pasien IGD
                                </label>
                                <input
                                    type="text"
                                    value={diagnosa}
                                    onChange={(e) => setDiagnosa(e.target.value)}
                                    className={`w-full rounded border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/50 ${boxClass}`}
                                />
                                <div className="flex justify-end">
                                    <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() => handleSaveClinicalNote("diagnosa")}
                                        className="px-4 py-2 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                    >
                                        <Save className="w-3.5 h-3.5" />
                                        <span>Simpan Diagnosa</span>
                                    </button>
                                </div>
                            </div>
                        ) : activeSubTab === "pelayanan" || activeSubTab === "tindakan-medis" ? (
                            <div className="space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-xs font-semibold">
                                        Daftar Tindakan IGD ({tindakanRows.length})
                                    </span>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <select
                                            value={selectedKode}
                                            onChange={(e) => setSelectedKode(e.target.value)}
                                            aria-label="Pilih Tindakan IGD"
                                            className={`rounded border px-3 py-1.5 text-xs cursor-pointer ${boxClass}`}
                                        >
                                            {tindakanOptions.map((opt) => (
                                                <option key={opt.kd_tindakan} value={opt.kd_tindakan}>
                                                    {opt.kd_tindakan} — {opt.nm_tindakan} (Rp{" "}
                                                    {opt.tarif.toLocaleString("id-ID")})
                                                </option>
                                            ))}
                                        </select>
                                        <button
                                            type="button"
                                            onClick={handleAddTindakan}
                                            disabled={saving || !selectedKode}
                                            className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            <span>Tambah Tindakan</span>
                                        </button>
                                    </div>
                                </div>

                                <div className="rounded overflow-x-auto border border-stone-500/20">
                                    <table className="w-full text-left text-xs">
                                        <thead className="bg-stone-700 text-white font-bold">
                                            <tr>
                                                <th className="py-2 px-3 w-12">No</th>
                                                <th className="py-2 px-3">Kode</th>
                                                <th className="py-2 px-3">Nama Tindakan</th>
                                                <th className="py-2 px-3 text-right">Tarif</th>
                                                <th className="py-2 px-3">Petugas</th>
                                                <th className="py-2 px-3 w-16 text-center">Aksi</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-stone-500/15">
                                            {loadingTindakan ? (
                                                <tr>
                                                    <td
                                                        colSpan={6}
                                                        className="py-4 text-center opacity-70"
                                                    >
                                                        Memuat tindakan pasien...
                                                    </td>
                                                </tr>
                                            ) : tindakanRows.length === 0 ? (
                                                <tr>
                                                    <td
                                                        colSpan={6}
                                                        className="py-4 text-center opacity-70"
                                                    >
                                                        Belum ada tindakan tercatat.
                                                    </td>
                                                </tr>
                                            ) : (
                                                tindakanRows.map((row, idx) => (
                                                    <tr key={row.id}>
                                                        <td className="py-2 px-3 font-mono">
                                                            {idx + 1}
                                                        </td>
                                                        <td className="py-2 px-3 font-mono">
                                                            {row.kd_tindakan}
                                                        </td>
                                                        <td className="py-2 px-3 font-medium">
                                                            {row.nm_tindakan}
                                                        </td>
                                                        <td className="py-2 px-3 text-right font-mono">
                                                            Rp{" "}
                                                            {Number(row.tarif).toLocaleString(
                                                                "id-ID"
                                                            )}
                                                        </td>
                                                        <td className="py-2 px-3">
                                                            {row.petugas || "-"}
                                                        </td>
                                                        <td className="py-2 px-3 text-center">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleDeleteTindakan(row)
                                                                }
                                                                className="p-1.5 rounded bg-red-600 hover:bg-red-500 text-white cursor-pointer"
                                                                title="Hapus tindakan"
                                                                aria-label={`Hapus ${row.nm_tindakan}`}
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ) : (
                            <div className="py-8 text-center text-xs opacity-75">
                                Modul <strong>{activeTabLabel}</strong> untuk pasien{" "}
                                <strong>{patient.nama_pasien}</strong> ({patient.no_admisi}) siap
                                digunakan.
                            </div>
                        )}
                    </div>

                    {/* Bar 2 Tombol Bawah: Ganti Pasien & Keluar IGD */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onBack}
                            className="w-full py-3 rounded bg-red-600 hover:bg-red-500 text-white text-sm font-bold shadow cursor-pointer transition-colors"
                        >
                            Ganti Pasien
                        </button>
                        <button
                            type="button"
                            disabled={saving}
                            onClick={handleKeluarIgd}
                            className="w-full py-3 rounded bg-amber-500 hover:bg-amber-400 text-white text-sm font-bold shadow cursor-pointer transition-colors disabled:opacity-50"
                        >
                            Keluar IGD
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
