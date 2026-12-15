"use client";

import UnitDashboardShell from "../components/UnitDashboardShell";

export default function KasirDashboardPage() {
    return (
        <UnitDashboardShell
            unitTitle="Kasir & Billing"
            unitSubtitle="TERMINAL PEMBAYARAN PASIEN & VERIFIKASI TAGIHAN"
        >
            {(isNight) => (
                <div className={`p-6 rounded-xl ${isNight ? "skeuo-metal-dark" : "skeuo-metal-light"}`}>
                    <h2 className="text-sm font-bold uppercase tracking-wider mb-2">
                        Dashboard Antrean Kasir Hari Ini
                    </h2>
                    <p className="text-xs opacity-75">
                        Siap dihubungkan ke tabel billing &amp; transaksi pembayaran PostgreSQL.
                    </p>
                </div>
            )}
        </UnitDashboardShell>
    );
}