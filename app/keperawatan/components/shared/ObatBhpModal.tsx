"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import type {
    ObatBhpItem,
    MasterObatBhpItem,
    RoomOption,
} from "@/app/api/keperawatan/obat-bhp/route";

export type ObatBhpFormPayload = {
    id?: number;
    unit_scope: "rajal" | "igd" | "ranap";
    kode_ruang: string;
    item_code: string;
    nama_barang: string;
    satuan: string;
    stok: number;
    keterangan: string;
};

type ObatBhpModalProps = {
    mode: "create" | "edit";
    scope: "rajal" | "igd" | "ranap";
    defaultKodeRuang: string;
    isNight: boolean;
    data: ObatBhpItem | null;
    rooms: RoomOption[];
    satuanOptions: string[];
    masterItems: MasterObatBhpItem[];
    saving?: boolean;
    onClose: () => void;
    onSave: (payload: ObatBhpFormPayload, isEdit: boolean) => Promise<void>;
};

export default function ObatBhpModal({
    mode,
    scope,
    defaultKodeRuang,
    isNight,
    data,
    rooms,
    satuanOptions,
    masterItems,
    saving = false,
    onClose,
    onSave,
}: ObatBhpModalProps) {
    const isEdit = mode === "edit";

    const [form, setForm] = useState<ObatBhpFormPayload>(() => {
        if (data) {
            return {
                id: data.id,
                unit_scope: data.unit_scope,
                kode_ruang: data.kode_ruang || "",
                item_code: data.item_code || "",
                nama_barang: data.nama_barang || "",
                satuan: data.satuan || "PCS",
                stok: Number(data.stok) || 0,
                keterangan: data.keterangan || "",
            };
        }
        return {
            unit_scope: scope,
            kode_ruang: defaultKodeRuang,
            item_code: "",
            nama_barang: "",
            satuan: satuanOptions[0] || "PCS",
            stok: 0,
            keterangan: "",
        };
    });

    const [pickerOpen, setPickerOpen] = useState(false);
    const [pickerSearch, setPickerSearch] = useState("");
    const [manualMode, setManualMode] = useState(isEdit);
    const pickerRef = useRef<HTMLDivElement>(null);
    const pickerInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
                setPickerOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const filteredMaster = useMemo(() => {
        const q = pickerSearch.trim().toLowerCase();
        if (!q) return masterItems;
        return masterItems.filter(
            (m) =>
                m.item_code.toLowerCase().includes(q) ||
                m.nama_barang.toLowerCase().includes(q)
        );
    }, [masterItems, pickerSearch]);

    const handlePickMaster = (item: MasterObatBhpItem) => {
        setForm((prev) => ({
            ...prev,
            item_code: item.item_code,
            nama_barang: item.nama_barang,
            satuan: item.satuan || prev.satuan,
        }));
        setPickerOpen(false);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.item_code.trim() || !form.nama_barang.trim()) return;
        await onSave(
            {
                ...form,
                item_code: form.item_code.trim(),
                nama_barang: form.nama_barang.trim(),
            },
            isEdit
        );
    };

    const availableSatuan =
        satuanOptions.length > 0 ? satuanOptions : ["PCS", "AMPUL", "TABLET", "SET", "BUNGKUS"];

    const boxClass = isNight
        ? "bg-[#171b1f] text-stone-100 border-stone-700"
        : "bg-white text-stone-800 border-stone-300";

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-2xl rounded-xl shadow-[0_25px_60px_rgba(0,0,0,0.65)] my-auto border ${
                    isNight
                        ? "skeuo-metal-dark text-stone-200 border-stone-700"
                        : "bg-white text-stone-800 border-stone-300"
                }`}
            >
                {/* Header Modal */}
                <div
                    className={`px-6 py-4 border-b flex items-center justify-between ${
                        isNight ? "border-stone-800" : "border-stone-200"
                    }`}
                >
                    <h3 className="text-lg font-medium">
                        {isEdit ? "Edit Item diruang" : "Tambah Item diruang"}
                    </h3>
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
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* Pilih Obat / BHP (Select2 Searchable) */}
                    {!isEdit && (
                        <div className="space-y-1.5" ref={pickerRef}>
                            <div className="flex items-center justify-between">
                                <label className="text-xs font-bold block">
                                    Pilih Obat / BHP
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setManualMode((prev) => !prev)}
                                    className="text-[11px] font-medium text-[#2b7bba] hover:underline cursor-pointer"
                                >
                                    {manualMode ? "Tutup input manual" : "+ Input manual item baru"}
                                </button>
                            </div>

                            <div className="relative">
                                <div
                                    onClick={() => {
                                        const next = !pickerOpen;
                                        setPickerOpen(next);
                                        if (next) {
                                            setTimeout(() => pickerInputRef.current?.focus(), 0);
                                        }
                                    }}
                                    role="combobox"
                                    aria-expanded={pickerOpen}
                                    aria-controls="obat-bhp-picker-list"
                                    tabIndex={0}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                            e.preventDefault();
                                            setPickerOpen((prev) => !prev);
                                        }
                                    }}
                                    className={`w-full rounded border px-3 py-2.5 text-xs flex items-center justify-between gap-2 cursor-pointer ${boxClass}`}
                                >
                                    <span
                                        className={
                                            form.nama_barang ? "font-medium" : "text-stone-400"
                                        }
                                    >
                                        {form.nama_barang
                                            ? `${form.item_code} — ${form.nama_barang}`
                                            : "masukkan nama obat"}
                                    </span>
                                    <ChevronDown
                                        className={`w-4 h-4 text-stone-400 transition-transform ${
                                            pickerOpen ? "rotate-180" : ""
                                        }`}
                                    />
                                </div>

                                {pickerOpen && (
                                    <div
                                        id="obat-bhp-picker-list"
                                        role="listbox"
                                        className={`absolute left-0 right-0 mt-1 rounded border shadow-xl z-50 overflow-hidden ${boxClass}`}
                                    >
                                        <div
                                            className={`p-2 border-b flex items-center gap-2 ${
                                                isNight ? "border-stone-700" : "border-stone-200"
                                            }`}
                                        >
                                            <Search className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                                            <input
                                                ref={pickerInputRef}
                                                type="text"
                                                value={pickerSearch}
                                                onChange={(e) => setPickerSearch(e.target.value)}
                                                placeholder="Cari kode atau nama obat / BHP..."
                                                className="w-full bg-transparent text-xs focus:outline-none"
                                            />
                                        </div>

                                        <div className="max-h-56 overflow-y-auto divide-y divide-stone-500/15">
                                            {filteredMaster.length === 0 ? (
                                                <div className="px-3 py-2.5 text-xs opacity-70">
                                                    Obat/BHP tidak ditemukan. Gunakan &quot;+ Input manual item baru&quot;.
                                                </div>
                                            ) : (
                                                filteredMaster.map((item) => (
                                                    <button
                                                        key={item.item_code}
                                                        type="button"
                                                        role="option"
                                                        aria-selected={
                                                            form.item_code === item.item_code
                                                        }
                                                        onClick={() => handlePickMaster(item)}
                                                        className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 cursor-pointer ${
                                                            isNight
                                                                ? "hover:bg-[#5bc0eb]/15"
                                                                : "hover:bg-sky-50"
                                                        }`}
                                                    >
                                                        <div>
                                                            <div className="font-semibold">
                                                                {item.nama_barang}
                                                            </div>
                                                            <div className="text-[10px] font-mono opacity-70">
                                                                {item.item_code} • {item.satuan}
                                                            </div>
                                                        </div>
                                                        <span className="text-[10px] font-mono text-[#2b7bba]">
                                                            Pilih
                                                        </span>
                                                    </button>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Detail / Edit Fields (tampil saat Edit atau Input Manual, atau untuk Ruangan/Stok) */}
                    {(isEdit || manualMode) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <div className="space-y-1">
                                <label className="text-xs font-bold block">
                                    Item Code <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={form.item_code}
                                    onChange={(e) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            item_code: e.target.value,
                                        }))
                                    }
                                    placeholder="Contoh: B0000000332"
                                    className={`w-full rounded border px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/40 ${boxClass}`}
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold block">
                                    Nama Barang <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={form.nama_barang}
                                    onChange={(e) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            nama_barang: e.target.value,
                                        }))
                                    }
                                    placeholder="Nama obat / BHP"
                                    className={`w-full rounded border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/40 ${boxClass}`}
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold block">Ruangan / Poli</label>
                                <select
                                    value={form.kode_ruang}
                                    onChange={(e) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            kode_ruang: e.target.value,
                                        }))
                                    }
                                    className={`w-full rounded border px-3 py-2 text-xs focus:outline-none cursor-pointer ${boxClass}`}
                                >
                                    <option value="">Umum / Semua Ruangan</option>
                                    {rooms.map((room) => (
                                        <option key={room.id} value={room.kode_ruang}>
                                            {room.nama_ruang}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                    <label className="text-xs font-bold block">Satuan</label>
                                    <select
                                        value={form.satuan}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                satuan: e.target.value,
                                            }))
                                        }
                                        className={`w-full rounded border px-2.5 py-2 text-xs focus:outline-none cursor-pointer ${boxClass}`}
                                    >
                                        {availableSatuan.map((sat) => (
                                            <option key={sat} value={sat}>
                                                {sat}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold block">Stok</label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={form.stok}
                                        onChange={(e) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                stok: Number(e.target.value) || 0,
                                            }))
                                        }
                                        className={`w-full rounded border px-2.5 py-2 text-xs font-mono focus:outline-none ${boxClass}`}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Tombol Submit di kanan bawah sesuai contoh */}
                    <div className="flex items-center justify-end gap-2 pt-2">
                        {isEdit && (
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={saving}
                                className="px-4 py-2 rounded border border-stone-400/60 text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                                Batal
                            </button>
                        )}
                        <button
                            type="submit"
                            disabled={saving || !form.item_code.trim() || !form.nama_barang.trim()}
                            className="px-4 py-2.5 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold shadow cursor-pointer disabled:opacity-50 transition-colors"
                        >
                            {saving
                                ? "Menyimpan..."
                                : isEdit
                                  ? "Simpan Perubahan"
                                  : "Tambah Obat / BHP diruang"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
