"use client";

import React, { useState, useEffect, useMemo } from "react";
import { fireSkeuoSwal } from "../../utils/swalSkeuo";
import { Eye, Plus, Trash2, ArrowUpDown, RefreshCw } from "lucide-react";
import type {
    TarifRuangItem,
    TarifMasterItem,
    RoomOption,
} from "@/app/api/keperawatan/tarif-ruangan/route";
import PilihTarifModal from "./PilihTarifModal";

type TarifRuanganSectionProps = {
    scope: "rajal" | "ranap";
    isNight: boolean;
};

type SortField =
    | "id"
    | "tarif_id"
    | "nama_tindakan"
    | "kelas"
    | "jasa_sarana"
    | "jasa_pelayanan"
    | "total";

function formatRupiah(amount: number): string {
    return `Rp ${Number(amount || 0).toLocaleString("id-ID")}`;
}

export default function TarifRuanganSection({ scope, isNight }: TarifRuanganSectionProps) {
    const [rooms, setRooms] = useState<RoomOption[]>([]);
    const [selectedRoom, setSelectedRoom] = useState("");
    const [items, setItems] = useState<TarifRuangItem[]>([]);
    const [availableTarifs, setAvailableTarifs] = useState<TarifMasterItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // DataTable state
    const [perPage, setPerPage] = useState(10);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [sortField, setSortField] = useState<SortField>("tarif_id");
    const [sortAsc, setSortAsc] = useState(true);

    // Modal Pilih Tarif Layanan
    const [isModalOpen, setIsModalOpen] = useState(false);

    const buildUrl = (roomCode: string) => {
        const params = new URLSearchParams({ scope });
        if (roomCode) params.set("kode_ruang", roomCode);
        return `/api/keperawatan/tarif-ruangan?${params.toString()}`;
    };

    const reloadData = async (roomCode = selectedRoom, showSpinner = false) => {
        if (showSpinner) setLoading(true);
        try {
            const res = await fetch(buildUrl(roomCode), { cache: "no-store" });
            if (!res.ok) return;
            const data = (await res.json()) as {
                rooms?: RoomOption[];
                activeKodeRuang?: string;
                items?: TarifRuangItem[];
                availableTarifs?: TarifMasterItem[];
            };
            if (Array.isArray(data.rooms)) setRooms(data.rooms);
            if (data.activeKodeRuang && !roomCode) setSelectedRoom(data.activeKodeRuang);
            if (Array.isArray(data.items)) setItems(data.items);
            if (Array.isArray(data.availableTarifs)) setAvailableTarifs(data.availableTarifs);
        } catch (err) {
            console.error("Gagal memuat tarif ruangan:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let active = true;
        const params = new URLSearchParams({ scope });
        if (selectedRoom) params.set("kode_ruang", selectedRoom);

        fetch(`/api/keperawatan/tarif-ruangan?${params.toString()}`, { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then(
                (
                    data: {
                        rooms?: RoomOption[];
                        activeKodeRuang?: string;
                        items?: TarifRuangItem[];
                        availableTarifs?: TarifMasterItem[];
                    } | null
                ) => {
                    if (!active || !data) return;
                    if (Array.isArray(data.rooms)) setRooms(data.rooms);
                    if (data.activeKodeRuang && !selectedRoom) {
                        setSelectedRoom(data.activeKodeRuang);
                    }
                    if (Array.isArray(data.items)) setItems(data.items);
                    if (Array.isArray(data.availableTarifs)) {
                        setAvailableTarifs(data.availableTarifs);
                    }
                }
            )
            .catch((err) => {
                console.error("Gagal memuat tarif ruangan:", err);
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
            if (!q) return true;
            return (
                item.tarif_id.toLowerCase().includes(q) ||
                item.nama_tindakan.toLowerCase().includes(q) ||
                item.kelas.toLowerCase().includes(q)
            );
        });

        return [...rows].sort((a, b) => {
            let cmp = 0;
            if (
                sortField === "id" ||
                sortField === "jasa_sarana" ||
                sortField === "jasa_pelayanan" ||
                sortField === "total"
            ) {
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

    const activeRoomName =
        rooms.find((r) => r.kode_ruang === selectedRoom)?.nama_ruang ||
        (scope === "ranap" ? "Rawat Inap" : "IGD");

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortAsc((prev) => !prev);
        } else {
            setSortField(field);
            setSortAsc(true);
        }
    };

    const handleAddTarifs = async (tarifIds: string[]) => {
        if (!selectedRoom || tarifIds.length === 0) return;
        setSaving(true);
        try {
            const res = await fetch("/api/keperawatan/tarif-ruangan", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    kode_ruang: selectedRoom,
                    tarif_ids: tarifIds,
                }),
            });
            const result = await res.json();
            if (!res.ok) {
                await fireSkeuoSwal(isNight, {
                    icon: "error",
                    title: "Gagal Menyimpan",
                    text: result.error || "Terjadi kesalahan saat menyimpan tarif.",
                });
                return;
            }

            await reloadData(selectedRoom, false);
            setIsModalOpen(false);
            await fireSkeuoSwal(isNight, {
                icon: "success",
                title: "Tarif Ditambahkan",
                text: `${tarifIds.length} tarif layanan berhasil ditambahkan ke ${activeRoomName}.`,
                timer: 1800,
                showConfirmButton: false,
            });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (item: TarifRuangItem) => {
        const confirm = await fireSkeuoSwal(isNight, {
            title: "Hapus Tarif Ruangan?",
            html: `Apakah Anda yakin ingin menghapus tarif <b>${item.nama_tindakan}</b> (${item.tarif_id}) dari ruang <b>${activeRoomName}</b>?`,
            icon: "warning",
            tone: "danger",
            showCancelButton: true,
            confirmButtonText: "Ya, Hapus!",
            cancelButtonText: "Batal",
            reverseButtons: true,
        });

        if (!confirm.isConfirmed) return;

        const res = await fetch(`/api/keperawatan/tarif-ruangan?id=${item.id}`, {
            method: "DELETE",
        });
        if (!res.ok) {
            const errData = await res.json();
            await fireSkeuoSwal(isNight, {
                icon: "error",
                title: "Gagal Menghapus",
                text: errData.error || "Terjadi kesalahan.",
            });
            return;
        }

        await reloadData(selectedRoom, false);
        await fireSkeuoSwal(isNight, {
            icon: "success",
            title: "Terhapus!",
            text: `Tarif "${item.nama_tindakan}" berhasil dihapus.`,
            timer: 1700,
            showConfirmButton: false,
        });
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
                        <Eye className="w-4 h-4 text-[#5bc0eb]" />
                        <span>Tarif Ruang Layanan - {activeRoomName}</span>
                    </div>

                    <div className="flex items-center gap-2">
                        {rooms.length > 0 && (
                            <select
                                value={selectedRoom}
                                onChange={(e) => {
                                    setSelectedRoom(e.target.value);
                                    setCurrentPage(1);
                                }}
                                aria-label="Pilih Ruang Layanan"
                                className={`rounded border px-2.5 py-1 text-xs cursor-pointer ${controlInputClass}`}
                            >
                                {rooms.map((r) => (
                                    <option key={r.id} value={r.kode_ruang}>
                                        {r.nama_ruang}
                                    </option>
                                ))}
                            </select>
                        )}
                        <button
                            type="button"
                            onClick={() => reloadData(selectedRoom, true)}
                            className={`p-1.5 rounded-lg cursor-pointer ${
                                isNight
                                    ? "skeuo-btn-dark text-stone-300"
                                    : "skeuo-btn-light text-stone-700"
                            }`}
                            title="Muat ulang data tarif"
                            aria-label="Muat ulang data tarif"
                        >
                            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                        </button>
                    </div>
                </div>

                <div className="p-5 space-y-4">
                    {/* Tombol + Tambah Data */}
                    <div>
                        <button
                            type="button"
                            onClick={() => setIsModalOpen(true)}
                            className="px-4 py-2 rounded-md bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer transition-colors"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Tambah Data</span>
                        </button>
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
                            <label htmlFor="tarif-ruangan-search">Search:</label>
                            <input
                                id="tarif-ruangan-search"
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
                                            { key: "id", label: "No" },
                                            { key: "tarif_id", label: "ID" },
                                            { key: "nama_tindakan", label: "Nama Tindakan" },
                                            { key: "kelas", label: "Kelas" },
                                            { key: "jasa_sarana", label: "Jasa Sarana" },
                                            { key: "jasa_pelayanan", label: "Jasa Pelayanan" },
                                            { key: "total", label: "Total" },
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
                                    <th className="py-3 px-4 text-center whitespace-nowrap">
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
                                        <td colSpan={8} className="py-6 px-4 text-center opacity-70">
                                            Memuat data tarif ruangan...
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
                                            <td className="py-3 px-3 font-mono">{item.tarif_id}</td>
                                            <td className="py-3 px-3 font-medium">
                                                {item.nama_tindakan}
                                            </td>
                                            <td className="py-3 px-3 font-mono">{item.kelas}</td>
                                            <td className="py-3 px-3 font-mono">
                                                {formatRupiah(item.jasa_sarana)}
                                            </td>
                                            <td className="py-3 px-3 font-mono">
                                                {formatRupiah(item.jasa_pelayanan)}
                                            </td>
                                            <td className="py-3 px-3 font-mono">
                                                {formatRupiah(item.total)}
                                            </td>
                                            <td className="py-2.5 px-4 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(item)}
                                                    title="Hapus tarif dari ruangan"
                                                    aria-label={`Hapus ${item.nama_tindakan}`}
                                                    className="p-2 rounded bg-red-600 hover:bg-red-500 text-white inline-flex items-center justify-center cursor-pointer transition-colors"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </td>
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

            {isModalOpen && (
                <PilihTarifModal
                    key={selectedRoom}
                    availableTarifs={availableTarifs}
                    isNight={isNight}
                    saving={saving}
                    onClose={() => setIsModalOpen(false)}
                    onSave={handleAddTarifs}
                />
            )}
        </>
    );
}
