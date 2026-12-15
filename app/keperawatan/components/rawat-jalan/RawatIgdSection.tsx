"use client";

import React, { useState, useEffect, useMemo } from "react";
import { ArrowUpDown, RefreshCw } from "lucide-react";
import type {
    RawatIgdPatient,
    TindakanMasterOption,
} from "@/app/api/keperawatan/rawat-igd/route";
import RawatIgdWorkspace from "./RawatIgdWorkspace";

type RawatIgdSectionProps = {
    isNight: boolean;
};

type SortField =
    | "id"
    | "tgl_masuk"
    | "jumlah_tindakan"
    | "nomor_rm"
    | "nama_pasien"
    | "dokter"
    | "payor"
    | "status_keluar";

function getTodayDateString(): string {
    return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

export default function RawatIgdSection({ isNight }: RawatIgdSectionProps) {
    const [items, setItems] = useState<RawatIgdPatient[]>([]);
    const [tindakanOptions, setTindakanOptions] = useState<TindakanMasterOption[]>([]);
    const [loading, setLoading] = useState(true);

    // Filter tanggal + tab status keluar
    const [selectedDate, setSelectedDate] = useState<string>(() => getTodayDateString());
    const [activeTab, setActiveTab] = useState<"belum" | "sudah">("belum");

    // State DataTable (default 100 entries seperti contoh)
    const [perPage, setPerPage] = useState(100);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [sortField, setSortField] = useState<SortField>("tgl_masuk");
    const [sortAsc, setSortAsc] = useState(false);

    // Pasien terpilih (membuka RawatIgdWorkspace)
    const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null);
    const [workspaceInitialTab, setWorkspaceInitialTab] = useState<string>("pelayanan");

    const buildUrl = (tgl: string) => {
        const params = new URLSearchParams();
        if (tgl) params.set("tanggal", tgl);
        return `/api/keperawatan/rawat-igd?${params.toString()}`;
    };

    const reloadData = async (showSpinner = false) => {
        if (showSpinner) setLoading(true);
        try {
            const res = await fetch(buildUrl(selectedDate), { cache: "no-store" });
            if (!res.ok) return;
            const data = (await res.json()) as {
                items?: RawatIgdPatient[];
                tindakanOptions?: TindakanMasterOption[];
            };
            if (Array.isArray(data.items)) setItems(data.items);
            if (Array.isArray(data.tindakanOptions)) {
                setTindakanOptions(data.tindakanOptions);
            }
        } catch (err) {
            console.error("Gagal memuat data Rawat IGD:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;
        fetch(buildUrl(selectedDate), { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then(
                (
                    data: {
                        items?: RawatIgdPatient[];
                        tindakanOptions?: TindakanMasterOption[];
                    } | null
                ) => {
                    if (!active || !data) return;
                    if (Array.isArray(data.items)) setItems(data.items);
                    if (Array.isArray(data.tindakanOptions)) {
                        setTindakanOptions(data.tindakanOptions);
                    }
                }
            )
            .catch((err) => {
                console.error("Gagal memuat data Rawat IGD:", err);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [selectedDate]);

    const filteredRows = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const targetStatus =
            activeTab === "belum" ? "Belum Keluar IGD" : "Sudah Keluar IGD";

        const rows = items.filter((row) => {
            if (row.status_keluar !== targetStatus) return false;
            if (!q) return true;
            return (
                row.nomor_rm.toLowerCase().includes(q) ||
                row.no_admisi.toLowerCase().includes(q) ||
                row.nama_pasien.toLowerCase().includes(q) ||
                row.diagnosa.toLowerCase().includes(q) ||
                row.dokter.toLowerCase().includes(q) ||
                row.payor.toLowerCase().includes(q)
            );
        });

        return [...rows].sort((a, b) => {
            let cmp = 0;
            if (sortField === "id" || sortField === "jumlah_tindakan") {
                cmp = a[sortField] - b[sortField];
            } else {
                cmp = String(a[sortField] || "").localeCompare(String(b[sortField] || ""));
            }
            return sortAsc ? cmp : -cmp;
        });
    }, [items, activeTab, searchQuery, sortField, sortAsc]);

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

    const selectedPatient = useMemo(
        () => items.find((p) => p.id === selectedPatientId) ?? null,
        [items, selectedPatientId]
    );

    const showingFrom = totalFiltered === 0 ? 0 : startIdx + 1;
    const showingTo = Math.min(startIdx + perPage, totalFiltered);

    if (selectedPatient) {
        return (
            <RawatIgdWorkspace
                key={`${selectedPatient.id}-${workspaceInitialTab}`}
                patient={selectedPatient}
                tindakanOptions={tindakanOptions}
                initialTab={workspaceInitialTab}
                isNight={isNight}
                onBack={() => setSelectedPatientId(null)}
                onUpdated={() => reloadData(false)}
            />
        );
    }

    return (
        <>
            <div className={`rounded-xl overflow-hidden ${panelClass}`}>
                {/* Judul Tengah: Pasien IGD */}
                <div
                    className={`px-5 py-3.5 border-b flex items-center justify-between ${
                        isNight
                            ? "bg-black/40 border-stone-800 text-stone-100"
                            : "bg-stone-300/80 border-stone-400 text-stone-800"
                    }`}
                >
                    <span className="w-8" />
                    <h3 className="text-sm font-bold tracking-wide text-center">Pasien IGD</h3>
                    <button
                        type="button"
                        onClick={() => reloadData(true)}
                        className={`p-1.5 rounded-lg cursor-pointer ${
                            isNight
                                ? "skeuo-btn-dark text-stone-300"
                                : "skeuo-btn-light text-stone-700"
                        }`}
                        title="Muat ulang data pasien IGD"
                        aria-label="Muat ulang data pasien IGD"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                    </button>
                </div>

                <div className="p-5 space-y-4">
                    {/* Filter Tanggal */}
                    <div className="flex flex-wrap items-center gap-2">
                        <input
                            type="date"
                            value={selectedDate}
                            onChange={(e) => {
                                setSelectedDate(e.target.value);
                                setCurrentPage(1);
                            }}
                            aria-label="Tanggal Kunjungan IGD"
                            className={`rounded border px-3 py-1.5 text-xs w-44 focus:outline-none focus:ring-2 focus:ring-[#5bc0eb]/60 ${controlInputClass}`}
                        />
                        {selectedDate && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedDate("");
                                    setCurrentPage(1);
                                }}
                                className="px-2.5 py-1.5 rounded border border-stone-400/50 text-[11px] font-medium hover:bg-stone-500/10 cursor-pointer"
                            >
                                Semua Tanggal
                            </button>
                        )}
                    </div>

                    {/* Tabs: Belum Keluar IGD / Sudah Keluar IGD */}
                    <div
                        className={`rounded-t-lg border-b flex flex-wrap items-center ${
                            isNight
                                ? "bg-black/30 border-stone-800"
                                : "bg-[#dce7f3] border-stone-300"
                        }`}
                    >
                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab("belum");
                                setCurrentPage(1);
                            }}
                            className={`px-4 py-2.5 text-xs font-semibold rounded-t-md transition-colors cursor-pointer ${
                                activeTab === "belum"
                                    ? isNight
                                        ? "bg-[#171b1f] text-stone-100 border border-b-0 border-stone-700"
                                        : "bg-white text-stone-800 border border-b-0 border-stone-300"
                                    : isNight
                                      ? "text-[#5bc0eb] hover:text-white"
                                      : "text-[#2b7bba] hover:text-[#1d5b8a]"
                            }`}
                        >
                            Belum Keluar IGD
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab("sudah");
                                setCurrentPage(1);
                            }}
                            className={`px-4 py-2.5 text-xs font-semibold rounded-t-md transition-colors cursor-pointer ${
                                activeTab === "sudah"
                                    ? isNight
                                        ? "bg-[#171b1f] text-stone-100 border border-b-0 border-stone-700"
                                        : "bg-white text-stone-800 border border-b-0 border-stone-300"
                                    : isNight
                                      ? "text-[#5bc0eb] hover:text-white"
                                      : "text-[#2b7bba] hover:text-[#1d5b8a]"
                            }`}
                        >
                            Sudah Keluar IGD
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
                            <label htmlFor="rawat-igd-search">Search:</label>
                            <input
                                id="rawat-igd-search"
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
                                            { key: "tgl_masuk", label: "Tgl. Masuk" },
                                            { key: "jumlah_tindakan", label: "Tindakan" },
                                            { key: "nomor_rm", label: "RM" },
                                            { key: "nama_pasien", label: "Nama" },
                                            { key: "dokter", label: "Dokter" },
                                            { key: "payor", label: "Payor" },
                                            { key: "status_keluar", label: "Keterangan" },
                                        ] as const
                                    ).map((col) => (
                                        <th key={col.key} className="py-3 px-3 whitespace-nowrap">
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
                                    <th className="py-3 px-3 text-center whitespace-nowrap">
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
                                        <td colSpan={9} className="py-6 px-4 text-center opacity-70">
                                            Memuat data pasien IGD...
                                        </td>
                                    </tr>
                                ) : paginatedRows.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={9}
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
                                            <td className="py-3 px-3 font-mono align-top">
                                                {startIdx + idx + 1}
                                            </td>
                                            <td className="py-3 px-3 font-mono whitespace-nowrap align-top">
                                                {row.tgl_masuk} / {row.no_admisi}
                                            </td>
                                            <td className="py-3 px-3 align-top">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setWorkspaceInitialTab("pelayanan");
                                                        setSelectedPatientId(row.id);
                                                    }}
                                                    className="px-2.5 py-0.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold whitespace-nowrap cursor-pointer"
                                                >
                                                    {row.jumlah_tindakan} Tindakan
                                                </button>
                                            </td>
                                            <td className="py-3 px-3 font-mono align-top">
                                                {row.nomor_rm}
                                            </td>
                                            <td className="py-3 px-3 align-top">
                                                <div className="font-semibold">
                                                    {row.nama_pasien}
                                                </div>
                                                <div className="mt-2 text-[11px] leading-snug">
                                                    <div className="font-bold">Diagnosa:</div>
                                                    <div>{row.diagnosa || "-"}</div>
                                                </div>
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap align-top">
                                                {row.dokter}
                                            </td>
                                            <td className="py-3 px-3 align-top">{row.payor}</td>
                                            <td className="py-3 px-3 align-top">
                                                <span
                                                    className={`px-2.5 py-0.5 rounded-full text-white text-[11px] font-bold whitespace-nowrap inline-block ${
                                                        row.status_keluar === "Belum Keluar IGD"
                                                            ? "bg-red-600"
                                                            : "bg-emerald-600"
                                                    }`}
                                                >
                                                    {row.status_keluar}
                                                </span>
                                            </td>
                                            <td className="py-2.5 px-3 text-center align-top">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setWorkspaceInitialTab("pelayanan");
                                                        setSelectedPatientId(row.id);
                                                    }}
                                                    className="px-3 py-1.5 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-[11px] font-bold cursor-pointer transition-colors"
                                                >
                                                    Pilih
                                                </button>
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
        </>
    );
}
