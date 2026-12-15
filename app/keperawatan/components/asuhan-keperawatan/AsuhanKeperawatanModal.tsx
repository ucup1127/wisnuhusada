"use client";

import React, { useState, useMemo } from "react";
import { ClipboardList, Save, LogOut, X, Activity, Sparkles } from "lucide-react";
import type {
    AskepPatientOption,
    AsuhanKeperawatanItem,
    MasterSdkiItem,
} from "@/app/api/keperawatan/asuhan-keperawatan/route";
import SearchableSelect from "../shared/SearchableSelect";

export type AskepFormPayload = {
    id?: number;
    sumber_layanan: string;
    no_admisi: string;
    nomor_rm: string;
    nama_pasien: string;
    unit_layanan: string;
    tanggal_iso: string;
    jam_catat: string;
    shift: "Pagi" | "Siang" | "Malam";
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
};

type AsuhanKeperawatanModalProps = {
    mode: "create" | "edit";
    isNight: boolean;
    userName: string;
    data: AsuhanKeperawatanItem | null;
    patientOptions: AskepPatientOption[];
    sdkiOptions: MasterSdkiItem[];
    saving: boolean;
    onClose: () => void;
    onSave: (payload: AskepFormPayload, isEdit: boolean) => Promise<void>;
};

const SHIFT_OPTIONS = [
    { value: "Pagi", label: "Pagi (07:00 - 14:00)" },
    { value: "Siang", label: "Siang (14:00 - 21:00)" },
    { value: "Malam", label: "Malam (21:00 - 07:00)" },
];

const STATUS_MASALAH_OPTIONS: Array<"Teratasi" | "Teratasi Sebagian" | "Belum Teratasi"> = [
    "Teratasi",
    "Teratasi Sebagian",
    "Belum Teratasi",
];

const SKALA_OPTIONS = [
    { value: 1, label: "1 - Menurun / Memburuk" },
    { value: 2, label: "2 - Cukup Menurun" },
    { value: 3, label: "3 - Sedang" },
    { value: 4, label: "4 - Cukup Meningkat / Membaik" },
    { value: 5, label: "5 - Meningkat / Membaik" },
];

function getDefaultDateAndShift(): {
    tanggal_iso: string;
    jam_catat: string;
    shift: "Pagi" | "Siang" | "Malam";
} {
    const now = new Date();
    const tanggal_iso = now.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
    const jam_catat = now.toLocaleTimeString("en-GB", {
        timeZone: "Asia/Jakarta",
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
    });
    const hour = Number(
        now.toLocaleTimeString("en-GB", {
            timeZone: "Asia/Jakarta",
            hour12: false,
            hour: "2-digit",
        })
    );
    const shift: "Pagi" | "Siang" | "Malam" =
        hour >= 7 && hour < 14 ? "Pagi" : hour >= 14 && hour < 21 ? "Siang" : "Malam";
    return { tanggal_iso, jam_catat, shift };
}

