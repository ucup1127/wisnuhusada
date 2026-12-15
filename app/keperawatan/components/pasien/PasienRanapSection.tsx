"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Table2, BedDouble, Eye, ArrowUpDown, X, UserCheck } from "lucide-react";
import type {
    PasienRanapBedSummary,
    PasienRanapItem,
    PasienRanapRoomOption,
} from "@/app/api/keperawatan/pasien-ranap/route";
import SearchableSelect from "../shared/SearchableSelect";

type PasienRanapSectionProps = {
    isNight: boolean;
    userName: string;
};

type SortField =
    | "id"
    | "no_admisi"
    | "nomor_rm"
    | "nama_pasien"
    | "jenis_kelamin"
    | "bed_terakhir"
    | "tgl_masuk"
    | "dpjp"
    | "payor"
    | "status_ranap";

export default function PasienRanapSection({
    isNight,
    userName,
}: PasienRanapSectionProps) {
    const [rooms, setRooms] = useState<PasienRanapRoomOption[]>([]);
    const [selectedRoom, setSelectedRoom] = useState("");
    const [statusFilter, setStatusFilter] = useState<"Dirawat" | "Semua">("Dirawat");
    const [patients, setPatients] = useState<PasienRanapItem[]>([]);
    const [beds, setBeds] = useState<PasienRanapBedSummary[]>([]);
    const [loading, setLoading] = useState(false);

    // DataTable state
    const [perPage, setPerPage] = useState(10);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [sortField, setSortField] = useState<SortField>("tgl_masuk");
    const [sortAsc, setSortAsc] = useState(false);

    // Detail Modal
    const [detailPatient, setDetailPatient] = useState<PasienRanapItem | null>(null);

    useEffect(() => {
        let active = true;
        const params = new URLSearchParams();
        if (selectedRoom) {
            params.set("kode_ruang", selectedRoom);
            params.set("status", statusFilter);
        }

        fetch(`/api/keperawatan/pasien-ranap?${params.toString()}`, {
            cache: "no-store",
        })
            .then((res) => (res.ok ? res.json() : null))
            .then(
                (
                    data: {
                        rooms?: PasienRanapRoomOption[];
                        patients?: PasienRanapItem[];
                        beds?: PasienRanapBedSummary[];
                    } | null
                ) => {
                    if (!active || !data) return;
                    if (Array.isArray(data.rooms)) setRooms(data.rooms);
                    if (Array.isArray(data.patients)) setPatients(data.patients);
                    if (Array.isArray(data.beds)) setBeds(data.beds);
                }
            )
            .catch((err) => {
                console.error("Gagal memuat pasien ranap:", err);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [selectedRoom, statusFilter]);

    const roomSelectOptions = useMemo(
        () =>
            rooms.map((r) => ({
                value: r.kode_ruang,
                label: `[${r.kode_ruang}] ${r.nama_ruang}`,
            })),
        [rooms]
    );

    const activeRoomObj = rooms.find((r) => r.kode_ruang === selectedRoom);

    const filteredRows = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const rows = patients.filter((p) => {
            if (!q) return true;
            return (
                p.no_admisi.toLowerCase().includes(q) ||
                p.nomor_rm.toLowerCase().includes(q) ||
                p.nama_pasien.toLowerCase().includes(q) ||
                p.dpjp.toLowerCase().includes(q) ||
                p.payor.toLowerCase().includes(q) ||
                p.bed_terakhir.toLowerCase().includes(q) ||
                p.status_ranap.toLowerCase().includes(q)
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
    }, [patients, searchQuery, sortField, sortAsc]);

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

    const showingFrom = totalFiltered === 0 ? 0 : startIdx + 1;
    const showingTo = Math.min(startIdx + perPage, totalFiltered);

    return (
        <div className="space-y-5">
            {/* CARD 1: SELAMAT DATANG & PILIH RUANG LAYANAN */}
            <div className={`rounded-xl border-t-4 border-t-emerald-600 ${panelClass}`}>
                <div
                    className={`px-5 py-3.5 rounded-t-lg border-b flex items-center gap-2 font-bold text-sm ${
                        isNight
                            ? "bg-black/40 border-stone-800 text-stone-100"
                            : "bg-stone-300/80 border-stone-400 text-stone-800"
                    }`}
                >
                    <Table2 className="w-4 h-4 text-[#5bc0eb]" />
                    <span>Selamat datang, {userName}</span>
                </div>

                <div className="p-5">
                    <div className="grid grid-cols-12 gap-3 items-center max-w-2xl">
                        <label className="col-span-3 text-xs font-bold">Ruang layanan</label>
                        <div className="col-span-9">
                            <SearchableSelect
                                value={selectedRoom}
                                placeholder="-- Pilih Ruang Rawat Inap --"
                                options={roomSelectOptions}
                                isNight={isNight}
                                onChange={(val) => {
                                    if (val) setLoading(true);
                                    else setPatients([]);
                                    setCurrentPage(1);
                                    setSelectedRoom(val);
                                }}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* CARD 2: DAFTAR PASIEN & STATUS BED RUANGAN TERPILIH */}
            {selectedRoom && (
                <div className={`rounded-xl border-t-4 border-t-sky-500 ${panelClass}`}>
                    <div
                        className={`px-5 py-3.5 rounded-t-lg border-b flex flex-wrap items-center justify-between gap-3 ${
                            isNight
                                ? "bg-black/40 border-stone-800 text-stone-100"
                                : "bg-stone-300/80 border-stone-400 text-stone-800"
                        }`}
                    >
                        <div className="flex items-center gap-2 font-bold text-sm">
                            <BedDouble className="w-4 h-4 text-[#5bc0eb]" />
                            <span>
                                [{selectedRoom}] {activeRoomObj?.nama_ruang || selectedRoom}
                            </span>
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                            <button
                                type="button"
                                onClick={() => {
                                    setLoading(true);
                                    setCurrentPage(1);
                                    setStatusFilter("Dirawat");
                                }}
                                className={`px-3 py-1 rounded font-semibold cursor-pointer transition-colors ${
                                    statusFilter === "Dirawat"
                                        ? "bg-[#2b7bba] text-white"
                                        : isNight
                                          ? "bg-stone-800 text-stone-300 hover:bg-stone-700"
                                          : "bg-stone-200 text-stone-700 hover:bg-stone-300"
                                }`}
                            >
                                Aktif Dirawat
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setLoading(true);
                                    setCurrentPage(1);
                                    setStatusFilter("Semua");
                                }}
                                className={`px-3 py-1 rounded font-semibold cursor-pointer transition-colors ${
                                    statusFilter === "Semua"
                                        ? "bg-[#2b7bba] text-white"
                                        : isNight
                                          ? "bg-stone-800 text-stone-300 hover:bg-stone-700"
                                          : "bg-stone-200 text-stone-700 hover:bg-stone-300"
                                }`}
                            >
                                Semua Status
                            </button>
                        </div>
                    </div>

                    <div className="p-5 space-y-4">
                        {/* Status Bed di Ruangan */}
                        {beds.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                                {beds.map((bed) => (
                                    <div
                                        key={bed.id}
                                        className={`px-3 py-1.5 rounded-lg border text-xs flex items-center gap-2 ${
                                            bed.status === "Terisi"
                                                ? isNight
                                                    ? "border-amber-500/40 bg-amber-950/30 text-amber-200"
                                                    : "border-amber-300 bg-amber-50 text-amber-900"
                                                : isNight
                                                  ? "border-emerald-500/30 bg-emerald-950/20 text-emerald-300"
                                                  : "border-emerald-300 bg-emerald-50 text-emerald-800"
                                        }`}
                                    >
                                        <span className="font-bold">{bed.nama_bed}</span>
                                        <span className="opacity-75">({bed.kelas})</span>
                                        <span
                                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                                bed.status === "Terisi"
                                                    ? "bg-amber-500 text-white"
                                                    : "bg-emerald-600 text-white"
                                            }`}
                                        >
                                            {bed.status}
                                        </span>
                                        {bed.nama_pasien && (
                                            <span className="font-mono text-[11px]">
                                                {bed.nomor_rm} - {bed.nama_pasien}
                                            </span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Controls */}
                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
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
                                <label htmlFor="pasien-ranap-search">Search:</label>
                                <input
                                    id="pasien-ranap-search"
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
                                        {(
                                            [
                                                { key: "id", label: "No" },
                                                { key: "no_admisi", label: "No. Admisi" },
                                                { key: "nomor_rm", label: "No. RM" },
                                                { key: "nama_pasien", label: "Nama Pasien" },
                                                { key: "jenis_kelamin", label: "L/P" },
                                                { key: "bed_terakhir", label: "Bangsal / Bed" },
                                                { key: "tgl_masuk", label: "Tgl Masuk" },
                                                { key: "dpjp", label: "DPJP" },
                                                { key: "payor", label: "Payor" },
                                                { key: "status_ranap", label: "Status" },
                                            ] as const
                                        ).map((col) => (
                                            <th
                                                key={col.key}
                                                className="py-2.5 px-3 whitespace-nowrap"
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
                                        <th className="py-2.5 px-3 whitespace-nowrap text-center">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-500/15">
                                    {loading ? (
                                        <tr>
                                            <td colSpan={11} className="py-6 text-center opacity-70">
                                                Memuat daftar pasien rawat inap...
                                            </td>
                                        </tr>
                                    ) : paginatedRows.length === 0 ? (
                                        <tr>
                                            <td colSpan={11} className="py-6 text-center opacity-70">
                                                Belum ada pasien rawat inap pada filter ini
                                            </td>
                                        </tr>
                                    ) : (
                                        paginatedRows.map((row, idx) => {
                                            const lp = row.jenis_kelamin
                                                .toUpperCase()
                                                .startsWith("P")
                                                ? "P"
                                                : "L";
                                            return (
                                                <tr key={row.id}>
                                                    <td className="py-2.5 px-3 font-mono">
                                                        {startIdx + idx + 1}
                                                    </td>
                                                    <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                                        {row.no_admisi}
                                                    </td>
                                                    <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                                        {row.nomor_rm}
                                                    </td>
                                                    <td className="py-2.5 px-3 font-medium whitespace-nowrap">
                                                        {row.nama_pasien}
                                                    </td>
                                                    <td className="py-2.5 px-3 font-mono text-center">
                                                        {lp}
                                                    </td>
                                                    <td className="py-2.5 px-3 whitespace-nowrap">
                                                        {row.bed_terakhir} ({row.jenis_bed})
                                                    </td>
                                                    <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                                        {row.tgl_masuk}
                                                    </td>
                                                    <td className="py-2.5 px-3 whitespace-nowrap">
                                                        {row.dpjp}
                                                    </td>
                                                    <td className="py-2.5 px-3 whitespace-nowrap">
                                                        {row.payor}
                                                    </td>
                                                    <td className="py-2.5 px-3 whitespace-nowrap">
                                                        <span
                                                            className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                                                row.status_ranap === "Dirawat"
                                                                    ? "bg-emerald-600/20 text-emerald-500 border border-emerald-500/30"
                                                                    : "bg-stone-500/20 text-stone-400 border border-stone-500/30"
                                                            }`}
                                                        >
                                                            {row.status_ranap}
                                                        </span>
                                                    </td>
                                                    <td className="py-2.5 px-3 text-center">
                                                        <button
                                                            type="button"
                                                            onClick={() => setDetailPatient(row)}
                                                            className="px-2.5 py-1 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shadow"
                                                        >
                                                            <Eye className="w-3 h-3" />
                                                            <span>Detail</span>
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })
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
                                    onClick={() =>
                                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                                    }
                                    disabled={safePage >= totalPages || totalFiltered === 0}
                                    className="px-3 py-1 border-l border-stone-400/60 disabled:opacity-50 cursor-pointer"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* DETAIL MODAL PASIEN RANAP */}
            {detailPatient && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                    <div
                        className={`w-full max-w-2xl rounded-xl overflow-hidden shadow-2xl border ${
                            isNight
                                ? "bg-[#1a1f24] text-stone-200 border-stone-700"
                                : "bg-white text-stone-800 border-stone-300"
                        }`}
                    >
                        <div className="bg-[#2b7bba] text-white px-5 py-3 flex items-center justify-between">
                            <div className="flex items-center gap-2 font-bold text-sm">
                                <UserCheck className="w-4 h-4" />
                                <span>Detail Pasien Rawat Inap</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDetailPatient(null)}
                                className="p-1 rounded hover:bg-white/20 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="p-5 max-h-[75vh] overflow-y-auto">
                            <table className="w-full text-xs border-collapse">
                                <tbody>
                                    {[
                                        { label: "No. Admisi", value: detailPatient.no_admisi },
                                        { label: "Nomor RM", value: detailPatient.nomor_rm },
                                        {
                                            label: "No. Identitas (NIK)",
                                            value: detailPatient.no_identitas,
                                        },
                                        { label: "Nama Lengkap", value: detailPatient.nama_pasien },
                                        {
                                            label: "Jenis Kelamin / Umur",
                                            value: `${detailPatient.jenis_kelamin} (${detailPatient.umur_tahun} Tahun)`,
                                        },
                                        { label: "Tgl Lahir", value: detailPatient.tgl_lahir },
                                        {
                                            label: "Ruang / Bangsal",
                                            value: `[${detailPatient.kode_ruang}] ${detailPatient.nama_ruang}`,
                                        },
                                        {
                                            label: "Bed / Kelas",
                                            value: `${detailPatient.bed_terakhir} (${detailPatient.jenis_bed})`,
                                        },
                                        { label: "Tgl Masuk", value: detailPatient.tgl_masuk },
                                        { label: "Tgl Keluar", value: detailPatient.tgl_keluar },
                                        { label: "DPJP", value: detailPatient.dpjp },
                                        { label: "Payor", value: detailPatient.payor },
                                        { label: "Nomor Kartu", value: detailPatient.noka_payor },
                                        { label: "Atas Nama Payor", value: detailPatient.an_payor },
                                        { label: "No. SEP", value: detailPatient.no_sep },
                                        { label: "Kiriman / DPH", value: `${detailPatient.kiriman} / ${detailPatient.dph}` },
                                        {
                                            label: "Status Ranap / Billing",
                                            value: `${detailPatient.status_ranap} / ${detailPatient.status_billing}`,
                                        },
                                        {
                                            label: "Diagnosa Primary",
                                            value: detailPatient.diagnosa_primary,
                                        },
                                        {
                                            label: "Diagnosa Sekunder",
                                            value: detailPatient.diagnosa_sekunder,
                                        },
                                        { label: "Alamat", value: detailPatient.alamat },
                                    ].map((item) => (
                                        <tr
                                            key={item.label}
                                            className={`border-b last:border-b-0 ${
                                                isNight
                                                    ? "border-stone-800 odd:bg-white/[0.02]"
                                                    : "border-stone-200 odd:bg-stone-50"
                                            }`}
                                        >
                                            <td className="w-44 px-3 py-2 font-bold align-top">
                                                {item.label}
                                            </td>
                                            <td className="px-3 py-2 font-mono align-top break-words">
                                                {item.value}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div
                            className={`px-5 py-3 border-t flex justify-end ${
                                isNight ? "border-stone-800" : "border-stone-200"
                            }`}
                        >
                            <button
                                type="button"
                                onClick={() => setDetailPatient(null)}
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
