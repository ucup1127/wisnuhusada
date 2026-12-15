"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { Search, Activity, BedDouble, ClipboardList, Users, ArrowRight } from "lucide-react";
import type { SessionUser } from "@/lib/auth-role";
import type { AskepDashboardSummary } from "@/app/api/keperawatan/asuhan-keperawatan/route";
import { findMenuMeta } from "../../menuConfig";

function SectionLoadingFallback() {
    return (
        <div className="skeuo-screen p-6 rounded-xl text-xs font-mono text-[#5bc0eb] flex items-center justify-center">
            MEMUAT MODUL KEPERAWATAN...
        </div>
    );
}

const PoliklinikSection = dynamic(() => import("../rawat-jalan/PoliklinikSection"), {
    loading: SectionLoadingFallback,
});
const TemplatePersetujuanSection = dynamic(
    () => import("../rawat-jalan/TemplatePersetujuanSection"),
    { loading: SectionLoadingFallback }
);
const ObatBhpSection = dynamic(() => import("../shared/ObatBhpSection"), {
    loading: SectionLoadingFallback,
});
const LaporanKunjunganIgdSection = dynamic(
    () => import("../rawat-jalan/LaporanKunjunganIgdSection"),
    { loading: SectionLoadingFallback }
);
const PencarianPasienSection = dynamic(() => import("../shared/PencarianPasienSection"), {
    loading: SectionLoadingFallback,
});
const RawatIgdSection = dynamic(() => import("../rawat-jalan/RawatIgdSection"), {
    loading: SectionLoadingFallback,
});
const LaporanRawatJalanSection = dynamic(
    () => import("../rawat-jalan/LaporanRawatJalanSection"),
    { loading: SectionLoadingFallback }
);
const TarifRuanganSection = dynamic(() => import("../shared/TarifRuanganSection"), {
    loading: SectionLoadingFallback,
});
const HistoriPasienSection = dynamic(() => import("../rawat-jalan/HistoriPasienSection"), {
    loading: SectionLoadingFallback,
});
const SurveilansRanapSection = dynamic(() => import("../rawat-inap/SurveilansRanapSection"), {
    loading: SectionLoadingFallback,
});
const MasterDiitSection = dynamic(() => import("../rawat-inap/MasterDiitSection"), {
    loading: SectionLoadingFallback,
});
const BangsalSection = dynamic(() => import("../rawat-inap/BangsalSection"), {
    loading: SectionLoadingFallback,
});
const OrderDiitSection = dynamic(() => import("../rawat-inap/OrderDiitSection"), {
    loading: SectionLoadingFallback,
});
const LaporanByDaerahRanapSection = dynamic(
    () => import("../rawat-inap/LaporanByDaerahRanapSection"),
    { loading: SectionLoadingFallback }
);
const LaporanKunjunganRanapSection = dynamic(
    () => import("../rawat-inap/LaporanKunjunganRanapSection"),
    { loading: SectionLoadingFallback }
);
const PasienRanapSection = dynamic(() => import("../pasien/PasienRanapSection"), {
    loading: SectionLoadingFallback,
});
const InfoTagihanPasienSection = dynamic(() => import("../pasien/InfoTagihanPasienSection"), {
    loading: SectionLoadingFallback,
});
const AsuhanKeperawatanSection = dynamic(
    () => import("../asuhan-keperawatan/AsuhanKeperawatanSection"),
    { loading: SectionLoadingFallback }
);

type KeperawatanSectionViewProps = {
    activeMenu: string;
    isNight: boolean;
    user: SessionUser;
    onSelectMenu: (menuId: string) => void;
};

const QUICK_SHORTCUTS = [
    { id: "poliklinik", label: "Poliklinik", group: "Rawat Jalan" },
    { id: "rawat-igd", label: "Rawat IGD", group: "Rawat Jalan" },
    { id: "asuhan-keperawatan", label: "Asuhan Keperawatan (SDKI - SLKI - SIKI)", group: "Menu Utama" },
    { id: "tarif-ruang-ranap", label: "Tarif Ruang Ranap", group: "Rawat Inap" },
    { id: "pasien-ranap", label: "Pasien Ranap", group: "Menu Utama" },
    { id: "info-tagihan-pasien", label: "Info Tagihan Pasien", group: "Menu Utama" },
];

