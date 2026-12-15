"use client";

import React, { useState } from "react";
import UnitDashboardShell from "../components/UnitDashboardShell";
import MasterSatuanSection from "../components/MasterSatuanSection";
import MasterSuplierSection from "../components/MasterSuplierSection";
import MasterPabrikSection from "../components/MasterPabrikSection";

export default function FarmasiDashboardPage() {
    const [tab, setTab] = useState<"satuan" | "suplier" | "pabrik">("satuan");

    return (
        <UnitDashboardShell
            unitTitle="Instalasi Farmasi & Apotek"
            unitSubtitle="MODUL LOGISTIK OBAT, SATUAN, SUPPLIER & PABRIK"
        >
            {(isNight) => (
                <div className="space-y-5">
                    {/* Tab Navigasi Internal Unit Farmasi */}
                    <div className="flex flex-wrap gap-2">
                        {(["satuan", "suplier", "pabrik"] as const).map((item) => (
                            <button
                                key={item}
                                onClick={() => setTab(item)}
                                className={`px-4 py-2 rounded-xl text-xs font-bold uppercase cursor-pointer ${tab === item
                                        ? "skeuo-btn-dark text-[#5bc0eb] border border-[#5bc0eb]/50"
                                        : "skeuo-btn-dark text-stone-400"
                                    }`}
                            >
                                Master {item}
                            </button>
                        ))}
                    </div>

                    {tab === "satuan" && <MasterSatuanSection isNight={isNight} />}
                    {tab === "suplier" && <MasterSuplierSection isNight={isNight} />}
                    {tab === "pabrik" && <MasterPabrikSection isNight={isNight} />}
                </div>
            )}
        </UnitDashboardShell>
    );
}