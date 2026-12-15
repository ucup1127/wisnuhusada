"use client";

import React, { useState, useEffect, useMemo } from "react";
import { fireSkeuoSwal } from "../../utils/swalSkeuo";
import {
    Search,
    Table2,
    Plus,
    SquarePen,
    Trash2,
    ArrowUpDown,
    RefreshCw,
} from "lucide-react";
import type {
    DiitMasterOption,
    OrderDiitItem,
    RanapPatientOption,
} from "@/app/api/keperawatan/order-diit/route";
import OrderDiitModal, { type OrderDiitFormPayload } from "./OrderDiitModal";
import SearchableSelect from "../shared/SearchableSelect";

const WAKTU_FILTER_OPTIONS = [
    { value: "Pagi", label: "Pagi : jam 05:30 (Perawat Malam)" },
    { value: "Siang", label: "Siang : jam 11:00 (Perawat Pagi)" },
    { value: "Sore", label: "Sore : jam 16:00 (Perawat Sore)" },
];

type OrderDiitSectionProps = {
    isNight: boolean;
};

type SortField =
    | "id"
    | "no_admisi"
    | "tanggal"
    | "waktu"
    | "jenis_diit"
    | "bentuk_makanan"
    | "frekuensi"
    | "volume"
    | "keterangan";

