"use client";

import React, { useState, useEffect, useMemo } from "react";
import { fireSkeuoSwal } from "../../utils/swalSkeuo";
import {
    CheckSquare,
    History,
    CalendarDays,
    Send,
    RefreshCw,
    Printer,
    Save,
    X,
} from "lucide-react";
import type {
    SurveilansChecklistRow,
    SurveilansFlags,
    SurveilansMonthlyRow,
} from "@/app/api/keperawatan/surveilans-ranap/route";

type SurveilansRanapSectionProps = {
    isNight: boolean;
};

const FLAG_KEYS: (keyof SurveilansFlags)[] = [
    "rawat_inap",
    "bedah_umum",
    "obsgyn",
    "uc_ps",
    "uc_ls",
    "cvl_ps",
    "cvl_ls",
    "ett_ps",
    "ett_ls",
    "ivl_ps",
    "ivl_ls",
    "isk",
    "iadp",
    "vap",
    "plebitis",
    "ido",
    "dekubitus",
];

function getTodayDateString(): string {
    return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

function getCurrentMonthString(): string {
    return getTodayDateString().slice(0, 7);
}

export default function SurveilansRanapSection({ isNight }: SurveilansRanapSectionProps) {
    const [activeTab, setActiveTab] = useState<"checklist" | "history" | "monthly">("checklist");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Tab 1: Checklist
    const [checklistDate, setChecklistDate] = useState(() => getTodayDateString());
    const [appliedChecklistDate, setAppliedChecklistDate] = useState(() => getTodayDateString());
    const [checklistRows, setChecklistRows] = useState<SurveilansChecklistRow[]>([]);
    const [checklistPerPage, setChecklistPerPage] = useState(50);
    const [checklistSearch, setChecklistSearch] = useState("");
    const [checklistPage, setChecklistPage] = useState(1);

    // Tab 2: History
    const [historyDate, setHistoryDate] = useState(() => getTodayDateString());
    const [appliedHistoryDate, setAppliedHistoryDate] = useState(() => getTodayDateString());
    const [historyRows, setHistoryRows] = useState<SurveilansChecklistRow[]>([]);
    const [historyPerPage, setHistoryPerPage] = useState(50);
    const [historySearch, setHistorySearch] = useState("");
    const [historyPage, setHistoryPage] = useState(1);

    // Tab 3: Laporan Bulanan
    const [monthInput, setMonthInput] = useState(() => getCurrentMonthString());
    const [appliedMonth, setAppliedMonth] = useState(() => getCurrentMonthString());
    const [monthlyRows, setMonthlyRows] = useState<SurveilansMonthlyRow[]>([]);
    const [monthlyPerPage, setMonthlyPerPage] = useState(100);
    const [monthlySearch, setMonthlySearch] = useState("");
    const [monthlyPage, setMonthlyPage] = useState(1);

    // Fetch active tab data
    useEffect(() => {
        let active = true;
        let url = `/api/keperawatan/surveilans-ranap?mode=checklist&tanggal=${encodeURIComponent(appliedChecklistDate)}`;
        if (activeTab === "history") {
            url = `/api/keperawatan/surveilans-ranap?mode=history&tanggal=${encodeURIComponent(appliedHistoryDate)}`;
        } else if (activeTab === "monthly") {
            url = `/api/keperawatan/surveilans-ranap?mode=monthly&bulan=${encodeURIComponent(appliedMonth)}`;
        }

        fetch(url, { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then(
                (
                    data: {
                        checklistRows?: SurveilansChecklistRow[];
                        historyRows?: SurveilansChecklistRow[];
                        monthlyRows?: SurveilansMonthlyRow[];
                    } | null
                ) => {
                    if (!active || !data) return;
                    if (Array.isArray(data.checklistRows)) setChecklistRows(data.checklistRows);
                    if (Array.isArray(data.historyRows)) setHistoryRows(data.historyRows);
                    if (Array.isArray(data.monthlyRows)) setMonthlyRows(data.monthlyRows);
                }
            )
            .catch((err) => {
                console.error("Gagal memuat data surveilans:", err);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [activeTab, appliedChecklistDate, appliedHistoryDate, appliedMonth]);

    const reloadChecklist = async (dateVal = appliedChecklistDate) => {
        setLoading(true);
        try {
            const res = await fetch(
                `/api/keperawatan/surveilans-ranap?mode=checklist&tanggal=${encodeURIComponent(dateVal)}`,
                { cache: "no-store" }
            );
            if (!res.ok) return;
            const data = (await res.json()) as { checklistRows?: SurveilansChecklistRow[] };
            if (Array.isArray(data.checklistRows)) setChecklistRows(data.checklistRows);
        } finally {
            setLoading(false);
        }
    };

    const toggleFlag = (pasienRanapId: number, field: keyof SurveilansFlags) => {
        setChecklistRows((prev) =>
            prev.map((row) =>
                row.pasien_ranap_id === pasienRanapId
                    ? { ...row, [field]: !row[field] }
                    : row
            )
        );
    };

    const handleSaveChecklist = async () => {
        setSaving(true);
        try {
            const res = await fetch("/api/keperawatan/surveilans-ranap", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    tanggal: appliedChecklistDate,
                    rows: checklistRows,
                }),
            });
            const result = await res.json();
            if (!res.ok) {
                await fireSkeuoSwal(isNight, {
                    icon: "error",
                    title: "Gagal Menyimpan",
                    text: result.error || "Terjadi kesalahan saat menyimpan checklist.",
                });
                return;
            }

            await fireSkeuoSwal(isNight, {
                icon: "success",
                title: "Berhasil Disimpan",
                text: `Checklist surveilans tanggal ${appliedChecklistDate} tersimpan.`,
                timer: 1700,
                showConfirmButton: false,
            });
        } finally {
            setSaving(false);
        }
    };

    const handleResetChecklist = async () => {
        const confirm = await fireSkeuoSwal(isNight, {
            title: "Reset Data Checklist?",
            html: `Semua centang surveilans pada tanggal <b>${appliedChecklistDate}</b> akan dikosongkan.`,
            icon: "warning",
            tone: "danger",
            showCancelButton: true,
            confirmButtonText: "Ya, Reset Data!",
            cancelButtonText: "Batal",
            reverseButtons: true,
        });

        if (!confirm.isConfirmed) return;

        setSaving(true);
        try {
            const res = await fetch(
                `/api/keperawatan/surveilans-ranap?tanggal=${encodeURIComponent(appliedChecklistDate)}`,
                { method: "DELETE" }
            );
            if (res.ok) {
                await reloadChecklist(appliedChecklistDate);
                await fireSkeuoSwal(isNight, {
                    icon: "success",
                    title: "Data Direset!",
                    text: "Checklist surveilans berhasil dikosongkan.",
                    timer: 1600,
                    showConfirmButton: false,
                });
            }
        } finally {
            setSaving(false);
        }
    };

    // Filtered & Paginated Checklist
    const filteredChecklist = useMemo(() => {
        const q = checklistSearch.trim().toLowerCase();
        if (!q) return checklistRows;
        return checklistRows.filter(
            (r) =>
                r.nama_pasien.toLowerCase().includes(q) ||
                r.nomor_rm.toLowerCase().includes(q)
        );
    }, [checklistRows, checklistSearch]);

    const checklistTotalPages = Math.max(
        1,
        Math.ceil(filteredChecklist.length / checklistPerPage)
    );
    const safeChecklistPage = Math.min(checklistPage, checklistTotalPages);
    const checklistStartIdx = (safeChecklistPage - 1) * checklistPerPage;
    const paginatedChecklist = filteredChecklist.slice(
        checklistStartIdx,
        checklistStartIdx + checklistPerPage
    );

    // Filtered & Paginated History
    const filteredHistory = useMemo(() => {
        const q = historySearch.trim().toLowerCase();
        if (!q) return historyRows;
        return historyRows.filter(
            (r) =>
                r.nama_pasien.toLowerCase().includes(q) ||
                r.nomor_rm.toLowerCase().includes(q) ||
                r.tanggal.toLowerCase().includes(q)
        );
    }, [historyRows, historySearch]);

    const historyTotalPages = Math.max(
        1,
        Math.ceil(filteredHistory.length / historyPerPage)
    );
    const safeHistoryPage = Math.min(historyPage, historyTotalPages);
    const historyStartIdx = (safeHistoryPage - 1) * historyPerPage;
    const paginatedHistory = filteredHistory.slice(
        historyStartIdx,
        historyStartIdx + historyPerPage
    );

    // Filtered & Paginated Monthly
    const filteredMonthly = useMemo(() => {
        const q = monthlySearch.trim().toLowerCase();
        if (!q) return monthlyRows;
        return monthlyRows.filter((r) => String(r.hari).includes(q));
    }, [monthlyRows, monthlySearch]);

    const monthlyTotalPages = Math.max(
        1,
        Math.ceil(filteredMonthly.length / monthlyPerPage)
    );
    const safeMonthlyPage = Math.min(monthlyPage, monthlyTotalPages);
    const monthlyStartIdx = (safeMonthlyPage - 1) * monthlyPerPage;
    const paginatedMonthly = filteredMonthly.slice(
        monthlyStartIdx,
        monthlyStartIdx + monthlyPerPage
    );

    const monthlyTotals = useMemo(() => {
        const sum = filteredMonthly.reduce(
            (acc, r) => ({
                rawat_inap: acc.rawat_inap + r.rawat_inap,
                uc: acc.uc + r.uc,
                cvl: acc.cvl + r.cvl,
                ett: acc.ett + r.ett,
                ivl: acc.ivl + r.ivl,
                isk: acc.isk + r.isk,
                iadp: acc.iadp + r.iadp,
                vap: acc.vap + r.vap,
                plebitis: acc.plebitis + r.plebitis,
                ido: acc.ido + r.ido,
                dekubitus: acc.dekubitus + r.dekubitus,
                operasi: acc.operasi + r.operasi,
            }),
            {
                rawat_inap: 0,
                uc: 0,
                cvl: 0,
                ett: 0,
                ivl: 0,
                isk: 0,
                iadp: 0,
                vap: 0,
                plebitis: 0,
                ido: 0,
                dekubitus: 0,
                operasi: 0,
            }
        );

        const rate = (num: number, den: number, mul = 1000) =>
            den > 0 ? ((num / den) * mul).toFixed(2) : "0.00";

        return {
            sum,
            hais: {
                isk: rate(sum.isk, sum.uc, 1000),
                iadp: rate(sum.iadp, sum.cvl, 1000),
                vap: rate(sum.vap, sum.ett, 1000),
                plebitis: rate(sum.plebitis, sum.ivl, 1000),
                ido: rate(sum.ido, sum.operasi, 100),
                dekubitus: rate(sum.dekubitus, sum.rawat_inap, 100),
            },
        };
    }, [filteredMonthly]);

    const panelClass = isNight
        ? "skeuo-metal-dark text-stone-200 border border-stone-800"
        : "skeuo-metal-light text-stone-800 border border-stone-400";

    const controlInputClass = isNight
        ? "bg-[#171b1f] text-stone-100 border-stone-700"
        : "bg-white text-stone-800 border-stone-300";

    const creamHead = isNight ? "bg-stone-800 text-stone-100" : "bg-[#fdf3ea] text-stone-800";
    const orangeHead = isNight ? "bg-orange-900/80 text-orange-100" : "bg-[#fd9e4d] text-stone-900";
    const yellowHead = isNight ? "bg-amber-900/70 text-amber-100" : "bg-[#f7d882] text-stone-900";

    const renderPatientSurveilansHeader = (isHistoryMode: boolean) => (
        <thead className="text-[11px] font-bold uppercase text-center border-b border-stone-400/50">
            <tr>
                <th rowSpan={3} className={`py-2 px-2.5 border-r border-stone-300/60 ${creamHead}`}>
                    NO
                </th>
                {isHistoryMode && (
                    <th rowSpan={3} className={`py-2 px-3 border-r border-stone-300/60 whitespace-nowrap ${creamHead}`}>
                        TANGGAL CHECKLIST
                    </th>
                )}
                <th rowSpan={3} className={`py-2 px-3 border-r border-stone-300/60 whitespace-nowrap ${creamHead}`}>
                    NAMA PASIEN
                </th>
                <th rowSpan={3} className={`py-2 px-3 border-r border-stone-300/60 ${creamHead}`}>
                    {isHistoryMode ? "UMUR" : "RM"}
                </th>
                <th rowSpan={3} className={`py-2 px-2.5 border-r border-stone-300/60 whitespace-nowrap ${creamHead}`}>
                    RAWAT INAP
                </th>
                <th colSpan={2} className={`py-2 px-2 border-b border-r border-stone-300/60 ${creamHead}`}>
                    PASIEN OPERASI
                </th>
                <th colSpan={8} className={`py-2 px-2 border-b border-r border-white/40 ${orangeHead}`}>
                    TINDAKAN
                </th>
                <th colSpan={6} className={`py-2 px-2 border-b ${yellowHead}`}>
                    INVEKSI RUMAH SAKIT
                </th>
            </tr>
            <tr>
                <th rowSpan={2} className={`py-2 px-2 border-r border-stone-300/60 ${creamHead}`}>
                    BEDAH UMUM
                </th>
                <th rowSpan={2} className={`py-2 px-2 border-r border-stone-300/60 ${creamHead}`}>
                    OBSGYN
                </th>
                <th colSpan={2} className={`py-1.5 px-2 border-b border-r border-white/40 ${orangeHead}`}>
                    UC
                </th>
                <th colSpan={2} className={`py-1.5 px-2 border-b border-r border-white/40 ${orangeHead}`}>
                    CVL
                </th>
                <th colSpan={2} className={`py-1.5 px-2 border-b border-r border-white/40 ${orangeHead}`}>
                    ETT
                </th>
                <th colSpan={2} className={`py-1.5 px-2 border-b border-r border-white/40 ${orangeHead}`}>
                    IVL
                </th>
                <th rowSpan={2} className={`py-2 px-2.5 border-r border-stone-400/40 ${yellowHead}`}>
                    ISK
                </th>
                <th rowSpan={2} className={`py-2 px-2.5 border-r border-stone-400/40 ${yellowHead}`}>
                    IADP
                </th>
                <th rowSpan={2} className={`py-2 px-2.5 border-r border-stone-400/40 ${yellowHead}`}>
                    VAP
                </th>
                <th rowSpan={2} className={`py-2 px-2.5 border-r border-stone-400/40 ${yellowHead}`}>
                    PLEBITIS
                </th>
                <th rowSpan={2} className={`py-2 px-2.5 border-r border-stone-400/40 ${yellowHead}`}>
                    IDO
                </th>
                <th rowSpan={2} className={`py-2 px-2.5 ${yellowHead}`}>
                    DEKUBITUS
                </th>
            </tr>
            <tr>
                {["UC", "CVL", "ETT", "IVL"].map((dev) => (
                    <React.Fragment key={dev}>
                        <th className={`py-1 px-2.5 border-r border-white/40 ${orangeHead}`}>PS</th>
                        <th className={`py-1 px-2.5 border-r border-white/40 ${orangeHead}`}>LS</th>
                    </React.Fragment>
                ))}
            </tr>
        </thead>
    );

    return (
        <div className={`rounded-xl overflow-hidden border ${panelClass}`}>
            {/* Tab Bar: Checklist | History | Laporan Bulanan */}
            <div
                className={`px-4 pt-3 border-b flex flex-wrap items-center gap-1 ${
                    isNight
                        ? "bg-black/40 border-stone-800"
                        : "bg-stone-100 border-stone-300"
                }`}
            >
                {(
                    [
                        { id: "checklist", label: "Checklist", icon: CheckSquare },
                        { id: "history", label: "History", icon: History },
                        { id: "monthly", label: "Laporan Bulanan", icon: CalendarDays },
                    ] as const
                ).map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                                setLoading(true);
                                setActiveTab(tab.id);
                            }}
                            className={`px-4 py-2.5 text-xs font-bold rounded-t-md inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                                isActive
                                    ? "bg-[#2b7bba] text-white"
                                    : isNight
                                      ? "text-stone-300 hover:bg-white/5"
                                      : "text-stone-600 hover:bg-stone-200/70"
                            }`}
                        >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{tab.label}</span>
                        </button>
                    );
                })}
            </div>

            <div className="p-5 space-y-4">
                {/* TAB 1: CHECKLIST */}
                {activeTab === "checklist" && (
                    <>
                        <div className="flex flex-wrap items-center gap-3">
                            <span className="text-xs font-bold">Pilih Tanggal</span>
                            <input
                                type="date"
                                value={checklistDate}
                                onChange={(e) => setChecklistDate(e.target.value)}
                                aria-label="Pilih Tanggal Checklist"
                                className={`rounded border px-3 py-1.5 text-xs w-48 focus:outline-none ${controlInputClass}`}
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    setLoading(true);
                                    setChecklistPage(1);
                                    setAppliedChecklistDate(checklistDate);
                                }}
                                className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer"
                            >
                                <Send className="w-3.5 h-3.5" />
                                <span>Tampilkan Data</span>
                            </button>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2">
                                <span>Show</span>
                                <select
                                    value={checklistPerPage}
                                    onChange={(e) => {
                                        setChecklistPerPage(Number(e.target.value));
                                        setChecklistPage(1);
                                    }}
                                    className={`rounded border px-2 py-1 text-xs cursor-pointer ${controlInputClass}`}
                                >
                                    <option value={10}>10</option>
                                    <option value={25}>25</option>
                                    <option value={50}>50</option>
                                    <option value={100}>100</option>
                                </select>
                                <span>entries</span>
                            </div>

                            <div className="flex items-center gap-2">
                                <label htmlFor="surv-checklist-search">Search:</label>
                                <input
                                    id="surv-checklist-search"
                                    type="text"
                                    value={checklistSearch}
                                    onChange={(e) => {
                                        setChecklistSearch(e.target.value);
                                        setChecklistPage(1);
                                    }}
                                    className={`rounded border px-2.5 py-1 text-xs w-48 focus:outline-none ${controlInputClass}`}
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
                            <table className="w-full text-xs">
                                {renderPatientSurveilansHeader(false)}
                                <tbody
                                    className={`divide-y ${
                                        isNight ? "divide-stone-800" : "divide-stone-200"
                                    }`}
                                >
                                    {loading && checklistRows.length === 0 ? (
                                        <tr>
                                            <td colSpan={21} className="py-6 text-center opacity-70">
                                                Memuat checklist surveilans...
                                            </td>
                                        </tr>
                                    ) : paginatedChecklist.length === 0 ? (
                                        <tr>
                                            <td colSpan={21} className="py-6 text-center opacity-70">
                                                No data available in table
                                            </td>
                                        </tr>
                                    ) : (
                                        paginatedChecklist.map((row, idx) => (
                                            <tr key={row.pasien_ranap_id}>
                                                <td className="py-2.5 px-2.5 text-center font-mono">
                                                    {checklistStartIdx + idx + 1}
                                                </td>
                                                <td className="py-2.5 px-3 font-medium whitespace-nowrap">
                                                    {row.nama_pasien}
                                                </td>
                                                <td className="py-2.5 px-3 font-mono text-center">
                                                    {row.nomor_rm}
                                                </td>
                                                {FLAG_KEYS.map((key) => (
                                                    <td
                                                        key={key}
                                                        className="py-2.5 px-2 text-center"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={Boolean(row[key])}
                                                            onChange={() =>
                                                                toggleFlag(
                                                                    row.pasien_ranap_id,
                                                                    key
                                                                )
                                                            }
                                                            aria-label={`${row.nama_pasien} ${key}`}
                                                            className="w-4 h-4 accent-[#2b7bba] cursor-pointer"
                                                        />
                                                    </td>
                                                ))}
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div>
                                Showing{" "}
                                {filteredChecklist.length === 0 ? 0 : checklistStartIdx + 1} to{" "}
                                {Math.min(
                                    checklistStartIdx + checklistPerPage,
                                    filteredChecklist.length
                                )}{" "}
                                of {filteredChecklist.length} entries
                            </div>
                            <div className="inline-flex rounded border overflow-hidden border-stone-400/60">
                                <button
                                    type="button"
                                    onClick={() => setChecklistPage((p) => Math.max(1, p - 1))}
                                    disabled={safeChecklistPage <= 1}
                                    className="px-3 py-1 disabled:opacity-50 cursor-pointer"
                                >
                                    Previous
                                </button>
                                <span className="px-3 py-1 bg-[#2b7bba] text-white font-bold border-x border-stone-400/60">
                                    {safeChecklistPage}
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setChecklistPage((p) =>
                                            Math.min(checklistTotalPages, p + 1)
                                        )
                                    }
                                    disabled={safeChecklistPage >= checklistTotalPages}
                                    className="px-3 py-1 disabled:opacity-50 cursor-pointer"
                                >
                                    Next
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                                type="button"
                                disabled={saving || checklistRows.length === 0}
                                onClick={handleSaveChecklist}
                                className="px-4 py-2 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-50"
                            >
                                <Save className="w-3.5 h-3.5" />
                                <span>{saving ? "Menyimpan..." : "Simpan"}</span>
                            </button>
                            <button
                                type="button"
                                disabled={saving}
                                onClick={handleResetChecklist}
                                className="px-4 py-2 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-50"
                            >
                                <X className="w-3.5 h-3.5" />
                                <span>Reset Data</span>
                            </button>
                        </div>
                    </>
                )}

                {/* TAB 2: HISTORY */}
                {activeTab === "history" && (
                    <>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <input
                                type="date"
                                value={historyDate}
                                onChange={(e) => setHistoryDate(e.target.value)}
                                aria-label="Tanggal History Surveilans"
                                className={`rounded border px-3 py-1.5 text-xs w-48 focus:outline-none ${controlInputClass}`}
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    setLoading(true);
                                    setHistoryPage(1);
                                    setAppliedHistoryDate(historyDate);
                                }}
                                className="px-4 py-1.5 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer"
                            >
                                <RefreshCw className="w-3.5 h-3.5" />
                                <span>Tampilkan</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="px-4 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer"
                            >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Cetak</span>
                            </button>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2">
                                <span>Show</span>
                                <select
                                    value={historyPerPage}
                                    onChange={(e) => {
                                        setHistoryPerPage(Number(e.target.value));
                                        setHistoryPage(1);
                                    }}
                                    className={`rounded border px-2 py-1 text-xs cursor-pointer ${controlInputClass}`}
                                >
                                    <option value={10}>10</option>
                                    <option value={25}>25</option>
                                    <option value={50}>50</option>
                                    <option value={100}>100</option>
                                </select>
                                <span>entries</span>
                            </div>

                            <div className="flex items-center gap-2">
                                <label htmlFor="surv-history-search">Search:</label>
                                <input
                                    id="surv-history-search"
                                    type="text"
                                    value={historySearch}
                                    onChange={(e) => {
                                        setHistorySearch(e.target.value);
                                        setHistoryPage(1);
                                    }}
                                    className={`rounded border px-2.5 py-1 text-xs w-48 focus:outline-none ${controlInputClass}`}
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
                            <table className="w-full text-xs">
                                {renderPatientSurveilansHeader(true)}
                                <tbody
                                    className={`divide-y ${
                                        isNight ? "divide-stone-800" : "divide-stone-200"
                                    }`}
                                >
                                    {loading && historyRows.length === 0 ? (
                                        <tr>
                                            <td colSpan={22} className="py-6 text-center opacity-70">
                                                Memuat history surveilans...
                                            </td>
                                        </tr>
                                    ) : paginatedHistory.length === 0 ? (
                                        <tr>
                                            <td colSpan={22} className="py-6 text-center opacity-70">
                                                No data available in table
                                            </td>
                                        </tr>
                                    ) : (
                                        paginatedHistory.map((row, idx) => (
                                            <tr key={row.pasien_ranap_id}>
                                                <td className="py-2.5 px-2.5 text-center font-mono">
                                                    {historyStartIdx + idx + 1}
                                                </td>
                                                <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                                                    {row.tanggal}
                                                </td>
                                                <td className="py-2.5 px-3 font-medium whitespace-nowrap">
                                                    {row.nama_pasien}
                                                </td>
                                                <td className="py-2.5 px-3 text-center font-mono">
                                                    {row.umur_tahun}
                                                </td>
                                                {FLAG_KEYS.map((key) => (
                                                    <td
                                                        key={key}
                                                        className="py-2.5 px-2 text-center font-bold text-emerald-500"
                                                    >
                                                        {row[key] ? "✓" : ""}
                                                    </td>
                                                ))}
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div>
                                Showing{" "}
                                {filteredHistory.length === 0 ? 0 : historyStartIdx + 1} to{" "}
                                {Math.min(
                                    historyStartIdx + historyPerPage,
                                    filteredHistory.length
                                )}{" "}
                                of {filteredHistory.length} entries
                            </div>
                            <div className="inline-flex rounded border overflow-hidden border-stone-400/60">
                                <button
                                    type="button"
                                    onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                                    disabled={safeHistoryPage <= 1}
                                    className="px-3 py-1 disabled:opacity-50 cursor-pointer"
                                >
                                    Previous
                                </button>
                                <span className="px-3 py-1 bg-[#2b7bba] text-white font-bold border-x border-stone-400/60">
                                    {safeHistoryPage}
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setHistoryPage((p) =>
                                            Math.min(historyTotalPages, p + 1)
                                        )
                                    }
                                    disabled={safeHistoryPage >= historyTotalPages}
                                    className="px-3 py-1 disabled:opacity-50 cursor-pointer"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </>
                )}

                {/* TAB 3: LAPORAN BULANAN */}
                {activeTab === "monthly" && (
                    <>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <input
                                type="month"
                                value={monthInput}
                                onChange={(e) => setMonthInput(e.target.value)}
                                aria-label="Pilih Bulan Laporan Surveilans"
                                className={`rounded border px-3 py-1.5 text-xs w-48 focus:outline-none ${controlInputClass}`}
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    setLoading(true);
                                    setMonthlyPage(1);
                                    setAppliedMonth(monthInput);
                                }}
                                className="px-4 py-1.5 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer"
                            >
                                <RefreshCw className="w-3.5 h-3.5" />
                                <span>Tampilkan</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="px-4 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer"
                            >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Cetak</span>
                            </button>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-2">
                                <span>Show</span>
                                <select
                                    value={monthlyPerPage}
                                    onChange={(e) => {
                                        setMonthlyPerPage(Number(e.target.value));
                                        setMonthlyPage(1);
                                    }}
                                    className={`rounded border px-2 py-1 text-xs cursor-pointer ${controlInputClass}`}
                                >
                                    <option value={10}>10</option>
                                    <option value={25}>25</option>
                                    <option value={50}>50</option>
                                    <option value={100}>100</option>
                                </select>
                                <span>entries</span>
                            </div>

                            <div className="flex items-center gap-2">
                                <label htmlFor="surv-monthly-search">Search:</label>
                                <input
                                    id="surv-monthly-search"
                                    type="text"
                                    value={monthlySearch}
                                    onChange={(e) => {
                                        setMonthlySearch(e.target.value);
                                        setMonthlyPage(1);
                                    }}
                                    className={`rounded border px-2.5 py-1 text-xs w-48 focus:outline-none ${controlInputClass}`}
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
                            <table className="w-full text-xs">
                                <thead className="text-[11px] font-bold uppercase text-center border-b border-stone-400/50">
                                    <tr>
                                        <th rowSpan={2} className={`py-2 px-3 border-r border-stone-300/60 ${creamHead}`}>
                                            TANGGAL
                                        </th>
                                        <th rowSpan={2} className={`py-2 px-3 border-r border-stone-300/60 whitespace-nowrap ${creamHead}`}>
                                            JML PASIEN
                                        </th>
                                        <th rowSpan={2} className={`py-2 px-3 border-r border-stone-300/60 whitespace-nowrap ${creamHead}`}>
                                            RAWAT INAP
                                        </th>
                                        <th colSpan={4} className={`py-2 px-2 border-b border-r border-white/40 ${orangeHead}`}>
                                            TERPASANG
                                        </th>
                                        <th colSpan={6} className={`py-2 px-2 border-b ${yellowHead}`}>
                                            INFEKSI RUMAH SAKIT
                                        </th>
                                    </tr>
                                    <tr>
                                        <th className={`py-1.5 px-3 border-r border-white/40 ${orangeHead}`}>UC</th>
                                        <th className={`py-1.5 px-3 border-r border-white/40 ${orangeHead}`}>CVL</th>
                                        <th className={`py-1.5 px-3 border-r border-white/40 ${orangeHead}`}>ETT</th>
                                        <th className={`py-1.5 px-3 border-r border-white/40 ${orangeHead}`}>IVL</th>
                                        <th className={`py-1.5 px-3 border-r border-stone-400/40 ${yellowHead}`}>ISK</th>
                                        <th className={`py-1.5 px-3 border-r border-stone-400/40 ${yellowHead}`}>IADP</th>
                                        <th className={`py-1.5 px-3 border-r border-stone-400/40 ${yellowHead}`}>VAP</th>
                                        <th className={`py-1.5 px-3 border-r border-stone-400/40 ${yellowHead}`}>PLEBITIS</th>
                                        <th className={`py-1.5 px-3 border-r border-stone-400/40 ${yellowHead}`}>IDO</th>
                                        <th className={`py-1.5 px-3 ${yellowHead}`}>DEKUBITUS</th>
                                    </tr>
                                </thead>
                                <tbody
                                    className={`divide-y ${
                                        isNight ? "divide-stone-800" : "divide-stone-200"
                                    }`}
                                >
                                    {loading && monthlyRows.length === 0 ? (
                                        <tr>
                                            <td colSpan={13} className="py-6 text-center opacity-70">
                                                Memuat laporan bulanan surveilans...
                                            </td>
                                        </tr>
                                    ) : paginatedMonthly.length === 0 ? (
                                        <tr>
                                            <td colSpan={13} className="py-6 text-center opacity-70">
                                                No data available in table
                                            </td>
                                        </tr>
                                    ) : (
                                        paginatedMonthly.map((row) => (
                                            <tr key={row.hari} className="font-mono">
                                                <td className="py-2.5 px-3">{row.hari}</td>
                                                <td className="py-2.5 px-3">{row.jml_pasien}</td>
                                                <td className="py-2.5 px-3">{row.rawat_inap}</td>
                                                <td className="py-2.5 px-3">{row.uc}</td>
                                                <td className="py-2.5 px-3">{row.cvl}</td>
                                                <td className="py-2.5 px-3">{row.ett}</td>
                                                <td className="py-2.5 px-3">{row.ivl}</td>
                                                <td className="py-2.5 px-3">{row.isk}</td>
                                                <td className="py-2.5 px-3">{row.iadp}</td>
                                                <td className="py-2.5 px-3">{row.vap}</td>
                                                <td className="py-2.5 px-3">{row.plebitis}</td>
                                                <td className="py-2.5 px-3">{row.ido}</td>
                                                <td className="py-2.5 px-3">{row.dekubitus}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                                <tfoot className="font-bold font-mono">
                                    <tr className="border-t-2 border-stone-400/60">
                                        <td colSpan={2} className={`py-2.5 px-3 text-center font-sans ${creamHead}`}>
                                            Jumlah
                                        </td>
                                        <td className={`py-2.5 px-3 ${creamHead}`}>
                                            {monthlyTotals.sum.rawat_inap}
                                        </td>
                                        <td className={`py-2.5 px-3 ${orangeHead}`}>{monthlyTotals.sum.uc}</td>
                                        <td className={`py-2.5 px-3 ${orangeHead}`}>{monthlyTotals.sum.cvl}</td>
                                        <td className={`py-2.5 px-3 ${orangeHead}`}>{monthlyTotals.sum.ett}</td>
                                        <td className={`py-2.5 px-3 ${orangeHead}`}>{monthlyTotals.sum.ivl}</td>
                                        <td className={`py-2.5 px-3 ${yellowHead}`}>{monthlyTotals.sum.isk}</td>
                                        <td className={`py-2.5 px-3 ${yellowHead}`}>{monthlyTotals.sum.iadp}</td>
                                        <td className={`py-2.5 px-3 ${yellowHead}`}>{monthlyTotals.sum.vap}</td>
                                        <td className={`py-2.5 px-3 ${yellowHead}`}>{monthlyTotals.sum.plebitis}</td>
                                        <td className={`py-2.5 px-3 ${yellowHead}`}>{monthlyTotals.sum.ido}</td>
                                        <td className={`py-2.5 px-3 ${yellowHead}`}>{monthlyTotals.sum.dekubitus}</td>
                                    </tr>
                                    <tr className="border-t border-stone-400/50">
                                        <td colSpan={7} className={`py-2.5 px-3 text-right font-sans ${creamHead}`}>
                                            Angka HAI&apos;s
                                        </td>
                                        <td className={`py-2.5 px-3 ${creamHead}`}>{monthlyTotals.hais.isk}</td>
                                        <td className={`py-2.5 px-3 ${creamHead}`}>{monthlyTotals.hais.iadp}</td>
                                        <td className={`py-2.5 px-3 ${creamHead}`}>{monthlyTotals.hais.vap}</td>
                                        <td className={`py-2.5 px-3 ${creamHead}`}>{monthlyTotals.hais.plebitis}</td>
                                        <td className={`py-2.5 px-3 ${creamHead}`}>{monthlyTotals.hais.ido}</td>
                                        <td className={`py-2.5 px-3 ${creamHead}`}>{monthlyTotals.hais.dekubitus}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div>
                                Showing{" "}
                                {filteredMonthly.length === 0 ? 0 : monthlyStartIdx + 1} to{" "}
                                {Math.min(monthlyStartIdx + monthlyPerPage, filteredMonthly.length)}{" "}
                                of {filteredMonthly.length} entries
                            </div>
                            <div className="inline-flex rounded border overflow-hidden border-stone-400/60">
                                <button
                                    type="button"
                                    onClick={() => setMonthlyPage((p) => Math.max(1, p - 1))}
                                    disabled={safeMonthlyPage <= 1}
                                    className="px-3 py-1 disabled:opacity-50 cursor-pointer"
                                >
                                    Previous
                                </button>
                                <span className="px-3 py-1 bg-[#2b7bba] text-white font-bold border-x border-stone-400/60">
                                    {safeMonthlyPage}
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setMonthlyPage((p) => Math.min(monthlyTotalPages, p + 1))
                                    }
                                    disabled={safeMonthlyPage >= monthlyTotalPages}
                                    className="px-3 py-1 disabled:opacity-50 cursor-pointer"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
