"use client";

import React, { useState, useEffect } from "react";
import { Layers, Save, X } from "lucide-react";

export type Satuan = {
    id?: number;
    nama_satuan: string;
    created_at?: string;
    updated_at?: string;
};

type SatuanModalProps = {
    isOpen: boolean;
    isNight: boolean;
    editingData: Satuan | null;
    onClose: () => void;
    onSave: (data: Satuan, isEdit: boolean) => void;
};

export default function SatuanModal({
    isOpen,
    isNight,
    editingData,
    onClose,
    onSave,
}: SatuanModalProps) {
    const [namaSatuan, setNamaSatuan] = useState("");

    useEffect(() => {
        if (editingData) {
            setNamaSatuan(editingData.nama_satuan);
        } else {
            setNamaSatuan("");
        }
    }, [editingData, isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!namaSatuan.trim()) {
            alert("Nama Satuan wajib diisi!");
            return;
        }
        onSave(
            {
                id: editingData?.id,
                nama_satuan: namaSatuan.trim(),
            },
            Boolean(editingData)
        );
    };

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-md rounded-2xl p-1 shadow-[0_25px_60px_rgba(0,0,0,0.75)] relative ${isNight ? "skeuo-metal-dark text-stone-200" : "skeuo-metal-light text-stone-800"
                    }`}
            >
                {/* Sekrup Dekoratif */}
                <span className="w-2.5 h-2.5 rounded-full bg-stone-400 border border-stone-600 shadow-inner absolute top-3 left-3 z-10" />
                <span className="w-2.5 h-2.5 rounded-full bg-stone-400 border border-stone-600 shadow-inner absolute top-3 right-3 z-10" />
                <span className="w-2.5 h-2.5 rounded-full bg-stone-400 border border-stone-600 shadow-inner absolute bottom-3 left-3 z-10" />
                <span className="w-2.5 h-2.5 rounded-full bg-stone-400 border border-stone-600 shadow-inner absolute bottom-3 right-3 z-10" />

                {/* Header Modal */}
                <div className="skeuo-leather rounded-t-xl px-6 py-4 flex items-center justify-between border-b-2 border-black relative">
                    <div className="pointer-events-none absolute inset-x-3 bottom-1 h-px border-b border-dashed border-stone-500/40" />
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full skeuo-btn-dark flex items-center justify-center border border-[#5bc0eb]/50">
                            <Layers className="w-5 h-5 text-[#5bc0eb]" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-stone-100 tracking-wide">
                                {editingData ? `Edit Satuan #${editingData.id}` : "Tambah Satuan Baru"}
                            </h3>
                            <p className="text-[11px] font-mono text-[#5bc0eb]">
                                POSTGRESQL TABLE: public.satuan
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
                    <div className="space-y-1.5">
                        <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                            Nama Satuan (`nama_satuan`) *
                        </label>
                        <div className="skeuo-screen rounded-lg px-3 py-2.5">
                            <input
                                type="text"
                                value={namaSatuan}
                                onChange={(e) => setNamaSatuan(e.target.value)}
                                placeholder="Contoh: Box, Strip, Tablet, Botol, Ampul, Pcs..."
                                className="bg-transparent text-sm text-stone-100 placeholder-stone-500 focus:outline-none w-full"
                                autoFocus
                                required
                            />
                        </div>
                    </div>

                    <div className="pt-3 flex items-center justify-end gap-3 border-t border-stone-500/30">
                        <button
                            type="button"
                            onClick={onClose}
                            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer ${isNight ? "skeuo-btn-dark text-stone-300" : "skeuo-btn-light text-stone-700"
                                }`}
                        >
                            <X className="w-3.5 h-3.5" />
                            <span>Batal</span>
                        </button>

                        <button
                            type="submit"
                            className="px-5 py-2.5 rounded-xl skeuo-btn-dark text-stone-100 font-bold text-xs uppercase tracking-wider flex items-center gap-2 hover:text-[#5bc0eb] cursor-pointer"
                        >
                            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                            <Save className="w-3.5 h-3.5" />
                            <span>{editingData ? "Update Satuan" : "Simpan Satuan"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}