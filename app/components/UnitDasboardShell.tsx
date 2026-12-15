"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sun, Moon, LogOut, ShieldCheck, Building2 } from "lucide-react";

type UnitShellProps = {
    unitTitle: string;
    unitSubtitle: string;
    children: (isNight: boolean) => React.ReactNode;
};

export default function UnitDashboardShell({
    unitTitle,
    unitSubtitle,
    children,
}: UnitShellProps) {
    const router = useRouter();
    const [isNight, setIsNight] = useState(true);
    const [user, setUser] = useState<{
        nama: string;
        nip: string;
        ruang_kerja: string;
        loginTime: string;
    } | null>(null);

    useEffect(() => {
        const saved = localStorage.getItem("nextdash_user");
        if (!saved) {
            router.replace("/login");
            return;
        }
        setUser(JSON.parse(saved));
    }, [router]);

    const handleLogout = async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        localStorage.removeItem("nextdash_user");
        router.replace("/login");
    };

    return (
        <div
            className={`min-h-screen transition-colors duration-300 ${isNight ? "bg-[#16191d] text-stone-200" : "bg-[#dfd9cd] text-stone-800"
                }`}
        >
            {/* Top Navbar Skeuomorphic */}
            <header className="skeuo-leather border-b-2 border-black px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full skeuo-btn-dark flex items-center justify-center border border-[#5bc0eb]/60">
                        <ShieldCheck className="w-5 h-5 text-[#5bc0eb]" />
                    </div>
                    <div>
                        <h1 className="text-base font-bold text-stone-100 tracking-wide">
                            RS. Wisnu Husada — {unitTitle}
                        </h1>
                        <p className="text-[11px] font-mono text-[#5bc0eb]">{unitSubtitle}</p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    {user && (
                        <div className="skeuo-screen px-3.5 py-1.5 rounded-xl flex items-center gap-2.5 text-xs">
                            <Building2 className="w-4 h-4 text-[#5bc0eb]" />
                            <div>
                                <div className="font-bold text-stone-100">{user.nama}</div>
                                <div className="text-[10px] font-mono text-stone-400">
                                    UNIT: {user.ruang_kerja} • MASUK {user.loginTime}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Toggle Day / Night */}
                    <button
                        type="button"
                        onClick={() => setIsNight(!isNight)}
                        className="p-2.5 rounded-xl skeuo-btn-dark text-[#5bc0eb] hover:text-white cursor-pointer"
                        title="Mode Siang / Malam"
                    >
                        {isNight ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                    </button>

                    {/* Logout */}
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="px-3.5 py-2.5 rounded-xl skeuo-btn-dark text-red-400 hover:text-red-300 text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer"
                    >
                        <LogOut className="w-4 h-4" />
                        <span>Keluar</span>
                    </button>
                </div>
            </header>

            {/* Konten Dashboard Unit */}
            <main className="p-6 max-w-7xl mx-auto">{children(isNight)}</main>
        </div>
    );
}