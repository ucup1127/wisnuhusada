"use client";

import React, { useState } from "react";
import { Eye, FilePlus2, Pencil, Save, X } from "lucide-react";
import type { TemplatePersetujuanTindakan } from "@/app/api/keperawatan/template-persetujuan-tindakan/route";

export type TemplateFormPayload = Omit<
    TemplatePersetujuanTindakan,
    "id" | "created_at" | "updated_at"
> & {
    id?: number;
};

type TemplatePersetujuanModalProps = {
    mode: "detail" | "create" | "edit";
    isNight: boolean;
    data: TemplatePersetujuanTindakan | null;
    saving?: boolean;
    onClose: () => void;
    onSwitchToEdit?: () => void;
    onSave: (payload: TemplateFormPayload, isEdit: boolean) => Promise<void>;
};

const TEMPLATE_FIELDS: {
    key: keyof Omit<TemplatePersetujuanTindakan, "id" | "created_at" | "updated_at">;
    label: string;
    required?: boolean;
    multiline?: boolean;
    placeholder?: string;
}[] = [
    {
        key: "nama_tindakan",
        label: "Nama Tindakan",
        required: true,
        placeholder: "Contoh: Rawat Inap / Fototerapi / Intubasi ETT",
    },
    {
        key: "diagnosa",
        label: "Diagnosa",
        placeholder: "Contoh: Neonatal Jaundice / -",
    },
    {
        key: "dasar_diagnosa",
        label: "Dasar Diagnosa",
        multiline: true,
        placeholder: "Anamnesa, Pemeriksaan Fisik, Pemeriksaan Penunjang",
    },
    {
        key: "tindakan_kedokteran",
        label: "Tindakan Kedokteran",
        placeholder: "Nama tindakan medis / keperawatan",
    },
    {
        key: "indikasi_tindakan",
        label: "Indikasi Tindakan",
        multiline: true,
        placeholder: "Sesuai diagnosa...",
    },
    {
        key: "tata_cara",
        label: "Tata Cara",
        multiline: true,
        placeholder: "SOP / prosedur pelaksanaan tindakan...",
    },
    {
        key: "tujuan",
        label: "Tujuan",
        multiline: true,
        placeholder: "Tujuan tindakan medis / keperawatan...",
    },
    {
        key: "resiko",
        label: "Resiko",
        multiline: true,
        placeholder: "Risiko yang mungkin terjadi...",
    },
    {
        key: "komplikasi",
        label: "Komplikasi",
        multiline: true,
        placeholder: "Komplikasi yang dapat timbul...",
    },
    {
        key: "prognosis",
        label: "Prognosis",
        placeholder: "Contoh: Bonam / Dubia / Dubia ad bonam",
    },
    {
        key: "alternatif",
        label: "Alternatif",
        multiline: true,
        placeholder: "Alternatif tindakan lain jika ada...",
    },
    {
        key: "lain_lain",
        label: "Lain-lain",
        multiline: true,
        placeholder: "Keterangan tambahan...",
    },
];

function buildInitialForm(data: TemplatePersetujuanTindakan | null): TemplateFormPayload {
    if (data) {
        return {
            id: data.id,
            nama_tindakan: data.nama_tindakan || "",
            diagnosa: data.diagnosa || "",
            dasar_diagnosa: data.dasar_diagnosa || "",
            tindakan_kedokteran: data.tindakan_kedokteran || "",
            indikasi_tindakan: data.indikasi_tindakan || "",
            tata_cara: data.tata_cara || "",
            tujuan: data.tujuan || "",
            resiko: data.resiko || "",
            komplikasi: data.komplikasi || "",
            prognosis: data.prognosis || "",
            alternatif: data.alternatif || "",
            lain_lain: data.lain_lain || "",
        };
    }
    return {
        nama_tindakan: "",
        diagnosa: "",
        dasar_diagnosa: "",
        tindakan_kedokteran: "",
        indikasi_tindakan: "",
        tata_cara: "",
        tujuan: "",
        resiko: "",
        komplikasi: "",
        prognosis: "",
        alternatif: "",
        lain_lain: "",
    };
}

