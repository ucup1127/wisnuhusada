"use client";

import React, { useState, useEffect, useMemo } from "react";
import { fireSkeuoSwal } from "../../utils/swalSkeuo";
import { Table2, Plus, SquarePen, Trash2, ArrowUpDown, RefreshCw } from "lucide-react";
import type { MasterDiitItem } from "@/app/api/keperawatan/master-diit/route";
import MasterDiitModal, { type MasterDiitFormPayload } from "./MasterDiitModal";

type MasterDiitSectionProps = {
    isNight: boolean;
};

type SortField = "id" | "diit" | "keterangan" | "diagnosa_medis";

export default function MasterDiitSection({ isNight }: MasterDiitSectionProps) {
    const [items, setItems] = useState<MasterDiitItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // State DataTable
    const [perPage, setPerPage] = useState(10);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [sortField, setSortField] = useState<SortField>("id");
    const [sortAsc, setSortAsc] = useState(true);

    // State Modal Tambah / Edit
    const [modalState, setModalState] = useState<{
        isOpen: boolean;
        mode: "create" | "edit";
        data: MasterDiitItem | null;
    }>({
        isOpen: false,
        mode: "create",
        data: null,
    });

    const reloadData = async (showSpinner = false) => {
        if (showSpinner) setLoading(true);
        try {
            const res = await fetch("/api/keperawatan/master-diit", { cache: "no-store" });
            if (!res.ok) return;
            const rows = (await res.json()) as MasterDiitItem[];
            if (Array.isArray(rows)) setItems(rows);
        } catch (err) {
            console.error("Gagal memuat data master diit:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;
        fetch("/api/keperawatan/master-diit", { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : []))
            .then((rows: MasterDiitItem[]) => {
                if (active && Array.isArray(rows)) setItems(rows);
            })
            .catch((err) => {
                console.error("Gagal memuat data master diit:", err);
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
        const rows = items.filter((item) => {
            if (!q) return true;
            return (
                item.diit.toLowerCase().includes(q) ||
                item.keterangan.toLowerCase().includes(q) ||
                item.diagnosa_medis.toLowerCase().includes(q)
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
    }, [items, searchQuery, sortField, sortAsc]);

    const totalAll = items.length;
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

    const handleSaveModal = async (payload: MasterDiitFormPayload, isEdit: boolean) => {
        setSaving(true);
        try {
            const res = await fetch("/api/keperawatan/master-diit", {
                method: isEdit ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const result = await res.json();
            if (!res.ok) {
                await fireSkeuoSwal(isNight, {
                    icon: "error",
                    title: "Gagal Menyimpan",
                    text: result.error || "Terjadi kesalahan saat menyimpan data diit.",
                });
                return;
            }

            await reloadData(false);
            setModalState({ isOpen: false, mode: "create", data: null });
            await fireSkeuoSwal(isNight, {
                icon: "success",
                title: isEdit ? "Berhasil Diubah" : "Berhasil Ditambahkan",
                text: `Data diit "${payload.diit}" telah tersimpan.`,
                timer: 1700,
                showConfirmButton: false,
            });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (item: MasterDiitItem) => {
        const confirm = await fireSkeuoSwal(isNight, {
            title: "Hapus Data Diit?",
            html: `Apakah Anda yakin ingin menghapus diit <b>${item.diit}</b> (${item.keterangan || "-"})?`,
            icon: "warning",
            tone: "danger",
            showCancelButton: true,
            confirmButtonText: "Ya, Hapus!",
            cancelButtonText: "Batal",
            reverseButtons: true,
        });

        if (!confirm.isConfirmed) return;

        const res = await fetch(`/api/keperawatan/master-diit?id=${item.id}`, {
            method: "DELETE",
        });
        if (!res.ok) {
            const errData = await res.json();
            await fireSkeuoSwal(isNight, {
                icon: "error",
                title: "Gagal Menghapus",
                text: errData.error || "Terjadi kesalahan saat menghapus data diit.",
            });
            return;
        }

        await reloadData(false);
        await fireSkeuoSwal(isNight, {
            icon: "success",
            title: "Terhapus!",
            text: `Data diit "${item.diit}" berhasil dihapus.`,
            timer: 1700,
            showConfirmButton: false,
        });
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
            <div className={`rounded-xl overflow-hidden border-t-4 border-t-emerald-600 ${panelClass}`}>
                {/* Header Kartu */}
                <div
                    className={`px-5 py-3.5 border-b flex items-center justify-between ${
                        isNight
                            ? "bg-black/40 border-stone-800 text-stone-100"
                            : "bg-stone-300/80 border-stone-400 text-stone-800"
                    }`}
                >
                    <div className="flex items-center gap-2 font-bold text-sm">
                        <Table2 className="w-4 h-4 text-[#5bc0eb]" />
                        <span>Data Daftar Diit</span>
                    </div>

                    <button
                        type="button"
                        onClick={() => reloadData(true)}
                        className={`p-1.5 rounded-lg cursor-pointer ${
                            isNight
                                ? "skeuo-btn-dark text-stone-300"
                                : "skeuo-btn-light text-stone-700"
                        }`}
                        title="Muat ulang data diit"
                        aria-label="Muat ulang data diit"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                    </button>
                </div>

                <div className="p-5 space-y-4">
                    {/* Tombol + Tambah Data */}
                    <div>
                        <button
                            type="button"
                            onClick={() =>
                                setModalState({ isOpen: true, mode: "create", data: null })
                            }
                            className="px-4 py-2 rounded-md bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer transition-colors"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Tambah Data</span>
                        </button>
                    </div>

                    {/* Kontrol DataTable */}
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
                            <label htmlFor="master-diit-search">Search:</label>
                            <input
                                id="master-diit-search"
                                type="text"
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className={`rounded border px-2.5 py-1 text-xs w-52 focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/50 ${controlInputClass}`}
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
                                    {(
                                        [
                                            { key: "id", label: "No" },
                                            { key: "diit", label: "Diit" },
                                            { key: "keterangan", label: "Keterangan" },
                                            { key: "diagnosa_medis", label: "Diagnosa Medis" },
                                        ] as const
                                    ).map((col) => (
                                        <th key={col.key} className="py-3 px-4 whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() => handleSort(col.key)}
                                                className="inline-flex items-center gap-1 cursor-pointer hover:text-[#2b7bba]"
                                            >
                                                <span>{col.label}</span>
                                                <ArrowUpDown className="w-3 h-3 opacity-60" />
                                            </button>
                                        </th>
                                    ))}
                                    <th className="py-3 px-4 w-24 text-center whitespace-nowrap">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody
                                className={`divide-y ${
                                    isNight ? "divide-stone-800" : "divide-stone-200"
                                }`}
                            >
                                {loading && items.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="py-6 px-4 text-center opacity-70">
                                            Memuat data diit...
                                        </td>
                                    </tr>
                                ) : paginatedRows.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={5}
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
                                            <td className="py-3 px-4 font-medium">{item.diit}</td>
                                            <td className="py-3 px-4">
                                                {item.keterangan || "-"}
                                            </td>
                                            <td className="py-3 px-4">
                                                {item.diagnosa_medis || "-"}
                                            </td>
                                            <td className="py-2.5 px-4">
                                                <div className="flex flex-col items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setModalState({
                                                                isOpen: true,
                                                                mode: "edit",
                                                                data: item,
                                                            })
                                                        }
                                                        title="Ubah data diit"
                                                        aria-label={`Edit ${item.diit}`}
                                                        className="w-9 h-8 rounded bg-amber-500 hover:bg-amber-400 text-white flex items-center justify-center cursor-pointer transition-colors"
                                                    >
                                                        <SquarePen className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(item)}
                                                        title="Hapus data diit"
                                                        aria-label={`Hapus ${item.diit}`}
                                                        className="w-9 h-8 rounded bg-red-600 hover:bg-red-500 text-white flex items-center justify-center cursor-pointer transition-colors"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Footer DataTable */}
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
                <MasterDiitModal
                    key={`${modalState.mode}-${modalState.data?.id ?? "new"}`}
                    mode={modalState.mode}
                    isNight={isNight}
                    data={modalState.data}
                    saving={saving}
                    onClose={() =>
                        setModalState({ isOpen: false, mode: "create", data: null })
                    }
                    onSave={handleSaveModal}
                />
            )}
        </>
    );
}