function getTodayDateString(): string {
    return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

function buildOrderDiitUrl(f: { tanggal: string; waktu: string; jenisDiit: string }): string {
    const params = new URLSearchParams();
    if (f.tanggal) params.set("tanggal", f.tanggal);
    if (f.waktu) params.set("waktu", f.waktu);
    if (f.jenisDiit) params.set("jenis_diit", f.jenisDiit);
    return `/api/keperawatan/order-diit?${params.toString()}`;
}

export default function OrderDiitSection({ isNight }: OrderDiitSectionProps) {
    const today = getTodayDateString();

    // Filter draft & applied
    const [tanggal, setTanggal] = useState(today);
    const [waktu, setWaktu] = useState("");
    const [jenisDiit, setJenisDiit] = useState("");
    const [appliedFilters, setAppliedFilters] = useState({
        tanggal: today,
        waktu: "",
        jenisDiit: "",
    });

    const [items, setItems] = useState<OrderDiitItem[]>([]);
    const [ranapPatients, setRanapPatients] = useState<RanapPatientOption[]>([]);
    const [diitOptions, setDiitOptions] = useState<DiitMasterOption[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // State DataTable
    const [perPage, setPerPage] = useState(10);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [sortField, setSortField] = useState<SortField>("id");
    const [sortAsc, setSortAsc] = useState(false);

    // State Modal
    const [modalState, setModalState] = useState<{
        isOpen: boolean;
        mode: "create" | "edit";
        data: OrderDiitItem | null;
    }>({
        isOpen: false,
        mode: "create",
        data: null,
    });

    const reloadData = async (showSpinner = false) => {
        if (showSpinner) setLoading(true);
        try {
            const res = await fetch(buildOrderDiitUrl(appliedFilters), { cache: "no-store" });
            if (!res.ok) return;
            const data = (await res.json()) as {
                items?: OrderDiitItem[];
                ranapPatients?: RanapPatientOption[];
                diitOptions?: DiitMasterOption[];
            };
            if (Array.isArray(data.items)) setItems(data.items);
            if (Array.isArray(data.ranapPatients)) setRanapPatients(data.ranapPatients);
            if (Array.isArray(data.diitOptions)) setDiitOptions(data.diitOptions);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;
        fetch(buildOrderDiitUrl(appliedFilters), { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then(
                (
                    data: {
                        items?: OrderDiitItem[];
                        ranapPatients?: RanapPatientOption[];
                        diitOptions?: DiitMasterOption[];
                    } | null
                ) => {
                    if (!active || !data) return;
                    if (Array.isArray(data.items)) setItems(data.items);
                    if (Array.isArray(data.ranapPatients)) setRanapPatients(data.ranapPatients);
                    if (Array.isArray(data.diitOptions)) setDiitOptions(data.diitOptions);
                }
            )
            .catch((err) => {
                console.error("Gagal memuat order diit:", err);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [appliedFilters]);

    const filteredRows = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const rows = items.filter((item) => {
            if (!q) return true;
            return (
                item.no_admisi.toLowerCase().includes(q) ||
                item.nama_pasien.toLowerCase().includes(q) ||
                item.waktu.toLowerCase().includes(q) ||
                item.jenis_diit.toLowerCase().includes(q) ||
                item.bentuk_makanan.toLowerCase().includes(q) ||
                item.keterangan.toLowerCase().includes(q)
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

    const handleSearchClick = () => {
        setLoading(true);
        setCurrentPage(1);
        setAppliedFilters({ tanggal, waktu, jenisDiit });
    };

    const handleSaveModal = async (payload: OrderDiitFormPayload, isEdit: boolean) => {
        setSaving(true);
        try {
            const res = await fetch("/api/keperawatan/order-diit", {
                method: isEdit ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const result = await res.json();
            if (!res.ok) {
                await fireSkeuoSwal(isNight, {
                    icon: "error",
                    title: "Gagal Menyimpan",
                    text: result.error || "Terjadi kesalahan saat menyimpan order diit.",
                });
                return;
            }

            await reloadData(false);
            setModalState({ isOpen: false, mode: "create", data: null });
            await fireSkeuoSwal(isNight, {
                icon: "success",
                title: isEdit ? "Order Diit Diperbarui" : "Order Diit Ditambahkan",
                text: `Order diit "${payload.jenis_diit}" untuk ${payload.nama_pasien} tersimpan.`,
                timer: 1700,
                showConfirmButton: false,
            });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (item: OrderDiitItem) => {
        const confirm = await fireSkeuoSwal(isNight, {
            title: "Hapus Order Diit?",
            html: `Yakin ingin menghapus order diit <b>${item.jenis_diit}</b> (${item.waktu}) untuk <b>${item.nama_pasien}</b>?`,
            icon: "warning",
            tone: "danger",
            showCancelButton: true,
            confirmButtonText: "Ya, Hapus!",
            cancelButtonText: "Batal",
            reverseButtons: true,
        });

        if (!confirm.isConfirmed) return;

        const res = await fetch(`/api/keperawatan/order-diit?id=${item.id}`, {
            method: "DELETE",
        });
        if (res.ok) {
            await reloadData(false);
            await fireSkeuoSwal(isNight, {
                icon: "success",
                title: "Terhapus!",
                text: "Order diit berhasil dihapus.",
                timer: 1600,
                showConfirmButton: false,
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
            <div className="space-y-5">
                {/* CARD 1: PENCARIAN */}
                <div className={`rounded-xl border-t-4 border-t-emerald-600 ${panelClass}`}>
                    <div
                        className={`px-5 py-3 border-b rounded-t-lg flex items-center gap-2 font-bold text-sm ${
                            isNight
                                ? "border-stone-800 bg-black/30"
                                : "border-stone-300 bg-white/60"
                        }`}
                    >
                        <Search className="w-4 h-4 text-[#2b7bba]" />
                        <span>Pencarian</span>
                    </div>

                    <div className="p-5 space-y-3 max-w-3xl">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                            <label className="sm:col-span-3 text-xs font-bold">Tanggal</label>
                            <div className="sm:col-span-5">
                                <input
                                    type="date"
                                    value={tanggal}
                                    onChange={(e) => setTanggal(e.target.value)}
                                    aria-label="Filter Tanggal Order Diit"
                                    className={`w-full rounded border px-3 py-1.5 text-xs ${controlInputClass}`}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                            <label className="sm:col-span-3 text-xs font-bold">Waktu</label>
                            <div className="sm:col-span-9">
                                <SearchableSelect
                                    value={waktu}
                                    placeholder="-- Pilih waktu --"
                                    options={WAKTU_FILTER_OPTIONS}
                                    isNight={isNight}
                                    onChange={setWaktu}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                            <label className="sm:col-span-3 text-xs font-bold">Jenis Diit</label>
                            <div className="sm:col-span-9">
                                <SearchableSelect
                                    value={jenisDiit}
                                    placeholder="-- Pilih Jenis Diit --"
                                    options={diitOptions.map((d) => ({
                                        value: d.diit,
                                        label: `${d.diit} - (${d.diagnosa_medis || d.keterangan || "-"})`,
                                    }))}
                                    isNight={isNight}
                                    onChange={setJenisDiit}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                            <div className="sm:col-start-4 sm:col-span-9">
                                <button
                                    type="button"
                                    onClick={handleSearchClick}
                                    className="px-4 py-2 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer"
                                >
                                    <Search className="w-3.5 h-3.5" />
                                    <span>Pencarian</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* CARD 2: DATA ORDER DIIT */}
                <div className={`rounded-xl overflow-hidden border-t-4 border-t-emerald-600 ${panelClass}`}>
                    <div
                        className={`px-5 py-3.5 border-b flex items-center justify-between ${
                            isNight
                                ? "bg-black/40 border-stone-800 text-stone-100"
                                : "bg-stone-300/80 border-stone-400 text-stone-800"
                        }`}
                    >
                        <div className="flex items-center gap-2 font-bold text-sm">
                            <Table2 className="w-4 h-4 text-[#5bc0eb]" />
                            <span>Data Order Diit</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => reloadData(true)}
                            className={`p-1.5 rounded-lg cursor-pointer ${
                                isNight
                                    ? "skeuo-btn-dark text-stone-300"
                                    : "skeuo-btn-light text-stone-700"
                            }`}
                            title="Muat ulang data order diit"
                            aria-label="Muat ulang data order diit"
                        >
                            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                        </button>
                    </div>

                    <div className="p-5 space-y-4">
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
                                <label htmlFor="order-diit-search">Search:</label>
                                <input
                                    id="order-diit-search"
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    className={`rounded border px-2.5 py-1 text-xs w-52 focus:outline-none ${controlInputClass}`}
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
                                                { key: "tanggal", label: "Tanggal" },
                                                { key: "waktu", label: "Waktu" },
                                                { key: "jenis_diit", label: "Jenis Diit" },
                                                { key: "bentuk_makanan", label: "Bentuk Makanan" },
                                                { key: "frekuensi", label: "Frekuensi" },
                                                { key: "volume", label: "Volume" },
                                                { key: "keterangan", label: "Keterangan" },
                                            ] as const
                                        ).map((col) => (
                                            <th
                                                key={col.key}
                                                className="py-3 px-3 whitespace-nowrap"
                                            >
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
                                            <td
                                                colSpan={10}
                                                className="py-6 px-4 text-center opacity-70"
                                            >
                                                Memuat data order diit...
                                            </td>
                                        </tr>
                                    ) : paginatedRows.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={10}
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
                                                <td className="py-3 px-3 font-mono">
                                                    {startIdx + idx + 1}
                                                </td>
                                                <td className="py-3 px-3">
                                                    <div className="font-mono font-bold">
                                                        {item.no_admisi}
                                                    </div>
                                                    <div className="text-[11px] opacity-75">
                                                        {item.nama_pasien}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3 font-mono whitespace-nowrap">
                                                    {item.tanggal}
                                                </td>
                                                <td className="py-3 px-3">{item.waktu}</td>
                                                <td className="py-3 px-3 font-medium">
                                                    {item.jenis_diit}
                                                </td>
                                                <td className="py-3 px-3">
                                                    {item.bentuk_makanan}
                                                </td>
                                                <td className="py-3 px-3">
                                                    {item.frekuensi || "-"}
                                                </td>
                                                <td className="py-3 px-3">
                                                    {item.volume || "-"}
                                                </td>
                                                <td className="py-3 px-3">
                                                    {item.keterangan || "-"}
                                                </td>
                                                <td className="py-2.5 px-3">
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setModalState({
                                                                    isOpen: true,
                                                                    mode: "edit",
                                                                    data: item,
                                                                })
                                                            }
                                                            title="Edit order diit"
                                                            aria-label={`Edit ${item.no_admisi}`}
                                                            className="p-2 rounded bg-amber-500 hover:bg-amber-400 text-white cursor-pointer"
                                                        >
                                                            <SquarePen className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(item)}
                                                            title="Hapus order diit"
                                                            aria-label={`Hapus ${item.no_admisi}`}
                                                            className="p-2 rounded bg-red-600 hover:bg-red-500 text-white cursor-pointer"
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

                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
                            <div className={isNight ? "text-stone-400" : "text-stone-600"}>
                                Showing {showingFrom} to {showingTo} of {totalFiltered} entries
                            </div>

                            <div className="inline-flex rounded border overflow-hidden border-stone-400/60">
                                <button
                                    type="button"
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    disabled={safePage <= 1 || totalFiltered === 0}
                                    className="px-3 py-1.5 disabled:opacity-50 cursor-pointer"
                                >
                                    Previous
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                                    }
                                    disabled={safePage >= totalPages || totalFiltered === 0}
                                    className="px-3 py-1.5 border-l border-stone-400/60 disabled:opacity-50 cursor-pointer"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {modalState.isOpen && (
                <OrderDiitModal
                    key={`${modalState.mode}-${modalState.data?.id ?? "new"}`}
                    mode={modalState.mode}
                    isNight={isNight}
                    data={modalState.data}
                    ranapPatients={ranapPatients}
                    diitOptions={diitOptions}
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
