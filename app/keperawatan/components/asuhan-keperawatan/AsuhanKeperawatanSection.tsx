"use client";

import React, { useState, useEffect, useMemo } from "react";
import { fireSkeuoSwal } from "../../utils/swalSkeuo";
import {
    Search,
    Table2,
    Plus,
    Eye,
    SquarePen,
    Trash2,
    ArrowUpDown,
    RefreshCw,
    RotateCcw,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth-role";
import type {
    AskepDashboardSummary,
    AskepPatientOption,
    AsuhanKeperawatanItem,
    MasterSdkiItem,
} from "@/app/api/keperawatan/asuhan-keperawatan/route";
import SearchableSelect from "../shared/SearchableSelect";
import AsuhanKeperawatanModal, { type AskepFormPayload } from "./AsuhanKeperawatanModal";
import AsuhanKeperawatanDetailModal from "./AsuhanKeperawatanDetailModal";

type AsuhanKeperawatanSectionProps = {
    isNight: boolean;
    user: SessionUser;
};

type SortField =
    | "id"
    | "tanggal_iso"
    | "nama_pasien"
    | "unit_layanan"
    | "kode_sdki"
    | "nama_luaran"
    | "nama_intervensi"
    | "status_masalah"
    | "nama_perawat";

const SHIFT_FILTER_OPTIONS = [
    { value: "Pagi", label: "Shift Pagi (07:00 - 14:00)" },
    { value: "Siang", label: "Shift Siang (14:00 - 21:00)" },
    { value: "Malam", label: "Shift Malam (21:00 - 07:00)" },
];

function getTodayDateString(): string {
    return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

function buildAskepUrl(f: {
    tanggalDari: string;
    tanggalSampai: string;
    shift: string;
    pasienOrUnit: string;
}): string {
    const params = new URLSearchParams();
    if (f.tanggalDari) params.set("tanggal_dari", f.tanggalDari);
    if (f.tanggalSampai) params.set("tanggal_sampai", f.tanggalSampai);
    if (f.shift) params.set("shift", f.shift);
    if (f.pasienOrUnit.trim()) params.set("pasien", f.pasienOrUnit.trim());
    return `/api/keperawatan/asuhan-keperawatan?${params.toString()}`;
}

function getStatusBadgeClass(status: string): string {
    if (status === "Teratasi") {
        return "bg-emerald-500/15 text-emerald-500 border-emerald-500/40";
    }
    if (status === "Belum Teratasi") {
        return "bg-red-500/15 text-red-500 border-red-500/40";
    }
    return "bg-amber-500/15 text-amber-500 border-amber-500/40";
}

export default function AsuhanKeperawatanSection({
    isNight,
    user,
}: AsuhanKeperawatanSectionProps) {
    const today = getTodayDateString();

    // Filter draft & applied
    const [tanggalDari, setTanggalDari] = useState(today);
    const [tanggalSampai, setTanggalSampai] = useState(today);
    const [shiftFilter, setShiftFilter] = useState("");
    const [pasienOrUnit, setPasienOrUnit] = useState("");
    const [appliedFilters, setAppliedFilters] = useState({
        tanggalDari: today,
        tanggalSampai: today,
        shift: "",
        pasienOrUnit: "",
    });

    const [items, setItems] = useState<AsuhanKeperawatanItem[]>([]);
    const [sdkiOptions, setSdkiOptions] = useState<MasterSdkiItem[]>([]);
    const [patientOptions, setPatientOptions] = useState<AskepPatientOption[]>([]);
    const [summary, setSummary] = useState<AskepDashboardSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // State DataTable
    const [perPage, setPerPage] = useState(10);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [sortField, setSortField] = useState<SortField>("id");
    const [sortAsc, setSortAsc] = useState(false);

    // State Modals
    const [modalState, setModalState] = useState<{
        isOpen: boolean;
        mode: "create" | "edit";
        data: AsuhanKeperawatanItem | null;
    }>({
        isOpen: false,
        mode: "create",
        data: null,
    });
    const [detailItem, setDetailItem] = useState<AsuhanKeperawatanItem | null>(null);

    const reloadData = async (showSpinner = false) => {
        if (showSpinner) setLoading(true);
        try {
            const res = await fetch(buildAskepUrl(appliedFilters), { cache: "no-store" });
            if (!res.ok) return;
            const data = (await res.json()) as {
                items?: AsuhanKeperawatanItem[];
                sdkiOptions?: MasterSdkiItem[];
                patientOptions?: AskepPatientOption[];
                summary?: AskepDashboardSummary;
            };
            if (Array.isArray(data.items)) setItems(data.items);
            if (Array.isArray(data.sdkiOptions)) setSdkiOptions(data.sdkiOptions);
            if (Array.isArray(data.patientOptions)) setPatientOptions(data.patientOptions);
            if (data.summary) setSummary(data.summary);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;
        fetch(buildAskepUrl(appliedFilters), { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then(
                (
                    data: {
                        items?: AsuhanKeperawatanItem[];
                        sdkiOptions?: MasterSdkiItem[];
                        patientOptions?: AskepPatientOption[];
                        summary?: AskepDashboardSummary;
                    } | null
                ) => {
                    if (!active || !data) return;
                    if (Array.isArray(data.items)) setItems(data.items);
                    if (Array.isArray(data.sdkiOptions)) setSdkiOptions(data.sdkiOptions);
                    if (Array.isArray(data.patientOptions)) setPatientOptions(data.patientOptions);
                    if (data.summary) setSummary(data.summary);
                }
            )
            .catch((err) => {
                console.error("Gagal memuat data asuhan keperawatan:", err);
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
                item.nomor_rm.toLowerCase().includes(q) ||
                item.nama_pasien.toLowerCase().includes(q) ||
                item.unit_layanan.toLowerCase().includes(q) ||
                item.kode_sdki.toLowerCase().includes(q) ||
                item.nama_diagnosa.toLowerCase().includes(q) ||
                item.nama_luaran.toLowerCase().includes(q) ||
                item.nama_intervensi.toLowerCase().includes(q) ||
                item.nama_perawat.toLowerCase().includes(q) ||
                item.status_masalah.toLowerCase().includes(q)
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
        setAppliedFilters({
            tanggalDari,
            tanggalSampai,
            shift: shiftFilter,
            pasienOrUnit,
        });
    };

    const handleResetFilter = () => {
        setTanggalDari("");
        setTanggalSampai("");
        setShiftFilter("");
        setPasienOrUnit("");
        setSearchQuery("");
        setCurrentPage(1);
        setLoading(true);
        setAppliedFilters({
            tanggalDari: "",
            tanggalSampai: "",
            shift: "",
            pasienOrUnit: "",
        });
    };

    const handleSaveModal = async (payload: AskepFormPayload, isEdit: boolean) => {
        setSaving(true);
        try {
            const res = await fetch("/api/keperawatan/asuhan-keperawatan", {
                method: isEdit ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const result = await res.json();
            if (!res.ok) {
                await fireSkeuoSwal(isNight, {
                    icon: "error",
                    title: "Gagal Menyimpan",
                    text: result.error || "Terjadi kesalahan saat menyimpan Asuhan Keperawatan.",
                });
                return;
            }

            await reloadData(false);
            setModalState({ isOpen: false, mode: "create", data: null });
            await fireSkeuoSwal(isNight, {
                icon: "success",
                title: isEdit ? "Askep Diperbarui" : "Askep Disimpan",
                text: `Asuhan Keperawatan [${payload.kode_sdki}] untuk ${payload.nama_pasien} berhasil disimpan.`,
                timer: 1800,
                showConfirmButton: false,
            });
        } catch {
            await fireSkeuoSwal(isNight, {
                icon: "error",
                title: "Kesalahan Jaringan",
                text: "Tidak dapat terhubung ke server.",
            });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (item: AsuhanKeperawatanItem) => {
        const confirm = await fireSkeuoSwal(isNight, {
            title: "Hapus Catatan Askep?",
            html: `Yakin ingin menghapus Asuhan Keperawatan <b>[${item.kode_sdki}] ${item.nama_diagnosa}</b> milik pasien <b>${item.nama_pasien}</b>?`,
            icon: "warning",
            tone: "danger",
            showCancelButton: true,
            confirmButtonText: "Ya, Hapus!",
            cancelButtonText: "Batal",
            reverseButtons: true,
        });

        if (!confirm.isConfirmed) return;

        try {
            const res = await fetch(`/api/keperawatan/asuhan-keperawatan?id=${item.id}`, {
                method: "DELETE",
            });
            const result = await res.json();
            if (res.ok) {
                await reloadData(false);
                await fireSkeuoSwal(isNight, {
                    icon: "success",
                    title: "Terhapus!",
                    text: "Catatan Asuhan Keperawatan berhasil dihapus.",
                    timer: 1600,
                    showConfirmButton: false,
                });
            } else {
                await fireSkeuoSwal(isNight, {
                    icon: "error",
                    title: "Gagal Menghapus",
                    text: result.error || "Gagal menghapus catatan Asuhan Keperawatan.",
                });
            }
        } catch {
            await fireSkeuoSwal(isNight, {
                icon: "error",
                title: "Kesalahan Jaringan",
                text: "Tidak dapat menghubungi server untuk menghapus data.",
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
                {/* RINGKASAN SINGKAT */}
                {summary && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className={`p-4 rounded-xl ${panelClass}`}>
                            <div className="text-[11px] font-bold uppercase opacity-75">
                                Askep Shift {summary.currentShift} (Hari Ini)
                            </div>
                            <div className="skeuo-screen mt-2 px-3 py-2 rounded-lg font-mono text-xl font-bold text-purple-400">
                                {summary.shiftCount} Catatan
                            </div>
                        </div>
                        <div className={`p-4 rounded-xl ${panelClass}`}>
                            <div className="text-[11px] font-bold uppercase opacity-75">
                                Total Askep Hari Ini
                            </div>
                            <div className="skeuo-screen mt-2 px-3 py-2 rounded-lg font-mono text-xl font-bold text-[#5bc0eb]">
                                {summary.todayCount} Catatan
                            </div>
                        </div>
                        <div className={`p-4 rounded-xl ${panelClass}`}>
                            <div className="text-[11px] font-bold uppercase opacity-75">
                                Master Diagnosa SDKI Terdaftar
                            </div>
                            <div className="skeuo-screen mt-2 px-3 py-2 rounded-lg font-mono text-xl font-bold text-emerald-400">
                                {sdkiOptions.length} Diagnosa PPNI
                            </div>
                        </div>
                    </div>
                )}

                {/* CARD 1: PENCARIAN & FILTER */}
                <div className={`rounded-xl border-t-4 border-t-emerald-600 ${panelClass}`}>
                    <div
                        className={`px-5 py-3 border-b rounded-t-lg flex items-center gap-2 font-bold text-sm ${
                            isNight
                                ? "border-stone-800 bg-black/30"
                                : "border-stone-300 bg-white/60"
                        }`}
                    >
                        <Search className="w-4 h-4 text-[#2b7bba]" />
                        <span>Filter Pencarian Asuhan Keperawatan</span>
                    </div>

                    <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                        <div>
                            <label className="block text-xs font-bold mb-1">Tanggal Dari</label>
                            <input
                                type="date"
                                value={tanggalDari}
                                onChange={(e) => setTanggalDari(e.target.value)}
                                aria-label="Filter Tanggal Dari"
                                className={`w-full rounded border px-3 py-2 text-xs ${controlInputClass}`}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1">Tanggal Sampai</label>
                            <input
                                type="date"
                                value={tanggalSampai}
                                onChange={(e) => setTanggalSampai(e.target.value)}
                                aria-label="Filter Tanggal Sampai"
                                className={`w-full rounded border px-3 py-2 text-xs ${controlInputClass}`}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1">Shift</label>
                            <SearchableSelect
                                value={shiftFilter}
                                placeholder="-- Semua Shift --"
                                options={SHIFT_FILTER_OPTIONS}
                                isNight={isNight}
                                onChange={setShiftFilter}
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold mb-1">
                                Unit Layanan / Pasien
                            </label>
                            <input
                                type="text"
                                value={pasienOrUnit}
                                onChange={(e) => setPasienOrUnit(e.target.value)}
                                placeholder="Nama pasien, RM, admisi, atau unit..."
                                className={`w-full rounded border px-3 py-2 text-xs ${controlInputClass}`}
                            />
                        </div>

                        <div className="md:col-span-2 lg:col-span-4 flex flex-wrap items-center gap-2 pt-1">
                            <button
                                type="button"
                                onClick={handleSearchClick}
                                className="px-4 py-2 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer"
                            >
                                <Search className="w-3.5 h-3.5" />
                                <span>Terapkan Filter</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleResetFilter}
                                className="px-4 py-2 rounded bg-stone-500 hover:bg-stone-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Tampilkan Semua</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* CARD 2: TABEL DATA ASKEP */}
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
                            <span>Daftar Asuhan Keperawatan (SDKI - SLKI - SIKI)</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => reloadData(true)}
                            className={`p-1.5 rounded-lg cursor-pointer ${
                                isNight
                                    ? "skeuo-btn-dark text-stone-300"
                                    : "skeuo-btn-light text-stone-700"
                            }`}
                            title="Muat ulang data"
                            aria-label="Muat ulang data asuhan keperawatan"
                        >
                            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                        </button>
                    </div>

                    <div className="p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <button
                                type="button"
                                onClick={() =>
                                    setModalState({ isOpen: true, mode: "create", data: null })
                                }
                                className="px-4 py-2 rounded-md bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer transition-colors"
                            >
                                <Plus className="w-4 h-4" />
                                <span>Tambah Askep Baru</span>
                            </button>

                            <div className="text-[11px] font-mono opacity-75">
                                Petugas Login: <span className="font-bold">{user.nama}</span>
                            </div>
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
                                <label htmlFor="askep-table-search">Search:</label>
                                <input
                                    id="askep-table-search"
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                    placeholder="Cari cepat di tabel..."
                                    className={`rounded border px-2.5 py-1 text-xs w-56 focus:outline-none ${controlInputClass}`}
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
                                                { key: "tanggal_iso", label: "Tanggal / Shift" },
                                                { key: "nama_pasien", label: "Pasien" },
                                                { key: "unit_layanan", label: "Unit" },
                                                { key: "kode_sdki", label: "Diagnosa (SDKI)" },
                                                { key: "nama_luaran", label: "Luaran (SLKI)" },
                                                { key: "nama_intervensi", label: "Intervensi (SIKI)" },
                                                { key: "status_masalah", label: "Status" },
                                                { key: "nama_perawat", label: "Perawat" },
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
                                                className="py-8 px-4 text-center opacity-70"
                                            >
                                                Memuat data asuhan keperawatan...
                                            </td>
                                        </tr>
                                    ) : paginatedRows.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={10}
                                                className={`py-8 px-4 text-center ${
                                                    isNight ? "text-stone-400" : "text-stone-500"
                                                }`}
                                            >
                                                Belum ada catatan asuhan keperawatan pada filter ini.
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
                                                <td className="py-3 px-3 whitespace-nowrap">
                                                    <div className="font-mono font-bold">
                                                        {item.tanggal} {item.jam_catat}
                                                    </div>
                                                    <div className="text-[11px] opacity-75">
                                                        Shift {item.shift}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3">
                                                    <div className="font-bold">{item.nama_pasien}</div>
                                                    <div className="font-mono text-[11px] opacity-75">
                                                        RM {item.nomor_rm} | {item.no_admisi}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3">
                                                    <div className="font-medium">
                                                        {item.unit_layanan}
                                                    </div>
                                                    <div className="text-[10px] opacity-70">
                                                        {item.sumber_layanan}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3">
                                                    <span className="font-mono font-bold text-[#2b7bba]">
                                                        {item.kode_sdki}
                                                    </span>
                                                    <div className="font-medium">
                                                        {item.nama_diagnosa}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3">
                                                    <div className="font-medium">
                                                        [{item.kode_slki}] {item.nama_luaran}
                                                    </div>
                                                    <div className="font-mono text-[11px] opacity-75">
                                                        Skala: {item.skala_awal} &rarr;{" "}
                                                        {item.skala_capaian}/{item.skala_target}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3">
                                                    <div className="font-medium">
                                                        [{item.kode_siki}] {item.nama_intervensi}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3 whitespace-nowrap">
                                                    <span
                                                        className={`inline-block px-2 py-0.5 rounded border text-[10px] font-bold ${getStatusBadgeClass(
                                                            item.status_masalah
                                                        )}`}
                                                    >
                                                        {item.status_masalah}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-3">{item.nama_perawat}</td>
                                                <td className="py-2.5 px-3">
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => setDetailItem(item)}
                                                            title="Lihat detail & cetak lembar Askep"
                                                            aria-label={`Detail ${item.nama_pasien}`}
                                                            className="p-2 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white cursor-pointer"
                                                        >
                                                            <Eye className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setModalState({
                                                                    isOpen: true,
                                                                    mode: "edit",
                                                                    data: item,
                                                                })
                                                            }
                                                            title="Edit Askep"
                                                            aria-label={`Edit ${item.nama_pasien}`}
                                                            className="p-2 rounded bg-amber-500 hover:bg-amber-400 text-white cursor-pointer"
                                                        >
                                                            <SquarePen className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(item)}
                                                            title="Hapus Askep"
                                                            aria-label={`Hapus ${item.nama_pasien}`}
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
                <AsuhanKeperawatanModal
                    key={`${modalState.mode}-${modalState.data?.id ?? "new"}`}
                    mode={modalState.mode}
                    isNight={isNight}
                    userName={user.nama}
                    data={modalState.data}
                    patientOptions={patientOptions}
                    sdkiOptions={sdkiOptions}
                    saving={saving}
                    onClose={() =>
                        setModalState({ isOpen: false, mode: "create", data: null })
                    }
                    onSave={handleSaveModal}
                />
            )}

            {detailItem && (
                <AsuhanKeperawatanDetailModal
                    isNight={isNight}
                    item={detailItem}
                    onClose={() => setDetailItem(null)}
                />
            )}
        </>
    );
}
