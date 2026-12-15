"use client";

import React, { useState, useEffect, useMemo } from "react";
import { fireSkeuoSwal } from "../../utils/swalSkeuo";
import { Table2, SquarePen, Trash2, ArrowUpDown, RefreshCw, Plus } from "lucide-react";
import type {
    ObatBhpItem,
    MasterObatBhpItem,
    RoomOption,
} from "@/app/api/keperawatan/obat-bhp/route";
import ObatBhpModal, { type ObatBhpFormPayload } from "./ObatBhpModal";

type ObatBhpSectionProps = {
    scope: "rajal" | "igd" | "ranap";
    isNight: boolean;
};

type SortField = "id" | "item_code" | "nama_barang";

const SCOPE_LABELS: Record<"rajal" | "igd" | "ranap", string> = {
    rajal: "-Pilih Poli-",
    igd: "IGD",
    ranap: "Kelas 3 Ruang Dahlia",
};

export default function ObatBhpSection({ scope, isNight }: ObatBhpSectionProps) {
    const [items, setItems] = useState<ObatBhpItem[]>([]);
    const [rooms, setRooms] = useState<RoomOption[]>([]);
    const [satuanOptions, setSatuanOptions] = useState<string[]>([]);
    const [masterItems, setMasterItems] = useState<MasterObatBhpItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Filter ruangan/poli + State DataTable
    const [selectedRoom, setSelectedRoom] = useState("");
    const [perPage, setPerPage] = useState(10);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [sortField, setSortField] = useState<SortField>("id");
    const [sortAsc, setSortAsc] = useState(true);

    // State Modal Tambah / Edit
    const [modalState, setModalState] = useState<{
        isOpen: boolean;
        mode: "create" | "edit";
        data: ObatBhpItem | null;
    }>({
        isOpen: false,
        mode: "create",
        data: null,
    });

    const buildObatBhpUrl = (roomCode: string) => {
        const params = new URLSearchParams({ scope });
        if (roomCode) params.set("kode_ruang", roomCode);
        return `/api/keperawatan/obat-bhp?${params.toString()}`;
    };

    const reloadData = async (showSpinner = false, roomCode = selectedRoom) => {
        if (showSpinner) setLoading(true);
        try {
            const res = await fetch(buildObatBhpUrl(roomCode), {
                cache: "no-store",
            });
            if (!res.ok) return;
            const data = (await res.json()) as {
                items?: ObatBhpItem[];
                rooms?: RoomOption[];
                activeKodeRuang?: string;
                satuanOptions?: string[];
                masterItems?: MasterObatBhpItem[];
            };
            if (Array.isArray(data.items)) setItems(data.items);
            if (Array.isArray(data.rooms)) setRooms(data.rooms);
            if (data.activeKodeRuang && !roomCode) setSelectedRoom(data.activeKodeRuang);
            if (Array.isArray(data.satuanOptions)) setSatuanOptions(data.satuanOptions);
            if (Array.isArray(data.masterItems)) setMasterItems(data.masterItems);
        } catch (err) {
            console.error("Gagal memuat data Obat/BHP:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;
        const params = new URLSearchParams({ scope });
        if (selectedRoom) params.set("kode_ruang", selectedRoom);

        fetch(`/api/keperawatan/obat-bhp?${params.toString()}`, { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then(
                (
                    data: {
                        items?: ObatBhpItem[];
                        rooms?: RoomOption[];
                        activeKodeRuang?: string;
                        satuanOptions?: string[];
                        masterItems?: MasterObatBhpItem[];
                    } | null
                ) => {
                    if (!active || !data) return;
                    if (Array.isArray(data.items)) setItems(data.items);
                    if (Array.isArray(data.rooms)) setRooms(data.rooms);
                    if (data.activeKodeRuang && !selectedRoom) {
                        setSelectedRoom(data.activeKodeRuang);
                    }
                    if (Array.isArray(data.satuanOptions)) setSatuanOptions(data.satuanOptions);
                    if (Array.isArray(data.masterItems)) setMasterItems(data.masterItems);
                }
            )
            .catch((err) => {
                console.error("Gagal memuat data Obat/BHP:", err);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [scope, selectedRoom]);

    const filteredRows = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const rows = items.filter((item) => {
            const matchRoom = !selectedRoom || item.kode_ruang === selectedRoom;
            if (!matchRoom) return false;
            if (!q) return true;
            return (
                item.item_code.toLowerCase().includes(q) ||
                item.nama_barang.toLowerCase().includes(q) ||
                (item.satuan || "").toLowerCase().includes(q)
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
    }, [items, selectedRoom, searchQuery, sortField, sortAsc]);

    const totalAll = items.length;
    const totalFiltered = filteredRows.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / perPage));
    const safePage = Math.min(currentPage, totalPages);
    const startIdx = (safePage - 1) * perPage;
    const paginatedRows = filteredRows.slice(startIdx, startIdx + perPage);

    const activeRoomName =
        rooms.find((r) => r.kode_ruang === selectedRoom)?.nama_ruang || SCOPE_LABELS[scope];

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortAsc((prev) => !prev);
        } else {
            setSortField(field);
            setSortAsc(true);
        }
    };

    const handleSaveModal = async (payload: ObatBhpFormPayload, isEdit: boolean) => {
        setSaving(true);
        try {
            const res = await fetch("/api/keperawatan/obat-bhp", {
                method: isEdit ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const result = await res.json();
            if (!res.ok) {
                await fireSkeuoSwal(isNight, {
                    icon: "error",
                    title: "Gagal Menyimpan",
                    text: result.error || "Terjadi kesalahan saat menyimpan item.",
                });
                return;
            }

            await reloadData(false);
            setModalState({ isOpen: false, mode: "create", data: null });

            await fireSkeuoSwal(isNight, {
                icon: "success",
                title: isEdit ? "Berhasil Diperbarui" : "Berhasil Ditambahkan",
                text: `Item "${payload.nama_barang}" (${payload.item_code}) telah tersimpan.`,
                timer: 1800,
                showConfirmButton: false,
            });
        } catch (err) {
            console.error(err);
            await fireSkeuoSwal(isNight, {
                icon: "error",
                title: "Kesalahan Koneksi",
                text: "Tidak dapat terhubung ke server API.",
            });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (item: ObatBhpItem) => {
        const confirmResult = await fireSkeuoSwal(isNight, {
            title: "Hapus Item Obat / BHP?",
            html: `Apakah Anda yakin ingin menghapus <b>${item.nama_barang}</b> (<code>${item.item_code}</code>)?`,
            icon: "warning",
            tone: "danger",
            showCancelButton: true,
            confirmButtonText: "Ya, Hapus!",
            cancelButtonText: "Batal",
            reverseButtons: true,
        });

        if (!confirmResult.isConfirmed) return;

        try {
            const res = await fetch(`/api/keperawatan/obat-bhp?id=${item.id}`, {
                method: "DELETE",
            });
            const result = await res.json();
            if (!res.ok) {
                await fireSkeuoSwal(isNight, {
                    icon: "error",
                    title: "Gagal Menghapus",
                    text: result.error || "Terjadi kesalahan saat menghapus item.",
                });
                return;
            }

            await reloadData(false);
            await fireSkeuoSwal(isNight, {
                icon: "success",
                title: "Terhapus!",
                text: `Item "${item.nama_barang}" berhasil dihapus.`,
                timer: 1800,
                showConfirmButton: false,
            });
        } catch (err) {
            console.error(err);
            await fireSkeuoSwal(isNight, {
                icon: "error",
                title: "Kesalahan Koneksi",
                text: "Gagal terhubung ke server API.",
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
            <div className={`rounded-xl overflow-hidden border-t-4 border-t-emerald-600 ${panelClass}`}>
                {/* Header Kartu */}
                <div
                    className={`px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 ${
                        isNight
                            ? "bg-black/40 border-stone-800 text-stone-100"
                            : "bg-stone-300/80 border-stone-400 text-stone-800"
                    }`}
                >
                    <div className="flex items-center gap-2 font-bold text-sm">
                        <Table2 className="w-4 h-4 text-[#5bc0eb]" />
                        <span>Data Obat dan BHP diruangan {activeRoomName}</span>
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
                        aria-label="Muat ulang data"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                    </button>
                </div>

                <div className="p-5 space-y-4">
                    {/* Bar Tombol Tambah & Filter Ruangan */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <button
                            type="button"
                            onClick={() =>
                                setModalState({ isOpen: true, mode: "create", data: null })
                            }
                            className="px-4 py-2 rounded-md bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer transition-colors"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Tambah Data Item diruang</span>
                        </button>

                        {rooms.length > 0 && (
                            <select
                                value={selectedRoom}
                                onChange={(e) => {
                                    setSelectedRoom(e.target.value);
                                    setCurrentPage(1);
                                }}
                                aria-label="Filter Ruangan"
                                className={`rounded-md border px-3 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#5bc0eb]/60 cursor-pointer ${controlInputClass}`}
                            >
                                {scope !== "ranap" && (
                                    <option value="">{SCOPE_LABELS[scope]}</option>
                                )}
                                {rooms.map((room) => (
                                    <option key={room.id} value={room.kode_ruang}>
                                        {room.nama_ruang}
                                    </option>
                                ))}
                            </select>
                        )}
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
                            <label htmlFor="obat-bhp-search">Search:</label>
                            <input
                                id="obat-bhp-search"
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

                    {/* Tabel DataTable Header Hijau */}
                    <div
                        className={`rounded-lg overflow-x-auto border ${
                            isNight
                                ? "border-stone-800 bg-[#171b1f]"
                                : "border-stone-300 bg-white"
                        }`}
                    >
                        <table className="w-full text-left text-xs">
                            <thead className="bg-emerald-600 text-white font-bold">
                                <tr>
                                    <th className="py-3 px-4 w-20 whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() => handleSort("id")}
                                            className="inline-flex items-center gap-1 cursor-pointer hover:text-emerald-100"
                                        >
                                            <span>No</span>
                                            <ArrowUpDown className="w-3 h-3 opacity-80" />
                                        </button>
                                    </th>
                                    <th className="py-3 px-4 w-56 whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() => handleSort("item_code")}
                                            className="inline-flex items-center gap-1 cursor-pointer hover:text-emerald-100"
                                        >
                                            <span>Item Code</span>
                                            <ArrowUpDown className="w-3 h-3 opacity-80" />
                                        </button>
                                    </th>
                                    <th className="py-3 px-4 whitespace-nowrap">
                                        <button
                                            type="button"
                                            onClick={() => handleSort("nama_barang")}
                                            className="inline-flex items-center gap-1 cursor-pointer hover:text-emerald-100"
                                        >
                                            <span>Nama Barang</span>
                                            <ArrowUpDown className="w-3 h-3 opacity-80" />
                                        </button>
                                    </th>
                                    <th className="py-3 px-4 w-44 text-center whitespace-nowrap">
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
                                        <td colSpan={4} className="py-6 px-4 text-center opacity-70">
                                            Memuat data Obat/BHP...
                                        </td>
                                    </tr>
                                ) : paginatedRows.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={4}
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
                                            <td className="py-3 px-4 font-mono">
                                                {startIdx + idx + 1}
                                            </td>
                                            <td className="py-3 px-4 font-mono">{item.item_code}</td>
                                            <td className="py-3 px-4">
                                                <div className="font-medium">{item.nama_barang}</div>
                                                {(item.nama_ruang || item.satuan) && (
                                                    <div className="text-[10px] opacity-65 font-mono">
                                                        {item.satuan} • Stok: {item.stok}
                                                        {item.nama_ruang
                                                            ? ` • ${item.nama_ruang}`
                                                            : ""}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-2.5 px-4">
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
                                                        title="Edit item"
                                                        aria-label={`Edit ${item.nama_barang}`}
                                                        className="px-2.5 py-2 rounded bg-amber-500 hover:bg-amber-400 text-white inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer transition-colors"
                                                    >
                                                        <SquarePen className="w-3.5 h-3.5" />
                                                        <span>Edit</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(item)}
                                                        title="Hapus item"
                                                        aria-label={`Hapus ${item.nama_barang}`}
                                                        className="px-2.5 py-2 rounded bg-red-600 hover:bg-red-500 text-white inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer transition-colors"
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

            {modalState.isOpen && (
                <ObatBhpModal
                    key={`${modalState.mode}-${modalState.data?.id ?? "new"}-${scope}`}
                    mode={modalState.mode}
                    scope={scope}
                    defaultKodeRuang={selectedRoom}
                    isNight={isNight}
                    data={modalState.data}
                    rooms={rooms}
                    satuanOptions={satuanOptions}
                    masterItems={masterItems.filter(
                        (m) =>
                            !items.some(
                                (it) =>
                                    it.item_code === m.item_code &&
                                    it.kode_ruang === selectedRoom
                            )
                    )}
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
