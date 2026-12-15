"use client";

import React, { useState } from "react";
import { Save, LogOut, Table2, X } from "lucide-react";
import type { MasterDiitItem } from "@/app/api/keperawatan/master-diit/route";

export type MasterDiitFormPayload = {
    id?: number;
    diit: string;
    keterangan: string;
    diagnosa_medis: string;
};

type MasterDiitModalProps = {
    mode: "create" | "edit";
    isNight: boolean;
    data: MasterDiitItem | null;
    saving: boolean;
    onClose: () => void;
    onSave: (payload: MasterDiitFormPayload, isEdit: boolean) => Promise<void>;
};

export default function MasterDiitModal({
    mode,
    isNight,
    data,
    saving,
    onClose,
    onSave,
}: MasterDiitModalProps) {
    const isEdit = mode === "edit";

    const [form, setForm] = useState<MasterDiitFormPayload>(() => {
        if (data) {
            return {
                id: data.id,
                diit: data.diit || "",
                keterangan: data.keterangan || "",
                diagnosa_medis: data.diagnosa_medis || "",
            };
        }
        return {
            diit: "",
            keterangan: "",
            diagnosa_medis: "",
        };
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.diit.trim()) return;
        await onSave(
            {
                ...form,
                diit: form.diit.trim(),
            },
            isEdit
        );
    };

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
                className={`w-full max-w-2xl rounded-xl overflow-hidden shadow-[0_25px_60px_rgba(0,0,0,0.65)] my-auto border border-t-4 border-t-emerald-600 ${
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
                            {isEdit ? "Ubah Data Daftar Diit" : "Tambah Data Daftar Diit"}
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
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <label
                            htmlFor="diit-kode-input"
                            className="sm:col-span-3 text-xs font-bold"
                        >
                            Kode Diit <span className="text-red-500">*</span>
                        </label>
                        <div className="sm:col-span-9">
                            <input
                                id="diit-kode-input"
                                type="text"
                                required
                                value={form.diit}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, diit: e.target.value }))
                                }
                                placeholder="Diit"
                                className={`w-full rounded border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/50 ${boxClass}`}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <label
                            htmlFor="diit-ket-input"
                            className="sm:col-span-3 text-xs font-bold"
                        >
                            Keterangan
                        </label>
                        <div className="sm:col-span-9">
                            <input
                                id="diit-ket-input"
                                type="text"
                                value={form.keterangan}
                                onChange={(e) =>
                                    setForm((prev) => ({ ...prev, keterangan: e.target.value }))
                                }
                                placeholder="Keterangan"
                                className={`w-full rounded border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/50 ${boxClass}`}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
                        <label
                            htmlFor="diit-diag-input"
                            className="sm:col-span-3 text-xs font-bold pt-2"
                        >
                            Diagnosa Medis
                        </label>
                        <div className="sm:col-span-9">
                            <textarea
                                id="diit-diag-input"
                                rows={3}
                                value={form.diagnosa_medis}
                                onChange={(e) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        diagnosa_medis: e.target.value,
                                    }))
                                }
                                placeholder="Diagnosa Medis"
                                className={`w-full rounded border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/50 resize-y ${boxClass}`}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                        <div className="sm:col-start-4 sm:col-span-9 flex items-center gap-2">
                            <button
                                type="submit"
                                disabled={saving || !form.diit.trim()}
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
