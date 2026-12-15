"use client";

import React, { useState } from "react";
import { Table2, Save, LogOut, X } from "lucide-react";
import type {
    DiitMasterOption,
    OrderDiitItem,
    RanapPatientOption,
} from "@/app/api/keperawatan/order-diit/route";
import SearchableSelect from "../shared/SearchableSelect";

export type OrderDiitFormPayload = {
    id?: number;
    pasien_ranap_id: number | null;
    no_admisi: string;
    nama_pasien: string;
    dpjp: string;
    tanggal_iso?: string;
    waktu: string;
    diagnosa_primary: string;
    diagnosa_sekunder: string;
    jenis_diit: string;
    bentuk_makanan: string;
    frekuensi: string;
    volume: string;
    keterangan: string;
};

type OrderDiitModalProps = {
    mode: "create" | "edit";
    isNight: boolean;
    data: OrderDiitItem | null;
    ranapPatients: RanapPatientOption[];
    diitOptions: DiitMasterOption[];
    saving: boolean;
    onClose: () => void;
    onSave: (payload: OrderDiitFormPayload, isEdit: boolean) => Promise<void>;
};

const WAKTU_MODAL_OPTIONS = [
    { value: "Pagi (Perawat Malam)", label: "Pagi (Perawat Malam)" },
    { value: "Siang (Perawat Pagi)", label: "Siang (Perawat Pagi)" },
    { value: "Sore (Perawat Sore)", label: "Sore (Perawat Sore)" },
];

const BENTUK_MAKANAN_OPTIONS = [
    { value: "Nasi/NS", label: "Nasi/NS" },
    { value: "Nasi Tim/NT", label: "Nasi Tim/NT" },
    { value: "Bubur", label: "Bubur" },
    { value: "Bubur saring(halus)/BS", label: "Bubur saring(halus)/BS" },
    { value: "Cair", label: "Cair" },
];

function getNowDisplayIndo(): string {
    const now = new Date();
    const d = now.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
    const [yyyy, mm, dd] = d.split("-");
    const hhmmss = now.toLocaleTimeString("en-GB", {
        timeZone: "Asia/Jakarta",
        hour12: false,
    });
    return `${dd}-${mm}-${yyyy} ${hhmmss}`;
}

