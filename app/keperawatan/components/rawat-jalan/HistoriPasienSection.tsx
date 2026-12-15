"use client";

import React, { useState, useEffect, useMemo } from "react";
import { fireSkeuoSwal } from "../../utils/swalSkeuo";
import { History, Calendar, Printer, FileSpreadsheet, X, ArrowUpDown } from "lucide-react";
import type {
    HistoriPemeriksaanItem,
    PoliRoomOption,
} from "@/app/api/keperawatan/histori-pasien/route";

type HistoriPasienSectionProps = {
    isNight: boolean;
    onBack: () => void;
};

type SortField =
    | "id"
    | "nama"
    | "tgl_periksa"
    | "alamat"
    | "dokter"
    | "shift"
    | "antrian"
    | "permintaan";

function getTodayDateString(): string {
    return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

function buildHistoriUrl(paramsObj: {
    kodeRuang: string;
    tanggal: string;
    shift: string;
    payor: string;
    konsul: boolean;
}): string {
    const params = new URLSearchParams();
    if (paramsObj.kodeRuang) params.set("kode_ruang", paramsObj.kodeRuang);
    if (paramsObj.tanggal) params.set("tanggal", paramsObj.tanggal);
    if (paramsObj.shift) params.set("shift", paramsObj.shift);
    if (paramsObj.payor) params.set("payor", paramsObj.payor);
    if (paramsObj.konsul) params.set("konsul", "true");
    return `/api/keperawatan/histori-pasien?${params.toString()}`;
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

export default function HistoriPasienSection({
    isNight,
    onBack,
}: HistoriPasienSectionProps) {
    const today = getTodayDateString();

    const [rooms, setRooms] = useState<PoliRoomOption[]>([]);
    const [items, setItems] = useState<HistoriPemeriksaanItem[]>([]);
    const [loading, setLoading] = useState(true);

    // Filter state (default Poli Dalam / pertama, tanggal hari ini, PAGI)
    const [kodeRuang, setKodeRuang] = useState("");
    const [tanggal, setTanggal] = useState(today);
    const [shift, setShift] = useState("PAGI");
    const [payor, setPayor] = useState("");
    const [pasienKonsul, setPasienKonsul] = useState(false);

    // State DataTable
    const [perPage, setPerPage] = useState(10);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [sortField, setSortField] = useState<SortField>("tgl_periksa");
    const [sortAsc, setSortAsc] = useState(false);

    useEffect(() => {
        let active = true;
        fetch(
            buildHistoriUrl({
                kodeRuang,
                tanggal,
                shift,
                payor,
                konsul: pasienKonsul,
            }),
            { cache: "no-store" }
        )
            .then((res) => (res.ok ? res.json() : null))
            .then(
                (
                    data: {
                        items?: HistoriPemeriksaanItem[];
                        rooms?: PoliRoomOption[];
                    } | null
                ) => {
                    if (!active || !data) return;
                    if (Array.isArray(data.rooms)) {
                        setRooms(data.rooms);
                        if (!kodeRuang && data.rooms.length > 0) {
                            setKodeRuang(data.rooms[0].kode_ruang);
                        }
                    }
                    if (Array.isArray(data.items)) setItems(data.items);
                }
            )
            .catch((err) => {
                console.error("Gagal memuat riwayat pemeriksaan:", err);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [kodeRuang, tanggal, shift, payor, pasienKonsul]);

    const filteredRows = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const rows = items.filter((row) => {
            if (!q) return true;
            return (
                row.nama.toLowerCase().includes(q) ||
                row.nomor_rm.toLowerCase().includes(q) ||
                row.alamat.toLowerCase().includes(q) ||
                row.dokter.toLowerCase().includes(q) ||
                row.shift.toLowerCase().includes(q) ||
                row.permintaan.toLowerCase().includes(q)
            );
        });

        return [...rows].sort((a, b) => {
            let cmp = 0;
            if (sortField === "id" || sortField === "antrian") {
                cmp = a[sortField] - b[sortField];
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

    const handleResetPencarian = () => {
        setKodeRuang(rooms[0]?.kode_ruang || "");
        setTanggal(today);
        setShift("PAGI");
        setPayor("");
        setPasienKonsul(false);
        setSearchQuery("");
        setCurrentPage(1);
    };

    const handleExportExcel = async () => {
        if (filteredRows.length === 0) {
            await fireSkeuoSwal(isNight, {
                icon: "info",
                title: "Data Kosong",
                text: "Tidak ada data riwayat pemeriksaan untuk diekspor ke Excel.",
            });
            return;
        }

        const rowsHtml = filteredRows
            .map(
                (row, idx) => `
                <tr>
                    <td>${idx + 1}</td>
                    <td>${escapeHtml(row.nama)}</td>
                    <td>${escapeHtml(row.tgl_periksa)}</td>
                    <td>${escapeHtml(row.alamat)}</td>
                    <td>${escapeHtml(row.dokter)}</td>
                    <td>${escapeHtml(row.shift)}</td>
                    <td>${row.antrian}</td>
                    <td>${escapeHtml(row.permintaan)}</td>
                </tr>`
            )
            .join("");

        const html = `
            <html xmlns:o="urn:schemas-microsoft-com:office:office"
                  xmlns:x="urn:schemas-microsoft-com:office:excel"
                  xmlns="http://www.w3.org/TR/REC-html40">
            <head><meta charset="utf-8" /></head>
            <body>
                <table border="1">
                    <thead>
                        <tr>
                            <th>NO</th>
                            <th>NAMA</th>
                            <th>TGL PERIKSA</th>
                            <th>ALAMAT</th>
                            <th>DOKTER</th>
                            <th>Shift</th>
                            <th>ANTRIAN</th>
                            <th>PERMINTAAN</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
            </body>
            </html>
        `;

        const blob = new Blob(["\uFEFF", html], {
            type: "application/vnd.ms-excel;charset=utf-8;",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `riwayat-pemeriksaan_${tanggal || "semua"}.xls`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const handleCetak = async () => {
        if (filteredRows.length === 0) {
            await fireSkeuoSwal(isNight, {
                icon: "info",
                title: "Data Kosong",
                text: "Tidak ada data riwayat pemeriksaan untuk dicetak.",
            });
            return;
        }
        window.print();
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
        <div className={`rounded-xl overflow-hidden border ${panelClass}`}>
            {/* Header Biru: Riwayat / History Pemeriksaan */}
            <div className="bg-[#2b7bba] text-white px-5 py-3 flex items-center gap-2 font-semibold text-sm">
                <History className="w-4 h-4 shrink-0" />
                <span>
                    Riwayat / <i>History</i> Pemeriksaan
                </span>
            </div>

            <div className="p-5 space-y-5">
                {/* Bar Filter & Tombol Aksi */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
                    {/* Dropdown Poli */}
                    <div className="md:col-span-2">
                        <select
                            value={kodeRuang}
                            onChange={(e) => {
                                setKodeRuang(e.target.value);
                                setCurrentPage(1);
                            }}
                            aria-label="Pilih Poliklinik"
                            className={`w-full rounded border px-2.5 py-2 text-xs focus:outline-none cursor-pointer ${controlInputClass}`}
                        >
                            <option value="">--Semua Poli--</option>
                            {rooms.map((r) => (
                                <option key={r.id} value={r.kode_ruang}>
                                    {r.nama_ruang}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Input Tanggal */}
                    <div className="md:col-span-2">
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
                                <Calendar className="w-3.5 h-3.5" />
                            </span>
                            <input
                                type="date"
                                value={tanggal}
                                onChange={(e) => {
                                    setTanggal(e.target.value);
                                    setCurrentPage(1);
                                }}
                                aria-label="Tanggal Periksa"
                                className={`w-full px-2 py-1.5 text-xs focus:outline-none ${controlInputClass}`}
                            />
                        </div>
                    </div>

                    {/* Dropdown Shift */}
                    <div className="md:col-span-2">
                        <select
                            value={shift}
                            onChange={(e) => {
                                setShift(e.target.value);
                                setCurrentPage(1);
                            }}
                            aria-label="Pilih Shift"
                            className={`w-full rounded border px-2.5 py-2 text-xs focus:outline-none cursor-pointer ${controlInputClass}`}
                        >
                            <option value="">--Semua Shift--</option>
                            <option value="PAGI">PAGI</option>
                            <option value="SIANG">SIANG</option>
                            <option value="SORE">SORE</option>
                        </select>
                    </div>

                    {/* Dropdown Payor */}
                    <div className="md:col-span-2">
                        <select
                            value={payor}
                            onChange={(e) => {
                                setPayor(e.target.value);
                                setCurrentPage(1);
                            }}
                            aria-label="Pilih Payor"
                            className={`w-full rounded border px-2.5 py-2 text-xs focus:outline-none cursor-pointer ${controlInputClass}`}
                        >
                            <option value="">--Semua Payor--</option>
                            <option value="UMUM">UMUM</option>
                            <option value="BPJS">BPJS</option>
                        </select>
                    </div>

                    {/* Checkbox Pasien Konsul */}
                    <div className="md:col-span-1 flex items-center pt-1">
                        <label className="inline-flex items-start gap-1.5 text-xs font-bold cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={pasienKonsul}
                                onChange={(e) => {
                                    setPasienKonsul(e.target.checked);
                                    setCurrentPage(1);
                                }}
                                className="w-4 h-4 mt-0.5 accent-[#2b7bba] cursor-pointer"
                            />
                            <span className="leading-tight">Pasien Konsul</span>
                        </label>
                    </div>

                    {/* Tombol Cetak, Excel, Reset Pencarian */}
                    <div className="md:col-span-3 flex flex-wrap gap-1.5 justify-start md:justify-end">
                        <button
                            type="button"
                            onClick={handleCetak}
                            className="px-3 py-1.5 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer transition-colors"
                        >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Cetak</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleExportExcel}
                            className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer transition-colors"
                        >
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                            <span>Excel</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleResetPencarian}
                            className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer transition-colors"
                        >
                            <X className="w-3.5 h-3.5" />
                            <span>Reset Pencarian</span>
                        </button>
                    </div>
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
                        <label htmlFor="histori-pasien-search">Search:</label>
                        <input
                            id="histori-pasien-search"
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
                                        { key: "id", label: "NO" },
                                        { key: "nama", label: "NAMA" },
                                        { key: "tgl_periksa", label: "TGL PERIKSA" },
                                        { key: "alamat", label: "ALAMAT" },
                                        { key: "dokter", label: "DOKTER" },
                                        { key: "shift", label: "Shift" },
                                        { key: "antrian", label: "ANTRIAN" },
                                        { key: "permintaan", label: "PERMINTAAN" },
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
                                        Memuat riwayat pemeriksaan...
                                    </td>
                                </tr>
                            ) : paginatedRows.length === 0 ? (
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
                                paginatedRows.map((row, idx) => (
                                    <tr
                                        key={row.id}
                                        className={
                                            isNight
                                                ? "hover:bg-white/[0.03]"
                                                : "hover:bg-stone-50"
                                        }
                                    >
                                        <td className="py-3 px-3 font-mono">
                                            {startIdx + idx + 1}
                                        </td>
                                        <td className="py-3 px-3 font-medium">{row.nama}</td>
                                        <td className="py-3 px-3 font-mono whitespace-nowrap">
                                            {row.tgl_periksa}
                                        </td>
                                        <td className="py-3 px-3">{row.alamat}</td>
                                        <td className="py-3 px-3">{row.dokter}</td>
                                        <td className="py-3 px-3">{row.shift}</td>
                                        <td className="py-3 px-3 font-mono">{row.antrian}</td>
                                        <td className="py-3 px-3">{row.permintaan || "-"}</td>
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

                {/* Footer Tombol Kembali */}
                <div className="pt-2 border-t border-stone-500/20">
                    <button
                        type="button"
                        onClick={onBack}
                        className="px-4 py-2 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow cursor-pointer transition-colors"
                    >
                        Kembali
                    </button>
                </div>
            </div>
        </div>
    );
}
