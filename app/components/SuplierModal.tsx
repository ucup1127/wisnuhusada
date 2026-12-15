"use client";

import React, { useState, useEffect } from "react";
import { Truck, Save, X } from "lucide-react";

export type Suplier = {
    id?: number;
    kode_supplier: string;
    nama_supplier: string;
    alamat: string;
    telepon: string;
    kota: string;
    npwp: string;
    memo: string;
    tempo: number | string;
    jenis: string;
    status: string;
    tgl: string;
    created_at?: string;
    updated_at?: string;
};

type SuplierModalProps = {
    isOpen: boolean;
    isNight: boolean;
    editingData: Suplier | null;
    nextKode: string;
    onClose: () => void;
    onSave: (data: Suplier, isEdit: boolean) => void;
};

export default function SuplierModal({
    isOpen,
    isNight,
    editingData,
    nextKode,
    onClose,
    onSave,
}: SuplierModalProps) {
    const today = new Date().toISOString().split("T")[0];

    const [form, setForm] = useState<Suplier>({
        kode_supplier: nextKode,
        nama_supplier: "",
        alamat: "",
        telepon: "",
        kota: "",
        npwp: "",
        memo: "",
        tempo: 30,
        jenis: "PBF / Obat",
        status: "Aktif",
        tgl: today,
    });

    useEffect(() => {
        if (editingData) {
            setForm({
                ...editingData,
                kode_supplier: editingData.kode_supplier || "",
                alamat: editingData.alamat || "",
                telepon: editingData.telepon || "",
                kota: editingData.kota || "",
                npwp: editingData.npwp || "",
                memo: editingData.memo || "",
                tempo: editingData.tempo ?? 30,
                jenis: editingData.jenis || "PBF / Obat",
                status: editingData.status || "Aktif",
                tgl: editingData.tgl || today,
            });
        } else {
            setForm({
                kode_supplier: nextKode,
                nama_supplier: "",
                alamat: "",
                telepon: "",
                kota: "",
                npwp: "",
                memo: "",
                tempo: 30,
                jenis: "PBF / Obat",
                status: "Aktif",
                tgl: today,
            });
        }
    }, [editingData, nextKode, isOpen, today]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.nama_supplier.trim()) {
            alert("Nama Supplier wajib diisi!");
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
                className={`w-full max-w-2xl rounded-2xl p-1 shadow-[0_25px_60px_rgba(0,0,0,0.75)] relative my-auto ${isNight ? "skeuo-metal-dark text-stone-200" : "skeuo-metal-light text-stone-800"
                    }`}
            >
                {/* Header Modal */}
                <div className="skeuo-leather rounded-t-xl px-6 py-4 flex items-center justify-between border-b-2 border-black relative">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full skeuo-btn-dark flex items-center justify-center border border-[#5bc0eb]/50">
                            <Truck className="w-5 h-5 text-[#5bc0eb]" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-stone-100 tracking-wide">
                                {editingData
                                    ? `Edit Supplier (${form.kode_supplier || "#" + editingData.id})`
                                    : "Tambah Data Supplier Baru"}
                            </h3>
                            <p className="text-[11px] font-mono text-[#5bc0eb]">
                                POSTGRESQL TABLE: public.supplier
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
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {/* kode_supplier */}
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                                Kode Supplier
                            </label>
                            <div className="skeuo-screen rounded-lg px-3 py-2">
                                <input
                                    type="text"
                                    value={form.kode_supplier}
                                    onChange={(e) => setForm({ ...form, kode_supplier: e.target.value })}
                                    placeholder="SUP-001"
                                    className="bg-transparent text-xs font-mono text-[#5bc0eb] font-bold focus:outline-none w-full"
                                />
                            </div>
                        </div>

                        {/* jenis */}
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                                Jenis Supplier
                            </label>
                            <div className="skeuo-screen rounded-lg px-3 py-2">
                                <select
                                    value={form.jenis}
                                    onChange={(e) => setForm({ ...form, jenis: e.target.value })}
                                    className="bg-[#1b2025] text-xs text-stone-100 focus:outline-none w-full cursor-pointer"
                                >
                                    <option value="PBF / Obat">PBF / Obat</option>
                                    <option value="Alkes & BHP">Alkes &amp; BHP</option>
                                    <option value="Reagen Lab">Reagen Lab</option>
                                    <option value="Gizi & Logistik">Gizi &amp; Logistik</option>
                                    <option value="Umum">Umum</option>
                                </select>
                            </div>
                        </div>

                        {/* status */}
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                                Status
                            </label>
                            <div className="skeuo-screen rounded-lg px-3 py-2">
                                <select
                                    value={form.status}
                                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                                    className="bg-[#1b2025] text-xs text-stone-100 focus:outline-none w-full cursor-pointer"
                                >
                                    <option value="Aktif">Aktif</option>
                                    <option value="Non-Aktif">Non-Aktif</option>
                                </select>
                            </div>
                        </div>

                        {/* nama_supplier */}
                        <div className="sm:col-span-3 space-y-1">
                            <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                                Nama Supplier / PT / PBF *
                            </label>
                            <div className="skeuo-screen rounded-lg px-3 py-2.5">
                                <input
                                    type="text"
                                    value={form.nama_supplier}
                                    onChange={(e) => setForm({ ...form, nama_supplier: e.target.value })}
                                    placeholder="Contoh: PT. Kimia Farma Trading & Distribution"
                                    className="bg-transparent text-sm text-stone-100 placeholder-stone-500 focus:outline-none w-full"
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
                                    placeholder="Purwokerto / Semarang"
                                    className="bg-transparent text-xs text-stone-100 focus:outline-none w-full"
                                />
                            </div>
                        </div>

                        {/* telepon */}
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                                Telepon / WA
                            </label>
                            <div className="skeuo-screen rounded-lg px-3 py-2">
                                <input
                                    type="text"
                                    value={form.telepon}
                                    onChange={(e) => setForm({ ...form, telepon: e.target.value })}
                                    placeholder="0281-xxxxxx"
                                    className="bg-transparent text-xs font-mono text-stone-100 focus:outline-none w-full"
                                />
                            </div>
                        </div>

                        {/* npwp */}
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                                NPWP
                            </label>
                            <div className="skeuo-screen rounded-lg px-3 py-2">
                                <input
                                    type="text"
                                    value={form.npwp}
                                    onChange={(e) => setForm({ ...form, npwp: e.target.value })}
                                    placeholder="xx.xxx.xxx.x-xxx.xxx"
                                    className="bg-transparent text-xs font-mono text-stone-100 focus:outline-none w-full"
                                />
                            </div>
                        </div>

                        {/* tempo */}
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                                Tempo Pembayaran (Hari)
                            </label>
                            <div className="skeuo-screen rounded-lg px-3 py-2">
                                <input
                                    type="number"
                                    min={0}
                                    value={form.tempo}
                                    onChange={(e) => setForm({ ...form, tempo: e.target.value })}
                                    placeholder="30"
                                    className="bg-transparent text-xs font-mono text-stone-100 focus:outline-none w-full"
                                />
                            </div>
                        </div>

                        {/* tgl */}
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                                Tanggal Registrasi (`tgl`)
                            </label>
                            <div className="skeuo-screen rounded-lg px-3 py-2">
                                <input
                                    type="date"
                                    value={form.tgl}
                                    onChange={(e) => setForm({ ...form, tgl: e.target.value })}
                                    className="bg-transparent text-xs font-mono text-stone-100 focus:outline-none w-full scheme-dark"
                                />
                            </div>
                        </div>

                        {/* alamat */}
                        <div className="sm:col-span-3 space-y-1">
                            <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                                Alamat Lengkap
                            </label>
                            <div className="skeuo-screen rounded-lg px-3 py-2">
                                <input
                                    type="text"
                                    value={form.alamat}
                                    onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                                    placeholder="Jl. Raya..."
                                    className="bg-transparent text-xs text-stone-100 focus:outline-none w-full"
                                />
                            </div>
                        </div>

                        {/* memo */}
                        <div className="sm:col-span-3 space-y-1">
                            <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                                Memo / Catatan Kerja Sama
                            </label>
                            <div className="skeuo-screen rounded-lg px-3 py-2">
                                <textarea
                                    rows={2}
                                    value={form.memo}
                                    onChange={(e) => setForm({ ...form, memo: e.target.value })}
                                    placeholder="Catatan sales, rekening bank, atau syarat pengiriman..."
                                    className="bg-transparent text-xs text-stone-100 focus:outline-none w-full resize-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Footer Tombol */}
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
                            <span>{editingData ? "Update Supplier" : "Simpan Supplier"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}