export default function TemplatePersetujuanModal({
    mode,
    isNight,
    data,
    saving = false,
    onClose,
    onSwitchToEdit,
    onSave,
}: TemplatePersetujuanModalProps) {
    const [form, setForm] = useState<TemplateFormPayload>(() => buildInitialForm(data));

    const isDetail = mode === "detail";
    const isEdit = mode === "edit";

    const headerTitle = isDetail
        ? data?.nama_tindakan || "Detail Template"
        : isEdit
          ? `Edit Template: ${data?.nama_tindakan || ""}`
          : "Tambah Template Persetujuan Tindakan";

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.nama_tindakan.trim()) return;
        await onSave(
            {
                ...form,
                nama_tindakan: form.nama_tindakan.trim(),
            },
            isEdit
        );
    };

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-3xl rounded-2xl p-1 shadow-[0_25px_60px_rgba(0,0,0,0.75)] my-auto ${
                    isNight
                        ? "skeuo-metal-dark text-stone-200"
                        : "skeuo-metal-light text-stone-800"
                }`}
            >
                {/* Header Modal */}
                <div className="skeuo-leather rounded-t-xl px-6 py-4 flex items-center justify-between border-b-2 border-black">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full skeuo-btn-dark flex items-center justify-center border border-[#5bc0eb]/50">
                            {isDetail ? (
                                <Eye className="w-5 h-5 text-[#5bc0eb]" />
                            ) : isEdit ? (
                                <Pencil className="w-5 h-5 text-amber-400" />
                            ) : (
                                <FilePlus2 className="w-5 h-5 text-[#5bc0eb]" />
                            )}
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-stone-100">{headerTitle}</h3>
                            <p className="text-[11px] font-mono text-[#5bc0eb]">
                                TEMPLATE PEMBERIAN INFORMASI DAN EDUKASI TINDAKAN KEDOKTERAN
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-lg skeuo-btn-dark flex items-center justify-center text-stone-300 hover:text-red-400 cursor-pointer"
                        aria-label="Tutup modal"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Isi Modal: Mode Detail vs Form Tambah/Edit */}
                {isDetail ? (
                    <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
                        <div
                            className={`rounded-xl overflow-hidden border ${
                                isNight
                                    ? "border-stone-800 bg-[#171b1f]"
                                    : "border-stone-300 bg-white"
                            }`}
                        >
                            <table className="w-full text-xs border-collapse">
                                <tbody>
                                    {TEMPLATE_FIELDS.map((field) => (
                                        <tr
                                            key={field.key}
                                            className={`border-b last:border-b-0 ${
                                                isNight
                                                    ? "border-stone-800 odd:bg-white/[0.02]"
                                                    : "border-stone-200 odd:bg-stone-50"
                                            }`}
                                        >
                                            <td
                                                className={`w-48 px-4 py-2.5 font-bold align-top ${
                                                    isNight ? "text-stone-300" : "text-stone-700"
                                                }`}
                                            >
                                                {field.label}
                                            </td>
                                            <td className="w-4 py-2.5 text-center align-top">:</td>
                                            <td className="px-3 py-2.5 whitespace-pre-wrap align-top">
                                                {data?.[field.key] || ""}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex items-center justify-end gap-2.5 pt-1">
                            {onSwitchToEdit && (
                                <button
                                    type="button"
                                    onClick={onSwitchToEdit}
                                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow"
                                >
                                    <Pencil className="w-3.5 h-3.5" />
                                    <span>Edit Data</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2 rounded-lg skeuo-btn-dark text-stone-200 text-xs font-bold cursor-pointer"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            {TEMPLATE_FIELDS.map((field) => (
                                <div
                                    key={field.key}
                                    className={`space-y-1 ${field.multiline ? "md:col-span-2" : ""}`}
                                >
                                    <label className="text-[11px] font-bold uppercase opacity-85 block">
                                        {field.label}
                                        {field.required && <span className="text-red-400"> *</span>}
                                    </label>
                                    <div className="skeuo-screen rounded-lg px-3 py-2">
                                        {field.multiline ? (
                                            <textarea
                                                rows={2}
                                                value={form[field.key]}
                                                onChange={(e) =>
                                                    setForm((prev) => ({
                                                        ...prev,
                                                        [field.key]: e.target.value,
                                                    }))
                                                }
                                                placeholder={field.placeholder}
                                                className="bg-transparent text-xs text-stone-100 placeholder-stone-500 focus:outline-none w-full resize-y"
                                            />
                                        ) : (
                                            <input
                                                type="text"
                                                required={field.required}
                                                value={form[field.key]}
                                                onChange={(e) =>
                                                    setForm((prev) => ({
                                                        ...prev,
                                                        [field.key]: e.target.value,
                                                    }))
                                                }
                                                placeholder={field.placeholder}
                                                className="bg-transparent text-xs text-stone-100 placeholder-stone-500 focus:outline-none w-full"
                                            />
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-stone-500/30">
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={saving}
                                className="px-4 py-2 rounded-lg skeuo-btn-dark text-stone-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="px-4 py-2 rounded-lg bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow disabled:opacity-50"
                            >
                                <Save className="w-3.5 h-3.5" />
                                <span>
                                    {saving
                                        ? "Menyimpan..."
                                        : isEdit
                                          ? "Simpan Perubahan"
                                          : "Simpan Template"}
                                </span>
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
