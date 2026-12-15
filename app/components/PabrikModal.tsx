"use client";

import React, { useState, useEffect } from "react";
import { Factory, Save, X } from "lucide-react";

export type Pabrik = {
    kode_pabrik: string;
    nama_pabrik: string;
    alamat: string;
    no_telp: string;
    kota: string;
    keterangan: string;
    created_at?: string;
    updated_at?: string;
};

type PabrikModalProps = {
    isOpen: boolean;
    isNight: boolean;
    editingData: Pabrik | null;
    nextKode: string;
    onClose: () => void;
    onSave: (data: Pabrik, isEdit: boolean) => void;
};

export default function PabrikModal({
    isOpen,
    isNight,
    editingData,
    nextKode,
    onClose,
    onSave,
}: PabrikModalProps) {
    const [form, setForm] = useState<Pabrik>({
        kode_pabrik: nextKode,
        nama_pabrik: "",
        alamat: "",
        no_telp: "",
        kota: "",
        keterangan: "",
    });

    useEffect(() => {
        if (editingData) {
            setForm({
                ...editingData,
                alamat: editingData.alamat || "",
                no_telp: editingData.no_telp || "",
                kota: editingData.kota || "",
                keterangan: editingData.keterangan || "",
            });
        } else {
            setForm({
                kode_pabrik: nextKode,
                nama_pabrik: "",
                alamat: "",
                no_telp: "",
                kota: "",
                keterangan: "",
            });
        }
    }, [editingData, nextKode, isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.kode_pabrik.trim() || !form.nama_pabrik.trim()) {
            alert("Kode Pabrik dan Nama Pabrik wajib diisi!");
            return;
        }
        onSave(form, Boolean(editingData));
    };

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-xl rounded-2xl p-1 shadow-[0_25px_60px_rgba(0,0,0,0.75)] relative my-auto ${isNight ? "skeuo-metal-dark text-stone-200" : "skeuo-metal-light text-stone-800"
                    }`}
            >
                {/* Header Modal */}
                <div className="skeuo-leather rounded-t-xl px-6 py-4 flex items-center justify-between border-b-2 border-black relative">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full skeuo-btn-dark flex items-center justify-center border border-[#5bc0eb]/50">
                            <Factory className="w-5 h-5 text-[#5bc0eb]" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-stone-100 tracking-wide">
                                {editingData
                                    ? `Edit Pabrik (${form.kode_pabrik})`
                                    : "Tambah Data Pabrik Farmasi"}
                            </h3>
                            <p className="text-[11px] font-mono text-[#5bc0eb]">
                                POSTGRESQL TABLE: public.pabrik
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup Modal"
                        className="w-8 h-8 rounded-lg skeuo-btn-dark flex items-center justify-center text-stone-300 hover:text-red-400 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Form Modal */}
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* kode_pabrik */}
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                                Kode Pabrik *
                            </label>
                            <div className="skeuo-screen rounded-lg px-3 py-2">
                                <input
                                    type="text"
                                    disabled={Boolean(editingData)}
                                    value={form.kode_pabrik}
                                    onChange={(e) => setForm({ ...form, kode_pabrik: e.target.value })}
                                    placeholder="PBR001"
                                    className="bg-transparent text-xs font-mono text-[#5bc0eb] font-bold focus:outline-none w-full disabled:opacity-60"
                                    required
                                />
                            </div>
                        </div>

                        {/* kota */}
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                                Kota
                            </label>
                            <div className="skeuo-screen rounded-lg px-3 py-2">
                                <input
                                    type="text"
                                    value={form.kota}
                                    onChange={(e) => setForm({ ...form, kota: e.target.value })}
                                    placeholder="Jakarta / Bandung / Surabaya"
                                    className="bg-transparent text-xs text-stone-100 focus:outline-none w-full"
                                />
                            </div>
                        </div>

                        {/* nama_pabrik */}
                        <div className="sm:col-span-2 space-y-1">
                            <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                                Nama Pabrik / Principal Farmasi *
                            </label>
                            <div className="skeuo-screen rounded-lg px-3 py-2.5">
                                <input
                                    type="text"
                                    value={form.nama_pabrik}
                                    onChange={(e) => setForm({ ...form, nama_pabrik: e.target.value })}
                                    placeholder="Contoh: PT. Kalbe Farma Tbk / PT. Sanbe Farma"
                                    className="bg-transparent text-sm text-stone-100 placeholder-stone-500 focus:outline-none w-full"
                                    required
                                />
                            </div>
                        </div>

                        {/* no_telp */}
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                                No. Telepon
                            </label>
                            <div className="skeuo-screen rounded-lg px-3 py-2">
                                <input
                                    type="text"
                                    value={form.no_telp}
                                    onChange={(e) => setForm({ ...form, no_telp: e.target.value })}
                                    placeholder="021-xxxxxxx"
                                    className="bg-transparent text-xs font-mono text-stone-100 focus:outline-none w-full"
                                />
                            </div>
                        </div>

                        {/* alamat */}
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                                Alamat
                            </label>
                            <div className="skeuo-screen rounded-lg px-3 py-2">
                                <input
                                    type="text"
                                    value={form.alamat}
                                    onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                                    placeholder="Jl. Kawasan Industri..."
                                    className="bg-transparent text-xs text-stone-100 focus:outline-none w-full"
                                />
                            </div>
                        </div>

                        {/* keterangan */}
                        <div className="sm:col-span-2 space-y-1">
                            <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                                Keterangan
                            </label>
                            <div className="skeuo-screen rounded-lg px-3 py-2">
                                <textarea
                                    rows={2}
                                    value={form.keterangan}
                                    onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                                    placeholder="Catatan produk obat / alkes yang diproduksi..."
                                    className="bg-transparent text-xs text-stone-100 focus:outline-none w-full resize-none"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="pt-4 flex items-center justify-end gap-3 border-t border-stone-500/30">
                        <button
                            type="button"
                            onClick={onClose}
                            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer ${isNight ? "skeuo-btn-dark text-stone-300" : "skeuo-btn-light text-stone-700"
                                }`}
                        >
                            <X className="w-3.5 h-3.5" />
                            <span>Batal</span>
                        </button>

                        <button
                            type="submit"
                            className="px-5 py-2.5 rounded-xl skeuo-btn-dark text-stone-100 font-bold text-xs uppercase flex items-center gap-2 hover:text-[#5bc0eb] cursor-pointer"
                        >
                            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                            <Save className="w-3.5 h-3.5" />
                            <span>{editingData ? "Update Pabrik" : "Simpan Pabrik"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
