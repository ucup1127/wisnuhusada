"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { fireSkeuoSwal } from "./utils/swalSkeuo";
import {
    getUnitRoute,
    isPerawatKeperawatan,
    type SessionUser,
} from "@/lib/auth-role";
import KeperawatanSidebar from "./components/layout/KeperawatanSidebar";
import KeperawatanTopbar from "./components/layout/KeperawatanTopbar";
import KeperawatanSectionView from "./components/layout/KeperawatanSectionView";

const ZOOM_LEVELS = [80, 100, 120, 150];

export default function KeperawatanDashboardPage() {
    const router = useRouter();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [isNight, setIsNight] = useState(false);
    const [zoomIndex, setZoomIndex] = useState(1);
    const [user, setUser] = useState<SessionUser | null>(null);
    const [activeMenu, setActiveMenu] = useState("dashboard");
    const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({
        "rawat-jalan": true,
    });

    useEffect(() => {
        let cancelled = false;

        const verifyAccess = async () => {
            await Promise.resolve();
            if (cancelled) return;
            try {
                const cachedRaw = localStorage.getItem("nextdash_user");
                if (cachedRaw) {
                    const cachedUser = JSON.parse(cachedRaw) as SessionUser;
                    if (isPerawatKeperawatan(cachedUser)) {
                        setUser(cachedUser);
                    }
                }
            } catch {
                // ignore malformed localStorage cache
            }

            try {
                const res = await fetch("/api/auth/session", { cache: "no-store" });
                if (!res.ok) {
                    localStorage.removeItem("nextdash_user");
                    if (!cancelled) router.replace("/login");
                    return;
                }

                const data = (await res.json()) as { user?: SessionUser };
                const sessionUser = data.user;

                if (!sessionUser) {
                    localStorage.removeItem("nextdash_user");
                    if (!cancelled) router.replace("/login");
                    return;
                }

                if (!isPerawatKeperawatan(sessionUser)) {
                    const targetRoute = getUnitRoute(
                        sessionUser.ruang_kerja,
                        Boolean(sessionUser.is_superadmin),
                        sessionUser.kategori_pegawai
                    );
                    if (!cancelled) router.replace(targetRoute);
                    return;
                }

                localStorage.setItem("nextdash_user", JSON.stringify(sessionUser));
                if (!cancelled) setUser(sessionUser);
            } catch {
                if (!cancelled) router.replace("/login");
            }
        };

        verifyAccess();
        return () => {
            cancelled = true;
        };
    }, [router]);

    const handleLogout = async () => {
        const confirm = await fireSkeuoSwal(isNight, {
            title: "Yakin mau keluar?",
            text: "Sesi login Anda akan diakhiri.",
            icon: "question",
            tone: "danger",
            showCancelButton: true,
            confirmButtonText: "Ya, Keluar",
            cancelButtonText: "Batal",
            reverseButtons: true,
        });

        if (!confirm.isConfirmed) return;

        await fetch("/api/auth/logout", { method: "POST" });
        localStorage.removeItem("nextdash_user");
        router.replace("/login");
    };

    const toggleSubMenu = (menuId: string) => {
        if (!sidebarOpen) {
            setSidebarOpen(true);
            setExpandedMenus((prev) => ({ ...prev, [menuId]: true }));
            return;
        }
        setExpandedMenus((prev) => ({ ...prev, [menuId]: !prev[menuId] }));
    };

    if (!user) {
        return (
            <div className="min-h-screen bg-[#16191d] text-stone-300 flex items-center justify-center p-6">
                <div className="skeuo-screen px-5 py-3 rounded-xl text-xs font-mono text-[#5bc0eb]">
                    MEMVERIFIKASI HAK AKSES KEPERAWATAN...
                </div>
            </div>
        );
    }

    const currentZoom = ZOOM_LEVELS[zoomIndex];

    return (
        <div
            className={`h-screen overflow-hidden flex transition-colors duration-500 select-none ${
                isNight ? "bg-[#14171a] text-stone-200" : "bg-[#dfd9cd] text-stone-800"
            }`}
        >
            <KeperawatanSidebar
                sidebarOpen={sidebarOpen}
                onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
                activeMenu={activeMenu}
                onSelectMenu={setActiveMenu}
                expandedMenus={expandedMenus}
                onToggleSubMenu={toggleSubMenu}
            />

            <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
                <KeperawatanTopbar
                    user={user}
                    isNight={isNight}
                    onToggleNight={() => setIsNight((prev) => !prev)}
                    zoomIndex={zoomIndex}
                    zoomLevels={ZOOM_LEVELS}
                    onZoomOut={() => setZoomIndex((p) => Math.max(0, p - 1))}
                    onZoomIn={() => setZoomIndex((p) => Math.min(ZOOM_LEVELS.length - 1, p + 1))}
                    onLogout={handleLogout}
                />

                <main className="flex-1 min-h-0 p-6 overflow-y-auto overflow-x-hidden">
                    <div
                        style={{ zoom: `${currentZoom}%` }}
                        className="transition-all duration-300 max-w-7xl mx-auto"
                    >
                        <KeperawatanSectionView
                            activeMenu={activeMenu}
                            isNight={isNight}
                            user={user}
                            onSelectMenu={setActiveMenu}
                        />
                    </div>
                </main>
            </div>
        </div>
    );
}