export default function KeperawatanSectionView({
    activeMenu,
    isNight,
    user,
    onSelectMenu,
}: KeperawatanSectionViewProps) {
    const [searchQuery, setSearchQuery] = useState("");
    const [askepSummary, setAskepSummary] = useState<AskepDashboardSummary | null>(null);
    const meta = findMenuMeta(activeMenu);
    const panelClass = isNight ? "skeuo-metal-dark" : "skeuo-metal-light";
    const btnClass = isNight ? "skeuo-btn-dark" : "skeuo-btn-light";

    useEffect(() => {
        if (activeMenu !== "dashboard") return;
        let active = true;
        fetch("/api/keperawatan/asuhan-keperawatan?summary=1", { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then((data: { summary?: AskepDashboardSummary } | null) => {
                if (active && data?.summary) {
                    setAskepSummary(data.summary);
                }
            })
            .catch((err) => {
                console.error("Gagal memuat ringkasan Askep:", err);
            });
        return () => {
            active = false;
        };
    }, [activeMenu]);

    return (
        <div className="space-y-6">
            {/* Header Konteks Halaman Aktif */}
            <div className={`p-5 rounded-xl flex flex-wrap items-center justify-between gap-4 ${panelClass}`}>
                <div>
                    <div className="flex items-center gap-2 text-[11px] font-mono uppercase text-[#5bc0eb]">
                        <span>Keperawatan</span>
                        {meta.parentLabel && (
                            <>
                                <span>/</span>
                                <span>{meta.parentLabel}</span>
                            </>
                        )}
                        <span>/</span>
                        <span>{meta.label}</span>
                    </div>
                    <h2 className="text-lg font-bold mt-1">{meta.label}</h2>
                    <p className="text-xs opacity-75 mt-0.5">{meta.description}</p>
                </div>

                <div className="skeuo-screen px-4 py-2 rounded-lg font-mono text-xs text-[#5bc0eb] border border-[#5bc0eb]/25">
                    PETUGAS: {user.nama} ({user.ruang_kerja})
                </div>
            </div>

            {activeMenu === "poliklinik" ? (
                <PoliklinikSection isNight={isNight} />
            ) : activeMenu === "template-persetujuan-tindakan" ? (
                <TemplatePersetujuanSection isNight={isNight} />
            ) : activeMenu === "obat-bhp-rajal" ? (
                <ObatBhpSection key="rajal" scope="rajal" isNight={isNight} />
            ) : activeMenu === "obat-bhp-igd" ? (
                <ObatBhpSection key="igd" scope="igd" isNight={isNight} />
            ) : activeMenu === "obat-bhp-ranap" ? (
                <ObatBhpSection key="ranap" scope="ranap" isNight={isNight} />
            ) : activeMenu === "laporan-kunjungan-igd" ? (
                <LaporanKunjunganIgdSection isNight={isNight} />
            ) : activeMenu === "sep" ? (
                <PencarianPasienSection isNight={isNight} title="SEP" />
            ) : activeMenu === "rawat-igd" ? (
                <RawatIgdSection isNight={isNight} />
            ) : activeMenu === "laporan-rawat-jalan" ? (
                <LaporanRawatJalanSection isNight={isNight} />
            ) : activeMenu === "tarif-ruangan-rajal" ? (
                <TarifRuanganSection key="tarif-rajal" scope="rajal" isNight={isNight} />
            ) : activeMenu === "tarif-ruang-ranap" ? (
                <TarifRuanganSection key="tarif-ranap" scope="ranap" isNight={isNight} />
            ) : activeMenu === "surveilans-ranap" ? (
                <SurveilansRanapSection isNight={isNight} />
            ) : activeMenu === "master-data-diit" ? (
                <MasterDiitSection isNight={isNight} />
            ) : activeMenu === "bangsal" ? (
                <BangsalSection isNight={isNight} />
            ) : activeMenu === "order-diit" ? (
                <OrderDiitSection isNight={isNight} />
            ) : activeMenu === "laporan-by-daerah-ranap" ? (
                <LaporanByDaerahRanapSection isNight={isNight} />
            ) : activeMenu === "laporan-kunjungan-ranap" ? (
                <LaporanKunjunganRanapSection isNight={isNight} />
            ) : activeMenu === "pasien-ranap" ? (
                <PasienRanapSection isNight={isNight} userName={user.nama} />
            ) : activeMenu === "asuhan-keperawatan" ? (
                <AsuhanKeperawatanSection isNight={isNight} user={user} />
            ) : activeMenu === "info-tagihan-pasien" ? (
                <InfoTagihanPasienSection isNight={isNight} />
            ) : activeMenu === "histori-pasien" ? (
                <HistoriPasienSection
                    isNight={isNight}
                    onBack={() => onSelectMenu("dashboard")}
                />
            ) : activeMenu === "dashboard" ? (
                <>
                    {/* 4 Kartu Metrik Keperawatan */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        {[
                            {
                                title: "Antrean Poliklinik",
                                value: "32",
                                badge: "Rawat Jalan",
                                icon: Users,
                                color: "text-emerald-400",
                            },
                            {
                                title: "Pasien IGD Aktif",
                                value: "7",
                                badge: "Triase",
                                icon: Activity,
                                color: "text-[#5bc0eb]",
                            },
                            {
                                title: "Pasien Rawat Inap",
                                value: "44",
                                badge: "Bangsal",
                                icon: BedDouble,
                                color: "text-amber-400",
                            },
                            {
                                title: "Askep Shift Ini",
                                value: askepSummary ? String(askepSummary.shiftCount) : "-",
                                badge: askepSummary
                                    ? `Shift ${askepSummary.currentShift} • SDKI/SIKI`
                                    : "SDKI / SIKI",
                                icon: ClipboardList,
                                color: "text-purple-400",
                                targetMenu: "asuhan-keperawatan",
                            },
                        ].map((card) => {
                            const CardIcon = card.icon;
                            const targetMenu = "targetMenu" in card ? card.targetMenu : undefined;
                            return (
                                <div
                                    key={card.title}
                                    onClick={targetMenu ? () => onSelectMenu(targetMenu) : undefined}
                                    className={`p-4 rounded-xl space-y-3 ${panelClass} ${
                                        targetMenu
                                            ? "cursor-pointer hover:ring-1 hover:ring-[#5bc0eb]/50 transition-all"
                                            : ""
                                    }`}
                                >
                                    <div className="flex items-center justify-between text-xs font-bold">
                                        <span className="uppercase opacity-75">{card.title}</span>
                                        <span className={`font-mono ${card.color}`}>{card.badge}</span>
                                    </div>
                                    <div className="skeuo-screen p-3 rounded-lg flex items-center justify-between">
                                        <span className={`font-mono text-2xl font-bold ${card.color}`}>
                                            {card.value}
                                        </span>
                                        <CardIcon className={`w-5 h-5 ${card.color}`} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Akses Cepat Menu Keperawatan */}
                    <div className={`p-5 rounded-xl space-y-4 ${panelClass}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-bold uppercase tracking-wider">
                                Akses Cepat Layanan Keperawatan
                            </h3>
                            <span className="text-[11px] font-mono opacity-70">
                                Pilih menu dari navigasi atas atau pintasan di bawah
                            </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {QUICK_SHORTCUTS.map((shortcut) => (
                                <button
                                    key={shortcut.id}
                                    type="button"
                                    onClick={() => onSelectMenu(shortcut.id)}
                                    className={`p-3.5 rounded-xl flex items-center justify-between text-left transition-all cursor-pointer ${btnClass}`}
                                >
                                    <div>
                                        <div className="text-[10px] font-mono uppercase opacity-70">
                                            {shortcut.group}
                                        </div>
                                        <div className="text-xs font-bold mt-0.5">{shortcut.label}</div>
                                    </div>
                                    <ArrowRight className="w-4 h-4 text-[#5bc0eb]" />
                                </button>
                            ))}
                        </div>
                    </div>
                </>
            ) : (
                /* Panel Kerja Menu Terpilih */
                <div className={`p-5 rounded-xl space-y-4 ${panelClass}`}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="skeuo-screen rounded-lg px-3 py-2 flex items-center gap-2 w-full sm:w-80">
                            <Search className="w-4 h-4 text-[#5bc0eb] shrink-0" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={`Cari data ${meta.label.toLowerCase()}...`}
                                className="bg-transparent text-xs text-stone-100 placeholder-stone-500 focus:outline-none w-full"
                            />
                        </div>

                        <div className="skeuo-screen px-3 py-1.5 rounded-lg text-[11px] font-mono text-emerald-400">
                            MODUL SIAP DIHUBUNGKAN KE TABEL POSTGRESQL
                        </div>
                    </div>

                    <div className="skeuo-screen rounded-xl overflow-x-auto">
                        <table className="w-full text-left text-xs font-mono text-stone-300">
                            <thead className="bg-black/50 text-stone-400 uppercase border-b border-stone-800">
                                <tr>
                                    {meta.columns.map((col) => (
                                        <th key={col} className="py-3 px-4 whitespace-nowrap">
                                            {col}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td
                                        colSpan={Math.max(meta.columns.length, 1)}
                                        className="py-10 px-4 text-center font-sans text-stone-400"
                                    >
                                        {searchQuery.trim()
                                            ? `Tidak ditemukan data "${searchQuery}" pada modul ${meta.label}.`
                                            : `Belum ada data transaksi pada modul ${meta.label}.`}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
