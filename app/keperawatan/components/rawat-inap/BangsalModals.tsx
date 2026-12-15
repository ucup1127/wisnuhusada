"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { fireSkeuoSwal } from "../../utils/swalSkeuo";
import { X, Search, ChevronDown, ArrowUpDown, Minus } from "lucide-react";
import type {
    BangsalBed,
    BangsalRoom,
    PermintaanRanapRow,
} from "@/app/api/keperawatan/bangsal/route";

type PermintaanModalProps = {
    jenis: "rawat_inap" | "pindah_bed";
    isNight: boolean;
    onClose: () => void;
    onAccepted: () => Promise<void>;
};

export function PermintaanBangsalModal({
    jenis,
    isNight,
    onClose,
    onAccepted,
}: PermintaanModalProps) {
    const [items, setItems] = useState<PermintaanRanapRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [perPage, setPerPage] = useState(10);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        let active = true;
        fetch(`/api/keperawatan/bangsal?mode=permintaan&jenis=${jenis}`, {
            cache: "no-store",
        })
            .then((res) => (res.ok ? res.json() : null))
            .then((data: { items?: PermintaanRanapRow[] } | null) => {
                if (active && data?.items) setItems(data.items);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [jenis]);

    const filteredRows = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return items;
        return items.filter(
            (r) =>
                r.no_admisi.toLowerCase().includes(q) ||
                r.nomor_rm.toLowerCase().includes(q) ||
                r.nama_pasien.toLowerCase().includes(q) ||
                r.payor.toLowerCase().includes(q) ||
                r.dpjp.toLowerCase().includes(q)
        );
    }, [items, searchQuery]);

    const totalFiltered = filteredRows.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / perPage));
    const safePage = Math.min(currentPage, totalPages);
    const startIdx = (safePage - 1) * perPage;
    const paginatedRows = filteredRows.slice(startIdx, startIdx + perPage);

    const handleTerima = async (row: PermintaanRanapRow) => {
        const res = await fetch("/api/keperawatan/bangsal", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                action: "terima_permintaan",
                permintaanId: row.id,
            }),
        });
        if (res.ok) {
            setItems((prev) => prev.filter((item) => item.id !== row.id));
            await onAccepted();
            await fireSkeuoSwal(isNight, {
                icon: "success",
                title: "Pasien Diterima",
                text: `${row.nama_pasien} (${row.nomor_rm}) berhasil diterima ke bangsal.`,
                timer: 1600,
                showConfirmButton: false,
            });
        }
    };

    const controlInputClass = isNight
        ? "bg-[#171b1f] text-stone-100 border-stone-700"
        : "bg-white text-stone-800 border-stone-300";

    const isRanapRequest = jenis === "rawat_inap";

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-5xl rounded-xl overflow-hidden shadow-2xl my-auto border ${
                    isNight
                        ? "skeuo-metal-dark text-stone-200 border-stone-700"
                        : "bg-white text-stone-800 border-stone-300"
                }`}
            >
                <div className="bg-stone-600 text-white px-5 py-3.5 flex items-center justify-between">
                    <h3 className="text-sm font-semibold">
                        {isRanapRequest
                            ? "Daftar Pasien Rawat Inap Belum Diterima"
                            : "Daftar Pasien Pindah Ruang / Bed Belum Diterima"}
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1 rounded hover:bg-white/15 cursor-pointer"
                        aria-label="Tutup modal"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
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
                            <label htmlFor="permintaan-search">Search:</label>
                            <input
                                id="permintaan-search"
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
                        className={`rounded border overflow-x-auto ${
                            isNight
                                ? "border-stone-800 bg-[#171b1f]"
                                : "border-stone-200 bg-white"
                        }`}
                    >
                        <table className="w-full text-left text-xs">
                            <thead
                                className={`border-b font-bold ${
                                    isNight
                                        ? "bg-stone-900 text-stone-300 border-stone-800"
                                        : "bg-stone-50 text-stone-700 border-stone-200"
                                }`}
                            >
                                <tr>
                                    <th className="py-2.5 px-3">No</th>
                                    <th className="py-2.5 px-3">
                                        {isRanapRequest ? "No Admisi" : "Aksi"}
                                    </th>
                                    <th className="py-2.5 px-3">Nomor Rm</th>
                                    <th className="py-2.5 px-3">Tgl Admisi</th>
                                    <th className="py-2.5 px-3">Payor</th>
                                    <th className="py-2.5 px-3">Nomor Kartu</th>
                                    <th className="py-2.5 px-3">DPJP</th>
                                    {isRanapRequest && <th className="py-2.5 px-3">#</th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-500/15">
                                {loading ? (
                                    <tr>
                                        <td
                                            colSpan={isRanapRequest ? 8 : 7}
                                            className="py-5 text-center opacity-70"
                                        >
                                            Memuat data permintaan...
                                        </td>
                                    </tr>
                                ) : paginatedRows.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={isRanapRequest ? 8 : 7}
                                            className="py-5 text-center opacity-70"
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
                                            <td className="py-2.5 px-3">
                                                {isRanapRequest ? (
                                                    <span className="font-mono">{row.no_admisi}</span>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleTerima(row)}
                                                        className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                                                    >
                                                        Terima
                                                    </button>
                                                )}
                                            </td>
                                            <td className="py-2.5 px-3 font-mono">
                                                {row.nomor_rm}
                                            </td>
                                            <td className="py-2.5 px-3 font-mono">
                                                {row.tgl_admisi}
                                            </td>
                                            <td className="py-2.5 px-3">{row.payor}</td>
                                            <td className="py-2.5 px-3 font-mono">
                                                {row.nomor_kartu}
                                            </td>
                                            <td className="py-2.5 px-3">{row.dpjp}</td>
                                            {isRanapRequest && (
                                                <td className="py-2.5 px-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleTerima(row)}
                                                        className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                                                    >
                                                        Terima
                                                    </button>
                                                </td>
                                            )}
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

                <div
                    className={`px-5 py-3 border-t flex justify-end ${
                        isNight ? "border-stone-800" : "border-stone-200"
                    }`}
                >
                    <button
                        type="button"
                        onClick={onClose}
                        className={`px-4 py-1.5 rounded border text-xs font-semibold cursor-pointer ${controlInputClass}`}
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}

type InfoBangsalModalProps = {
    rooms: BangsalRoom[];
    initialRoomCode: string;
    isNight: boolean;
    onClose: () => void;
};

export function InfoBangsalModal({
    rooms,
    initialRoomCode,
    isNight,
    onClose,
}: InfoBangsalModalProps) {
    const [selectedCode, setSelectedCode] = useState(
        initialRoomCode || rooms[0]?.kode_ruang || "103"
    );
    const [beds, setBeds] = useState<BangsalBed[]>([]);
    const [loading, setLoading] = useState(true);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [pickerSearch, setPickerSearch] = useState("");
    const pickerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleOutside = (e: MouseEvent) => {
            if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
                setPickerOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, []);

    useEffect(() => {
        let active = true;
        fetch(`/api/keperawatan/bangsal?mode=beds&kode_ruang=${encodeURIComponent(selectedCode)}`, {
            cache: "no-store",
        })
            .then((res) => (res.ok ? res.json() : null))
            .then((data: { beds?: BangsalBed[] } | null) => {
                if (active && Array.isArray(data?.beds)) setBeds(data.beds);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [selectedCode]);

    const filteredRooms = useMemo(() => {
        const q = pickerSearch.trim().toLowerCase();
        if (!q) return rooms;
        return rooms.filter(
            (r) =>
                r.kode_ruang.toLowerCase().includes(q) ||
                r.nama_ruang.toLowerCase().includes(q)
        );
    }, [rooms, pickerSearch]);

    const currentRoom = rooms.find((r) => r.kode_ruang === selectedCode);

    const boxClass = isNight
        ? "bg-[#171b1f] text-stone-100 border-stone-700"
        : "bg-white text-stone-800 border-stone-300";

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-5xl rounded-xl overflow-hidden shadow-2xl my-auto border ${
                    isNight
                        ? "skeuo-metal-dark text-stone-200 border-stone-700"
                        : "bg-white text-stone-800 border-stone-300"
                }`}
            >
                <div
                    className={`px-6 py-4 border-b flex items-center justify-between ${
                        isNight ? "border-stone-800" : "border-stone-200"
                    }`}
                >
                    <h3 className="text-lg font-medium">Bangsal</h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1 rounded hover:bg-stone-500/15 text-stone-400 cursor-pointer"
                        aria-label="Tutup modal bangsal"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="p-5 space-y-5 max-h-[78vh] overflow-y-auto">
                    {/* Box 1: Pencarian Bangsal */}
                    <div
                        className={`rounded-lg border border-t-4 border-t-amber-500 ${
                            isNight ? "border-stone-700 bg-[#1b1f24]" : "border-stone-200 bg-white"
                        }`}
                    >
                        <div className="px-4 py-2.5 border-b border-stone-500/20 text-sm font-medium">
                            Pencarian Bangsal
                        </div>
                        <div className="p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                            <label className="sm:col-span-2 text-xs font-bold">Cari Bangsal</label>
                            <div className="sm:col-span-5 relative" ref={pickerRef}>
                                <div
                                    onClick={() => setPickerOpen((p) => !p)}
                                    className={`w-full rounded border px-3 py-2 text-xs flex items-center justify-between cursor-pointer ${boxClass}`}
                                >
                                    <span>
                                        {currentRoom
                                            ? `${currentRoom.kode_ruang} | ${currentRoom.nama_ruang}`
                                            : "-Bangsal-"}
                                    </span>
                                    <ChevronDown className="w-4 h-4 text-stone-400" />
                                </div>

                                {pickerOpen && (
                                    <div
                                        className={`absolute left-0 right-0 mt-1 rounded border shadow-xl z-50 overflow-hidden ${boxClass}`}
                                    >
                                        <div className="p-2 border-b border-stone-500/20 flex items-center gap-2">
                                            <Search className="w-3.5 h-3.5 text-stone-400" />
                                            <input
                                                type="text"
                                                value={pickerSearch}
                                                onChange={(e) => setPickerSearch(e.target.value)}
                                                placeholder="Cari kode / nama bangsal..."
                                                className="w-full bg-transparent text-xs focus:outline-none"
                                            />
                                        </div>
                                        <div className="max-h-48 overflow-y-auto divide-y divide-stone-500/15">
                                            {filteredRooms.map((r) => (
                                                <button
                                                    key={r.kode_ruang}
                                                    type="button"
                                                    onClick={() => {
                                                        setLoading(true);
                                                        setSelectedCode(r.kode_ruang);
                                                        setPickerOpen(false);
                                                    }}
                                                    className={`w-full px-3 py-2 text-left text-xs cursor-pointer ${
                                                        r.kode_ruang === selectedCode
                                                            ? "bg-[#2b7bba] text-white font-bold"
                                                            : isNight
                                                              ? "hover:bg-white/5"
                                                              : "hover:bg-sky-50"
                                                    }`}
                                                >
                                                    {r.kode_ruang} | {r.nama_ruang}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Box 2: Penting..! Status Bed */}
                    <div
                        className={`rounded-lg border border-t-4 border-t-amber-500 ${
                            isNight ? "border-stone-700 bg-[#1b1f24]" : "border-stone-200 bg-white"
                        }`}
                    >
                        <div className="px-4 py-2.5 border-b border-stone-500/20 flex items-center justify-between text-sm font-medium">
                            <span>Penting..!</span>
                            <Minus className="w-4 h-4 opacity-50" />
                        </div>

                        <div className="p-4 space-y-4">
                            <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="w-4 h-4 rounded-xs bg-emerald-800 inline-block" />
                                    <span>Status Bed Kosong</span>
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="w-4 h-4 rounded-xs bg-red-900 inline-block" />
                                    <span>Status Bed Terisi</span>
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="w-4 h-4 rounded-xs bg-blue-950 inline-block" />
                                    <span>Status Bed Diboking</span>
                                </span>
                            </div>

                            {loading ? (
                                <div className="py-6 text-center text-xs opacity-70">
                                    Memuat informasi bed...
                                </div>
                            ) : beds.length === 0 ? (
                                <div className="py-6 text-center text-xs opacity-70">
                                    Belum ada data bed untuk bangsal ini.
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                                    {beds.map((bed) => {
                                        const bgClass =
                                            bed.status === "Terisi"
                                                ? "bg-red-900 hover:bg-red-800"
                                                : bed.status === "Diboking"
                                                  ? "bg-blue-950 hover:bg-blue-900"
                                                  : "bg-emerald-600 hover:bg-emerald-500";
                                        return (
                                            <div
                                                key={bed.id}
                                                className={`rounded p-4 text-white text-center space-y-1 shadow ${bgClass}`}
                                            >
                                                <div className="text-xs font-bold">
                                                    {bed.kode_bed}
                                                </div>
                                                <div className="text-xs">{bed.kelas}</div>
                                                <div className="text-xs font-semibold">
                                                    {bed.nama_bed}
                                                </div>
                                                {bed.status === "Terisi" && bed.nama_pasien && (
                                                    <div className="text-[10px] pt-1 border-t border-white/25 font-mono">
                                                        {bed.nomor_rm} • {bed.nama_pasien}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export function SortIcon() {
    return <ArrowUpDown className="w-3 h-3 opacity-60" />;
}
