"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
    Home,
    User,
    CheckSquare,
    Stethoscope,
    SquarePen,
    ArrowLeft,
    ArrowRight,
    ArrowUpDown,
    Volume2,
    RefreshCw,
} from "lucide-react";
import type { AntreanPoliItem, PoliOption } from "@/app/api/keperawatan/poliklinik/route";

type PoliklinikSectionProps = {
    isNight: boolean;
};

type SortField = "no" | "nama" | "alamat" | "payor" | "status_periksa" | "dokter" | "no_antrian";

const PATIENT_DETAIL_FIELDS: { key: keyof AntreanPoliItem; label: string }[] = [
    { key: "no_rm", label: "RM" },
    { key: "nama", label: "Nama" },
    { key: "ttl", label: "TTL" },
    { key: "umur", label: "UMUR" },
    { key: "telp", label: "TELP" },
    { key: "alamat", label: "ALAMAT" },
    { key: "payor", label: "PAYOR" },
    { key: "no_sep", label: "NO SEP" },
    { key: "no_ruj", label: "NO RUJ" },
];

export default function PoliklinikSection({ isNight }: PoliklinikSectionProps) {
    const [polis, setPolis] = useState<PoliOption[]>([]);
    const [antreanList, setAntreanList] = useState<AntreanPoliItem[]>([]);
    const [loading, setLoading] = useState(true);

    // Filter kiri (Poli & Shift)
    const [selectedPoli, setSelectedPoli] = useState("");
    const [shift, setShift] = useState<"Pagi" | "Siang" | "Sore">("Pagi");
    const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null);
    const [callNotif, setCallNotif] = useState<string | null>(null);

    // State DataTable kanan
    const [activeTab, setActiveTab] = useState<"belum" | "sudah">("belum");
    const [perPage, setPerPage] = useState(100);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [sortField, setSortField] = useState<SortField>("no_antrian");
    const [sortAsc, setSortAsc] = useState(true);

    const loadPoliklinikData = async (showSpinner = false) => {
        if (showSpinner) setLoading(true);
        try {
            const res = await fetch("/api/keperawatan/poliklinik", { cache: "no-store" });
            if (!res.ok) return;
            const data = (await res.json()) as {
                polis?: PoliOption[];
                antrean?: AntreanPoliItem[];
            };
            if (Array.isArray(data.polis)) setPolis(data.polis);
            if (Array.isArray(data.antrean)) setAntreanList(data.antrean);
        } catch (err) {
            console.error("Gagal memuat data poliklinik:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;
        fetch("/api/keperawatan/poliklinik", { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then(
                (
                    data: {
                        polis?: PoliOption[];
                        antrean?: AntreanPoliItem[];
                    } | null
                ) => {
                    if (!active || !data) return;
                    if (Array.isArray(data.polis)) setPolis(data.polis);
                    if (Array.isArray(data.antrean)) setAntreanList(data.antrean);
                }
            )
            .catch((err) => {
                console.error("Gagal memuat data poliklinik:", err);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, []);

    // Filter berdasarkan Poli & Shift terlebih dahulu untuk menghitung badge tab
    const poliScopedRows = useMemo(() => {
        return antreanList.filter((item) => {
            const matchPoli = !selectedPoli || item.kode_ruang === selectedPoli;
            const matchShift = item.shift === shift;
            return matchPoli && matchShift;
        });
    }, [antreanList, selectedPoli, shift]);

    const belumCount = useMemo(
        () => poliScopedRows.filter((item) => !item.sudah_periksa_dokter).length,
        [poliScopedRows]
    );
    const sudahCount = useMemo(
        () => poliScopedRows.filter((item) => item.sudah_periksa_dokter).length,
        [poliScopedRows]
    );

    // Filter tab + search + sorting untuk DataTable
    const filteredTableRows = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const rows = poliScopedRows.filter((item) => {
            const matchTab =
                activeTab === "belum" ? !item.sudah_periksa_dokter : item.sudah_periksa_dokter;
            if (!matchTab) return false;
            if (!q) return true;
            return (
                item.no_rm.toLowerCase().includes(q) ||
                item.nama.toLowerCase().includes(q) ||
                item.alamat.toLowerCase().includes(q) ||
                item.payor.toLowerCase().includes(q) ||
                item.status_periksa.toLowerCase().includes(q) ||
                item.dokter.toLowerCase().includes(q) ||
                String(item.no_antrian).includes(q)
            );
        });

        return [...rows].sort((a, b) => {
            let cmp = 0;
            if (sortField === "no" || sortField === "no_antrian") {
                cmp = a.no_antrian - b.no_antrian;
            } else {
                cmp = String(a[sortField] || "").localeCompare(String(b[sortField] || ""));
            }
            return sortAsc ? cmp : -cmp;
        });
    }, [poliScopedRows, activeTab, searchQuery, sortField, sortAsc]);

    const totalEntries = filteredTableRows.length;
    const totalPages = Math.max(1, Math.ceil(totalEntries / perPage));
    const safePage = Math.min(currentPage, totalPages);
    const startIdx = (safePage - 1) * perPage;
    const paginatedRows = filteredTableRows.slice(startIdx, startIdx + perPage);

    const activePatient = useMemo(
        () =>
            filteredTableRows.find((p) => p.id === selectedPatientId) ??
            filteredTableRows[0] ??
            null,
        [filteredTableRows, selectedPatientId]
    );

    const activePoliName =
        polis.find((p) => p.kode_ruang === selectedPoli)?.nama_ruang || "-Pilih Poli-";

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortAsc((prev) => !prev);
        } else {
            setSortField(field);
            setSortAsc(true);
        }
    };

    const handleStepPatient = (direction: -1 | 1) => {
        if (filteredTableRows.length === 0) return;
        const currentIdx = activePatient
            ? filteredTableRows.findIndex((p) => p.id === activePatient.id)
            : 0;
        const nextIdx =
            (currentIdx + direction + filteredTableRows.length) % filteredTableRows.length;
        setSelectedPatientId(filteredTableRows[nextIdx].id);
    };

    const handlePemanggilan = (role: "Perawat" | "Dokter") => {
        if (!activePatient) {
            setCallNotif(`Belum ada antrean pasien untuk pemanggilan ${role}.`);
        } else {
            setCallNotif(
                `Memanggil Antrian No. ${activePatient.no_antrian} (${activePatient.nama}) ke ruang ${role}.`
            );
        }
        setTimeout(() => setCallNotif(null), 3500);
    };

    const panelClass = isNight
        ? "skeuo-metal-dark text-stone-200 border border-stone-800"
        : "skeuo-metal-light text-stone-800 border border-stone-400";

    const controlInputClass = isNight
        ? "bg-[#171b1f] text-stone-100 border-stone-700"
        : "bg-white text-stone-800 border-stone-300";

    const showingFrom = totalEntries === 0 ? 0 : startIdx + 1;
    const showingTo = Math.min(startIdx + perPage, totalEntries);

    return (
        <div className="space-y-4">
            {callNotif && (
                <div className="skeuo-screen px-4 py-2.5 rounded-xl border border-[#5bc0eb]/50 flex items-center gap-2 text-xs font-mono text-[#5bc0eb]">
                    <Volume2 className="w-4 h-4 shrink-0" />
                    <span>{callNotif}</span>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* PANEL KIRI: PILIH POLI, DATA PASIEN & KARTU ANTRIAN */}
                <div className={`lg:col-span-5 rounded-xl overflow-hidden ${panelClass}`}>
                    {/* Header Panel Poli */}
                    <div
                        className={`px-4 py-3 border-b flex items-center justify-between gap-2 ${
                            isNight
                                ? "bg-black/40 border-stone-800 text-stone-100"
                                : "bg-stone-300/80 border-stone-400 text-stone-800"
                        }`}
                    >
                        <div className="flex items-center gap-2 font-bold text-sm">
                            <Home className="w-4 h-4 text-[#5bc0eb]" />
                            <span>{activePoliName}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => loadPoliklinikData(true)}
                            className={`p-1.5 rounded-lg cursor-pointer ${
                                isNight ? "skeuo-btn-dark text-stone-300" : "skeuo-btn-light text-stone-700"
                            }`}
                            title="Muat ulang daftar poli"
                            aria-label="Muat ulang daftar poli"
                        >
                            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                        </button>
                    </div>

                    <div className="p-4 space-y-4">
                        {/* Dropdown Pilih Poli & Shift */}
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                            <div className="sm:col-span-7">
                                <select
                                    value={selectedPoli}
                                    onChange={(e) => {
                                        setSelectedPoli(e.target.value);
                                        setCurrentPage(1);
                                        setSelectedPatientId(null);
                                    }}
                                    aria-label="Pilih Poli"
                                    className={`w-full rounded-md border px-3 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#5bc0eb]/60 cursor-pointer ${controlInputClass}`}
                                >
                                    <option value="">-Pilih Poli-</option>
                                    {polis.map((poli) => (
                                        <option key={poli.id} value={poli.kode_ruang}>
                                            {poli.nama_ruang}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="sm:col-span-5">
                                <select
                                    value={shift}
                                    onChange={(e) => {
                                        setShift(e.target.value as "Pagi" | "Siang" | "Sore");
                                        setCurrentPage(1);
                                        setSelectedPatientId(null);
                                    }}
                                    aria-label="Pilih Shift"
                                    className={`w-full rounded-md border px-3 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#5bc0eb]/60 cursor-pointer ${controlInputClass}`}
                                >
                                    <option value="Pagi">Pagi</option>
                                    <option value="Siang">Siang</option>
                                    <option value="Sore">Sore</option>
                                </select>
                            </div>
                        </div>

                        {/* Detail Pasien + Kartu Nomor Antrian */}
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
                            {/* Tabel Detail 9 Field Pasien */}
                            <div
                                className={`sm:col-span-7 rounded-lg overflow-hidden border text-xs ${
                                    isNight
                                        ? "border-stone-800 bg-[#171b1f]"
                                        : "border-stone-300 bg-white/90"
                                }`}
                            >
                                <table className="w-full border-collapse">
                                    <tbody>
                                        {PATIENT_DETAIL_FIELDS.map((field) => {
                                            const value = activePatient
                                                ? String(activePatient[field.key] || "-")
                                                : "";
                                            return (
                                                <tr
                                                    key={field.key}
                                                    className={`border-b last:border-b-0 ${
                                                        isNight
                                                            ? "border-stone-800"
                                                            : "border-stone-200"
                                                    }`}
                                                >
                                                    <td
                                                        className={`w-22 px-2.5 py-2 font-bold uppercase text-[11px] ${
                                                            isNight
                                                                ? "bg-stone-900/90 text-stone-300"
                                                                : "bg-stone-200/80 text-stone-700"
                                                        }`}
                                                    >
                                                        {field.label}
                                                    </td>
                                                    <td className="px-2.5 py-2 font-mono text-[11px]">
                                                        : {value}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {/* Kartu Nomor Antrian */}
                            <div className="sm:col-span-5 rounded-lg p-3.5 bg-gradient-to-b from-[#595197] to-[#463f7d] text-white shadow-inner border border-indigo-400/30 flex flex-col justify-between items-center text-center gap-3">
                                <div className="w-full space-y-2 pt-1">
                                    <p className="text-xs font-semibold tracking-wide text-indigo-100">
                                        No Antrian
                                    </p>
                                    <div className="text-5xl font-bold font-mono tracking-tight py-2">
                                        {activePatient ? activePatient.no_antrian : 0}
                                    </div>
                                </div>

                                <div className="w-full space-y-2">
                                    <button
                                        type="button"
                                        onClick={() => handlePemanggilan("Perawat")}
                                        className="w-full py-2 px-2.5 rounded bg-amber-500 hover:bg-amber-400 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 shadow cursor-pointer transition-colors"
                                    >
                                        <SquarePen className="w-3.5 h-3.5 shrink-0" />
                                        <span>Pemanggilan Perawat</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handlePemanggilan("Dokter")}
                                        className="w-full py-2 px-2.5 rounded bg-red-600 hover:bg-red-500 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 shadow cursor-pointer transition-colors"
                                    >
                                        <Stethoscope className="w-3.5 h-3.5 shrink-0" />
                                        <span>Pemanggilan Dokter</span>
                                    </button>

                                    <div className="grid grid-cols-2 gap-2 pt-1">
                                        <button
                                            type="button"
                                            onClick={() => handleStepPatient(-1)}
                                            disabled={filteredTableRows.length === 0}
                                            className="py-2 rounded bg-white hover:bg-stone-100 text-stone-800 flex items-center justify-center shadow disabled:opacity-60 cursor-pointer"
                                            title="Antrean sebelumnya"
                                            aria-label="Antrean sebelumnya"
                                        >
                                            <ArrowLeft className="w-4 h-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleStepPatient(1)}
                                            disabled={filteredTableRows.length === 0}
                                            className="py-2 rounded bg-white hover:bg-stone-100 text-stone-800 flex items-center justify-center shadow disabled:opacity-60 cursor-pointer"
                                            title="Antrean berikutnya"
                                            aria-label="Antrean berikutnya"
                                        >
                                            <ArrowRight className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* PANEL KANAN: TAB & DATATABLE PASIEN POLIKLINIK */}
                <div
                    className={`lg:col-span-7 rounded-xl overflow-hidden border-2 border-emerald-600/80 ${panelClass}`}
                >
                    {/* Tabs Belum / Sudah Periksa Dokter */}
                    <div
                        className={`flex flex-wrap items-center border-b ${
                            isNight
                                ? "bg-black/40 border-stone-800"
                                : "bg-stone-100 border-stone-300"
                        }`}
                    >
                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab("belum");
                                setCurrentPage(1);
                            }}
                            className={`px-4 py-3 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                                activeTab === "belum"
                                    ? "bg-[#2b7bba] text-white"
                                    : isNight
                                      ? "text-stone-300 hover:bg-white/5"
                                      : "text-stone-700 hover:bg-stone-200/70"
                            }`}
                        >
                            <User className="w-3.5 h-3.5" />
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/90 text-[#2b7bba]">
                                {belumCount}
                            </span>
                            <span>Belum Periksa Dokter</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab("sudah");
                                setCurrentPage(1);
                            }}
                            className={`px-4 py-3 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                                activeTab === "sudah"
                                    ? "bg-emerald-600 text-white"
                                    : isNight
                                      ? "text-stone-300 hover:bg-white/5"
                                      : "text-stone-700 hover:bg-stone-200/70"
                            }`}
                        >
                            <CheckSquare className="w-3.5 h-3.5" />
                            <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                                    activeTab === "sudah"
                                        ? "bg-white text-emerald-700"
                                        : "bg-emerald-600 text-white"
                                }`}
                            >
                                {sudahCount}
                            </span>
                            <span>Sudah Periksa Dokter</span>
                        </button>
                    </div>

                    {/* Area DataTable */}
                    <div className="p-4 space-y-4">
                        {/* Toolbar Show Entries & Search */}
                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2">
                                <span>Show</span>
                                <select
                                    value={perPage}
                                    onChange={(e) => {
                                        setPerPage(Number(e.target.value));
                                        setCurrentPage(1);
                                    }}
                                    aria-label="Jumlah baris per halaman"
                                    className={`rounded border px-2 py-1 text-xs focus:outline-none cursor-pointer ${controlInputClass}`}
                                >
                                    <option value={10}>10</option>
                                    <option value={25}>25</option>
                                    <option value={50}>50</option>
                                    <option value={100}>100</option>
                                </select>
                                <span>entries</span>
                            </div>

                            <div className="flex items-center gap-2">
                                <label htmlFor="poli-datatable-search">Search:</label>
                                <input
                                    id="poli-datatable-search"
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className={`rounded border px-2.5 py-1 text-xs w-48 focus:outline-none focus:ring-2 focus:ring-[#5bc0eb]/60 ${controlInputClass}`}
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
                                            : "bg-stone-200/90 text-stone-700 border-stone-300"
                                    }`}
                                >
                                    <tr>
                                        {(
                                            [
                                                { key: "no", label: "No" },
                                                { key: "nama", label: "Nama" },
                                                { key: "alamat", label: "Alamat" },
                                                { key: "payor", label: "Payor" },
                                                { key: "status_periksa", label: "Status Periksa" },
                                                { key: "dokter", label: "Dokter" },
                                                { key: "no_antrian", label: "Antrian" },
                                            ] as const
                                        ).map((col) => (
                                            <th key={col.key} className="py-2.5 px-3 whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => handleSort(col.key)}
                                                    className="inline-flex items-center gap-1 cursor-pointer hover:text-[#5bc0eb]"
                                                >
                                                    <span>{col.label}</span>
                                                    <ArrowUpDown className="w-3 h-3 opacity-60" />
                                                </button>
                                            </th>
                                        ))}
                                        <th className="py-2.5 px-3 text-center whitespace-nowrap">#</th>
                                    </tr>
                                </thead>
                                <tbody
                                    className={`divide-y ${
                                        isNight ? "divide-stone-800" : "divide-stone-200"
                                    }`}
                                >
                                    {paginatedRows.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={8}
                                                className={`py-5 px-4 text-center ${
                                                    isNight ? "text-stone-400" : "text-stone-500"
                                                }`}
                                            >
                                                No data available in table
                                            </td>
                                        </tr>
                                    ) : (
                                        paginatedRows.map((row, idx) => {
                                            const isSelected = activePatient?.id === row.id;
                                            return (
                                                <tr
                                                    key={row.id}
                                                    onClick={() => setSelectedPatientId(row.id)}
                                                    className={`cursor-pointer transition-colors ${
                                                        isSelected
                                                            ? isNight
                                                                ? "bg-[#5bc0eb]/15"
                                                                : "bg-sky-50"
                                                            : isNight
                                                              ? "hover:bg-white/5"
                                                              : "hover:bg-stone-100"
                                                    }`}
                                                >
                                                    <td className="py-2.5 px-3 font-mono">
                                                        {startIdx + idx + 1}
                                                    </td>
                                                    <td className="py-2.5 px-3 font-semibold">
                                                        <div>{row.nama}</div>
                                                        <div className="text-[10px] font-mono opacity-70">
                                                            {row.no_rm}
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 px-3">{row.alamat}</td>
                                                    <td className="py-2.5 px-3">{row.payor}</td>
                                                    <td className="py-2.5 px-3">{row.status_periksa}</td>
                                                    <td className="py-2.5 px-3">{row.dokter}</td>
                                                    <td className="py-2.5 px-3 font-mono font-bold">
                                                        {row.no_antrian}
                                                    </td>
                                                    <td className="py-2.5 px-3 text-center">
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setSelectedPatientId(row.id);
                                                            }}
                                                            className="px-2 py-1 rounded bg-[#2b7bba] text-white text-[10px] font-bold cursor-pointer"
                                                        >
                                                            Pilih
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Footer DataTable: Showing entries & Pagination */}
                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
                            <div className={isNight ? "text-stone-400" : "text-stone-600"}>
                                Showing {showingFrom} to {showingTo} of {totalEntries} entries
                            </div>

                            <div className="inline-flex rounded border overflow-hidden border-stone-400/60">
                                <button
                                    type="button"
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    disabled={safePage <= 1 || totalEntries === 0}
                                    className={`px-3 py-1.5 disabled:opacity-50 cursor-pointer ${
                                        isNight
                                            ? "bg-stone-900 text-stone-300"
                                            : "bg-white text-stone-700 hover:bg-stone-100"
                                    }`}
                                >
                                    Previous
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                    disabled={safePage >= totalPages || totalEntries === 0}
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
        </div>
    );
}
