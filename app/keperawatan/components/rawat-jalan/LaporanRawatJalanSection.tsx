"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
    Building2,
    Search,
    BarChart3,
    User,
    Banknote,
    Asterisk,
    Table2,
    ArrowUpDown,
    X,
} from "lucide-react";
import type { LaporanRajalRow } from "@/app/api/keperawatan/laporan-rawat-jalan/route";
import type { WilayahOption } from "@/app/api/keperawatan/wilayah/route";

type LaporanRawatJalanSectionProps = {
    isNight: boolean;
};

type SortField =
    | "id"
    | "lama"
    | "baru"
    | "nama_pasien"
    | "l_umur"
    | "p_umur"
    | "payor"
    | "diagnosa"
    | "poliklinik"
    | "dokter";

type ActiveReportModal = "kelamin" | "jaminan" | "diagnosa" | null;

function getTodayDateString(): string {
    return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

type RajalFilterState = {
    startDate: string;
    endDate: string;
    poliklinik: string;
    penjamin: string;
    provinsi: string;
    kabupaten: string;
    kecamatan: string;
    kelurahan: string;
};

function buildRajalQueryUrl(f: RajalFilterState): string {
    const params = new URLSearchParams();
    if (f.startDate) params.set("startDate", f.startDate);
    if (f.endDate) params.set("endDate", f.endDate);
    if (f.poliklinik) params.set("poliklinik", f.poliklinik);
    if (f.penjamin) params.set("penjamin", f.penjamin);
    if (f.provinsi) params.set("provinsi", f.provinsi);
    if (f.kabupaten) params.set("kabupaten", f.kabupaten);
    if (f.kecamatan) params.set("kecamatan", f.kecamatan);
    if (f.kelurahan) params.set("kelurahan", f.kelurahan);
    return `/api/keperawatan/laporan-rawat-jalan?${params.toString()}`;
}

type BarChartPanelProps = {
    title: string;
    dateLabel: string;
    bars: { label: string; value: number }[];
    isNight: boolean;
};

function DarkBarChartCard({ title, dateLabel, bars, isNight }: BarChartPanelProps) {
    const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
    const maxVal = Math.max(...bars.map((b) => b.value), 1);
    const stepTop = Math.max(Math.ceil(maxVal * 1.25), 4);
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => Math.round(stepTop * ratio));

    return (
        <div
            className={`rounded-lg overflow-hidden border ${
                isNight ? "border-stone-800 bg-[#1b1f24]" : "border-[#2b7bba]/60 bg-white"
            }`}
        >
            <div className="bg-[#2b7bba] text-white px-4 py-2.5 flex items-center gap-2 text-sm font-semibold">
                <BarChart3 className="w-4 h-4 shrink-0" />
                <span>{title}</span>
            </div>

            <div className="p-4">
                <div className="bg-[#121212] rounded border border-stone-800 px-5 pt-4 pb-6 text-stone-200">
                    <div className="text-center text-xs font-bold text-stone-100 mb-5">
                        {dateLabel}
                    </div>

                    <div className="relative h-56 flex items-end pl-8 pr-4">
                        {/* Grid lines & Y ticks */}
                        <div className="absolute inset-0 left-8 right-4 flex flex-col justify-between pointer-events-none">
                            {[...ticks].reverse().map((t, i) => (
                                <div key={`${t}-${i}`} className="relative flex items-center w-full">
                                    <span className="absolute -left-7 text-[10px] font-mono text-stone-400">
                                        {t}
                                    </span>
                                    <div className="w-full border-t border-stone-700/70" />
                                </div>
                            ))}
                        </div>

                        {/* Bars */}
                        <div className="relative z-10 w-full h-full flex items-end justify-around gap-8 px-6">
                            {bars.map((bar, idx) => {
                                const heightPct = Math.round((bar.value / stepTop) * 100);
                                const isHovered = hoveredIdx === idx;
                                return (
                                    <div
                                        key={bar.label}
                                        onMouseEnter={() => setHoveredIdx(idx)}
                                        onMouseLeave={() => setHoveredIdx(null)}
                                        className="relative flex flex-col items-center justify-end h-full w-28 sm:w-36"
                                    >
                                        {isHovered && (
                                            <div className="absolute -top-9 bg-[#1f2429] border border-[#0ea5e9] text-[10px] font-mono text-white px-2.5 py-1 rounded shadow-lg whitespace-nowrap z-20">
                                                {bar.label}: Total {bar.value}
                                            </div>
                                        )}

                                        <span className="text-[11px] font-mono font-bold text-stone-200 mb-1">
                                            {bar.value}
                                        </span>
                                        <div
                                            style={{
                                                height: `${Math.max(heightPct, bar.value > 0 ? 6 : 0)}%`,
                                            }}
                                            className="w-full rounded-t bg-[#11a8fd] hover:bg-[#38bdf8] transition-all duration-300 flex items-center justify-center shadow-[0_0_12px_rgba(17,168,253,0.3)]"
                                        >
                                            {bar.value > 0 && (
                                                <span className="text-[11px] font-mono font-bold text-white">
                                                    {bar.value}
                                                </span>
                                            )}
                                        </div>
                                        <span className="absolute -bottom-5 text-[11px] text-stone-300 whitespace-nowrap">
                                            {bar.label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function LaporanRawatJalanSection({
    isNight,
}: LaporanRawatJalanSectionProps) {
    const today = getTodayDateString();

    // Filter draft & applied state
    const [startDate, setStartDate] = useState(today);
    const [endDate, setEndDate] = useState(today);
    const [poliklinik, setPoliklinik] = useState("");
    const [penjamin, setPenjamin] = useState("");
    const [provinsi, setProvinsi] = useState("");
    const [kabupaten, setKabupaten] = useState("");
    const [kecamatan, setKecamatan] = useState("");
    const [kelurahan, setKelurahan] = useState("");

    const [appliedFilters, setAppliedFilters] = useState<RajalFilterState>({
        startDate: today,
        endDate: today,
        poliklinik: "",
        penjamin: "",
        provinsi: "",
        kabupaten: "",
        kecamatan: "",
        kelurahan: "",
    });

    // Options from PostgreSQL
    const [poliklinikOptions, setPoliklinikOptions] = useState<string[]>([]);
    const [penjaminOptions, setPenjaminOptions] = useState<string[]>([]);
    const [provinsiList, setProvinsiList] = useState<WilayahOption[]>([]);
    const [kabupatenList, setKabupatenList] = useState<WilayahOption[]>([]);
    const [kecamatanList, setKecamatanList] = useState<WilayahOption[]>([]);
    const [kelurahanList, setKelurahanList] = useState<WilayahOption[]>([]);

    // Report rows
    const [items, setItems] = useState<LaporanRajalRow[]>([]);
    const [loading, setLoading] = useState(true);

    // DataTable state
    const [perPage, setPerPage] = useState(10);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [sortField, setSortField] = useState<SortField>("id");
    const [sortAsc, setSortAsc] = useState(true);

    // Shortcut modal state
    const [reportModal, setReportModal] = useState<ActiveReportModal>(null);

    // Load provinces on mount + load report when appliedFilters change
    useEffect(() => {
        let active = true;
        fetch("/api/keperawatan/wilayah?parent_code=0", { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then((data: { items?: WilayahOption[] } | null) => {
                if (active && data?.items) setProvinsiList(data.items);
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        let active = true;
        fetch(buildRajalQueryUrl(appliedFilters), { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then(
                (
                    data: {
                        items?: LaporanRajalRow[];
                        poliklinikOptions?: string[];
                        penjaminOptions?: string[];
                    } | null
                ) => {
                    if (!active || !data) return;
                    if (Array.isArray(data.items)) setItems(data.items);
                    if (Array.isArray(data.poliklinikOptions)) {
                        setPoliklinikOptions(data.poliklinikOptions);
                    }
                    if (Array.isArray(data.penjaminOptions)) {
                        setPenjaminOptions(data.penjaminOptions);
                    }
                }
            )
            .catch((err) => {
                console.error("Gagal memuat laporan rawat jalan:", err);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [appliedFilters]);

    const handleProvinsiChange = async (code: string) => {
        setProvinsi(code);
        setKabupaten("");
        setKecamatan("");
        setKelurahan("");
        setKabupatenList([]);
        setKecamatanList([]);
        setKelurahanList([]);
        if (!code) return;
        const res = await fetch(
            `/api/keperawatan/wilayah?parent_code=${encodeURIComponent(code)}`,
            { cache: "no-store" }
        );
        if (res.ok) {
            const data = (await res.json()) as { items?: WilayahOption[] };
            if (Array.isArray(data.items)) setKabupatenList(data.items);
        }
    };

    const handleKabupatenChange = async (code: string) => {
        setKabupaten(code);
        setKecamatan("");
        setKelurahan("");
        setKecamatanList([]);
        setKelurahanList([]);
        if (!code) return;
        const res = await fetch(
            `/api/keperawatan/wilayah?parent_code=${encodeURIComponent(code)}`,
            { cache: "no-store" }
        );
        if (res.ok) {
            const data = (await res.json()) as { items?: WilayahOption[] };
            if (Array.isArray(data.items)) setKecamatanList(data.items);
        }
    };

    const handleKecamatanChange = async (code: string) => {
        setKecamatan(code);
        setKelurahan("");
        setKelurahanList([]);
        if (!code) return;
        const res = await fetch(
            `/api/keperawatan/wilayah?parent_code=${encodeURIComponent(code)}`,
            { cache: "no-store" }
        );
        if (res.ok) {
            const data = (await res.json()) as { items?: WilayahOption[] };
            if (Array.isArray(data.items)) setKelurahanList(data.items);
        }
    };

    const handleTampilkan = () => {
        setLoading(true);
        setCurrentPage(1);
        setAppliedFilters({
            startDate,
            endDate,
            poliklinik,
            penjamin,
            provinsi,
            kabupaten,
            kecamatan,
            kelurahan,
        });
    };

    const handleReset = () => {
        setStartDate(today);
        setEndDate(today);
        setPoliklinik("");
        setPenjamin("");
        setProvinsi("");
        setKabupaten("");
        setKecamatan("");
        setKelurahan("");
        setKabupatenList([]);
        setKecamatanList([]);
        setKelurahanList([]);
        setSearchQuery("");
        setCurrentPage(1);
        setLoading(true);
        setAppliedFilters({
            startDate: today,
            endDate: today,
            poliklinik: "",
            penjamin: "",
            provinsi: "",
            kabupaten: "",
            kecamatan: "",
            kelurahan: "",
        });
    };

    const filteredRows = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const rows = items.filter((row) => {
            if (!q) return true;
            return (
                row.nomor_rm.toLowerCase().includes(q) ||
                row.nama_pasien.toLowerCase().includes(q) ||
                row.payor.toLowerCase().includes(q) ||
                row.diagnosa.toLowerCase().includes(q) ||
                row.poliklinik.toLowerCase().includes(q) ||
                row.dokter.toLowerCase().includes(q)
            );
        });

        return [...rows].sort((a, b) => {
            let cmp = 0;
            if (sortField === "id") {
                cmp = a.id - b.id;
            } else if (sortField === "lama") {
                cmp = (a.status_kunjungan === "Lama" ? a.nomor_rm : "").localeCompare(
                    b.status_kunjungan === "Lama" ? b.nomor_rm : ""
                );
            } else if (sortField === "baru") {
                cmp = (a.status_kunjungan === "Baru" ? a.nomor_rm : "").localeCompare(
                    b.status_kunjungan === "Baru" ? b.nomor_rm : ""
                );
            } else if (sortField === "l_umur") {
                cmp =
                    (a.jenis_kelamin === "L" ? a.umur_tahun : -1) -
                    (b.jenis_kelamin === "L" ? b.umur_tahun : -1);
            } else if (sortField === "p_umur") {
                cmp =
                    (a.jenis_kelamin === "P" ? a.umur_tahun : -1) -
                    (b.jenis_kelamin === "P" ? b.umur_tahun : -1);
            } else {
                cmp = String(a[sortField] || "").localeCompare(String(b[sortField] || ""));
            }
            return sortAsc ? cmp : -cmp;
        });
    }, [items, searchQuery, sortField, sortAsc]);

    // Summary counts for charts, Jumlah row, and modal reports
    const summary = useMemo(() => {
        const lama = filteredRows.filter((r) => r.status_kunjungan === "Lama").length;
        const baru = filteredRows.filter((r) => r.status_kunjungan === "Baru").length;
        const laki = filteredRows.filter((r) => r.jenis_kelamin === "L").length;
        const perempuan = filteredRows.filter((r) => r.jenis_kelamin === "P").length;

        const jaminanMap = new Map<string, number>();
        const diagnosaMap = new Map<string, number>();
        for (const row of filteredRows) {
            const j = row.payor || "UMUM";
            jaminanMap.set(j, (jaminanMap.get(j) || 0) + 1);

            const diag = row.diagnosa && row.diagnosa !== "-" ? row.diagnosa : "Belum Diisi";
            diagnosaMap.set(diag, (diagnosaMap.get(diag) || 0) + 1);
        }

        const topDiagnosa = Array.from(diagnosaMap.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10);

        const jaminanBreakdown = Array.from(jaminanMap.entries()).sort((a, b) => b[1] - a[1]);

        return { lama, baru, laki, perempuan, topDiagnosa, jaminanBreakdown };
    }, [filteredRows]);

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

    const dateChartLabel = `${appliedFilters.startDate || "-"} Sampai - ${appliedFilters.endDate || "-"}`;
    const showingFrom = totalFiltered === 0 ? 0 : startIdx + 1;
    const showingTo = Math.min(startIdx + perPage, totalFiltered);

    return (
        <div className="space-y-5">
            {/* 1. PANEL FILTER (BORDER ATAS HIJAU) */}
            <div className={`rounded-xl overflow-hidden border-t-4 border-t-emerald-600 ${panelClass}`}>
                <div
                    className={`px-5 py-3 border-b ${
                        isNight
                            ? "border-stone-800 bg-black/30"
                            : "border-stone-300 bg-white/50"
                    }`}
                >
                    <h3 className="text-sm font-semibold">Filter</h3>
                </div>

                <div className="p-5 space-y-4">
                    {/* Baris 1: Tanggal Mulai, Tanggal Berakhir, Poliklinik, Penjamin */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="space-y-1">
                            <label className="text-xs font-bold block">Tanggal Mulai</label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className={`w-full rounded border px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/50 ${controlInputClass}`}
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-bold block">Tanggal Berakhir</label>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className={`w-full rounded border px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/50 ${controlInputClass}`}
                            />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-bold block">Poliklinik:</label>
                            <div
                                className={`flex items-center border rounded overflow-hidden ${
                                    isNight ? "border-stone-700" : "border-stone-300"
                                }`}
                            >
                                <span
                                    className={`px-2.5 py-2 border-r ${
                                        isNight
                                            ? "bg-stone-900 border-stone-700 text-stone-300"
                                            : "bg-stone-100 border-stone-300 text-stone-600"
                                    }`}
                                >
                                    <Building2 className="w-3.5 h-3.5" />
                                </span>
                                <select
                                    value={poliklinik}
                                    onChange={(e) => setPoliklinik(e.target.value)}
                                    className={`w-full px-2.5 py-1.5 text-xs focus:outline-none cursor-pointer ${controlInputClass}`}
                                >
                                    <option value="">--Semua--</option>
                                    {poliklinikOptions.map((poli) => (
                                        <option key={poli} value={poli}>
                                            {poli}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-bold block">Penjamin:</label>
                            <div
                                className={`flex items-center border rounded overflow-hidden ${
                                    isNight ? "border-stone-700" : "border-stone-300"
                                }`}
                            >
                                <span
                                    className={`px-2.5 py-2 border-r ${
                                        isNight
                                            ? "bg-stone-900 border-stone-700 text-stone-300"
                                            : "bg-stone-100 border-stone-300 text-stone-600"
                                    }`}
                                >
                                    <Building2 className="w-3.5 h-3.5" />
                                </span>
                                <select
                                    value={penjamin}
                                    onChange={(e) => setPenjamin(e.target.value)}
                                    className={`w-full px-2.5 py-1.5 text-xs focus:outline-none cursor-pointer ${controlInputClass}`}
                                >
                                    <option value="">--Semua--</option>
                                    {penjaminOptions.map((pay) => (
                                        <option key={pay} value={pay}>
                                            {pay}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Baris 2: Cascading Wilayah (Provinsi -> Kabupaten -> Kecamatan -> Kelurahan) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="space-y-1">
                            <label className="text-xs font-bold block">Provinsi:</label>
                            <select
                                value={provinsi}
                                onChange={(e) => handleProvinsiChange(e.target.value)}
                                className={`w-full rounded border px-3 py-1.5 text-xs focus:outline-none cursor-pointer ${controlInputClass}`}
                            >
                                <option value="">--Pilih Provinsi--</option>
                                {provinsiList.map((item) => (
                                    <option key={item.code} value={item.code}>
                                        {item.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-bold block">Kabupaten:</label>
                            <select
                                value={kabupaten}
                                onChange={(e) => handleKabupatenChange(e.target.value)}
                                disabled={!provinsi}
                                className={`w-full rounded border px-3 py-1.5 text-xs focus:outline-none cursor-pointer disabled:opacity-60 ${controlInputClass}`}
                            >
                                <option value="">
                                    {provinsi ? "--Pilih Kabupaten--" : ""}
                                </option>
                                {kabupatenList.map((item) => (
                                    <option key={item.code} value={item.code}>
                                        {item.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-bold block">Kecamatan:</label>
                            <select
                                value={kecamatan}
                                onChange={(e) => handleKecamatanChange(e.target.value)}
                                disabled={!kabupaten}
                                className={`w-full rounded border px-3 py-1.5 text-xs focus:outline-none cursor-pointer disabled:opacity-60 ${controlInputClass}`}
                            >
                                <option value="">
                                    {kabupaten ? "--Pilih Kecamatan--" : ""}
                                </option>
                                {kecamatanList.map((item) => (
                                    <option key={item.code} value={item.code}>
                                        {item.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-bold block">Kelurahan:</label>
                            <select
                                value={kelurahan}
                                onChange={(e) => setKelurahan(e.target.value)}
                                disabled={!kecamatan}
                                className={`w-full rounded border px-3 py-1.5 text-xs focus:outline-none cursor-pointer disabled:opacity-60 ${controlInputClass}`}
                            >
                                <option value="">
                                    {kecamatan ? "--Pilih Kelurahan--" : ""}
                                </option>
                                {kelurahanList.map((item) => (
                                    <option key={item.code} value={item.code}>
                                        {item.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Tombol Reset & Tampilkan */}
                    <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                            type="button"
                            onClick={handleReset}
                            className="px-4 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer shadow transition-colors"
                        >
                            Reset
                        </button>
                        <button
                            type="button"
                            onClick={handleTampilkan}
                            className="px-4 py-1.5 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow transition-colors"
                        >
                            <Search className="w-3.5 h-3.5" />
                            <span>Tampilkan</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* 2. DUA GRAFIK BATANG BERDAMPINGAN */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <DarkBarChartCard
                    title="Grafik Pasien Berdasarkan Lama / Baru"
                    dateLabel={dateChartLabel}
                    isNight={isNight}
                    bars={[
                        { label: "Lama", value: summary.lama },
                        { label: "Baru", value: summary.baru },
                    ]}
                />
                <DarkBarChartCard
                    title="Grafik Pasien Berdasarkan Kelamin"
                    dateLabel={dateChartLabel}
                    isNight={isNight}
                    bars={[
                        { label: "Laki-Laki", value: summary.laki },
                        { label: "Perempuan", value: summary.perempuan },
                    ]}
                />
            </div>

            {/* 3. TIGA KARTU SHORTCUT LAPORAN */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button
                    type="button"
                    onClick={() => setReportModal("kelamin")}
                    className={`rounded-lg overflow-hidden border flex items-stretch text-left cursor-pointer transition-transform hover:-translate-y-0.5 ${panelClass}`}
                >
                    <div className="w-20 bg-[#00c0ef] text-white flex items-center justify-center shrink-0">
                        <User className="w-9 h-9" />
                    </div>
                    <div className="p-3.5">
                        <div className="text-[11px] uppercase tracking-wider opacity-70">
                            LAPORAN
                        </div>
                        <div className="text-sm font-bold text-[#2b7bba]">Jenis Kelamin</div>
                    </div>
                </button>

                <button
                    type="button"
                    onClick={() => setReportModal("jaminan")}
                    className={`rounded-lg overflow-hidden border flex items-stretch text-left cursor-pointer transition-transform hover:-translate-y-0.5 ${panelClass}`}
                >
                    <div className="w-20 bg-[#dd4b39] text-white flex items-center justify-center shrink-0">
                        <Banknote className="w-9 h-9" />
                    </div>
                    <div className="p-3.5">
                        <div className="text-[11px] uppercase tracking-wider opacity-70">
                            LAPORAN
                        </div>
                        <div className="text-sm font-bold text-[#2b7bba]">Jaminan</div>
                    </div>
                </button>

                <button
                    type="button"
                    onClick={() => setReportModal("diagnosa")}
                    className={`rounded-lg overflow-hidden border flex items-stretch text-left cursor-pointer transition-transform hover:-translate-y-0.5 ${panelClass}`}
                >
                    <div className="w-20 bg-[#00a65a] text-white flex items-center justify-center shrink-0">
                        <Asterisk className="w-9 h-9" />
                    </div>
                    <div className="p-3.5">
                        <div className="text-[11px] uppercase tracking-wider opacity-70">
                            LAPORAN
                        </div>
                        <div className="text-sm font-bold text-[#2b7bba]">Top 10 Diagnosa</div>
                    </div>
                </button>
            </div>

            {/* 4. DATATABLE DATA PASIEN */}
            <div className={`rounded-xl overflow-hidden ${panelClass}`}>
                <div
                    className={`px-5 py-3.5 border-b flex items-center gap-2 font-bold text-sm ${
                        isNight
                            ? "bg-black/40 border-stone-800 text-stone-100"
                            : "bg-stone-300/80 border-stone-400 text-stone-800"
                    }`}
                >
                    <Table2 className="w-4 h-4 text-[#5bc0eb]" />
                    <span>Data Pasien</span>
                </div>

                <div className="p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2">
                            <span>Show</span>
                            <select
                                value={perPage}
                                onChange={(e) => {
                                    setPerPage(Number(e.target.value));
                                    setCurrentPage(1);
                                }}
                                aria-label="Jumlah baris per halaman"
                                className={`rounded border px-2.5 py-1 text-xs focus:outline-none cursor-pointer ${controlInputClass}`}
                            >
                                <option value={10}>10</option>
                                <option value={25}>25</option>
                                <option value={50}>50</option>
                                <option value={100}>100</option>
                            </select>
                            <span>entries</span>
                        </div>

                        <div className="flex items-center gap-2">
                            <label htmlFor="rajal-report-search">Search:</label>
                            <input
                                id="rajal-report-search"
                                type="text"
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className={`rounded border px-2.5 py-1 text-xs w-52 focus:outline-none focus:ring-2 focus:ring-[#2b7bba]/50 ${controlInputClass}`}
                            />
                        </div>
                    </div>

                    <div
                        className={`rounded-lg overflow-x-auto border ${
                            isNight
                                ? "border-stone-800 bg-[#171b1f]"
                                : "border-stone-300 bg-white"
                        }`}
                    >
                        <table className="w-full text-left text-xs">
                            <thead className="bg-[#2b7bba] text-white font-bold">
                                <tr>
                                    {(
                                        [
                                            { key: "id", label: "No" },
                                            { key: "lama", label: "Lama" },
                                            { key: "baru", label: "Baru" },
                                            { key: "nama_pasien", label: "Nama Pasien" },
                                            { key: "l_umur", label: "L" },
                                            { key: "p_umur", label: "P" },
                                            { key: "payor", label: "Jaminan" },
                                            { key: "diagnosa", label: "Diagnosa" },
                                            { key: "poliklinik", label: "Poliklinik" },
                                            { key: "dokter", label: "Dokter" },
                                        ] as const
                                    ).map((col) => (
                                        <th key={col.key} className="py-3 px-3 whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() => handleSort(col.key)}
                                                className="inline-flex items-center gap-1 cursor-pointer hover:text-sky-100"
                                            >
                                                <span>{col.label}</span>
                                                <ArrowUpDown className="w-3 h-3 opacity-80" />
                                            </button>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody
                                className={`divide-y ${
                                    isNight ? "divide-stone-800" : "divide-stone-200"
                                }`}
                            >
                                {loading && items.length === 0 ? (
                                    <tr>
                                        <td colSpan={10} className="py-6 px-4 text-center opacity-70">
                                            Memuat laporan rawat jalan...
                                        </td>
                                    </tr>
                                ) : paginatedRows.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={10}
                                            className={`py-6 px-4 text-center ${
                                                isNight ? "text-stone-400" : "text-stone-500"
                                            }`}
                                        >
                                            No data available in table
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedRows.map((row, idx) => (
                                        <tr
                                            key={row.id}
                                            className={
                                                isNight
                                                    ? "hover:bg-white/[0.03]"
                                                    : "hover:bg-stone-50"
                                            }
                                        >
                                            <td className="py-3 px-3 font-mono">
                                                {startIdx + idx + 1}
                                            </td>
                                            <td className="py-3 px-3 font-mono">
                                                {row.status_kunjungan === "Lama"
                                                    ? row.nomor_rm
                                                    : ""}
                                            </td>
                                            <td className="py-3 px-3 font-mono">
                                                {row.status_kunjungan === "Baru"
                                                    ? row.nomor_rm
                                                    : ""}
                                            </td>
                                            <td className="py-3 px-3 font-medium">
                                                {row.nama_pasien}
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                {row.jenis_kelamin === "L"
                                                    ? `${row.umur_tahun} Thn`
                                                    : ""}
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                {row.jenis_kelamin === "P"
                                                    ? `${row.umur_tahun} Thn`
                                                    : ""}
                                            </td>
                                            <td className="py-3 px-3">{row.payor}</td>
                                            <td className="py-3 px-3">
                                                Keterangan : {row.diagnosa}
                                            </td>
                                            <td className="py-3 px-3">{row.poliklinik}</td>
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                {row.dokter},
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                            {/* Baris Jumlah */}
                            <tfoot>
                                <tr
                                    className={`font-bold border-t-2 ${
                                        isNight
                                            ? "bg-stone-900 border-stone-700 text-stone-100"
                                            : "bg-stone-100 border-stone-300 text-stone-800"
                                    }`}
                                >
                                    <td className="py-3 px-3">Jumlah</td>
                                    <td className="py-3 px-3 font-mono">{summary.lama}</td>
                                    <td className="py-3 px-3 font-mono">{summary.baru}</td>
                                    <td className="py-3 px-3" />
                                    <td className="py-3 px-3 font-mono">{summary.laki}</td>
                                    <td className="py-3 px-3 font-mono">{summary.perempuan}</td>
                                    <td colSpan={4} className="py-3 px-3" />
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    {/* Footer DataTable */}
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
                        <div className={isNight ? "text-stone-400" : "text-stone-600"}>
                            Showing {showingFrom} to {showingTo} of {totalFiltered} entries
                        </div>

                        <div className="inline-flex rounded border overflow-hidden border-stone-400/60">
                            <button
                                type="button"
                                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                disabled={safePage <= 1 || totalFiltered === 0}
                                className={`px-3 py-1.5 disabled:opacity-50 cursor-pointer ${
                                    isNight
                                        ? "bg-stone-900 text-stone-300"
                                        : "bg-white text-stone-700 hover:bg-stone-100"
                                }`}
                            >
                                Previous
                            </button>

                            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                                <button
                                    key={pageNum}
                                    type="button"
                                    onClick={() => setCurrentPage(pageNum)}
                                    className={`px-3 py-1.5 border-l border-stone-400/60 cursor-pointer ${
                                        pageNum === safePage
                                            ? "bg-[#2b7bba] text-white font-bold"
                                            : isNight
                                              ? "bg-stone-900 text-stone-300 hover:bg-stone-800"
                                              : "bg-white text-stone-700 hover:bg-stone-100"
                                    }`}
                                >
                                    {pageNum}
                                </button>
                            ))}

                            <button
                                type="button"
                                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                disabled={safePage >= totalPages || totalFiltered === 0}
                                className={`px-3 py-1.5 border-l border-stone-400/60 disabled:opacity-50 cursor-pointer ${
                                    isNight
                                        ? "bg-stone-900 text-stone-300"
                                        : "bg-white text-stone-700 hover:bg-stone-100"
                                }`}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* MODAL RINGKASAN LAPORAN (JENIS KELAMIN / JAMINAN / TOP 10 DIAGNOSA) */}
            {reportModal && (
                <div
                    onClick={() => setReportModal(null)}
                    className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className={`w-full max-w-lg rounded-2xl p-1 shadow-2xl ${panelClass}`}
                    >
                        <div className="skeuo-leather rounded-t-xl px-5 py-3.5 flex items-center justify-between border-b-2 border-black">
                            <h3 className="text-sm font-bold text-stone-100 uppercase">
                                {reportModal === "kelamin"
                                    ? "Laporan Jenis Kelamin"
                                    : reportModal === "jaminan"
                                      ? "Laporan Jaminan / Penjamin"
                                      : "Laporan Top 10 Diagnosa"}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setReportModal(null)}
                                className="w-7 h-7 rounded-lg skeuo-btn-dark flex items-center justify-center text-stone-300 hover:text-red-400 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="p-5 space-y-3">
                            <div className={`rounded-lg overflow-hidden border ${controlInputClass}`}>
                                <table className="w-full text-xs text-left">
                                    <thead className="bg-[#2b7bba] text-white font-bold">
                                        <tr>
                                            <th className="py-2.5 px-3 w-12">No</th>
                                            <th className="py-2.5 px-3">
                                                {reportModal === "kelamin"
                                                    ? "Jenis Kelamin"
                                                    : reportModal === "jaminan"
                                                      ? "Jaminan"
                                                      : "Diagnosa"}
                                            </th>
                                            <th className="py-2.5 px-3 text-right">Jumlah</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-stone-500/20">
                                        {reportModal === "kelamin" ? (
                                            <>
                                                <tr>
                                                    <td className="py-2.5 px-3 font-mono">1</td>
                                                    <td className="py-2.5 px-3">Laki-Laki (L)</td>
                                                    <td className="py-2.5 px-3 text-right font-mono font-bold">
                                                        {summary.laki}
                                                    </td>
                                                </tr>
                                                <tr>
                                                    <td className="py-2.5 px-3 font-mono">2</td>
                                                    <td className="py-2.5 px-3">Perempuan (P)</td>
                                                    <td className="py-2.5 px-3 text-right font-mono font-bold">
                                                        {summary.perempuan}
                                                    </td>
                                                </tr>
                                            </>
                                        ) : reportModal === "jaminan" ? (
                                            summary.jaminanBreakdown.map(([name, count], idx) => (
                                                <tr key={name}>
                                                    <td className="py-2.5 px-3 font-mono">
                                                        {idx + 1}
                                                    </td>
                                                    <td className="py-2.5 px-3">{name}</td>
                                                    <td className="py-2.5 px-3 text-right font-mono font-bold">
                                                        {count}
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            summary.topDiagnosa.map(([diag, count], idx) => (
                                                <tr key={diag}>
                                                    <td className="py-2.5 px-3 font-mono">
                                                        {idx + 1}
                                                    </td>
                                                    <td className="py-2.5 px-3">{diag}</td>
                                                    <td className="py-2.5 px-3 text-right font-mono font-bold">
                                                        {count}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
