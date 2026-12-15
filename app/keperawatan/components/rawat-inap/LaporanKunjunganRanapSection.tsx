"use client";

import React, { useState, useEffect, useMemo } from "react";
import { fireSkeuoSwal } from "../../utils/swalSkeuo";
import { Users, Calendar, Printer, ArrowUpDown, RotateCcw } from "lucide-react";
import type {
    LaporanKunjunganRanapRow,
    RuanganRanapOption,
} from "@/app/api/keperawatan/laporan-kunjungan-ranap/route";
import SearchableSelect from "../shared/SearchableSelect";

type LaporanKunjunganRanapSectionProps = {
    isNight: boolean;
};

type SortField =
    | "id"
    | "no_admisi"
    | "no_identitas"
    | "nomor_rm"
    | "nama_lengkap"
    | "lp"
    | "tgl_masuk_bangsal"
    | "tgl_keluar_bangsal"
    | "payor"
    | "nama_ruang"
    | "nomor_kartu"
    | "jenis_bed"
    | "dpjp";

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

export default function LaporanKunjunganRanapSection({
    isNight,
}: LaporanKunjunganRanapSectionProps) {
    const [startDate, setStartDate] = useState<string>(() => getTodayDateString());
    const [endDate, setEndDate] = useState<string>(() => getTodayDateString());
    const [selectedDokter, setSelectedDokter] = useState("");
    const [selectedRuang, setSelectedRuang] = useState("");
    const [filterBy, setFilterBy] = useState<"masuk" | "keluar">("keluar");

    const [dokterOptions, setDokterOptions] = useState<string[]>([]);
    const [ruanganOptions, setRuanganOptions] = useState<RuanganRanapOption[]>([]);
    const [items, setItems] = useState<LaporanKunjunganRanapRow[]>([]);
    const [loading, setLoading] = useState(true);

    // DataTable state
    const [perPage, setPerPage] = useState(10);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [sortField, setSortField] = useState<SortField>("id");
    const [sortAsc, setSortAsc] = useState(true);

    useEffect(() => {
        let active = true;
        const params = new URLSearchParams();
        if (startDate) params.set("startDate", startDate);
        if (endDate) params.set("endDate", endDate);
        params.set("filterBy", filterBy);
        if (selectedDokter) params.set("dokter", selectedDokter);
        if (selectedRuang) params.set("kode_ruang", selectedRuang);

        fetch(`/api/keperawatan/laporan-kunjungan-ranap?${params.toString()}`, {
            cache: "no-store",
        })
            .then((res) => (res.ok ? res.json() : null))
            .then(
                (
                    data: {
                        items?: LaporanKunjunganRanapRow[];
                        dokterOptions?: string[];
                        ruanganOptions?: RuanganRanapOption[];
                    } | null
                ) => {
                    if (!active || !data) return;
                    if (Array.isArray(data.items)) setItems(data.items);
                    if (Array.isArray(data.dokterOptions)) setDokterOptions(data.dokterOptions);
                    if (Array.isArray(data.ruanganOptions)) setRuanganOptions(data.ruanganOptions);
                }
            )
            .catch((err) => {
                console.error("Gagal memuat laporan kunjungan ranap:", err);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [startDate, endDate, filterBy, selectedDokter, selectedRuang]);

    const dokterSelectOptions = useMemo(
        () => dokterOptions.map((d) => ({ value: d, label: d })),
        [dokterOptions]
    );

    const ruanganSelectOptions = useMemo(
        () =>
            ruanganOptions.map((r) => ({
                value: r.kode_ruang,
                label: `${r.kode_ruang} - ${r.nama_ruang}`,
            })),
        [ruanganOptions]
    );

    const filteredRows = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const rows = items.filter((r) => {
            if (!q) return true;
            return (
                r.no_admisi.toLowerCase().includes(q) ||
                r.no_identitas.toLowerCase().includes(q) ||
                r.nomor_rm.toLowerCase().includes(q) ||
                r.nama_lengkap.toLowerCase().includes(q) ||
                r.payor.toLowerCase().includes(q) ||
                r.nama_ruang.toLowerCase().includes(q) ||
                r.nomor_kartu.toLowerCase().includes(q) ||
                r.jenis_bed.toLowerCase().includes(q) ||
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

    const handleResetFilters = () => {
        setLoading(true);
        setCurrentPage(1);
        setStartDate(getTodayDateString());
        setEndDate(getTodayDateString());
        setSelectedDokter("");
        setSelectedRuang("");
        setFilterBy("keluar");
        setSearchQuery("");
    };

    const handleCetakLaporan = async () => {
        if (filteredRows.length === 0) {
            await fireSkeuoSwal(isNight, {
                icon: "info",
                title: "Data Kosong",
                text: "Tidak ada data kunjungan rawat inap untuk dicetak pada filter ini.",
            });
            return;
        }

        const dokterLabel = selectedDokter || "Semua Dokter";
        const ruangObj = ruanganOptions.find((r) => r.kode_ruang === selectedRuang);
        const ruangLabel = ruangObj ? `${ruangObj.kode_ruang} - ${ruangObj.nama_ruang}` : "Semua Ruangan";
        const filterLabel =
            filterBy === "keluar" ? "Tanggal Keluar / Pulang" : "Tanggal Masuk";

        const rowsHtml = filteredRows
            .map(
                (r, idx) => `
                <tr>
                    <td style="text-align:center;">${idx + 1}</td>
                    <td>${escapeHtml(r.no_admisi)}</td>
                    <td>${escapeHtml(r.no_identitas)}</td>
                    <td>${escapeHtml(r.nomor_rm)}</td>
                    <td>${escapeHtml(r.nama_lengkap)}</td>
                    <td style="text-align:center;">${escapeHtml(r.lp)}</td>
                    <td>${escapeHtml(r.tgl_masuk_bangsal)}</td>
                    <td>${escapeHtml(r.tgl_keluar_bangsal)}</td>
                    <td>${escapeHtml(r.payor)}</td>
                    <td>${escapeHtml(r.nama_ruang)}</td>
                    <td>${escapeHtml(r.nomor_kartu)}</td>
                    <td>${escapeHtml(r.jenis_bed)}</td>
                    <td>${escapeHtml(r.dpjp)}</td>
                </tr>`
            )
            .join("");

        const printWindow = window.open("", "_blank", "width=1100,height=750");
        if (!printWindow) {
            window.print();
            return;
        }

        printWindow.document.write(`
            <!doctype html>
            <html>
            <head>
                <meta charset="utf-8" />
                <title>Laporan Data Kunjungan Rawat Inap</title>
                <style>
                    @page { size: landscape; margin: 12mm; }
                    body { font-family: Arial, sans-serif; color: #111827; font-size: 11px; }
                    h2 { margin: 0 0 4px 0; font-size: 16px; }
                    .meta { margin-bottom: 12px; color: #374151; font-size: 11px; line-height: 1.5; }
                    table { width: 100%; border-collapse: collapse; }
                    th, td { border: 1px solid #9ca3af; padding: 5px 6px; text-align: left; }
                    th { background: #f3f4f6; font-weight: bold; }
                </style>
            </head>
            <body>
                <h2>Laporan Data Kunjungan Rawat Inap</h2>
                <div class="meta">
                    <div><strong>Periode (${escapeHtml(filterLabel)}):</strong> ${escapeHtml(startDate || "-")} s/d ${escapeHtml(endDate || "-")}</div>
                    <div><strong>Dokter:</strong> ${escapeHtml(dokterLabel)} &nbsp;|&nbsp; <strong>Ruangan:</strong> ${escapeHtml(ruangLabel)}</div>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>No</th>
                            <th>No Admisi</th>
                            <th>No Identitas</th>
                            <th>Nomor RM</th>
                            <th>Nama Lengkap</th>
                            <th>L/P</th>
                            <th>Tgl Masuk Bangsal</th>
                            <th>Tgl Keluar Bangsal</th>
                            <th>Payor</th>
                            <th>Nama Ruang</th>
                            <th>Nomor Kartu</th>
                            <th>Jenis Bed</th>
                            <th>DPJP</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
            </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
    };

    const panelClass = isNight
        ? "skeuo-metal-dark text-stone-200 border border-stone-800"
        : "skeuo-metal-light text-stone-800 border border-stone-400";

    const controlInputClass = isNight
        ? "bg-[#171b1f] text-stone-100 border-stone-700"
        : "bg-white text-stone-800 border-stone-300";

    const tableColumns: { key: SortField; label: string }[] = [
        { key: "id", label: "No" },
        { key: "no_admisi", label: "No Admisi" },
        { key: "no_identitas", label: "No Identitas" },
        { key: "nomor_rm", label: "Nomor RM" },
        { key: "nama_lengkap", label: "Nama Lengkap" },
        { key: "lp", label: "L/P" },
        { key: "tgl_masuk_bangsal", label: "Tgl Masuk Bangsal" },
        { key: "tgl_keluar_bangsal", label: "Tgl Keluar Bangsal" },
        { key: "payor", label: "Payor" },
        { key: "nama_ruang", label: "Nama Ruang" },
        { key: "nomor_kartu", label: "Nomor Kartu" },
        { key: "jenis_bed", label: "Jenis Bed" },
        { key: "dpjp", label: "DPJP" },
    ];

    const showingFrom = totalFiltered === 0 ? 0 : startIdx + 1;
    const showingTo = Math.min(startIdx + perPage, totalFiltered);

    return (
        <div className={`rounded-xl border-t-4 border-t-emerald-600 ${panelClass}`}>
            {/* Header */}
            <div
                className={`px-5 py-3.5 rounded-t-lg border-b flex items-center gap-2 font-bold text-sm ${
                    isNight
                        ? "bg-black/40 border-stone-800 text-stone-100"
                        : "bg-stone-300/80 border-stone-400 text-stone-800"
                }`}
            >
                <Users className="w-4 h-4 text-[#5bc0eb]" />
                <span>Laporan Data Kunjungan Rawat Inap</span>
            </div>

            <div className="p-5 space-y-5">
                {/* Filter Form */}
                <div className="space-y-3 max-w-2xl">
                    {/* Tanggal */}
                    <div className="grid grid-cols-12 gap-3 items-center">
                        <label className="col-span-3 text-xs font-bold">Tanggal</label>
                        <div className="col-span-9 flex items-center gap-2">
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => {
                                    setLoading(true);
                                    setCurrentPage(1);
                                    setStartDate(e.target.value);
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
                                    setCurrentPage(1);
                                    setEndDate(e.target.value);
                                }}
                                aria-label="Tanggal Akhir"
                                className={`rounded border px-2.5 py-1.5 text-xs w-full ${controlInputClass}`}
                            />
                            <span className="p-2 rounded border border-stone-400/50 shrink-0">
                                <Calendar className="w-3.5 h-3.5" />
                            </span>
                        </div>
                    </div>

                    {/* Pilih Dokter */}
                    <div className="grid grid-cols-12 gap-3 items-center">
                        <label className="col-span-3 text-xs font-bold">Pilih Dokter</label>
                        <div className="col-span-9">
                            <SearchableSelect
                                value={selectedDokter}
                                placeholder="-- Tampil Semua Dokter --"
                                options={dokterSelectOptions}
                                isNight={isNight}
                                onChange={(val) => {
                                    setLoading(true);
                                    setCurrentPage(1);
                                    setSelectedDokter(val);
                                }}
                            />
                        </div>
                    </div>

                    {/* Pilih Ruangan */}
                    <div className="grid grid-cols-12 gap-3 items-center">
                        <label className="col-span-3 text-xs font-bold">Pilih Ruangan</label>
                        <div className="col-span-9">
                            <SearchableSelect
                                value={selectedRuang}
                                placeholder="-- Tampil Semua Ruangan --"
                                options={ruanganSelectOptions}
                                isNight={isNight}
                                onChange={(val) => {
                                    setLoading(true);
                                    setCurrentPage(1);
                                    setSelectedRuang(val);
                                }}
                            />
                        </div>
                    </div>

                    {/* Radio Filter Tanggal */}
                    <div className="grid grid-cols-12 gap-3 items-center pt-0.5">
                        <span className="col-span-3 text-xs font-bold">Filter</span>
                        <div className="col-span-9 flex flex-wrap items-center gap-6 text-xs">
                            <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                <input
                                    type="radio"
                                    name="filter-kunjungan-ranap"
                                    checked={filterBy === "masuk"}
                                    onChange={() => {
                                        setLoading(true);
                                        setCurrentPage(1);
                                        setFilterBy("masuk");
                                    }}
                                    className="accent-[#2b7bba]"
                                />
                                <span>Tanggal Masuk</span>
                            </label>
                            <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                <input
                                    type="radio"
                                    name="filter-kunjungan-ranap"
                                    checked={filterBy === "keluar"}
                                    onChange={() => {
                                        setLoading(true);
                                        setCurrentPage(1);
                                        setFilterBy("keluar");
                                    }}
                                    className="accent-[#2b7bba]"
                                />
                                <span>Tanggal Keluar / Pulang</span>
                            </label>
                        </div>
                    </div>

                    {/* Tombol Aksi */}
                    <div className="grid grid-cols-12 gap-3 pt-1">
                        <div className="col-start-4 col-span-9 flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={handleCetakLaporan}
                                className="px-4 py-1.5 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer"
                            >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Cetak Laporan</span>
                            </button>
                            {(selectedDokter || selectedRuang || searchQuery) && (
                                <button
                                    type="button"
                                    onClick={handleResetFilters}
                                    className="px-3.5 py-1.5 rounded bg-stone-500 hover:bg-stone-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                    <span>Reset Filter</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* DataTable Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-2 border-t border-stone-500/20">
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
                        <label htmlFor="kunjungan-ranap-search">Search:</label>
                        <input
                            id="kunjungan-ranap-search"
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

                {/* DataTable */}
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
                                {tableColumns.map((col) => (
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
                                    <td
                                        colSpan={tableColumns.length}
                                        className="py-6 text-center opacity-70"
                                    >
                                        Memuat data kunjungan rawat inap...
                                    </td>
                                </tr>
                            ) : paginatedRows.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={tableColumns.length}
                                        className="py-6 text-center opacity-70"
                                    >
                                        No data available in table
                                    </td>
                                </tr>
                            ) : (
                                paginatedRows.map((row, idx) => (
                                    <tr key={row.id}>
                                        <td className="py-2.5 px-3 font-mono">
                                            {startIdx + idx + 1}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                            {row.no_admisi}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                            {row.no_identitas}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                            {row.nomor_rm}
                                        </td>
                                        <td className="py-2.5 px-3 font-medium whitespace-nowrap">
                                            {row.nama_lengkap}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono text-center">
                                            {row.lp}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                            {row.tgl_masuk_bangsal}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                            {row.tgl_keluar_bangsal}
                                        </td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            {row.payor}
                                        </td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            {row.nama_ruang}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                            {row.nomor_kartu}
                                        </td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            {row.jenis_bed}
                                        </td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            {row.dpjp}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                        Showing {showingFrom} to {showingTo} of {totalFiltered} entries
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