export default function AsuhanKeperawatanModal({
    mode,
    isNight,
    userName,
    data,
    patientOptions,
    sdkiOptions,
    saving,
    onClose,
    onSave,
}: AsuhanKeperawatanModalProps) {
    const isEdit = mode === "edit";

    const [selectedPatientKey, setSelectedPatientKey] = useState(() => {
        if (!data) return "";
        const found = patientOptions.find((p) => p.no_admisi === data.no_admisi);
        return found?.key || "";
    });

    const [form, setForm] = useState<AskepFormPayload>(() => {
        if (data) {
            return {
                id: data.id,
                sumber_layanan: data.sumber_layanan || "Rawat Inap",
                no_admisi: data.no_admisi,
                nomor_rm: data.nomor_rm,
                nama_pasien: data.nama_pasien,
                unit_layanan: data.unit_layanan,
                tanggal_iso: data.tanggal_iso,
                jam_catat: data.jam_catat || "08:00",
                shift: data.shift || "Pagi",
                keluhan_utama: data.keluhan_utama || "",
                tekanan_darah: data.tekanan_darah || "",
                nadi: data.nadi || "",
                suhu: data.suhu || "",
                rr: data.rr || "",
                spo2: data.spo2 || "",
                pengkajian_ringkas: data.pengkajian_ringkas || "",
                sdki_id: data.sdki_id,
                kode_sdki: data.kode_sdki,
                nama_diagnosa: data.nama_diagnosa,
                kode_slki: data.kode_slki || "",
                nama_luaran: data.nama_luaran,
                target_luaran: data.target_luaran,
                skala_awal: data.skala_awal || 2,
                skala_target: data.skala_target || 5,
                skala_capaian: data.skala_capaian || 3,
                kode_siki: data.kode_siki || "",
                nama_intervensi: data.nama_intervensi,
                intervensi_siki: data.intervensi_siki,
                implementasi: data.implementasi || "",
                soap_s: data.soap_s || "",
                soap_o: data.soap_o || "",
                soap_a: data.soap_a || "",
                soap_p: data.soap_p || "",
                status_masalah: data.status_masalah || "Teratasi Sebagian",
            };
        }
        const def = getDefaultDateAndShift();
        return {
            sumber_layanan: "Rawat Inap",
            no_admisi: "",
            nomor_rm: "",
            nama_pasien: "",
            unit_layanan: "",
            tanggal_iso: def.tanggal_iso,
            jam_catat: def.jam_catat,
            shift: def.shift,
            keluhan_utama: "",
            tekanan_darah: "",
            nadi: "",
            suhu: "",
            rr: "",
            spo2: "",
            pengkajian_ringkas: "",
            sdki_id: null,
            kode_sdki: "",
            nama_diagnosa: "",
            kode_slki: "",
            nama_luaran: "",
            target_luaran: "",
            skala_awal: 2,
            skala_target: 5,
            skala_capaian: 3,
            kode_siki: "",
            nama_intervensi: "",
            intervensi_siki: "",
            implementasi: "",
            soap_s: "",
            soap_o: "",
            soap_a: "",
            soap_p: "",
            status_masalah: "Teratasi Sebagian",
        };
    });

    const patientSelectItems = useMemo(
        () =>
            patientOptions.map((p) => ({
                value: p.key,
                label: `[${p.sumber_layanan} - ${p.unit_layanan}] ${p.no_admisi} | RM ${p.nomor_rm} - ${p.nama_pasien}`,
            })),
        [patientOptions]
    );

    const sdkiSelectItems = useMemo(
        () =>
            sdkiOptions.map((s) => ({
                value: s.kode_sdki,
                label: `${s.kode_sdki} - ${s.nama_diagnosa} (${s.kategori})`,
            })),
        [sdkiOptions]
    );

    const selectedSdkiRef = useMemo(
        () => sdkiOptions.find((s) => s.kode_sdki === form.kode_sdki) || null,
        [sdkiOptions, form.kode_sdki]
    );

    const handleSelectPatient = (key: string) => {
        setSelectedPatientKey(key);
        const found = patientOptions.find((p) => p.key === key);
        if (!found) return;
        setForm((prev) => ({
            ...prev,
            sumber_layanan: found.sumber_layanan,
            no_admisi: found.no_admisi,
            nomor_rm: found.nomor_rm,
            nama_pasien: found.nama_pasien,
            unit_layanan: found.unit_layanan,
            keluhan_utama: prev.keluhan_utama || found.keluhan_awal || "",
        }));
    };

    const handleSelectSdki = (kodeSdki: string) => {
        const found = sdkiOptions.find((s) => s.kode_sdki === kodeSdki);
        if (!found) return;
        setForm((prev) => ({
            ...prev,
            sdki_id: found.id,
            kode_sdki: found.kode_sdki,
            nama_diagnosa: found.nama_diagnosa,
            kode_slki: found.kode_slki,
            nama_luaran: found.nama_luaran,
            target_luaran: found.kriteria_hasil_default,
            kode_siki: found.kode_siki,
            nama_intervensi: found.nama_intervensi,
            intervensi_siki: found.intervensi_default,
            soap_a: prev.soap_a || `${found.kode_sdki} ${found.nama_diagnosa} teratasi sebagian.`,
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (
            !form.no_admisi ||
            !form.kode_sdki ||
            !form.nama_luaran ||
            !form.target_luaran ||
            !form.nama_intervensi ||
            !form.intervensi_siki
        ) {
            return;
        }
        await onSave(form, isEdit);
    };

    const boxClass = isNight
        ? "bg-[#171b1f] text-stone-100 border-stone-700"
        : "bg-white text-stone-800 border-stone-300";

    const readonlyBoxClass = isNight
        ? "bg-stone-900 text-stone-300 border-stone-700"
        : "bg-stone-200/80 text-stone-700 border-stone-300";

    const sectionCardClass = isNight
        ? "bg-black/25 border-stone-800"
        : "bg-stone-100/80 border-stone-300";

    const canSubmit =
        !saving &&
        Boolean(form.no_admisi) &&
        Boolean(form.kode_sdki) &&
        Boolean(form.nama_luaran.trim()) &&
        Boolean(form.target_luaran.trim()) &&
        Boolean(form.nama_intervensi.trim()) &&
        Boolean(form.intervensi_siki.trim());

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-5xl rounded-xl overflow-hidden shadow-[0_25px_60px_rgba(0,0,0,0.65)] my-auto border border-t-4 border-t-emerald-600 ${
                    isNight
                        ? "skeuo-metal-dark text-stone-200 border-stone-700"
                        : "bg-white text-stone-800 border-stone-300"
                }`}
            >
                {/* Header Modal */}
                <div
                    className={`px-6 py-3.5 border-b flex items-center justify-between ${
                        isNight ? "border-stone-800 bg-black/30" : "border-stone-200 bg-stone-50"
                    }`}
                >
                    <div className="flex items-center gap-2 font-bold text-sm">
                        <ClipboardList className="w-4 h-4 text-[#2b7bba]" />
                        <span>
                            {isEdit
                                ? "Ubah Asuhan Keperawatan (SDKI - SLKI - SIKI)"
                                : "Tambah Asuhan Keperawatan (SDKI - SLKI - SIKI)"}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1 rounded hover:bg-stone-500/15 text-stone-400 hover:text-stone-600 cursor-pointer"
                        aria-label="Tutup modal"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Form Modal */}
                <form
                    onSubmit={handleSubmit}
                    className="p-5 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto"
                >
                    {/* BLOK 1: IDENTITAS PASIEN & SHIFT */}
                    <div className={`p-4 rounded-xl border space-y-3 ${sectionCardClass}`}>
                        <div className="text-xs font-bold uppercase tracking-wider text-[#2b7bba]">
                            1. Identitas Pasien & Waktu Pencatatan
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                            <label className="md:col-span-3 text-xs font-bold">
                                Pasien Aktif (IGD / Ranap) <span className="text-red-500">*</span>
                            </label>
                            <div className="md:col-span-9">
                                {isEdit ? (
                                    <input
                                        type="text"
                                        readOnly
                                        value={`[${form.sumber_layanan} - ${form.unit_layanan}] ${form.no_admisi} | RM ${form.nomor_rm} - ${form.nama_pasien}`}
                                        className={`w-full rounded border px-3 py-2 text-xs font-mono ${readonlyBoxClass}`}
                                    />
                                ) : (
                                    <SearchableSelect
                                        value={selectedPatientKey}
                                        placeholder="-- Pilih Pasien Aktif IGD / Rawat Inap --"
                                        options={patientSelectItems}
                                        isNight={isNight}
                                        onChange={handleSelectPatient}
                                    />
                                )}
                            </div>
                        </div>

                        {form.no_admisi && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
                                <div className={`p-2 rounded border ${readonlyBoxClass}`}>
                                    <div className="opacity-65">No. Admisi</div>
                                    <div className="font-bold">{form.no_admisi}</div>
                                </div>
                                <div className={`p-2 rounded border ${readonlyBoxClass}`}>
                                    <div className="opacity-65">No. RM</div>
                                    <div className="font-bold">{form.nomor_rm}</div>
                                </div>
                                <div className={`p-2 rounded border ${readonlyBoxClass}`}>
                                    <div className="opacity-65">Unit Layanan</div>
                                    <div className="font-bold truncate">{form.unit_layanan}</div>
                                </div>
                                <div className={`p-2 rounded border ${readonlyBoxClass}`}>
                                    <div className="opacity-65">Perawat Pengisi</div>
                                    <div className="font-bold truncate">
                                        {isEdit && data ? data.nama_perawat : userName}
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                                <label className="block text-xs font-bold mb-1">Tanggal</label>
                                <input
                                    type="date"
                                    value={form.tanggal_iso}
                                    onChange={(e) =>
                                        setForm((prev) => ({ ...prev, tanggal_iso: e.target.value }))
                                    }
                                    className={`w-full rounded border px-3 py-2 text-xs ${boxClass}`}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold mb-1">Jam Catat</label>
                                <input
                                    type="time"
                                    value={form.jam_catat}
                                    onChange={(e) =>
                                        setForm((prev) => ({ ...prev, jam_catat: e.target.value }))
                                    }
                                    className={`w-full rounded border px-3 py-2 text-xs ${boxClass}`}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold mb-1">
                                    Shift <span className="text-red-500">*</span>
                                </label>
                                <SearchableSelect
                                    value={form.shift}
                                    placeholder="-- Pilih Shift --"
                                    options={SHIFT_OPTIONS}
                                    isNight={isNight}
                                    onChange={(val) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            shift: (val as "Pagi" | "Siang" | "Malam") || "Pagi",
                                        }))
                                    }
                                />
                            </div>
                        </div>
                    </div>

                    {/* BLOK 2: PENGKAJIAN & TANDA VITAL */}
                    <div className={`p-4 rounded-xl border space-y-3 ${sectionCardClass}`}>
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2b7bba]">
                            <Activity className="w-3.5 h-3.5" />
                            <span>2. Pengkajian Ringkas & Tanda-Tanda Vital (TTV)</span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                            <div>
                                <label className="block text-[11px] font-bold mb-1">TD (mmHg)</label>
                                <input
                                    type="text"
                                    value={form.tekanan_darah}
                                    onChange={(e) =>
                                        setForm((prev) => ({ ...prev, tekanan_darah: e.target.value }))
                                    }
                                    placeholder="120/80"
                                    className={`w-full rounded border px-2.5 py-1.5 text-xs font-mono ${boxClass}`}
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold mb-1">Nadi (x/mnt)</label>
                                <input
                                    type="text"
                                    value={form.nadi}
                                    onChange={(e) =>
                                        setForm((prev) => ({ ...prev, nadi: e.target.value }))
                                    }
                                    placeholder="84"
                                    className={`w-full rounded border px-2.5 py-1.5 text-xs font-mono ${boxClass}`}
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold mb-1">Suhu (°C)</label>
                                <input
                                    type="text"
                                    value={form.suhu}
                                    onChange={(e) =>
                                        setForm((prev) => ({ ...prev, suhu: e.target.value }))
                                    }
                                    placeholder="36.8"
                                    className={`w-full rounded border px-2.5 py-1.5 text-xs font-mono ${boxClass}`}
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold mb-1">RR (x/mnt)</label>
                                <input
                                    type="text"
                                    value={form.rr}
                                    onChange={(e) =>
                                        setForm((prev) => ({ ...prev, rr: e.target.value }))
                                    }
                                    placeholder="20"
                                    className={`w-full rounded border px-2.5 py-1.5 text-xs font-mono ${boxClass}`}
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold mb-1">SpO2 (%)</label>
                                <input
                                    type="text"
                                    value={form.spo2}
                                    onChange={(e) =>
                                        setForm((prev) => ({ ...prev, spo2: e.target.value }))
                                    }
                                    placeholder="98"
                                    className={`w-full rounded border px-2.5 py-1.5 text-xs font-mono ${boxClass}`}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-bold mb-1">Keluhan Utama</label>
                                <textarea
                                    rows={2}
                                    value={form.keluhan_utama}
                                    onChange={(e) =>
                                        setForm((prev) => ({ ...prev, keluhan_utama: e.target.value }))
                                    }
                                    placeholder="Keluhan subjektif utama pasien..."
                                    className={`w-full rounded border px-3 py-2 text-xs resize-y ${boxClass}`}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold mb-1">Pengkajian Ringkas</label>
                                <textarea
                                    rows={2}
                                    value={form.pengkajian_ringkas}
                                    onChange={(e) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            pengkajian_ringkas: e.target.value,
                                        }))
                                    }
                                    placeholder="Kesadaran, GCS, pemeriksaan fisik fokus, akses IV, dll..."
                                    className={`w-full rounded border px-3 py-2 text-xs resize-y ${boxClass}`}
                                />
                            </div>
                        </div>
                    </div>

                    {/* BLOK 3: DIAGNOSA SDKI - LUARAN SLKI - INTERVENSI SIKI */}
                    <div className={`p-4 rounded-xl border space-y-3.5 ${sectionCardClass}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-500">
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>3. Penetapan SDKI - SLKI - SIKI (Auto-Template)</span>
                            </div>
                            <span className="text-[11px] opacity-75">
                                Memilih diagnosa SDKI otomatis mengisi template SLKI & SIKI
                            </span>
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1">
                                Diagnosa Keperawatan (SDKI) <span className="text-red-500">*</span>
                            </label>
                            <SearchableSelect
                                value={form.kode_sdki}
                                placeholder="-- Pilih Diagnosa SDKI Standar PPNI --"
                                options={sdkiSelectItems}
                                isNight={isNight}
                                onChange={handleSelectSdki}
                            />
                            {selectedSdkiRef && (
                                <div
                                    className={`mt-2 p-2.5 rounded border text-[11px] space-y-1 ${
                                        isNight
                                            ? "bg-emerald-950/25 border-emerald-900/50 text-stone-300"
                                            : "bg-emerald-50 border-emerald-200 text-stone-700"
                                    }`}
                                >
                                    <div>
                                        <span className="font-bold">Definisi:</span>{" "}
                                        {selectedSdkiRef.definisi}
                                    </div>
                                    <div>
                                        <span className="font-bold">Gejala/Tanda Mayor:</span>{" "}
                                        {selectedSdkiRef.gejala_tanda_mayor}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {/* SLKI */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-bold">
                                        Luaran Keperawatan (SLKI) <span className="text-red-500">*</span>
                                    </label>
                                    {form.kode_slki && (
                                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#2b7bba]/15 text-[#2b7bba] font-bold">
                                            {form.kode_slki}
                                        </span>
                                    )}
                                </div>
                                <input
                                    type="text"
                                    value={form.nama_luaran}
                                    onChange={(e) =>
                                        setForm((prev) => ({ ...prev, nama_luaran: e.target.value }))
                                    }
                                    placeholder="Nama Luaran SLKI"
                                    className={`w-full rounded border px-3 py-1.5 text-xs font-semibold ${boxClass}`}
                                />
                                <textarea
                                    rows={5}
                                    value={form.target_luaran}
                                    onChange={(e) =>
                                        setForm((prev) => ({ ...prev, target_luaran: e.target.value }))
                                    }
                                    placeholder="Kriteria hasil & target luaran SLKI..."
                                    className={`w-full rounded border px-3 py-2 text-xs resize-y ${boxClass}`}
                                />

                                <div className="grid grid-cols-3 gap-2">
                                    <div>
                                        <label className="block text-[11px] font-bold mb-1">
                                            Skala Awal
                                        </label>
                                        <select
                                            value={form.skala_awal}
                                            onChange={(e) =>
                                                setForm((prev) => ({
                                                    ...prev,
                                                    skala_awal: Number(e.target.value),
                                                }))
                                            }
                                            className={`w-full rounded border px-2 py-1.5 text-xs ${boxClass}`}
                                        >
                                            {SKALA_OPTIONS.map((o) => (
                                                <option key={o.value} value={o.value}>
                                                    {o.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold mb-1">
                                            Skala Target
                                        </label>
                                        <select
                                            value={form.skala_target}
                                            onChange={(e) =>
                                                setForm((prev) => ({
                                                    ...prev,
                                                    skala_target: Number(e.target.value),
                                                }))
                                            }
                                            className={`w-full rounded border px-2 py-1.5 text-xs ${boxClass}`}
                                        >
                                            {SKALA_OPTIONS.map((o) => (
                                                <option key={o.value} value={o.value}>
                                                    {o.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold mb-1">
                                            Capaian
                                        </label>
                                        <select
                                            value={form.skala_capaian}
                                            onChange={(e) =>
                                                setForm((prev) => ({
                                                    ...prev,
                                                    skala_capaian: Number(e.target.value),
                                                }))
                                            }
                                            className={`w-full rounded border px-2 py-1.5 text-xs ${boxClass}`}
                                        >
                                            {SKALA_OPTIONS.map((o) => (
                                                <option key={o.value} value={o.value}>
                                                    {o.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {/* SIKI */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-bold">
                                        Intervensi Keperawatan (SIKI){" "}
                                        <span className="text-red-500">*</span>
                                    </label>
                                    {form.kode_siki && (
                                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 font-bold">
                                            {form.kode_siki}
                                        </span>
                                    )}
                                </div>
                                <input
                                    type="text"
                                    value={form.nama_intervensi}
                                    onChange={(e) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            nama_intervensi: e.target.value,
                                        }))
                                    }
                                    placeholder="Nama Intervensi SIKI"
                                    className={`w-full rounded border px-3 py-1.5 text-xs font-semibold ${boxClass}`}
                                />
                                <textarea
                                    rows={7}
                                    value={form.intervensi_siki}
                                    onChange={(e) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            intervensi_siki: e.target.value,
                                        }))
                                    }
                                    placeholder="Rencana intervensi (Observasi, Terapeutik, Edukasi, Kolaborasi)..."
                                    className={`w-full rounded border px-3 py-2 text-xs resize-y ${boxClass}`}
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1">
                                Implementasi Tindakan Keperawatan
                            </label>
                            <textarea
                                rows={2}
                                value={form.implementasi}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, implementasi: e.target.value }))
                                }
                                placeholder="Catatan tindakan keperawatan yang telah dilaksanakan kepada pasien..."
                                className={`w-full rounded border px-3 py-2 text-xs resize-y ${boxClass}`}
                            />
                        </div>
                    </div>

                    {/* BLOK 4: EVALUASI SOAP & STATUS MASALAH */}
                    <div className={`p-4 rounded-xl border space-y-3 ${sectionCardClass}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-purple-400">
                                4. Evaluasi Keperawatan (SOAP) & Status Masalah
                            </span>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-bold">Status Masalah:</span>
                                <select
                                    value={form.status_masalah}
                                    onChange={(e) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            status_masalah: e.target.value as
                                                | "Teratasi"
                                                | "Teratasi Sebagian"
                                                | "Belum Teratasi",
                                        }))
                                    }
                                    className={`rounded border px-2.5 py-1 text-xs font-bold ${boxClass}`}
                                >
                                    {STATUS_MASALAH_OPTIONS.map((st) => (
                                        <option key={st} value={st}>
                                            {st}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-bold mb-1">
                                    S (Subjektif)
                                </label>
                                <textarea
                                    rows={2}
                                    value={form.soap_s}
                                    onChange={(e) =>
                                        setForm((prev) => ({ ...prev, soap_s: e.target.value }))
                                    }
                                    placeholder="Respons / keluhan subjektif pasien setelah tindakan..."
                                    className={`w-full rounded border px-3 py-2 text-xs resize-y ${boxClass}`}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold mb-1">
                                    O (Objektif)
                                </label>
                                <textarea
                                    rows={2}
                                    value={form.soap_o}
                                    onChange={(e) =>
                                        setForm((prev) => ({ ...prev, soap_o: e.target.value }))
                                    }
                                    placeholder="Data objektif & tanda vital pasca implementasi..."
                                    className={`w-full rounded border px-3 py-2 text-xs resize-y ${boxClass}`}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold mb-1">
                                    A (Analisis / Assesment)
                                </label>
                                <textarea
                                    rows={2}
                                    value={form.soap_a}
                                    onChange={(e) =>
                                        setForm((prev) => ({ ...prev, soap_a: e.target.value }))
                                    }
                                    placeholder="Analisis status pencapaian diagnosa keperawatan..."
                                    className={`w-full rounded border px-3 py-2 text-xs resize-y ${boxClass}`}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold mb-1">
                                    P (Planning / Rencana Tindak Lanjut)
                                </label>
                                <textarea
                                    rows={2}
                                    value={form.soap_p}
                                    onChange={(e) =>
                                        setForm((prev) => ({ ...prev, soap_p: e.target.value }))
                                    }
                                    placeholder="Lanjutkan intervensi / modifikasi / hentikan intervensi..."
                                    className={`w-full rounded border px-3 py-2 text-xs resize-y ${boxClass}`}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Tombol Submit */}
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-stone-500/20">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={saving}
                            className="px-4 py-2 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-50"
                        >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>Batal</span>
                        </button>
                        <button
                            type="submit"
                            disabled={!canSubmit}
                            className="px-5 py-2 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-50"
                        >
                            <Save className="w-3.5 h-3.5" />
                            <span>
                                {saving
                                    ? "Menyimpan..."
                                    : isEdit
                                      ? "Simpan Perubahan"
                                      : "Simpan Askep"}
                            </span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
