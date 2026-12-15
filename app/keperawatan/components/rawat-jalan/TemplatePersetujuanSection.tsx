"use client";

import React, { useState, useEffect, useMemo } from "react";
import { fireSkeuoSwal } from "../../utils/swalSkeuo";
import { Plus, Eye, SquarePen, Trash2, ArrowUpDown, RefreshCw } from "lucide-react";
import type { TemplatePersetujuanTindakan } from "@/app/api/keperawatan/template-persetujuan-tindakan/route";
import TemplatePersetujuanModal, { type TemplateFormPayload } from "./TemplatePersetujuanModal";

type TemplatePersetujuanSectionProps = {
    isNight: boolean;
};

type SortField = "id" | "nama_tindakan" | "diagnosa";

export default function TemplatePersetujuanSection({
    isNight,
}: TemplatePersetujuanSectionProps) {
    const [templates, setTemplates] = useState<TemplatePersetujuanTindakan[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // State DataTable
    const [perPage, setPerPage] = useState(10);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [sortField, setSortField] = useState<SortField>("id");
    const [sortAsc, setSortAsc] = useState(true);

    // State Modal (Detail / Tambah / Edit)
    const [modalState, setModalState] = useState<{
        isOpen: boolean;
        mode: "detail" | "create" | "edit";
        data: TemplatePersetujuanTindakan | null;
    }>({
        isOpen: false,
        mode: "detail",
        data: null,
    });

    const reloadTemplates = async (showSpinner = false) => {
        if (showSpinner) setLoading(true);
        try {
            const res = await fetch("/api/keperawatan/template-persetujuan-tindakan", {
                cache: "no-store",
            });
            if (!res.ok) return;
            const rows = (await res.json()) as TemplatePersetujuanTindakan[];
            if (Array.isArray(rows)) setTemplates(rows);
        } catch (err) {
            console.error("Gagal memuat template persetujuan tindakan:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;
        fetch("/api/keperawatan/template-persetujuan-tindakan", { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : []))
            .then((rows: TemplatePersetujuanTindakan[]) => {
                if (active && Array.isArray(rows)) setTemplates(rows);
            })
            .catch((err) => {
                console.error("Gagal memuat template persetujuan tindakan:", err);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    const filteredRows = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const rows = templates.filter((item) => {
            if (!q) return true;
            return (
                item.nama_tindakan.toLowerCase().includes(q) ||
                (item.diagnosa || "").toLowerCase().includes(q) ||
                (item.tindakan_kedokteran || "").toLowerCase().includes(q)
            );
        });

        return [...rows].sort((a, b) => {
            let cmp = 0;
            if (sortField === "id") {
                cmp = a.id - b.id;
            } else {
                cmp = (a[sortField] || "").localeCompare(b[sortField] || "");
            }
            return sortAsc ? cmp : -cmp;
        });
    }, [templates, searchQuery, sortField, sortAsc]);

    const totalAll = templates.length;
    const totalFiltered = filteredRows.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / perPage));
    const safePage = Math.min(currentPage, totalPages);
    const startIdx = (safePage - 1) * perPage;
    const paginatedRows = filteredRows.slice(startIdx, startIdx + perPage);

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortAsc((prev) => !prev);
        } else {
            setSortField(field);
            setSortAsc(true);
        }
    };

    const handleSaveModal = async (payload: TemplateFormPayload, isEdit: boolean) => {
        setSaving(true);
        try {
            const res = await fetch("/api/keperawatan/template-persetujuan-tindakan", {
                method: isEdit ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const result = await res.json();
            if (!res.ok) {
                await fireSkeuoSwal(isNight, {
                    icon: "error",
                    title: "Gagal Menyimpan",
                    text: result.error || "Terjadi kesalahan saat menyimpan data.",
                });
                return;
            }

            await reloadTemplates(false);
            setModalState({ isOpen: false, mode: "detail", data: null });

            await fireSkeuoSwal(isNight, {
                icon: "success",
                title: isEdit ? "Berhasil Diperbarui" : "Berhasil Ditambahkan",
                text: `Template "${payload.nama_tindakan}" telah tersimpan.`,
                timer: 1800,
                showConfirmButton: false,
            });
        } catch (err) {
            console.error(err);
            await fireSkeuoSwal(isNight, {
                icon: "error",
                title: "Kesalahan Koneksi",
                text: "Tidak dapat terhubung ke server API.",
            });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (item: TemplatePersetujuanTindakan) => {
        const confirmResult = await fireSkeuoSwal(isNight, {
            title: "Hapus Template Tindakan?",
            html: `Apakah Anda yakin ingin menghapus template <b>${item.nama_tindakan}</b>? Data yang dihapus tidak dapat dikembalikan.`,
            icon: "warning",
            tone: "danger",
            showCancelButton: true,
            confirmButtonText: "Ya, Hapus!",
            cancelButtonText: "Batal",
            reverseButtons: true,
        });

        if (!confirmResult.isConfirmed) return;

        try {
            const res = await fetch(
                `/api/keperawatan/template-persetujuan-tindakan?id=${item.id}`,
                { method: "DELETE" }
            );
            const result = await res.json();
            if (!res.ok) {
                await fireSkeuoSwal(isNight, {
                    icon: "error",
                    title: "Gagal Menghapus",
                    text: result.error || "Terjadi kesalahan saat menghapus template.",
                });
                return;
            }

            await reloadTemplates(false);
            await fireSkeuoSwal(isNight, {
                icon: "success",
                title: "Terhapus!",
                text: `Template "${item.nama_tindakan}" berhasil dihapus.`,
                timer: 1800,
                showConfirmButton: false,
            });
        } catch (err) {
            console.error(err);
            await fireSkeuoSwal(isNight, {
                icon: "error",
                title: "Kesalahan Koneksi",
                text: "Gagal terhubung ke server API.",
            });
        }
    };

    const panelClass = isNight
        ? "skeuo-metal-dark text-stone-200 border border-stone-800"
        : "skeuo-metal-light text-stone-800 border border-stone-400";

    const controlInputClass = isNight
        ? "bg-[#171b1f] text-stone-100 border-stone-700"
        : "bg-white text-stone-800 border-stone-300";

    const showingFrom = totalFiltered === 0 ? 0 : startIdx + 1;
    const showingTo = Math.min(startIdx + perPage, totalFiltered);

    return (
        <>
            <div className={`rounded-xl overflow-hidden ${panelClass}`}>
                {/* Header Kartu */}
                <div
                    className={`px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 ${
                        isNight
                            ? "bg-black/40 border-stone-800 text-stone-100"
                            : "bg-stone-300/80 border-stone-400 text-stone-800"
                    }`}
                >
                    <h3 className="text-sm font-bold tracking-wide">
                        TEMPLATE Pemberian Informasi Dan Edukasi Tindakan kedokteran
                    </h3>
                    <button
                        type="button"
                        onClick={() => reloadTemplates(true)}
                        className={`p-1.5 rounded-lg cursor-pointer ${
                            isNight
                                ? "skeuo-btn-dark text-stone-300"
                                : "skeuo-btn-light text-stone-700"
                        }`}
                        title="Muat ulang data"
                        aria-label="Muat ulang data"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                    </button>
                </div>

                <div className="p-5 space-y-4">
                    {/* Tombol + Tambah */}
                    <div>
                        <button
                            type="button"
                            onClick={() =>
                                setModalState({ isOpen: true, mode: "create", data: null })
                            }
                            className="px-4 py-2 rounded-md bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer transition-colors"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Tambah</span>
                        </button>
                    </div>

                    {/* Kontrol DataTable: Show entries & Search */}
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2">
                            <span>Show</span>
                            <select
                                value={perPage}
                                onChange={(e) => {
                                    setPerPage(Number(e.target.value));
                                    setCurrentPage(1);
                                }}
                                aria-label="Jumlah data per halaman"
                                className={`rounded border px-2.5 py-1 text-xs focus:outline-none cursor-pointer ${controlInputClass}`}
                            >
                                <option value={10}>10</option>
                                <option value={25}>25</option>
                                <option value={50}>50</option>
                                <option value={100}>100</option>
                            </select>
                            <span>entries</span>
                        </div>

                        <div className="flex items-center gap-2">
                            <label htmlFor="template-datatable-search">Search:</label>
                            <input
                                id="template-datatable-search"
                                type="text"
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className={`rounded border px-2.5 py-1 text-xs w-52 focus:outline-none focus:ring-2 focus:ring-[#5bc0eb]/60 ${controlInputClass}`}
                            />
                        </div>
                    </div>

                    {/* Tabel DataTable */}
                    <div
                        className={`rounded-lg overflow-x-auto border ${
                            isNight
                                ? "border-stone-800 bg-[#171b1f]"
                                : "border-stone-300 bg-white"
                        }`}
                    >
                        <table className="w-full text-left text-xs">
                            <thead
                                className={`border-b font-bold ${
                                    isNight
                                        ? "bg-stone-900 text-stone-300 border-stone-800"
                                        : "bg-stone-100 text-stone-700 border-stone-300"
                                }`}
                            >
                                <tr>
                                    <th className="py-3 px-4 w-16 whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() => handleSort("id")}
                                            className="inline-flex items-center gap-1 cursor-pointer hover:text-[#5bc0eb]"
                                        >
                                            <span>No</span>
                                            <ArrowUpDown className="w-3 h-3 opacity-60" />
                                        </button>
                                    </th>
                                    <th className="py-3 px-4 whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() => handleSort("nama_tindakan")}
                                            className="inline-flex items-center gap-1 cursor-pointer hover:text-[#5bc0eb]"
                                        >
                                            <span>Nama Tindakan</span>
                                            <ArrowUpDown className="w-3 h-3 opacity-60" />
                                        </button>
                                    </th>
                                    <th className="py-3 px-4 whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() => handleSort("diagnosa")}
                                            className="inline-flex items-center gap-1 cursor-pointer hover:text-[#5bc0eb]"
                                        >
                                            <span>Diagnosa</span>
                                            <ArrowUpDown className="w-3 h-3 opacity-60" />
                                        </button>
                                    </th>
                                    <th className="py-3 px-4 w-64 text-right whitespace-nowrap">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody
                                className={`divide-y ${
                                    isNight ? "divide-stone-800" : "divide-stone-200"
                                }`}
                            >
                                {loading && templates.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className="py-6 px-4 text-center opacity-70"
                                        >
                                            Memuat data template...
                                        </td>
                                    </tr>
                                ) : paginatedRows.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className={`py-6 px-4 text-center ${
                                                isNight ? "text-stone-400" : "text-stone-500"
                                            }`}
                                        >
                                            No data available in table
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedRows.map((item, idx) => (
                                        <tr
                                            key={item.id}
                                            className={
                                                isNight
                                                    ? "hover:bg-white/[0.03]"
                                                    : "hover:bg-stone-50"
                                            }
                                        >
                                            <td className="py-3 px-4 font-mono">
                                                {startIdx + idx + 1}
                                            </td>
                                            <td className="py-3 px-4 font-medium">
                                                {item.nama_tindakan}
                                            </td>
                                            <td className="py-3 px-4">
                                                {item.diagnosa || "-"}
                                            </td>
                                            <td className="py-2.5 px-4">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setModalState({
                                                                isOpen: true,
                                                                mode: "detail",
                                                                data: item,
                                                            })
                                                        }
                                                        className="px-2.5 py-1.5 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                                    >
                                                        <Eye className="w-3.5 h-3.5" />
                                                        <span>Detail</span>
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setModalState({
                                                                isOpen: true,
                                                                mode: "edit",
                                                                data: item,
                                                            })
                                                        }
                                                        className="px-2.5 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                                    >
                                                        <SquarePen className="w-3.5 h-3.5" />
                                                        <span>Edit</span>
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(item)}
                                                        className="px-2.5 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                        <span>Hapus</span>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Footer DataTable: Showing entries & Pagination */}
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
                        <div className={isNight ? "text-stone-400" : "text-stone-600"}>
                            Showing {showingFrom} to {showingTo} of {totalFiltered} entries
                            {searchQuery.trim() && ` (filtered from ${totalAll} total entries)`}
                        </div>

                        <div className="inline-flex rounded border overflow-hidden border-stone-400/60">
                            <button
                                type="button"
                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                disabled={safePage <= 1 || totalFiltered === 0}
                                className={`px-3 py-1.5 disabled:opacity-50 cursor-pointer ${
                                    isNight
                                        ? "bg-stone-900 text-stone-300"
                                        : "bg-white text-stone-700 hover:bg-stone-100"
                                }`}
                            >
                                Previous
                            </button>

                            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                                <button
                                    key={pageNum}
                                    type="button"
                                    onClick={() => setCurrentPage(pageNum)}
                                    className={`px-3 py-1.5 border-l border-stone-400/60 cursor-pointer ${
                                        pageNum === safePage
                                            ? "bg-[#2b7bba] text-white font-bold"
                                            : isNight
                                              ? "bg-stone-900 text-stone-300 hover:bg-stone-800"
                                              : "bg-white text-stone-700 hover:bg-stone-100"
                                    }`}
                                >
                                    {pageNum}
                                </button>
                            ))}

                            <button
                                type="button"
                                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                disabled={safePage >= totalPages || totalFiltered === 0}
                                className={`px-3 py-1.5 border-l border-stone-400/60 disabled:opacity-50 cursor-pointer ${
                                    isNight
                                        ? "bg-stone-900 text-stone-300"
                                        : "bg-white text-stone-700 hover:bg-stone-100"
                                }`}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {modalState.isOpen && (
                <TemplatePersetujuanModal
                    key={`${modalState.mode}-${modalState.data?.id ?? "new"}`}
                    mode={modalState.mode}
                    isNight={isNight}
                    data={modalState.data}
                    saving={saving}
                    onClose={() =>
                        setModalState({ isOpen: false, mode: "detail", data: null })
                    }
                    onSwitchToEdit={() =>
                        setModalState((prev) => ({ ...prev, mode: "edit" }))
                    }
                    onSave={handleSaveModal}
                />
            )}
        </>
    );
}
