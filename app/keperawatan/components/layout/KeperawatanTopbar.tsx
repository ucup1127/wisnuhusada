"use client";

import React from "react";
import { Sun, Moon, Plus, Minus, LogOut, Bell } from "lucide-react";
import type { SessionUser } from "@/lib/auth-role";

type KeperawatanTopbarProps = {
    user: SessionUser;
    isNight: boolean;
    onToggleNight: () => void;
    zoomIndex: number;
    zoomLevels: number[];
    onZoomOut: () => void;
    onZoomIn: () => void;
    onLogout: () => void;
};

export default function KeperawatanTopbar({
    user,
    isNight,
    onToggleNight,
    zoomIndex,
    zoomLevels,
    onZoomOut,
    onZoomIn,
    onLogout,
}: KeperawatanTopbarProps) {
    const currentZoom = zoomLevels[zoomIndex];
    const btnClass = isNight ? "skeuo-btn-dark" : "skeuo-btn-light";

    return (
        <header
            className={`shrink-0 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 border-b transition-colors duration-500 ${
                isNight
                    ? "skeuo-metal-dark border-black"
                    : "skeuo-metal-light border-stone-400"
            }`}
        >
            <div className="skeuo-screen px-4 py-2 rounded-xl flex items-center gap-3 border border-[#5bc0eb]/30">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                <div>
                    <h2 className="text-base font-extrabold text-stone-100 uppercase leading-tight">
                        RS. Wisnu Husada
                    </h2>
                    <p className="text-[10px] font-mono text-[#5bc0eb] uppercase">
                        Sistem Informasi Manajemen Rumah Sakit • Keperawatan
                    </p>
                </div>
            </div>

            {/* Kontrol Zoom */}
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={onZoomOut}
                    disabled={zoomIndex === 0}
                    className={`w-8 h-8 rounded-md flex items-center justify-center disabled:opacity-40 cursor-pointer ${btnClass}`}
                    aria-label="Perkecil tampilan"
                >
                    <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="skeuo-screen px-3 py-1.5 rounded text-xs font-mono text-[#5bc0eb]">
                    {currentZoom}%
                </span>
                <button
                    type="button"
                    onClick={onZoomIn}
                    disabled={zoomIndex === zoomLevels.length - 1}
                    className={`w-8 h-8 rounded-md flex items-center justify-center disabled:opacity-40 cursor-pointer ${btnClass}`}
                    aria-label="Perbesar tampilan"
                >
                    <Plus className="w-3.5 h-3.5" />
                </button>
            </div>

            {/* Mode Siang / Malam */}
            <div className="flex items-center gap-2">
                <Sun className={`w-4 h-4 ${!isNight ? "text-amber-500" : "opacity-40"}`} />
                <button
                    type="button"
                    onClick={onToggleNight}
                    className="w-14 h-7 rounded-full skeuo-groove p-1 relative cursor-pointer"
                    aria-label="Ubah mode siang atau malam"
                >
                    <div
                        className={`w-5 h-5 rounded-full transition-all duration-300 ${
                            isNight
                                ? "translate-x-7 skeuo-btn-dark"
                                : "translate-x-0 skeuo-btn-light"
                        }`}
                    />
                </button>
                <Moon className={`w-4 h-4 ${isNight ? "text-[#5bc0eb]" : "opacity-40"}`} />
            </div>

            {/* Info User & Logout */}
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    className={`relative w-9 h-9 rounded-full flex items-center justify-center ${btnClass}`}
                    aria-label="Notifikasi"
                >
                    <Bell className="w-4 h-4" />
                </button>
                <div className="skeuo-screen px-3 py-1.5 rounded-lg text-right">
                    <p className="text-xs font-bold text-stone-100">{user.nama}</p>
                    <p className="text-[10px] font-mono text-[#5bc0eb] uppercase">
                        {user.kategori_pegawai || "Perawat"} • {user.ruang_kerja}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onLogout}
                    className={`px-3 py-2 rounded-lg flex items-center gap-1.5 text-xs font-bold text-red-500 cursor-pointer ${btnClass}`}
                >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar</span>
                </button>
            </div>
        </header>
    );
}
