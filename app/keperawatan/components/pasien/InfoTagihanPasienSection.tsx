"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
    Table2,
    Maximize2,
    Minimize2,
    ArrowUpDown,
    Receipt,
    Printer,
    X,
} from "lucide-react";
import type {
    TagihanDetailItem,
    TagihanPasienVisitRow,
} from "@/app/api/keperawatan/info-tagihan-pasien/route";

type InfoTagihanPasienSectionProps = {
    isNight: boolean;
};

type SortField =
    | "no_admisi"
    | "tanggal_kunjungan"
    | "nomor_rm"
    | "nama_lengkap"
    | "ttl"
    | "desa"
    | "rt"
    | "rw"
    | "kecamatan"
    | "kabupaten"
    | "provinsi"
    | "create_date_linked";

type BillingDetailSummary = {
    no_admisi: string;
    nomor_rm: string;
    no_identitas: string;
    nama_lengkap: string;
    unit_layanan: string;
    payor: string;
    dokter: string;
    tgl_masuk: string;
    status_billing: string;
    no_sep: string;
};

function formatRupiah(value: number): string {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(value);
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

export default function InfoTagihanPasienSection({
    isNight,
}: InfoTagihanPasienSectionProps) {
    const [keyword, setKeyword] = useState("");
    const [submittedQuery, setSubmittedQuery] = useState("");
    const [items, setItems] = useState<TagihanPasienVisitRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState(false);

    // DataTable state
    const [perPage, setPerPage] = useState(10);
    const [tableSearch, setTableSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [sortField, setSortField] = useState<SortField>("tanggal_kunjungan");
    const [sortAsc, setSortAsc] = useState(false);

    // Billing Detail Modal
    const [modalOpen, setModalOpen] = useState(false);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailSummary, setDetailSummary] = useState<BillingDetailSummary | null>(null);
    const [detailItems, setDetailItems] = useState<TagihanDetailItem[]>([]);
    const [detailTotal, setDetailTotal] = useState(0);

    useEffect(() => {
        let active = true;
        const params = new URLSearchParams();
        if (submittedQuery) params.set("q", submittedQuery);

        fetch(`/api/keperawatan/info-tagihan-pasien?${params.toString()}`, {
            cache: "no-store",
        })
            .then((res) => (res.ok ? res.json() : null))
            .then((data: { items?: TagihanPasienVisitRow[] } | null) => {
                if (active && Array.isArray(data?.items)) {
                    setItems(data.items);
                }
            })
            .catch((err) => {
                console.error("Gagal memuat data tagihan pasien:", err);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [submittedQuery]);

    const handleCariPasien = (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        setLoading(true);
        setCurrentPage(1);
        setSubmittedQuery(keyword.trim());
    };

    const handleOpenDetailTagihan = async (row: TagihanPasienVisitRow) => {
        setModalOpen(true);
        setDetailLoading(true);
        setDetailSummary(null);
        setDetailItems([]);
        setDetailTotal(0);

        try {
            const params = new URLSearchParams({
                detail_admisi: row.no_admisi,
                sumber: row.sumber,
            });
            const res = await fetch(
                `/api/keperawatan/info-tagihan-pasien?${params.toString()}`,
                { cache: "no-store" }
            );
            if (res.ok) {
                const data = (await res.json()) as {
                    summary?: BillingDetailSummary;
                    items?: TagihanDetailItem[];
                    totalTagihan?: number;
                };
                if (data.summary) setDetailSummary(data.summary);
                if (Array.isArray(data.items)) setDetailItems(data.items);
                setDetailTotal(Number(data.totalTagihan || 0));
            }
        } catch (err) {
            console.error("Gagal memuat rincian tagihan:", err);
        } finally {
            setDetailLoading(false);
        }
    };

    const handleCetakTagihan = () => {
        if (!detailSummary) return;

        const rowsHtml =
            detailItems.length === 0
                ? `<tr><td colspan="6" style="text-align:center;">Belum ada rincian tarif / tindakan tercatat</td></tr>`
                : detailItems
                      .map(
                          (item, idx) => `
                        <tr>
                            <td style="text-align:center;">${idx + 1}</td>
                            <td>${escapeHtml(item.kode)}</td>
                            <td>${escapeHtml(item.nama_item)}</td>
                            <td>${escapeHtml(item.kategori)}</td>
                            <td style="text-align:center;">${item.qty}</td>
                            <td style="text-align:right;">${escapeHtml(formatRupiah(item.subtotal))}</td>
                        </tr>`
                      )
                      .join("");

        const printWin = window.open("", "_blank", "width=900,height=650");
        if (!printWin) {
            window.print();
            return;
        }

        printWin.document.write(`
            <!doctype html>
            <html>
            <head>
                <meta charset="utf-8" />
                <title>Rincian Tagihan Pasien - ${escapeHtml(detailSummary.no_admisi)}</title>
                <style>
                    body { font-family: Arial, sans-serif; font-size: 12px; color: #111827; padding: 18px; }
                    h2 { margin: 0 0 8px 0; font-size: 16px; }
                    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 18px; margin-bottom: 14px; font-size: 11px; }
                    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
                    th, td { border: 1px solid #9ca3af; padding: 6px 8px; text-align: left; }
                    th { background: #f3f4f6; }
                    .total { margin-top: 12px; text-align: right; font-size: 14px; font-weight: bold; }
                </style>
            </head>
            <body>
                <h2>Informasi Tagihan Pasien</h2>
                <div class="grid">
                    <div><strong>No. Admisi:</strong> ${escapeHtml(detailSummary.no_admisi)}</div>
                    <div><strong>Unit Layanan:</strong> ${escapeHtml(detailSummary.unit_layanan)}</div>
                    <div><strong>Nomor RM:</strong> ${escapeHtml(detailSummary.nomor_rm)}</div>
                    <div><strong>DPJP / Dokter:</strong> ${escapeHtml(detailSummary.dokter)}</div>
                    <div><strong>Nama Pasien:</strong> ${escapeHtml(detailSummary.nama_lengkap)}</div>
                    <div><strong>Payor:</strong> ${escapeHtml(detailSummary.payor)}</div>
                    <div><strong>Tgl Kunjungan:</strong> ${escapeHtml(detailSummary.tgl_masuk)}</div>
                    <div><strong>Status Billing:</strong> ${escapeHtml(detailSummary.status_billing)}</div>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>No</th>
                            <th>Kode</th>
                            <th>Nama Tindakan / Tarif</th>
                            <th>Kategori</th>
                            <th>Qty</th>
                            <th>Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
                <div class="total">Total Estimasi Tagihan: ${escapeHtml(formatRupiah(detailTotal))}</div>
            </body>
            </html>
        `);
        printWin.document.close();
        printWin.focus();
        printWin.print();
    };

    const filteredRows = useMemo(() => {
        const q = tableSearch.trim().toLowerCase();
        const rows = items.filter((r) => {
            if (!q) return true;
            return (
                r.no_admisi.toLowerCase().includes(q) ||
                r.nomor_rm.toLowerCase().includes(q) ||
                r.no_identitas.toLowerCase().includes(q) ||
                r.nama_lengkap.toLowerCase().includes(q) ||
                r.desa.toLowerCase().includes(q) ||
                r.kecamatan.toLowerCase().includes(q) ||
                r.kabupaten.toLowerCase().includes(q) ||
                r.provinsi.toLowerCase().includes(q)
            );
        });

        return [...rows].sort((a, b) => {
            const cmp = String(a[sortField] || "").localeCompare(String(b[sortField] || ""));
            return sortAsc ? cmp : -cmp;
        });
    }, [items, tableSearch, sortField, sortAsc]);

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

    const sortableColumns: { key: SortField; label: string }[] = [
        { key: "no_admisi", label: "No Admisi" },
        { key: "tanggal_kunjungan", label: "Tanggal Kunjungan" },
        { key: "nomor_rm", label: "No.RM" },
        { key: "nama_lengkap", label: "Nama Lengkap" },
        { key: "ttl", label: "TTL" },
        { key: "desa", label: "Desa" },
        { key: "rt", label: "Rt" },
        { key: "rw", label: "Rw" },
        { key: "kecamatan", label: "Kecamatan" },
        { key: "kabupaten", label: "Kabupaten" },
        { key: "provinsi", label: "Provinsi" },
        { key: "create_date_linked", label: "CreateDate Linked" },
    ];

    const showingFrom = totalFiltered === 0 ? 0 : startIdx + 1;
    const showingTo = Math.min(startIdx + perPage, totalFiltered);

    return (
        <div
            className={`rounded-xl overflow-hidden border-t-4 border-t-emerald-600 ${panelClass} ${
                expanded ? "fixed inset-4 z-40 overflow-y-auto shadow-2xl" : ""
            }`}
        >
            {/* Header Card */}
            <div
                className={`px-5 py-3 border-b flex items-center justify-between ${
                    isNight
                        ? "bg-black/40 border-stone-800 text-stone-100"
                        : "bg-stone-300/80 border-stone-400 text-stone-800"
                }`}
            >
                <div className="flex items-center gap-2 font-bold text-sm">
                    <Table2 className="w-4 h-4 text-[#5bc0eb]" />
                    <span>Pencarian Data Tagihan Pasien</span>
                </div>

                <button
                    type="button"
                    onClick={() => setExpanded((prev) => !prev)}
                    title={expanded ? "Perkecil" : "Perbesar"}
                    className={`p-1.5 rounded border cursor-pointer ${
                        isNight
                            ? "border-stone-700 bg-stone-800 hover:bg-stone-700 text-stone-300"
                            : "border-stone-400 bg-white hover:bg-stone-100 text-stone-600"
                    }`}
                >
                    {expanded ? (
                        <Minimize2 className="w-3.5 h-3.5" />
                    ) : (
                        <Maximize2 className="w-3.5 h-3.5" />
                    )}
                </button>
            </div>

            <div className="p-5 space-y-6">
                {/* Bar Pencarian */}
                <form
                    onSubmit={handleCariPasien}
                    className="grid grid-cols-12 gap-3 items-start max-w-2xl"
                >
                    <label
                        htmlFor="tagihan-pasien-keyword"
                        className="col-span-3 text-xs font-bold pt-2 text-right pr-2"
                    >
                        Pencarian
                    </label>
                    <div className="col-span-9 space-y-1.5">
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                            <input
                                id="tagihan-pasien-keyword"
                                type="text"
                                value={keyword}
                                onChange={(e) => setKeyword(e.target.value)}
                                placeholder="NIK / Nomor RM / Nama Pasien"
                                className={`rounded border px-3 py-1.5 text-xs w-full focus:outline-none focus:ring-2 focus:ring-[#5bc0eb]/60 ${controlInputClass}`}
                            />
                            <button
                                type="submit"
                                className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap cursor-pointer shadow transition-colors"
                            >
                                Cari Pasien
                            </button>
                        </div>
                        <p className="text-[11px] italic text-red-500">
                            Pencarian berdasarkan NIK / Nomor RM / Nama Pasien
                        </p>
                    </div>
                </form>

                {/* DataTable Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-3 border-t border-stone-500/20">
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
                        <label htmlFor="tagihan-table-search">Search:</label>
                        <input
                            id="tagihan-table-search"
                            type="text"
                            value={tableSearch}
                            onChange={(e) => {
                                setTableSearch(e.target.value);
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
                                <th className="py-2.5 px-3 whitespace-nowrap">No</th>
                                <th className="py-2.5 px-3 whitespace-nowrap">Aksi</th>
                                {sortableColumns.map((col) => (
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
                                    <td colSpan={14} className="py-6 text-center opacity-70">
                                        Mencari data tagihan pasien...
                                    </td>
                                </tr>
                            ) : paginatedRows.length === 0 ? (
                                <tr>
                                    <td colSpan={14} className="py-6 text-center opacity-70">
                                        No data available in table
                                    </td>
                                </tr>
                            ) : (
                                paginatedRows.map((row, idx) => (
                                    <tr key={row.uid}>
                                        <td className="py-2.5 px-3 font-mono">
                                            {startIdx + idx + 1}
                                        </td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() => handleOpenDetailTagihan(row)}
                                                className="px-2.5 py-1 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shadow"
                                            >
                                                <Receipt className="w-3 h-3" />
                                                <span>Tagihan</span>
                                            </button>
                                        </td>
                                        <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                            {row.no_admisi}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                            {row.tanggal_kunjungan}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                            {row.nomor_rm}
                                        </td>
                                        <td className="py-2.5 px-3 font-medium whitespace-nowrap">
                                            {row.nama_lengkap}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                            {row.ttl}
                                        </td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            {row.desa}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono text-center">
                                            {row.rt}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono text-center">
                                            {row.rw}
                                        </td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            {row.kecamatan}
                                        </td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            {row.kabupaten}
                                        </td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            {row.provinsi}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                            {row.create_date_linked}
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

            {/* MODAL RINCIAN TAGIHAN PASIEN */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                    <div
                        className={`w-full max-w-3xl rounded-xl overflow-hidden shadow-2xl border ${
                            isNight
                                ? "bg-[#1a1f24] text-stone-200 border-stone-700"
                                : "bg-white text-stone-800 border-stone-300"
                        }`}
                    >
                        <div className="bg-[#2b7bba] text-white px-5 py-3 flex items-center justify-between">
                            <div className="flex items-center gap-2 font-bold text-sm">
                                <Receipt className="w-4 h-4" />
                                <span>Rincian Informasi Tagihan Pasien</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="p-1 rounded hover:bg-white/20 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
                            {detailLoading ? (
                                <div className="py-10 text-center opacity-70">
                                    Memuat rincian tagihan pasien...
                                </div>
                            ) : !detailSummary ? (
                                <div className="py-10 text-center text-red-500">
                                    Rincian tagihan pasien tidak ditemukan.
                                </div>
                            ) : (
                                <>
                                    <div
                                        className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3.5 rounded-lg border ${
                                            isNight
                                                ? "bg-stone-900/60 border-stone-800"
                                                : "bg-stone-50 border-stone-200"
                                        }`}
                                    >
                                        <div>
                                            <span className="opacity-70">No. Admisi:</span>{" "}
                                            <span className="font-mono font-bold">
                                                {detailSummary.no_admisi}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="opacity-70">Unit Layanan:</span>{" "}
                                            <span className="font-semibold">
                                                {detailSummary.unit_layanan}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="opacity-70">Nomor RM:</span>{" "}
                                            <span className="font-mono font-bold">
                                                {detailSummary.nomor_rm}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="opacity-70">Dokter / DPJP:</span>{" "}
                                            <span className="font-semibold">
                                                {detailSummary.dokter}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="opacity-70">Nama Pasien:</span>{" "}
                                            <span className="font-bold">
                                                {detailSummary.nama_lengkap}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="opacity-70">Payor / SEP:</span>{" "}
                                            <span className="font-semibold">
                                                {detailSummary.payor} ({detailSummary.no_sep})
                                            </span>
                                        </div>
                                        <div>
                                            <span className="opacity-70">Tgl Masuk:</span>{" "}
                                            <span className="font-mono">
                                                {detailSummary.tgl_masuk}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="opacity-70">Status Billing:</span>{" "}
                                            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-500 font-bold">
                                                {detailSummary.status_billing}
                                            </span>
                                        </div>
                                    </div>

                                    <div
                                        className={`rounded-lg overflow-x-auto border ${
                                            isNight ? "border-stone-800" : "border-stone-300"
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
                                                    <th className="py-2 px-3">No</th>
                                                    <th className="py-2 px-3">Kode</th>
                                                    <th className="py-2 px-3">
                                                        Nama Tindakan / Tarif
                                                    </th>
                                                    <th className="py-2 px-3">Kategori</th>
                                                    <th className="py-2 px-3 text-center">Qty</th>
                                                    <th className="py-2 px-3 text-right">
                                                        Subtotal
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-stone-500/15">
                                                {detailItems.length === 0 ? (
                                                    <tr>
                                                        <td
                                                            colSpan={6}
                                                            className="py-5 text-center opacity-70"
                                                        >
                                                            Belum ada item tindakan/tarif tercatat
                                                            pada kunjungan ini
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    detailItems.map((item, i) => (
                                                        <tr key={`${item.kode}-${i}`}>
                                                            <td className="py-2 px-3 font-mono">
                                                                {i + 1}
                                                            </td>
                                                            <td className="py-2 px-3 font-mono">
                                                                {item.kode}
                                                            </td>
                                                            <td className="py-2 px-3 font-medium">
                                                                {item.nama_item}
                                                            </td>
                                                            <td className="py-2 px-3">
                                                                {item.kategori}
                                                            </td>
                                                            <td className="py-2 px-3 text-center font-mono">
                                                                {item.qty}
                                                            </td>
                                                            <td className="py-2 px-3 text-right font-mono font-semibold">
                                                                {formatRupiah(item.subtotal)}
                                                            </td>
                                                        </tr>
                                                    ))
                                                )}
                                            </tbody>
                                        </table>
                                    </div>

                                    <div className="flex items-center justify-end gap-3 pt-1">
                                        <span className="font-bold">Total Estimasi Tagihan:</span>
                                        <span className="text-base font-mono font-bold text-[#2b7bba]">
                                            {formatRupiah(detailTotal)}
                                        </span>
                                    </div>
                                </>
                            )}
                        </div>

                        <div
                            className={`px-5 py-3 border-t flex items-center justify-end gap-2 ${
                                isNight ? "border-stone-800" : "border-stone-200"
                            }`}
                        >
                            {detailSummary && (
                                <button
                                    type="button"
                                    onClick={handleCetakTagihan}
                                    className="px-4 py-1.5 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                    <Printer className="w-3.5 h-3.5" />
                                    <span>Cetak Tagihan</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="px-4 py-1.5 rounded bg-stone-500 hover:bg-stone-600 text-white text-xs font-bold cursor-pointer"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
