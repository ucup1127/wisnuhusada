"use client";

import React, { useState, useEffect } from "react";
import { KeyRound, Save, X, ShieldCheck, Building2, Eye, EyeOff } from "lucide-react";

export type UserAccount = {
    id?: number;
    pegawai_id: number;
    username: string;
    password?: string;
    is_superadmin: boolean;
    is_active: boolean;
    last_login?: string | null;
    created_at?: string;
    nip?: string | null;
    gelar_depan?: string | null;
    nama_lengkap?: string;
    gelar_belakang?: string | null;
    ruang_kerja?: string | null;
    kategori_pegawai?: string | null;
};

type PegawaiOption = {
    id: number;
    nip: string | null;
    gelar_depan: string | null;
    nama_lengkap: string;
    gelar_belakang: string | null;
    ruang_kerja: string | null;
    kategori_pegawai: string | null;
};

type UserModalProps = {
    isOpen: boolean;
    isNight: boolean;
    editingData: UserAccount | null;
    onClose: () => void;
    onSave: (data: UserAccount, isEdit: boolean) => void;
};

export default function UserModal({
    isOpen,
    isNight,
    editingData,
    onClose,
    onSave,
}: UserModalProps) {
    const [pegawaiOptions, setPegawaiOptions] = useState<PegawaiOption[]>([]);
    const [pegawaiId, setPegawaiId] = useState<number>(0);
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isSuperadmin, setIsSuperadmin] = useState(false);
    const [isActive, setIsActive] = useState(true);

    useEffect(() => {
        if (!isOpen) return;
        const includeParam = editingData?.pegawai_id ? `&include_id=${editingData.pegawai_id}` : "";
        fetch(`/api/users?mode=available-pegawai${includeParam}`)
            .then((res) => (res.ok ? res.json() : []))
            .then((data) => {
                if (Array.isArray(data)) setPegawaiOptions(data);
            })
            .catch(() => { });
    }, [isOpen, editingData]);

    useEffect(() => {
        setShowPassword(false);
        setPassword("");
        if (editingData) {
            setPegawaiId(editingData.pegawai_id);
            setUsername(editingData.username);
            setIsSuperadmin(Boolean(editingData.is_superadmin));
            setIsActive(Boolean(editingData.is_active));
        } else {
            setPegawaiId(0);
            setUsername("");
            setIsSuperadmin(false);
            setIsActive(true);
        }
    }, [editingData, isOpen]);

    if (!isOpen) return null;

    const selectedPegawai = pegawaiOptions.find((p) => p.id === pegawaiId);
    const activeUnitRole =
        selectedPegawai?.ruang_kerja || editingData?.ruang_kerja || "Belum diatur di Pegawai";

    const handleSelectPegawai = (idStr: string) => {
        const idNum = Number(idStr);
        setPegawaiId(idNum);
        const found = pegawaiOptions.find((p) => p.id === idNum);
        if (found && !editingData) {
            // Saran username otomatis dari nama depan atau NIP
            const firstWord = found.nama_lengkap
                .trim()
                .split(/\s+/)[0]
                .toLowerCase()
                .replace(/[^a-z0-9]/g, "");
            setUsername(firstWord || (found.nip || "").toLowerCase());
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!pegawaiId) {
            alert("Silakan pilih Pegawai terlebih dahulu!");
            return;
        }
        if (!username.trim()) {
            alert("Username wajib diisi!");
            return;
        }
        if (!editingData && !password.trim()) {
            alert("Password wajib diisi untuk user baru!");
            return;
        }
        onSave(
            {
                id: editingData?.id,
                pegawai_id: pegawaiId,
                username: username.trim().toLowerCase(),
                password: password.trim(),
                is_superadmin: isSuperadmin,
                is_active: isActive,
            },
            Boolean(editingData)
        );
    };

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-xl rounded-2xl p-1 shadow-[0_25px_60px_rgba(0,0,0,0.75)] relative my-auto ${isNight ? "skeuo-metal-dark text-stone-200" : "skeuo-metal-light text-stone-800"
                    }`}
            >
                {/* Header Modal */}
                <div className="skeuo-leather rounded-t-xl px-6 py-4 flex items-center justify-between border-b-2 border-black relative">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full skeuo-btn-dark flex items-center justify-center border border-[#5bc0eb]/50">
                            <KeyRound className="w-5 h-5 text-[#5bc0eb]" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-stone-100 tracking-wide">
                                {editingData ? `Edit Akun User (${editingData.username})` : "Buat Akun User Login"}
                            </h3>
                            <p className="text-[11px] font-mono text-[#5bc0eb]">
                                RELASI: public.users → pegawai.ruang_kerja
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup Modal"
                        className="w-8 h-8 rounded-lg skeuo-btn-dark flex items-center justify-center text-stone-300 hover:text-red-400 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Form Modal */}
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* Pilih Pegawai */}
                    <div className="space-y-1">
                        <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                            Pilih Pegawai (`pegawai_id`) *
                        </label>
                        <div className="skeuo-screen rounded-lg px-3 py-2.5">
                            <select
                                value={pegawaiId}
                                onChange={(e) => handleSelectPegawai(e.target.value)}
                                className="bg-[#1b2025] text-xs text-stone-100 focus:outline-none w-full cursor-pointer"
                                required
                            >
                                <option value={0}>-- Pilih Pegawai dari Master Karyawan --</option>
                                {pegawaiOptions.map((p) => {
                                    const namaGelar = `${p.gelar_depan ? p.gelar_depan + " " : ""}${p.nama_lengkap}${p.gelar_belakang ? ", " + p.gelar_belakang : ""
                                        }`;
                                    return (
                                        <option key={p.id} value={p.id}>
                                            {p.nip ? `[${p.nip}] ` : ""}
                                            {namaGelar} — Unit: {p.ruang_kerja || "Umum"}
                                        </option>
                                    );
                                })}
                            </select>
                        </div>
                    </div>

                    {/* Info Role Otomatis dari pegawai.ruang_kerja */}
                    <div className="p-3.5 rounded-xl bg-[#5bc0eb]/10 border border-[#5bc0eb]/40 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                            <Building2 className="w-5 h-5 text-[#5bc0eb] shrink-0" />
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                                    Role Unit Otomatis (Dari `pegawai.ruang_kerja`)
                                </p>
                                <p className="text-sm font-mono font-bold text-[#5bc0eb]">
                                    {activeUnitRole}
                                </p>
                            </div>
                        </div>
                        <span className="px-2.5 py-1 rounded bg-black/40 border border-stone-700 text-[10px] font-mono text-stone-300">
                            AUTO-SYNC
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* username */}
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                                Username Login *
                            </label>
                            <div className="skeuo-screen rounded-lg px-3 py-2">
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="contoh: tito / admin_ugd"
                                    className="bg-transparent text-xs font-mono text-[#5bc0eb] font-bold focus:outline-none w-full"
                                    required
                                />
                            </div>
                        </div>

                        {/* password */}
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                                {editingData ? "Password Baru (Kosongkan jika tetap)" : "Password Login *"}
                            </label>
                            <div className="skeuo-screen rounded-lg px-3 py-2 flex items-center gap-2">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder={editingData ? "•••••••• (opsional)" : "Minimal 4 karakter"}
                                    className="bg-transparent text-xs font-mono text-stone-100 focus:outline-none w-full"
                                    required={!editingData}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    className="text-stone-400 hover:text-[#5bc0eb] cursor-pointer"
                                >
                                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Opsi Superadmin & Status Aktif */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <label className="skeuo-screen rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 cursor-pointer border border-stone-800 hover:border-[#5bc0eb]/40">
                            <input
                                type="checkbox"
                                checked={isSuperadmin}
                                onChange={(e) => setIsSuperadmin(e.target.checked)}
                                className="accent-[#5bc0eb] w-4 h-4 cursor-pointer"
                            />
                            <div>
                                <div className="text-xs font-bold text-stone-100 flex items-center gap-1">
                                    <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                                    <span>Superadmin (`is_superadmin`)</span>
                                </div>
                                <div className="text-[10px] text-stone-400">Akses penuh ke semua unit SIMRS</div>
                            </div>
                        </label>

                        <label className="skeuo-screen rounded-xl px-3.5 py-2.5 flex items-center gap-2.5 cursor-pointer border border-stone-800 hover:border-emerald-500/40">
                            <input
                                type="checkbox"
                                checked={isActive}
                                onChange={(e) => setIsActive(e.target.checked)}
                                className="accent-emerald-400 w-4 h-4 cursor-pointer"
                            />
                            <div>
                                <div className="text-xs font-bold text-stone-100">Akun Aktif (`is_active`)</div>
                                <div className="text-[10px] text-stone-400">Izinkan user masuk ke sistem</div>
                            </div>
                        </label>
                    </div>

                    {/* Footer Tombol */}
                    <div className="pt-4 flex items-center justify-end gap-3 border-t border-stone-500/30">
                        <button
                            type="button"
                            onClick={onClose}
                            className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer ${isNight ? "skeuo-btn-dark text-stone-300" : "skeuo-btn-light text-stone-700"
                                }`}
                        >
                            <X className="w-3.5 h-3.5" />
                            <span>Batal</span>
                        </button>

                        <button
                            type="submit"
                            className="px-5 py-2.5 rounded-xl skeuo-btn-dark text-stone-100 font-bold text-xs uppercase flex items-center gap-2 hover:text-[#5bc0eb] cursor-pointer"
                        >
                            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                            <Save className="w-3.5 h-3.5" />
                            <span>{editingData ? "Update User" : "Simpan User"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}