"use client";

import React, { useState, useEffect, useMemo } from "react";
import { fireSkeuoSwal } from "../../utils/swalSkeuo";
import {
    Calendar,
    Stethoscope,
    FileSpreadsheet,
    ArrowUpDown,
    RefreshCw,
} from "lucide-react";
import type { KunjunganIgdItem } from "@/app/api/keperawatan/laporan-kunjungan-igd/route";

type LaporanKunjunganIgdSectionProps = {
    isNight: boolean;
};

type SortField =
    | "id"
    | "nomor_rm"
    | "no_admisi"
    | "tgl_masuk"
    | "nama_pasien"
    | "ruang"
    | "payor"
    | "dokter";

function getTodayDateString(): string {
    return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

export default function LaporanKunjunganIgdSection({
    isNight,
}: LaporanKunjunganIgdSectionProps) {
    const [items, setItems] = useState<KunjunganIgdItem[]>([]);
    const [dokterOptions, setDokterOptions] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    // Filter Tanggal & Dokter
    const [startDate, setStartDate] = useState<string>(() => getTodayDateString());
    const [endDate, setEndDate] = useState<string>(() => getTodayDateString());
    const [selectedDokter, setSelectedDokter] = useState("");

    // State DataTable
    const [perPage, setPerPage] = useState(10);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [sortField, setSortField] = useState<SortField>("tgl_masuk");
    const [sortAsc, setSortAsc] = useState(true);

    const buildQueryUrl = (start: string, end: string, dokter: string) => {
        const params = new URLSearchParams();
        if (start) params.set("startDate", start);
        if (end) params.set("endDate", end);
        if (dokter) params.set("dokter", dokter);
        return `/api/keperawatan/laporan-kunjungan-igd?${params.toString()}`;
    };

    const reloadData = async (showSpinner = false) => {
        if (showSpinner) setLoading(true);
        try {
            const res = await fetch(buildQueryUrl(startDate, endDate, selectedDokter), {
                cache: "no-store",
            });
            if (!res.ok) return;
            const data = (await res.json()) as {
                items?: KunjunganIgdItem[];
                dokterOptions?: string[];
            };
            if (Array.isArray(data.items)) setItems(data.items);
            if (Array.isArray(data.dokterOptions)) setDokterOptions(data.dokterOptions);
        } catch (err) {
            console.error("Gagal memuat laporan kunjungan IGD:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;
        fetch(buildQueryUrl(startDate, endDate, selectedDokter), { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then(
                (
                    data: {
                        items?: KunjunganIgdItem[];
                        dokterOptions?: string[];
                    } | null
                ) => {
                    if (!active || !data) return;
                    if (Array.isArray(data.items)) setItems(data.items);
                    if (Array.isArray(data.dokterOptions)) setDokterOptions(data.dokterOptions);
                }
            )
            .catch((err) => {
                console.error("Gagal memuat laporan kunjungan IGD:", err);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [startDate, endDate, selectedDokter]);

    const filteredRows = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const rows = items.filter((row) => {
            if (!q) return true;
            return (
                row.nomor_rm.toLowerCase().includes(q) ||
                row.no_admisi.toLowerCase().includes(q) ||
                row.tgl_masuk.toLowerCase().includes(q) ||
                row.nama_pasien.toLowerCase().includes(q) ||
                row.ruang.toLowerCase().includes(q) ||
                row.payor.toLowerCase().includes(q) ||
                row.dokter.toLowerCase().includes(q)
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

    const handleExportExcel = async () => {
        if (filteredRows.length === 0) {
            await fireSkeuoSwal(isNight, {
                icon: "info",
                title: "Data Kosong",
                text: "Tidak ada data kunjungan IGD untuk diekspor ke Excel.",
            });
            return;
        }

        const tableRowsHtml = filteredRows
            .map(
                (row, index) => `
                <tr>
                    <td>${index + 1}</td>
                    <td style="mso-number-format:'\\@';">${escapeHtml(row.nomor_rm)}</td>
                    <td style="mso-number-format:'\\@';">${escapeHtml(row.no_admisi)}</td>
                    <td>${escapeHtml(row.tgl_masuk)}</td>
                    <td>${escapeHtml(row.nama_pasien)}</td>
                    <td>${escapeHtml(row.ruang)}</td>
                    <td>${escapeHtml(row.payor)}</td>
                    <td>${escapeHtml(row.dokter)}</td>
                </tr>`
            )
            .join("");

        const htmlContent = `
            <html xmlns:o="urn:schemas-microsoft-com:office:office"
                  xmlns:x="urn:schemas-microsoft-com:office:excel"
                  xmlns="http://www.w3.org/TR/REC-html40">
            <head><meta charset="utf-8" /></head>
            <body>
                <table border="1">
                    <thead>
                        <tr>
                            <th>No</th>
                            <th>Nomor RM</th>
                            <th>No. Admisi</th>
                            <th>Tgl. Masuk</th>
                            <th>Nama Pasien</th>
                            <th>Ruang</th>
                            <th>Payor</th>
                            <th>Dokter</th>
                        </tr>
                    </thead>
                    <tbody>${tableRowsHtml}</tbody>
                </table>
            </body>
            </html>
        `;

        const blob = new Blob(["\uFEFF", htmlContent], {
            type: "application/vnd.ms-excel;charset=utf-8;",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        const rangeLabel = `${startDate || "semua"}_sd_${endDate || "semua"}`;
        link.href = url;
        link.download = `laporan-kunjungan-igd_${rangeLabel}.xls`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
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
        <div className="space-y-5">
            {/* PANEL FILTER (HEADER HIJAU) */}
            <div className={`rounded-xl overflow-hidden border-2 border-emerald-600/80 ${panelClass}`}>
                <div className="bg-emerald-600 text-white px-5 py-2.5 flex items-center justify-between">
                    <h3 className="text-sm font-bold uppercase tracking-wide">FILTER</h3>
                    <button
                        type="button"
                        onClick={() => {
                            const today = getTodayDateString();
                            setStartDate(today);
                            setEndDate(today);
                            setSelectedDokter("");
                            setSearchQuery("");
                            setCurrentPage(1);
                        }}
                        className="text-[11px] font-semibold bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded cursor-pointer transition-colors"
                    >
                        Reset Hari Ini
                    </button>
                </div>

                <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                    {/* Filter Tanggal */}
                    <div className="md:col-span-5 space-y-1.5">
                        <label className="block text-xs font-bold">Tanggal:</label>
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                            <div
                                className={`flex items-center border rounded overflow-hidden flex-1 ${
                                    isNight ? "border-stone-700" : "border-stone-300"
                                }`}
                            >
                                <span
                                    className={`px-2.5 py-2 border-r ${
                                        isNight
                                            ? "bg-stone-900 border-stone-700 text-stone-300"
                                            : "bg-stone-100 border-stone-300 text-stone-600"
                                    }`}
                                >
                                    <Calendar className="w-4 h-4" />
                                </span>
                                <input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => {
                                        setStartDate(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    aria-label="Tanggal Awal"
                                    className={`px-2.5 py-1.5 text-xs focus:outline-none w-full ${controlInputClass}`}
                                />
                            </div>
                            <span className="text-xs font-bold opacity-70">-</span>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => {
                                    setEndDate(e.target.value);
                                    setCurrentPage(1);
                                }}
                                aria-label="Tanggal Akhir"
                                className={`border rounded px-2.5 py-1.5 text-xs focus:outline-none w-full sm:w-40 ${controlInputClass}`}
                            />
                        </div>
                    </div>

                    {/* Filter Dokter */}
                    <div className="md:col-span-5 space-y-1.5">
                        <label htmlFor="igd-filter-dokter" className="block text-xs font-bold">
                            Dokter:
                        </label>
                        <div
                            className={`flex items-center border rounded overflow-hidden ${
                                isNight ? "border-stone-700" : "border-stone-300"
                            }`}
                        >
                            <span
                                className={`px-2.5 py-2 border-r ${
                                    isNight
                                        ? "bg-stone-900 border-stone-700 text-stone-300"
                                        : "bg-stone-100 border-stone-300 text-stone-600"
                                }`}
                            >
                                <Stethoscope className="w-4 h-4" />
                            </span>
                            <select
                                id="igd-filter-dokter"
                                value={selectedDokter}
                                onChange={(e) => {
                                    setSelectedDokter(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className={`px-3 py-1.5 text-xs focus:outline-none w-full cursor-pointer ${controlInputClass}`}
                            >
                                <option value="">--Pilih--</option>
                                {dokterOptions.map((dokter) => (
                                    <option key={dokter} value={dokter}>
                                        {dokter}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Tombol Muat Ulang */}
                    <div className="md:col-span-2 flex justify-end">
                        <button
                            type="button"
                            onClick={() => reloadData(true)}
                            className={`px-3 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                                isNight
                                    ? "skeuo-btn-dark text-stone-200"
                                    : "skeuo-btn-light text-stone-800"
                            }`}
                        >
                            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                            <span>Refresh</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* PANEL TABEL KUNJUNGAN IGD */}
            <div className={`rounded-xl overflow-hidden ${panelClass}`}>
                <div
                    className={`px-5 py-3.5 border-b flex items-center justify-between ${
                        isNight
                            ? "bg-black/40 border-stone-800 text-stone-100"
                            : "bg-stone-300/80 border-stone-400 text-stone-800"
                    }`}
                >
                    <h3 className="text-sm font-bold tracking-wide uppercase">KUNJUNGAN IGD</h3>
                    <span className="text-[11px] font-mono opacity-75">
                        Total: {totalFiltered} kunjungan
                    </span>
                </div>

                <div className="p-5 space-y-4">
                    {/* Tombol Export Excel */}
                    <div>
                        <button
                            type="button"
                            onClick={handleExportExcel}
                            className="px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer transition-colors"
                        >
                            <FileSpreadsheet className="w-4 h-4" />
                            <span>Export Excel</span>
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
                            <label htmlFor="igd-report-search">Search:</label>
                            <input
                                id="igd-report-search"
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

                    {/* Tabel DataTable Header Gelap */}
                    <div
                        className={`rounded-lg overflow-x-auto border ${
                            isNight
                                ? "border-stone-800 bg-[#171b1f]"
                                : "border-stone-300 bg-white"
                        }`}
                    >
                        <table className="w-full text-left text-xs">
                            <thead className="bg-stone-700 text-white font-bold">
                                <tr>
                                    {(
                                        [
                                            { key: "id", label: "No" },
                                            { key: "nomor_rm", label: "Nomor RM" },
                                            { key: "no_admisi", label: "No. Admisi" },
                                            { key: "tgl_masuk", label: "Tgl. Masuk" },
                                            { key: "nama_pasien", label: "Nama Pasien" },
                                            { key: "ruang", label: "Ruang" },
                                            { key: "payor", label: "Payor" },
                                            { key: "dokter", label: "Dokter" },
                                        ] as const
                                    ).map((col) => (
                                        <th key={col.key} className="py-3 px-4 whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() => handleSort(col.key)}
                                                className="inline-flex items-center gap-1 cursor-pointer hover:text-stone-200"
                                            >
                                                <span>{col.label}</span>
                                                <ArrowUpDown className="w-3 h-3 opacity-80" />
                                            </button>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody
                                className={`divide-y ${
                                    isNight ? "divide-stone-800" : "divide-stone-200"
                                }`}
                            >
                                {loading && items.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-6 px-4 text-center opacity-70">
                                            Memuat data kunjungan IGD...
                                        </td>
                                    </tr>
                                ) : paginatedRows.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={8}
                                            className={`py-6 px-4 text-center ${
                                                isNight ? "text-stone-400" : "text-stone-500"
                                            }`}
                                        >
                                            No data available in table
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedRows.map((row, idx) => (
                                        <tr
                                            key={row.id}
                                            className={
                                                isNight
                                                    ? "hover:bg-white/[0.03]"
                                                    : "hover:bg-stone-50"
                                            }
                                        >
                                            <td className="py-3 px-4 font-mono">
                                                {startIdx + idx + 1}
                                            </td>
                                            <td className="py-3 px-4 font-mono">{row.nomor_rm}</td>
                                            <td className="py-3 px-4 font-mono">{row.no_admisi}</td>
                                            <td className="py-3 px-4 font-mono whitespace-nowrap">
                                                {row.tgl_masuk}
                                            </td>
                                            <td className="py-3 px-4 font-medium">
                                                {row.nama_pasien}
                                            </td>
                                            <td className="py-3 px-4">{row.ruang}</td>
                                            <td className="py-3 px-4">{row.payor}</td>
                                            <td className="py-3 px-4 whitespace-nowrap">
                                                {row.dokter}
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
        </div>
    );
}
