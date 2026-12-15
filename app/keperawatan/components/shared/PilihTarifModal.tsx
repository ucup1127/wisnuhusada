"use client";

import React, { useState, useMemo } from "react";
import { ArrowUpDown, X } from "lucide-react";
import type { TarifMasterItem } from "@/app/api/keperawatan/tarif-ruangan/route";

type PilihTarifModalProps = {
    availableTarifs: TarifMasterItem[];
    isNight: boolean;
    saving: boolean;
    onClose: () => void;
    onSave: (tarifIds: string[]) => Promise<void>;
};

type SortField =
    | "id"
    | "tarif_id"
    | "nama_tindakan"
    | "kelas"
    | "jasa_sarana"
    | "jasa_pelayanan"
    | "total";

function formatRupiah(amount: number): string {
    return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

export default function PilihTarifModal({
    availableTarifs,
    isNight,
    saving,
    onClose,
    onSave,
}: PilihTarifModalProps) {
    const [perPage, setPerPage] = useState(10);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [sortField, setSortField] = useState<SortField>("tarif_id");
    const [sortAsc, setSortAsc] = useState(false);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);

    const filteredRows = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const rows = availableTarifs.filter((item) => {
            if (!q) return true;
            return (
                item.tarif_id.toLowerCase().includes(q) ||
                item.nama_tindakan.toLowerCase().includes(q) ||
                item.kelas.toLowerCase().includes(q)
            );
        });

        return [...rows].sort((a, b) => {
            let cmp = 0;
            if (
                sortField === "id" ||
                sortField === "jasa_sarana" ||
                sortField === "jasa_pelayanan" ||
                sortField === "total"
            ) {
                cmp = a[sortField] - b[sortField];
            } else {
                cmp = String(a[sortField] || "").localeCompare(String(b[sortField] || ""));
            }
            return sortAsc ? cmp : -cmp;
        });
    }, [availableTarifs, searchQuery, sortField, sortAsc]);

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

    const toggleSelect = (tarifId: string) => {
        setSelectedIds((prev) =>
            prev.includes(tarifId) ? prev.filter((id) => id !== tarifId) : [...prev, tarifId]
        );
    };

    const showingFrom = totalFiltered === 0 ? 0 : startIdx + 1;
    const showingTo = Math.min(startIdx + perPage, totalFiltered);

    const controlInputClass = isNight
        ? "bg-[#171b1f] text-stone-100 border-stone-700"
        : "bg-white text-stone-800 border-stone-300";

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-5xl rounded-xl shadow-[0_25px_60px_rgba(0,0,0,0.65)] my-auto border ${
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
                    <h3 className="text-lg font-medium">Pilih Tarif Layanan</h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1 rounded hover:bg-stone-500/15 text-stone-400 hover:text-stone-600 cursor-pointer"
                        aria-label="Tutup modal"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Body Modal (DataTable Tarif Layanan) */}
                <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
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
                            <label htmlFor="pilih-tarif-search">Search:</label>
                            <input
                                id="pilih-tarif-search"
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
                                            { key: "tarif_id", label: "ID" },
                                            { key: "nama_tindakan", label: "Nama Tindakan" },
                                            { key: "kelas", label: "Kelas" },
                                            { key: "jasa_sarana", label: "Jasa Sarana" },
                                            { key: "jasa_pelayanan", label: "Jasa Pelayanan" },
                                            { key: "total", label: "Total" },
                                        ] as const
                                    ).map((col) => (
                                        <th key={col.key} className="py-3 px-3 whitespace-nowrap">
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
                                    <th className="py-3 px-4 text-center whitespace-nowrap">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody
                                className={`divide-y ${
                                    isNight ? "divide-stone-800" : "divide-stone-200"
                                }`}
                            >
                                {paginatedRows.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-6 px-4 text-center opacity-70">
                                            No data available in table
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedRows.map((item, idx) => {
                                        const isChecked = selectedIds.includes(item.tarif_id);
                                        return (
                                            <tr
                                                key={item.tarif_id}
                                                onClick={() => toggleSelect(item.tarif_id)}
                                                className={`cursor-pointer ${
                                                    isChecked
                                                        ? isNight
                                                            ? "bg-[#5bc0eb]/15"
                                                            : "bg-sky-50"
                                                        : isNight
                                                          ? "hover:bg-white/[0.03]"
                                                          : "hover:bg-stone-50"
                                                }`}
                                            >
                                                <td className="py-3 px-3 font-mono">
                                                    {startIdx + idx + 1}
                                                </td>
                                                <td className="py-3 px-3 font-mono">
                                                    {item.tarif_id}
                                                </td>
                                                <td className="py-3 px-3 font-medium">
                                                    {item.nama_tindakan}
                                                </td>
                                                <td className="py-3 px-3 font-mono">
                                                    {item.kelas}
                                                </td>
                                                <td className="py-3 px-3 font-mono">
                                                    {formatRupiah(item.jasa_sarana)}
                                                </td>
                                                <td className="py-3 px-3 font-mono">
                                                    {formatRupiah(item.jasa_pelayanan)}
                                                </td>
                                                <td className="py-3 px-3 font-mono">
                                                    {formatRupiah(item.total)}
                                                </td>
                                                <td
                                                    className="py-2.5 px-4 text-center"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <label className="inline-flex flex-col items-center gap-0.5 cursor-pointer select-none">
                                                        <input
                                                            type="checkbox"
                                                            checked={isChecked}
                                                            onChange={() =>
                                                                toggleSelect(item.tarif_id)
                                                            }
                                                            className="w-4 h-4 accent-[#2b7bba] cursor-pointer"
                                                        />
                                                        <span className="text-[10px]">Pilih</span>
                                                    </label>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
                        <div className={isNight ? "text-stone-400" : "text-stone-600"}>
                            Showing {showingFrom} to {showingTo} of {totalFiltered} entries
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

                {/* Footer Modal: Tombol Simpan */}
                <div
                    className={`px-6 py-4 border-t flex items-center justify-between ${
                        isNight ? "border-stone-800" : "border-stone-200"
                    }`}
                >
                    <span className="text-xs font-mono opacity-75">
                        {selectedIds.length} tarif dipilih
                    </span>
                    <button
                        type="button"
                        disabled={saving || selectedIds.length === 0}
                        onClick={() => onSave(selectedIds)}
                        className="px-4 py-2 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold shadow cursor-pointer disabled:opacity-50 transition-colors"
                    >
                        {saving ? "Menyimpan..." : "Simpan"}
                    </button>
                </div>
            </div>
        </div>
    );
}
