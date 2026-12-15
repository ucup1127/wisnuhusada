"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
    UserPlus,
    Search,
    Filter,
    Pencil,
    Trash2,
    ChevronLeft,
    ChevronRight,
    CheckCircle2,
    RefreshCw,
    ShieldCheck,
} from "lucide-react";
import UserModal, { UserAccount } from "./UserModal";

type MasterUserProps = {
    isNight: boolean;
};

export default function MasterUserSection({ isNight }: MasterUserProps) {
    const [userList, setUserList] = useState<UserAccount[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("SEMUA");
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [notif, setNotif] = useState<string | null>(null);

    const showNotif = (msg: string) => {
        setNotif(msg);
        setTimeout(() => setNotif(null), 3500);
    };

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/users", { cache: "no-store" });
            if (!res.ok) throw new Error("Gagal mengambil data user");
            const data: UserAccount[] = await res.json();
            setUserList(data);
        } catch (err) {
            console.error(err);
            showNotif("Gagal memuat data user dari PostgreSQL.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleSave = async (formData: UserAccount, isEdit: boolean) => {
        try {
            const res = await fetch("/api/users", {
                method: isEdit ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            });

            const result = await res.json();
            if (!res.ok) {
                alert(result.error || "Terjadi kesalahan saat menyimpan akun user");
                return;
            }

            await fetchUsers();
            showNotif(
                isEdit
                    ? `Akun user "${formData.username}" berhasil diperbarui.`
                    : `Akun user "${formData.username}" berhasil dibuat.`
            );
            setIsModalOpen(false);
            setEditingUser(null);
            if (!isEdit) setPage(1);
        } catch (err) {
            console.error(err);
            alert("Gagal terhubung ke server API.");
        }
    };

    const handleDelete = async (id: number, username: string) => {
        if (!confirm(`Yakin ingin menghapus akun login "${username}"? (Data pegawai tetap aman)`)) return;
        try {
            const res = await fetch(`/api/users?id=${id}`, { method: "DELETE" });
            if (!res.ok) throw new Error("Gagal menghapus");
            await fetchUsers();
            showNotif(`Akun login "${username}" telah dihapus.`);
        } catch (err) {
            console.error(err);
            alert("Gagal menghapus akun user.");
        }
    };

    const formatNamaGelar = (u: UserAccount) => {
        const depan = u.gelar_depan ? `${u.gelar_depan} ` : "";
        const belakang = u.gelar_belakang ? `, ${u.gelar_belakang}` : "";
        return `${depan}${u.nama_lengkap || "-"}${belakang}`;
    };

    const filteredData = useMemo(() => {
        const q = search.toLowerCase();
        return userList.filter((u) => {
            const matchStatus =
                statusFilter === "SEMUA" ||
                (statusFilter === "AKTIF" && u.is_active) ||
                (statusFilter === "NONAKTIF" && !u.is_active);
            return (
                matchStatus &&
                ((u.username || "").toLowerCase().includes(q) ||
                    (u.nama_lengkap || "").toLowerCase().includes(q) ||
                    (u.nip || "").toLowerCase().includes(q) ||
                    (u.ruang_kerja || "").toLowerCase().includes(q))
            );
        });
    }, [userList, search, statusFilter]);

    const totalPages = Math.max(1, Math.ceil(filteredData.length / perPage));
    const startIndex = (page - 1) * perPage;
    const paginatedData = filteredData.slice(startIndex, startIndex + perPage);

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
                            Manajemen Akun User Login SIMRS ({filteredData.length})
                        </h3>
                        <p className="text-[11px] opacity-70">
                            Live Data PostgreSQL • Tabel <code>public.users</code> JOIN <code>pegawai.ruang_kerja</code>
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={fetchUsers}
                            title="Muat Ulang Data"
                            className="p-2.5 rounded-xl skeuo-btn-dark text-[#5bc0eb] hover:text-white cursor-pointer"
                        >
                            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setEditingUser(null);
                                setIsModalOpen(true);
                            }}
                            className="px-4 py-2.5 rounded-xl skeuo-btn-dark text-stone-100 font-bold text-xs uppercase tracking-wider flex items-center gap-2 hover:text-[#5bc0eb] cursor-pointer shadow-lg"
                        >
                            <span className="w-2 h-2 rounded-full bg-[#5bc0eb] shadow-[0_0_8px_#5bc0eb]" />
                            <UserPlus className="w-4 h-4 text-[#5bc0eb]" />
                            <span>+ Tambah User</span>
                        </button>
                    </div>
                </div>

                {/* Toolbar Show Entries, Search & Filter */}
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

                    <div className="flex flex-wrap items-center gap-2.5">
                        <div className="skeuo-screen rounded-lg px-3 py-1.5 flex items-center gap-2 w-full sm:w-72">
                            <Search className="w-3.5 h-3.5 text-[#5bc0eb] shrink-0" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                }}
                                placeholder="Cari username, NIP, nama, ruang kerja..."
                                className="bg-transparent text-xs text-stone-100 placeholder-stone-500 focus:outline-none w-full"
                            />
                        </div>

                        <div className="skeuo-screen rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
                            <Filter className="w-3.5 h-3.5 text-[#5bc0eb]" />
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    setPage(1);
                                }}
                                className="bg-[#1b2025] text-xs text-stone-100 focus:outline-none cursor-pointer"
                            >
                                <option value="SEMUA">Semua Status</option>
                                <option value="AKTIF">Akun Aktif</option>
                                <option value="NONAKTIF">Non-Aktif</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* DataTable */}
                <div className="skeuo-screen rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs font-mono text-stone-300">
                            <thead className="bg-black/50 text-stone-400 uppercase border-b border-stone-800">
                                <tr>
                                    <th className="py-3 px-3">Username</th>
                                    <th className="py-3 px-3">Nama Pegawai &amp; NIP</th>
                                    <th className="py-3 px-3">Role / Ruang Kerja</th>
                                    <th className="py-3 px-3">Level Akses</th>
                                    <th className="py-3 px-3">Status Akun</th>
                                    <th className="py-3 px-3">Last Login</th>
                                    <th className="py-3 px-3 text-center">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-stone-800/80">
                                {loading ? (
                                    <tr>
                                        <td colSpan={7} className="py-8 text-center text-[#5bc0eb]">
                                            Memuat data user dari PostgreSQL...
                                        </td>
                                    </tr>
                                ) : paginatedData.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-8 text-center text-stone-500">
                                            Belum ada akun user login di database.
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedData.map((usr) => (
                                        <tr key={usr.id} className="hover:bg-white/5 transition-colors">
                                            <td className="py-3 px-3 text-[#5bc0eb] font-bold whitespace-nowrap">
                                                @{usr.username}
                                            </td>
                                            <td className="py-3 px-3 font-sans">
                                                <div className="font-bold text-stone-100">{formatNamaGelar(usr)}</div>
                                                <div className="text-[10px] font-mono text-stone-400">
                                                    NIP: {usr.nip || "-"} • {usr.kategori_pegawai || "Pegawai"}
                                                </div>
                                            </td>
                                            <td className="py-3 px-3">
                                                <span className="px-2.5 py-1 rounded bg-sky-500/15 text-sky-300 border border-sky-500/40 font-bold">
                                                    {usr.ruang_kerja || "Umum"}
                                                </span>
                                            </td>
                                            <td className="py-3 px-3">
                                                {usr.is_superadmin ? (
                                                    <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold inline-flex items-center gap-1">
                                                        <ShieldCheck className="w-3 h-3" /> SUPERADMIN
                                                    </span>
                                                ) : (
                                                    <span className="px-2 py-0.5 rounded bg-stone-800 text-stone-300 border border-stone-700 text-[10px]">
                                                        UNIT ({usr.ruang_kerja || "Umum"})
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3 px-3">
                                                <span
                                                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${usr.is_active
                                                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                                            : "bg-red-500/20 text-red-300 border border-red-500/40"
                                                        }`}
                                                >
                                                    {usr.is_active ? "Aktif" : "Non-Aktif"}
                                                </span>
                                            </td>
                                            <td className="py-3 px-3 text-stone-400 whitespace-nowrap">
                                                {usr.last_login || "Belum pernah"}
                                            </td>
                                            <td className="py-3 px-3">
                                                <div className="flex items-center justify-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setEditingUser(usr);
                                                            setIsModalOpen(true);
                                                        }}
                                                        title="Edit User"
                                                        className="p-1.5 rounded skeuo-btn-dark text-[#5bc0eb] hover:text-white cursor-pointer"
                                                    >
                                                        <Pencil className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => usr.id && handleDelete(usr.id, usr.username)}
                                                        title="Hapus Akun User"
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

            <UserModal
                isOpen={isModalOpen}
                isNight={isNight}
                editingData={editingUser}
                onClose={() => setIsModalOpen(false)}
                onSave={handleSave}
            />
        </div>
    );
}