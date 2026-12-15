"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Users, Calendar, LogOut, ArrowUpDown } from "lucide-react";
import type { HistoriBangsalRow } from "@/app/api/keperawatan/bangsal/route";

type BangsalHistoriViewProps = {
    variant: "histori" | "histori_pindah";
    kodeRuang: string;
    isNight: boolean;
    onBack: () => void;
};

type SortField =
    | "id"
    | "no_admisi"
    | "nama_lengkap"
    | "no_identitas"
    | "nomor_rm"
    | "tgl_masuk_bangsal"
    | "tgl_keluar_bangsal"
    | "payor"
    | "nomor_kartu"
    | "jenis_bed"
    | "dpjp";

function getTodayDateString(): string {
    return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

export default function BangsalHistoriView({
    variant,
    kodeRuang,
    isNight,
    onBack,
}: BangsalHistoriViewProps) {
    const today = getTodayDateString();
    const [startDate, setStartDate] = useState(today);
    const [endDate, setEndDate] = useState(today);
    const [filterBy, setFilterBy] = useState<"masuk" | "keluar">("keluar");
    const [items, setItems] = useState<HistoriBangsalRow[]>([]);
    const [loading, setLoading] = useState(true);

    const [perPage, setPerPage] = useState(10);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [sortField, setSortField] = useState<SortField>("tgl_masuk_bangsal");
    const [sortAsc, setSortAsc] = useState(false);

    useEffect(() => {
        let active = true;
        const params = new URLSearchParams({
            mode: variant,
            kode_ruang: kodeRuang,
            startDate,
            endDate,
            filterBy,
        });
        fetch(`/api/keperawatan/bangsal?${params.toString()}`, { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then((data: { items?: HistoriBangsalRow[] } | null) => {
                if (active && Array.isArray(data?.items)) setItems(data.items);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [variant, kodeRuang, startDate, endDate, filterBy]);

    const filteredRows = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const rows = items.filter((r) => {
            if (!q) return true;
            return (
                r.no_admisi.toLowerCase().includes(q) ||
                r.nama_lengkap.toLowerCase().includes(q) ||
                r.nomor_rm.toLowerCase().includes(q) ||
                r.payor.toLowerCase().includes(q) ||
                r.dpjp.toLowerCase().includes(q)
            );
        });

        return [...rows].sort((a, b) => {
            let cmp = 0;
            if (sortField === "id") {
                cmp = a.id - b.id;
            } else {
                cmp = String(a[sortField] || "").localeCompare(String(b[sortField] || ""));
            }
            return sortAsc ? cmp : -cmp;
        });
    }, [items, searchQuery, sortField, sortAsc]);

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

    const panelClass = isNight
        ? "skeuo-metal-dark text-stone-200 border border-stone-800"
        : "skeuo-metal-light text-stone-800 border border-stone-400";

    const controlInputClass = isNight
        ? "bg-[#171b1f] text-stone-100 border-stone-700"
        : "bg-white text-stone-800 border-stone-300";

    return (
        <div className={`rounded-xl overflow-hidden border-t-4 border-t-emerald-600 ${panelClass}`}>
            <div
                className={`px-5 py-3.5 border-b flex items-center gap-2 font-bold text-sm ${
                    isNight
                        ? "bg-black/40 border-stone-800 text-stone-100"
                        : "bg-stone-300/80 border-stone-400 text-stone-800"
                }`}
            >
                <Users className="w-4 h-4 text-[#5bc0eb]" />
                <span>
                    {variant === "histori"
                        ? "Data Histori Pasien"
                        : "Data Histori Pasien Pindah Ruang"}
                </span>
            </div>

            <div className="p-5 space-y-4">
                <div className="space-y-3 max-w-xl">
                    <div className="grid grid-cols-12 gap-3 items-center">
                        <label className="col-span-3 text-xs font-bold">Tanggal</label>
                        <div className="col-span-9 flex items-center gap-2">
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => {
                                    setLoading(true);
                                    setStartDate(e.target.value);
                                    setCurrentPage(1);
                                }}
                                aria-label="Tanggal Awal"
                                className={`rounded border px-2.5 py-1.5 text-xs w-full ${controlInputClass}`}
                            />
                            <span className="text-xs font-bold">-</span>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => {
                                    setLoading(true);
                                    setEndDate(e.target.value);
                                    setCurrentPage(1);
                                }}
                                aria-label="Tanggal Akhir"
                                className={`rounded border px-2.5 py-1.5 text-xs w-full ${controlInputClass}`}
                            />
                            <span className="p-2 rounded border border-stone-400/50">
                                <Calendar className="w-3.5 h-3.5" />
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-12 gap-3 items-center">
                        <span className="col-span-3 text-xs font-bold">Filter</span>
                        <div className="col-span-9 flex flex-wrap items-center gap-5 text-xs">
                            <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                <input
                                    type="radio"
                                    name={`filter-${variant}`}
                                    checked={filterBy === "masuk"}
                                    onChange={() => {
                                        setLoading(true);
                                        setFilterBy("masuk");
                                    }}
                                    className="accent-[#2b7bba]"
                                />
                                <span>Tanggal Masuk</span>
                            </label>
                            <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                <input
                                    type="radio"
                                    name={`filter-${variant}`}
                                    checked={filterBy === "keluar"}
                                    onChange={() => {
                                        setLoading(true);
                                        setFilterBy("keluar");
                                    }}
                                    className="accent-[#2b7bba]"
                                />
                                <span>
                                    {variant === "histori"
                                        ? "Tanggal Keluar / Pulang"
                                        : "Tanggal Keluar / Pindah"}
                                </span>
                            </label>
                        </div>
                    </div>

                    <div className="grid grid-cols-12 gap-3">
                        <div className="col-start-4 col-span-9">
                            <button
                                type="button"
                                onClick={onBack}
                                className="px-4 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer"
                            >
                                <LogOut className="w-3.5 h-3.5" />
                                <span>Kembali</span>
                            </button>
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-2">
                    <div className="flex items-center gap-2">
                        <span>Show</span>
                        <select
                            value={perPage}
                            onChange={(e) => {
                                setPerPage(Number(e.target.value));
                                setCurrentPage(1);
                            }}
                            className={`rounded border px-2 py-1 text-xs cursor-pointer ${controlInputClass}`}
                        >
                            <option value={10}>10</option>
                            <option value={25}>25</option>
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                        </select>
                        <span>entries</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <label htmlFor="bangsal-hist-search">Search:</label>
                        <input
                            id="bangsal-hist-search"
                            type="text"
                            value={searchQuery}
                            onChange={(e) => {
                                setSearchQuery(e.target.value);
                                setCurrentPage(1);
                            }}
                            className={`rounded border px-2.5 py-1 text-xs w-48 focus:outline-none ${controlInputClass}`}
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
                                        { key: "no_admisi", label: "No Admisi" },
                                        { key: "nama_lengkap", label: "Nama Lengkap" },
                                        { key: "no_identitas", label: "No Identitas" },
                                        { key: "nomor_rm", label: "Nomor RM" },
                                        { key: "tgl_masuk_bangsal", label: "Tgl Masuk Bangsal" },
                                        { key: "tgl_keluar_bangsal", label: "Tgl Keluar Bangsal" },
                                        { key: "payor", label: "Payor" },
                                        { key: "nomor_kartu", label: "Nomor Kartu" },
                                        { key: "jenis_bed", label: "Jenis Bed" },
                                        { key: "dpjp", label: "DPJP" },
                                    ] as const
                                ).map((col) => (
                                    <th key={col.key} className="py-2.5 px-3 whitespace-nowrap">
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
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-500/15">
                            {loading ? (
                                <tr>
                                    <td colSpan={11} className="py-5 text-center opacity-70">
                                        Memuat data histori bangsal...
                                    </td>
                                </tr>
                            ) : paginatedRows.length === 0 ? (
                                <tr>
                                    <td colSpan={11} className="py-5 text-center opacity-70">
                                        No data available in table
                                    </td>
                                </tr>
                            ) : (
                                paginatedRows.map((row, idx) => (
                                    <tr key={row.id}>
                                        <td className="py-2.5 px-3 font-mono">
                                            {startIdx + idx + 1}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono">{row.no_admisi}</td>
                                        <td className="py-2.5 px-3 font-medium">
                                            {row.nama_lengkap}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono">
                                            {row.no_identitas}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono">{row.nomor_rm}</td>
                                        <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                            {row.tgl_masuk_bangsal}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                            {row.tgl_keluar_bangsal}
                                        </td>
                                        <td className="py-2.5 px-3">{row.payor}</td>
                                        <td className="py-2.5 px-3 font-mono">{row.nomor_kartu}</td>
                                        <td className="py-2.5 px-3">{row.jenis_bed}</td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            {row.dpjp}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                        Showing {totalFiltered === 0 ? 0 : startIdx + 1} to{" "}
                        {Math.min(startIdx + perPage, totalFiltered)} of {totalFiltered} entries
                    </div>
                    <div className="inline-flex rounded border overflow-hidden border-stone-400/60">
                        <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                            disabled={safePage <= 1 || totalFiltered === 0}
                            className="px-3 py-1 disabled:opacity-50 cursor-pointer"
                        >
                            Previous
                        </button>
                        <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            disabled={safePage >= totalPages || totalFiltered === 0}
                            className="px-3 py-1 border-l border-stone-400/60 disabled:opacity-50 cursor-pointer"
                        >
                            Next
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
