"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
    PlusCircle,
    Search,
    Pencil,
    Trash2,
    ChevronLeft,
    ChevronRight,
    CheckCircle2,
    RefreshCw,
} from "lucide-react";
import PabrikModal, { Pabrik } from "./PabrikModal";

type MasterPabrikProps = {
    isNight: boolean;
};

export default function MasterPabrikSection({ isNight }: MasterPabrikProps) {
    const [pabrikList, setPabrikList] = useState<Pabrik[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPabrik, setEditingPabrik] = useState<Pabrik | null>(null);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [notif, setNotif] = useState<string | null>(null);

    const showNotif = (msg: string) => {
        setNotif(msg);
        setTimeout(() => setNotif(null), 3500);
    };

    const fetchPabrik = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/pabrik", { cache: "no-store" });
            if (!res.ok) throw new Error("Gagal mengambil data pabrik");
            const data: Pabrik[] = await res.json();
            setPabrikList(data);
        } catch (err) {
            console.error(err);
            showNotif("Gagal memuat data pabrik dari PostgreSQL.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPabrik();
    }, []);

    const handleSave = async (formData: Pabrik, isEdit: boolean) => {
        try {
            const res = await fetch("/api/pabrik", {
                method: isEdit ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            });

            const result = await res.json();
            if (!res.ok) {
                alert(result.error || "Terjadi kesalahan saat menyimpan pabrik");
                return;
            }

            await fetchPabrik();
            showNotif(
                isEdit
                    ? `Pabrik "${formData.nama_pabrik}" berhasil diperbarui.`
                    : `Pabrik baru "${formData.nama_pabrik}" berhasil disimpan.`
            );
            setIsModalOpen(false);
            setEditingPabrik(null);
            if (!isEdit) setPage(1);
        } catch (err) {
            console.error(err);
            alert("Gagal terhubung ke server API.");
        }
    };

    const handleDelete = async (kode: string, nama: string) => {
        if (!confirm(`Yakin ingin menghapus pabrik "${nama}" (${kode}) dari database?`)) return;
        try {
            const res = await fetch(`/api/pabrik?kode=${encodeURIComponent(kode)}`, {
                method: "DELETE",
            });
            if (!res.ok) throw new Error("Gagal menghapus");
            await fetchPabrik();
            showNotif(`Pabrik "${nama}" telah dihapus.`);
        } catch (err) {
            console.error(err);
            alert("Gagal menghapus data pabrik.");
        }
    };

    const filteredData = useMemo(() => {
        const q = search.toLowerCase();
        return pabrikList.filter(
            (p) =>
                (p.kode_pabrik || "").toLowerCase().includes(q) ||
                (p.nama_pabrik || "").toLowerCase().includes(q) ||
                (p.kota || "").toLowerCase().includes(q) ||
                (p.alamat || "").toLowerCase().includes(q) ||
                (p.keterangan || "").toLowerCase().includes(q)
        );
    }, [pabrikList, search]);

    const totalPages = Math.max(1, Math.ceil(filteredData.length / perPage));
    const startIndex = (page - 1) * perPage;
    const paginatedData = filteredData.slice(startIndex, startIndex + perPage);

    const nextKode = useMemo(() => {
        const maxNum = pabrikList.reduce((max, p) => {
            const num = parseInt((p.kode_pabrik || "").replace(/\D/g, ""), 10);
            return !isNaN(num) && num > max ? num : max;
        }, 0);
        return `PBR${String(maxNum + 1).padStart(3, "0")}`;
    }, [pabrikList]);

    return (
        <div className="space-y-5">
            {notif && (
                <div className="skeuo-screen px-4 py-3 rounded-xl border border-emerald-500/50 flex items-center gap-2.5 text-xs font-mono text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{notif}</span>
                </div>
            )}

            <div
                className={`p-5 rounded-xl space-y-4 ${isNight ? "skeuo-metal-dark" : "skeuo-metal-light"
                    }`}
            >
                {/* Header & Tombol Tambah */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-500/30 pb-4">
                    <div>
                        <h3 className="font-bold text-sm uppercase tracking-wider">
                            Pengaturan Data Pabrik Farmasi ({filteredData.length})
                        </h3>
                        <p className="text-[11px] opacity-70">
                            Live Data PostgreSQL • Tabel <code>public.pabrik</code>
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={fetchPabrik}
                            title="Muat Ulang Data"
                            className="p-2.5 rounded-xl skeuo-btn-dark text-[#5bc0eb] hover:text-white cursor-pointer"
                        >
                            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setEditingPabrik(null);
                                setIsModalOpen(true);
                            }}
                            className="px-4 py-2.5 rounded-xl skeuo-btn-dark text-stone-100 font-bold text-xs uppercase tracking-wider flex items-center gap-2 hover:text-[#5bc0eb] cursor-pointer shadow-lg"
                        >
                            <span className="w-2 h-2 rounded-full bg-[#5bc0eb] shadow-[0_0_8px_#5bc0eb]" />
                            <PlusCircle className="w-4 h-4 text-[#5bc0eb]" />
                            <span>+ Tambah Pabrik</span>
                        </button>
                    </div>
                </div>

                {/* Toolbar Show Entries & Search */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold opacity-80">Show</span>
                        <div className="skeuo-screen rounded-lg px-2.5 py-1.5">
                            <select
                                value={perPage}
                                onChange={(e) => {
                                    setPerPage(Number(e.target.value));
                                    setPage(1);
                                }}
                                className="bg-[#1b2025] text-xs font-mono text-[#5bc0eb] font-bold focus:outline-none cursor-pointer"
                            >
                                <option value={10}>10</option>
                                <option value={25}>25</option>
                                <option value={50}>50</option>
                                <option value={100}>100</option>
                            </select>
                        </div>
                        <span className="font-semibold opacity-80">entries</span>
                    </div>

                    <div className="skeuo-screen rounded-lg px-3 py-1.5 flex items-center gap-2 w-full sm:w-72">
                        <Search className="w-3.5 h-3.5 text-[#5bc0eb] shrink-0" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Cari kode, nama pabrik, kota..."
                            className="bg-transparent text-xs text-stone-100 placeholder-stone-500 focus:outline-none w-full"
                        />
                    </div>
                </div>

                {/* DataTable */}
                <div className="skeuo-screen rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs font-mono text-stone-300">
                            <thead className="bg-black/50 text-stone-400 uppercase border-b border-stone-800">
                                <tr>
                                    <th className="py-3 px-3">Kode Pabrik</th>
                                    <th className="py-3 px-3">Nama Pabrik</th>
                                    <th className="py-3 px-3">Kota</th>
                                    <th className="py-3 px-3">Alamat &amp; Telp</th>
                                    <th className="py-3 px-3">Keterangan</th>
                                    <th className="py-3 px-3 text-center w-28">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-800/80">
                                {loading ? (
                                    <tr>
                                        <td colSpan={6} className="py-8 text-center text-[#5bc0eb]">
                                            Memuat data pabrik dari PostgreSQL...
                                        </td>
                                    </tr>
                                ) : paginatedData.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-8 text-center text-stone-500">
                                            Belum ada data pabrik di database.
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedData.map((pab) => (
                                        <tr key={pab.kode_pabrik} className="hover:bg-white/5 transition-colors">
                                            <td className="py-3 px-3 text-[#5bc0eb] font-bold whitespace-nowrap">
                                                {pab.kode_pabrik}
                                            </td>
                                            <td className="py-3 px-3 font-sans font-bold text-stone-100 whitespace-nowrap">
                                                {pab.nama_pabrik}
                                            </td>
                                            <td className="py-3 px-3 font-sans whitespace-nowrap">{pab.kota || "-"}</td>
                                            <td className="py-3 px-3 font-sans">
                                                <div className="text-stone-200">{pab.alamat || "-"}</div>
                                                <div className="text-[10px] font-mono text-stone-400">
                                                    Telp: {pab.no_telp || "-"}
                                                </div>
                                            </td>
                                            <td className="py-3 px-3 font-sans text-stone-300 max-w-xs truncate">
                                                {pab.keterangan || "-"}
                                            </td>
                                            <td className="py-3 px-3">
                                                <div className="flex items-center justify-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setEditingPabrik(pab);
                                                            setIsModalOpen(true);
                                                        }}
                                                        title="Edit Pabrik"
                                                        className="p-1.5 rounded skeuo-btn-dark text-[#5bc0eb] hover:text-white cursor-pointer"
                                                    >
                                                        <Pencil className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(pab.kode_pabrik, pab.nama_pabrik)}
                                                        title="Hapus Pabrik"
                                                        className="p-1.5 rounded skeuo-btn-dark text-red-400 hover:text-red-300 cursor-pointer"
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

                    <div className="bg-black/40 px-4 py-2.5 border-t border-stone-800 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-400">
                        <span>
                            Menampilkan{" "}
                            <strong className="text-stone-200">
                                {filteredData.length === 0 ? 0 : startIndex + 1}
                            </strong>{" "}
                            -{" "}
                            <strong className="text-stone-200">
                                {Math.min(startIndex + perPage, filteredData.length)}
                            </strong>{" "}
                            dari <strong className="text-stone-200">{filteredData.length}</strong> entries (Hal{" "}
                            {page}/{totalPages})
                        </span>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                disabled={page === 1}
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                className="px-2.5 py-1 rounded skeuo-btn-dark disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                            >
                                <ChevronLeft className="w-3.5 h-3.5" />
                                <span>Prev</span>
                            </button>
                            <button
                                type="button"
                                disabled={page === totalPages}
                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                className="px-2.5 py-1 rounded skeuo-btn-dark disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                            >
                                <span>Next</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <PabrikModal
                isOpen={isModalOpen}
                isNight={isNight}
                editingData={editingPabrik}
                nextKode={nextKode}
                onClose={() => setIsModalOpen(false)}
                onSave={handleSave}
            />
        </div>
    );
}