export default function OrderDiitModal({
    mode,
    isNight,
    data,
    ranapPatients,
    diitOptions,
    saving,
    onClose,
    onSave,
}: OrderDiitModalProps) {
    const isEdit = mode === "edit";
    const [displayTimestamp] = useState(() =>
        data?.tanggal ? data.tanggal : getNowDisplayIndo()
    );

    const [form, setForm] = useState<OrderDiitFormPayload>(() => {
        if (data) {
            return {
                id: data.id,
                pasien_ranap_id: data.pasien_ranap_id,
                no_admisi: data.no_admisi,
                nama_pasien: data.nama_pasien,
                dpjp: data.dpjp || "",
                waktu: data.waktu || "",
                diagnosa_primary: data.diagnosa_primary || "",
                diagnosa_sekunder: data.diagnosa_sekunder || "",
                jenis_diit: data.jenis_diit || "",
                bentuk_makanan: data.bentuk_makanan || "",
                frekuensi: data.frekuensi || "",
                volume: data.volume || "",
                keterangan: data.keterangan || "",
            };
        }
        return {
            pasien_ranap_id: null,
            no_admisi: "",
            nama_pasien: "",
            dpjp: "",
            waktu: "",
            diagnosa_primary: "",
            diagnosa_sekunder: "",
            jenis_diit: "",
            bentuk_makanan: "",
            frekuensi: "",
            volume: "",
            keterangan: "",
        };
    });

    const handleSelectPatient = (idStr: string) => {
        const pid = Number(idStr);
        const found = ranapPatients.find((p) => p.id === pid);
        if (!found) {
            setForm((prev) => ({
                ...prev,
                pasien_ranap_id: null,
                no_admisi: "",
                nama_pasien: "",
                dpjp: "",
                diagnosa_primary: "",
                diagnosa_sekunder: "",
            }));
            return;
        }
        setForm((prev) => ({
            ...prev,
            pasien_ranap_id: found.id,
            no_admisi: found.no_admisi,
            nama_pasien: found.nama_pasien,
            dpjp: found.dpjp || "",
            diagnosa_primary: found.diagnosa_primary || prev.diagnosa_primary,
            diagnosa_sekunder: found.diagnosa_sekunder || prev.diagnosa_sekunder,
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (
            !form.no_admisi ||
            !form.waktu ||
            !form.jenis_diit ||
            !form.bentuk_makanan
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

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-3xl rounded-xl overflow-hidden shadow-[0_25px_60px_rgba(0,0,0,0.65)] my-auto border border-t-4 border-t-emerald-600 ${
                    isNight
                        ? "skeuo-metal-dark text-stone-200 border-stone-700"
                        : "bg-white text-stone-800 border-stone-300"
                }`}
            >
                {/* Header Modal */}
                <div
                    className={`px-6 py-3.5 border-b flex items-center justify-between ${
                        isNight ? "border-stone-800" : "border-stone-200"
                    }`}
                >
                    <div className="flex items-center gap-2 font-bold text-sm">
                        <Table2 className="w-4 h-4 text-[#2b7bba]" />
                        <span>
                            {isEdit ? "Ubah Data Order Diit" : "Tambah Data Order Diit"}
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
                    className="p-6 space-y-3.5 max-h-[78vh] overflow-y-auto"
                >
                    {/* Nama Pasien */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <label className="sm:col-span-3 text-xs font-bold">
                            Nama Pasien <span className="text-red-500">*</span>
                        </label>
                        <div className="sm:col-span-9">
                            {isEdit ? (
                                <input
                                    type="text"
                                    readOnly
                                    value={`${form.no_admisi} - ${form.nama_pasien}`}
                                    className={`w-full rounded border px-3 py-2 text-xs ${readonlyBoxClass}`}
                                />
                            ) : (
                                <select
                                    required
                                    value={form.pasien_ranap_id || ""}
                                    onChange={(e) => handleSelectPatient(e.target.value)}
                                    className={`w-full rounded border px-3 py-2 text-xs cursor-pointer focus:outline-none ${boxClass}`}
                                >
                                    <option value="">-- Pilih Pasien Rawat Inap --</option>
                                    {ranapPatients.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.no_admisi} | {p.nomor_rm} - {p.nama_pasien}
                                        </option>
                                    ))}
                                </select>
                            )}
                        </div>
                    </div>

                    {/* DPJP */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <span className="sm:col-span-3 text-xs font-bold">DPJP</span>
                        <div className="sm:col-span-9 text-xs font-medium">
                            {form.dpjp || "-"}
                        </div>
                    </div>

                    {/* Tanggal */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <span className="sm:col-span-3 text-xs font-bold">Tanggal</span>
                        <div className="sm:col-span-5">
                            <input
                                type="text"
                                readOnly
                                value={displayTimestamp}
                                className={`w-full rounded border px-3 py-2 text-xs font-mono ${readonlyBoxClass}`}
                            />
                        </div>
                    </div>

                    {/* Waktu */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <label className="sm:col-span-3 text-xs font-bold">
                            Waktu <span className="text-red-500">*</span>
                        </label>
                        <div className="sm:col-span-9">
                            <SearchableSelect
                                value={form.waktu}
                                placeholder="-- Pilih waktu --"
                                options={WAKTU_MODAL_OPTIONS}
                                isNight={isNight}
                                onChange={(val) =>
                                    setForm((prev) => ({ ...prev, waktu: val }))
                                }
                            />
                        </div>
                    </div>

                    {/* Diagnosa Primary */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <label className="sm:col-span-3 text-xs font-bold">
                            Diagnosa Primary
                        </label>
                        <div className="sm:col-span-9">
                            <input
                                type="text"
                                value={form.diagnosa_primary}
                                onChange={(e) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        diagnosa_primary: e.target.value,
                                    }))
                                }
                                placeholder="Diagnosa primary (opsional)"
                                className={`w-full rounded border px-3 py-2 text-xs focus:outline-none ${boxClass}`}
                            />
                        </div>
                    </div>

                    {/* Diagnosa Skunder */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <label className="sm:col-span-3 text-xs font-bold">
                            Diagnosa Skunder
                        </label>
                        <div className="sm:col-span-9">
                            <input
                                type="text"
                                value={form.diagnosa_sekunder}
                                onChange={(e) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        diagnosa_sekunder: e.target.value,
                                    }))
                                }
                                placeholder="Diagnosa sekunder (opsional)"
                                className={`w-full rounded border px-3 py-2 text-xs focus:outline-none ${boxClass}`}
                            />
                        </div>
                    </div>

                    {/* Jenis Diit */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <label className="sm:col-span-3 text-xs font-bold">
                            Jenis Diit <span className="text-red-500">*</span>
                        </label>
                        <div className="sm:col-span-9">
                            <SearchableSelect
                                value={form.jenis_diit}
                                placeholder="-- Pilih Jenis Diit --"
                                options={diitOptions.map((d) => ({
                                    value: d.diit,
                                    label: `${d.diit} - (${d.diagnosa_medis || d.keterangan || "-"})`,
                                }))}
                                isNight={isNight}
                                onChange={(val) =>
                                    setForm((prev) => ({ ...prev, jenis_diit: val }))
                                }
                            />
                        </div>
                    </div>

                    {/* Bentuk Makanan */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <label className="sm:col-span-3 text-xs font-bold">
                            Bentuk Makanan <span className="text-red-500">*</span>
                        </label>
                        <div className="sm:col-span-9">
                            <SearchableSelect
                                value={form.bentuk_makanan}
                                placeholder="-- Pilih bentuk makanan --"
                                options={BENTUK_MAKANAN_OPTIONS}
                                isNight={isNight}
                                onChange={(val) =>
                                    setForm((prev) => ({ ...prev, bentuk_makanan: val }))
                                }
                            />
                        </div>
                    </div>

                    {/* Frekuensi */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <label className="sm:col-span-3 text-xs font-bold">Frekuensi</label>
                        <div className="sm:col-span-9">
                            <input
                                type="text"
                                value={form.frekuensi}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, frekuensi: e.target.value }))
                                }
                                placeholder="Frekuensi"
                                className={`w-full rounded border px-3 py-2 text-xs focus:outline-none ${boxClass}`}
                            />
                        </div>
                    </div>

                    {/* Volume */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <label className="sm:col-span-3 text-xs font-bold">Volume</label>
                        <div className="sm:col-span-9">
                            <input
                                type="text"
                                value={form.volume}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, volume: e.target.value }))
                                }
                                placeholder="Volume"
                                className={`w-full rounded border px-3 py-2 text-xs focus:outline-none ${boxClass}`}
                            />
                        </div>
                    </div>

                    {/* Keterangan */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
                        <label className="sm:col-span-3 text-xs font-bold pt-2">
                            Keterangan
                        </label>
                        <div className="sm:col-span-9">
                            <textarea
                                rows={3}
                                value={form.keterangan}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, keterangan: e.target.value }))
                                }
                                placeholder="Keterangan"
                                className={`w-full rounded border px-3 py-2 text-xs focus:outline-none resize-y ${boxClass}`}
                            />
                        </div>
                    </div>

                    {/* Tombol Submit */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2">
                        <div className="sm:col-start-4 sm:col-span-9 flex items-center gap-2">
                            <button
                                type="submit"
                                disabled={
                                    saving ||
                                    !form.no_admisi ||
                                    !form.waktu ||
                                    !form.jenis_diit ||
                                    !form.bentuk_makanan
                                }
                                className="px-4 py-2 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-50"
                            >
                                <Save className="w-3.5 h-3.5" />
                                <span>{saving ? "Menyimpan..." : isEdit ? "Ubah" : "Tambah"}</span>
                            </button>
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={saving}
                                className="px-4 py-2 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-50"
                            >
                                <LogOut className="w-3.5 h-3.5" />
                                <span>Kembali</span>
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}
