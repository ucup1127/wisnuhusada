"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { fireSkeuoSwal } from "../../utils/swalSkeuo";
import { Users, Search, ChevronDown, ArrowRightLeft, LogOut } from "lucide-react";
import type {
    BangsalBed,
    BangsalPatient,
    BangsalRoom,
} from "@/app/api/keperawatan/bangsal/route";
import { InfoBangsalModal, PermintaanBangsalModal } from "./BangsalModals";
import BangsalHistoriView from "./BangsalHistoriView";

type BangsalSectionProps = {
    isNight: boolean;
};

function getTodayIndoLabel(): string {
    return new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Jakarta",
    });
}

export default function BangsalSection({ isNight }: BangsalSectionProps) {
    const [rooms, setRooms] = useState<BangsalRoom[]>([]);
    const [selectedRoom, setSelectedRoom] = useState("");
    const [patients, setPatients] = useState<BangsalPatient[]>([]);
    const [beds, setBeds] = useState<BangsalBed[]>([]);
    const [loading, setLoading] = useState(true);

    // Select2 Pilih Pasien
    const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [pickerSearch, setPickerSearch] = useState("");
    const pickerRef = useRef<HTMLDivElement>(null);

    // Sub-views & Modals
    const [subView, setSubView] = useState<"main" | "histori" | "histori_pindah">("main");
    const [activeModal, setActiveModal] = useState<
        null | "permintaan_ranap" | "permintaan_pindah" | "info_bangsal"
    >(null);

    // Pindah ruang state ketika pasien terpilih
    const [targetRoom, setTargetRoom] = useState("");
    const [targetBed, setTargetBed] = useState("Bed 1");
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        const handleOutside = (e: MouseEvent) => {
            if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
                setPickerOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, []);

    const reloadMainData = async (roomCode = selectedRoom) => {
        const params = new URLSearchParams({ mode: "main" });
        if (roomCode) params.set("kode_ruang", roomCode);
        const res = await fetch(`/api/keperawatan/bangsal?${params.toString()}`, {
            cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
            rooms?: BangsalRoom[];
            activeKodeRuang?: string;
            patients?: BangsalPatient[];
            beds?: BangsalBed[];
        };
        if (Array.isArray(data.rooms)) setRooms(data.rooms);
        if (data.activeKodeRuang && !roomCode) setSelectedRoom(data.activeKodeRuang);
        if (Array.isArray(data.patients)) setPatients(data.patients);
        if (Array.isArray(data.beds)) setBeds(data.beds);
    };

    useEffect(() => {
        let active = true;
        const params = new URLSearchParams({ mode: "main" });
        if (selectedRoom) params.set("kode_ruang", selectedRoom);

        fetch(`/api/keperawatan/bangsal?${params.toString()}`, { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : null))
            .then(
                (
                    data: {
                        rooms?: BangsalRoom[];
                        activeKodeRuang?: string;
                        patients?: BangsalPatient[];
                        beds?: BangsalBed[];
                    } | null
                ) => {
                    if (!active || !data) return;
                    if (Array.isArray(data.rooms)) setRooms(data.rooms);
                    if (data.activeKodeRuang && !selectedRoom) {
                        setSelectedRoom(data.activeKodeRuang);
                    }
                    if (Array.isArray(data.patients)) setPatients(data.patients);
                    if (Array.isArray(data.beds)) setBeds(data.beds);
                }
            )
            .catch((err) => {
                console.error("Gagal memuat data bangsal:", err);
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [selectedRoom]);

    const filteredPickerPatients = useMemo(() => {
        const q = pickerSearch.trim().toLowerCase();
        if (!q) return patients;
        return patients.filter(
            (p) =>
                p.nomor_rm.toLowerCase().includes(q) ||
                p.nama_pasien.toLowerCase().includes(q) ||
                p.no_admisi.toLowerCase().includes(q)
        );
    }, [patients, pickerSearch]);

    const activePatient = useMemo(
        () => patients.find((p) => p.id === selectedPatientId) ?? null,
        [patients, selectedPatientId]
    );

    const activeRoom = rooms.find((r) => r.kode_ruang === selectedRoom);
    const activeRoomCode = activeRoom?.kode_ruang || selectedRoom || "104";
    const activeRoomName = activeRoom?.nama_ruang || "Kelas 3 Ruang Dahlia";

    const handlePindahRuang = async () => {
        if (!activePatient || !targetRoom) return;
        const confirm = await fireSkeuoSwal(isNight, {
            title: "Pindahkan Pasien?",
            html: `Pindahkan <b>${activePatient.nama_pasien}</b> ke ruang <b>${targetRoom}</b> (${targetBed})?`,
            icon: "question",
            tone: "primary",
            showCancelButton: true,
            confirmButtonText: "Ya, Pindahkan",
            cancelButtonText: "Batal",
            reverseButtons: true,
        });
        if (!confirm.isConfirmed) return;

        setProcessing(true);
        try {
            const res = await fetch("/api/keperawatan/bangsal", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "pindah_ruang",
                    patientId: activePatient.id,
                    targetKodeRuang: targetRoom,
                    targetBedName: targetBed,
                }),
            });
            if (res.ok) {
                setSelectedPatientId(null);
                await reloadMainData(selectedRoom);
                await fireSkeuoSwal(isNight, {
                    icon: "success",
                    title: "Berhasil Dipindahkan",
                    text: `${activePatient.nama_pasien} dipindahkan ke ruang ${targetRoom}.`,
                    timer: 1600,
                    showConfirmButton: false,
                });
            }
        } finally {
            setProcessing(false);
        }
    };

    const handlePulangkan = async () => {
        if (!activePatient) return;
        const confirm = await fireSkeuoSwal(isNight, {
            title: "Pulangkan Pasien dari Bangsal?",
            html: `Apakah pasien <b>${activePatient.nama_pasien}</b> (${activePatient.nomor_rm}) akan dipulangkan?`,
            icon: "warning",
            tone: "danger",
            showCancelButton: true,
            confirmButtonText: "Ya, Pulangkan!",
            cancelButtonText: "Batal",
            reverseButtons: true,
        });
        if (!confirm.isConfirmed) return;

        setProcessing(true);
        try {
            const res = await fetch("/api/keperawatan/bangsal", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    action: "pulangkan",
                    patientId: activePatient.id,
                }),
            });
            if (res.ok) {
                setSelectedPatientId(null);
                await reloadMainData(selectedRoom);
                await fireSkeuoSwal(isNight, {
                    icon: "success",
                    title: "Pasien Pulang",
                    text: `${activePatient.nama_pasien} dicatat pulang dan masuk Histori Pasien.`,
                    timer: 1700,
                    showConfirmButton: false,
                });
            }
        } finally {
            setProcessing(false);
        }
    };

    if (subView === "histori" || subView === "histori_pindah") {
        return (
            <BangsalHistoriView
                variant={subView}
                kodeRuang={activeRoomCode}
                isNight={isNight}
                onBack={() => setSubView("main")}
            />
        );
    }

    const panelClass = isNight
        ? "skeuo-metal-dark text-stone-200 border border-stone-800"
        : "skeuo-metal-light text-stone-800 border border-stone-400";

    const boxClass = isNight
        ? "bg-[#171b1f] text-stone-100 border-stone-700"
        : "bg-white text-stone-800 border-stone-300";

    const patientRows: { label: string; value: string }[] = [
        { label: "No Admisi", value: activePatient?.no_admisi || "" },
        { label: "Tgl Admisi", value: activePatient?.tgl_admisi || "" },
        { label: "DPH", value: activePatient?.dph || "" },
        { label: "Nomor Rm", value: activePatient?.nomor_rm || "" },
        { label: "Status Billing", value: activePatient?.status_billing || "" },
        { label: "Nama Lengkap", value: activePatient?.nama_pasien || "" },
        { label: "Tgl Lahir", value: activePatient?.tgl_lahir || "" },
        {
            label: "Umur Sekarang",
            value: activePatient ? `${activePatient.umur_tahun} Tahun` : "",
        },
        { label: "Jenis Kelamin", value: activePatient?.jenis_kelamin || "" },
        { label: "BED Terakhir", value: activePatient?.bed_terakhir || "" },
        { label: "Kiriman", value: activePatient?.kiriman || "" },
        { label: "DPJP", value: activePatient?.dpjp || "" },
        { label: "Idpayor", value: activePatient?.idpayor || "" },
        { label: "Noka Payor", value: activePatient?.noka_payor || "" },
        { label: "An Payor", value: activePatient?.an_payor || "" },
        { label: "No Sep", value: activePatient?.no_sep || "" },
        { label: "Alamat", value: activePatient?.alamat || "" },
    ];

    return (
        <>
            <div className="space-y-5">
                {/* PANEL ATAS: PILIH RUANG & 5 TOMBOL AKSI BANGSAL */}
                <div className={`rounded-xl overflow-hidden border-t-4 border-t-sky-500 ${panelClass}`}>
                    <div
                        className={`px-5 py-3 border-b text-sm font-medium ${
                            isNight
                                ? "border-stone-800 bg-black/30"
                                : "border-stone-300 bg-white/60"
                        }`}
                    >
                        [{activeRoomCode}] {activeRoomName} [{getTodayIndoLabel()}]
                    </div>

                    <div className="p-5 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                            <label
                                htmlFor="bangsal-pilih-ruang"
                                className="sm:col-span-1 text-xs font-bold leading-tight"
                            >
                                Pilih Ruang
                            </label>
                            <div className="sm:col-span-4">
                                <select
                                    id="bangsal-pilih-ruang"
                                    value={selectedRoom}
                                    onChange={(e) => {
                                        setLoading(true);
                                        setSelectedRoom(e.target.value);
                                        setSelectedPatientId(null);
                                    }}
                                    className={`w-full rounded border px-3 py-2 text-xs focus:outline-none cursor-pointer ${boxClass}`}
                                >
                                    {rooms.map((r) => (
                                        <option key={r.id} value={r.kode_ruang}>
                                            {r.kode_ruang} - {r.nama_ruang}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setActiveModal("permintaan_ranap")}
                                className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow cursor-pointer"
                            >
                                Permintaan Rawat Inap
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveModal("permintaan_pindah")}
                                className="px-4 py-2 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-semibold shadow cursor-pointer"
                            >
                                Permintaan Pindah Bed / Ruang
                            </button>
                            <button
                                type="button"
                                onClick={() => setSubView("histori")}
                                className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow cursor-pointer"
                            >
                                Histori Pasien
                            </button>
                            <button
                                type="button"
                                onClick={() => setSubView("histori_pindah")}
                                className="px-4 py-2 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-semibold shadow cursor-pointer"
                            >
                                Pasien pindah ruang
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveModal("info_bangsal")}
                                className="px-4 py-2 rounded bg-[#00c0ef] hover:bg-[#00a7d0] text-white text-xs font-semibold shadow cursor-pointer"
                            >
                                Info Bangsal
                            </button>
                        </div>
                    </div>
                </div>

                {/* PANEL BAWAH: DATA PASIEN (KIRI) & PILIH PASIEN (KANAN) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* KIRI: DATA PASIEN 17 BARIS */}
                    <div
                        className={`lg:col-span-3 rounded-xl overflow-hidden border-t-4 border-t-emerald-600 ${panelClass}`}
                    >
                        <div
                            className={`px-4 py-3 border-b flex items-center gap-2 font-bold text-sm ${
                                isNight
                                    ? "border-stone-800 bg-black/30"
                                    : "border-stone-300 bg-white/60"
                            }`}
                        >
                            <Users className="w-4 h-4 text-[#5bc0eb]" />
                            <span>Data Pasien</span>
                        </div>
                        <div className="p-3">
                            <table className="w-full text-xs border-collapse">
                                <tbody>
                                    {patientRows.map((row) => (
                                        <tr
                                            key={row.label}
                                            className={`border-b last:border-b-0 ${
                                                isNight
                                                    ? "border-stone-800 odd:bg-white/[0.02]"
                                                    : "border-stone-200 odd:bg-stone-100/70"
                                            }`}
                                        >
                                            <td className="w-28 px-2.5 py-2 font-bold align-top">
                                                {row.label}
                                            </td>
                                            <td className="px-2.5 py-2 font-mono align-top break-words">
                                                {row.value}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* KANAN: SELECT2 PILIH PASIEN & WORKSPACE */}
                    <div
                        className={`lg:col-span-9 rounded-xl border-t-4 border-t-sky-500 ${panelClass}`}
                    >
                        <div
                            className={`px-5 py-3 border-b flex flex-wrap items-center justify-between gap-3 ${
                                isNight
                                    ? "border-stone-800 bg-black/30"
                                    : "border-stone-300 bg-white/60"
                            }`}
                        >
                            <span className="text-xs font-mono opacity-75">
                                {loading
                                    ? "Memuat pasien..."
                                    : `${patients.length} pasien dirawat di ${activeRoomName} (${beds.length} bed)`}
                            </span>

                            {/* Select2 -- Pilih Pasien -- + Tombol Cari */}
                            <div className="flex items-center gap-1" ref={pickerRef}>
                                <div className="relative w-64 sm:w-72">
                                    <div
                                        onClick={() => setPickerOpen((p) => !p)}
                                        className={`w-full rounded-l border px-3 py-1.5 text-xs flex items-center justify-between cursor-pointer ${boxClass}`}
                                    >
                                        <span className="truncate">
                                            {activePatient
                                                ? `${activePatient.nomor_rm} - ${activePatient.nama_pasien}`
                                                : "-- Pilih Pasien --"}
                                        </span>
                                        <ChevronDown className="w-4 h-4 text-stone-400 shrink-0" />
                                    </div>

                                    {pickerOpen && (
                                        <div
                                            className={`absolute left-0 right-0 mt-1 rounded border shadow-xl z-40 overflow-hidden ${boxClass}`}
                                        >
                                            <div className="p-2 border-b border-stone-500/20 flex items-center gap-2">
                                                <Search className="w-3.5 h-3.5 text-stone-400" />
                                                <input
                                                    type="text"
                                                    value={pickerSearch}
                                                    onChange={(e) =>
                                                        setPickerSearch(e.target.value)
                                                    }
                                                    placeholder="Cari RM / nama pasien..."
                                                    className="w-full bg-transparent text-xs focus:outline-none"
                                                />
                                            </div>
                                            <div className="max-h-56 overflow-y-auto divide-y divide-stone-500/15">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedPatientId(null);
                                                        setPickerOpen(false);
                                                    }}
                                                    className="w-full px-3 py-2 text-left text-xs bg-[#2b7bba] text-white font-semibold cursor-pointer"
                                                >
                                                    -- Pilih Pasien --
                                                </button>
                                                {filteredPickerPatients.length === 0 ? (
                                                    <div className="px-3 py-2.5 text-xs opacity-70">
                                                        Tidak ada pasien dirawat di ruang ini.
                                                    </div>
                                                ) : (
                                                    filteredPickerPatients.map((p) => (
                                                        <button
                                                            key={p.id}
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedPatientId(p.id);
                                                                setPickerOpen(false);
                                                            }}
                                                            className={`w-full px-3 py-2 text-left text-xs cursor-pointer ${
                                                                isNight
                                                                    ? "hover:bg-white/10"
                                                                    : "hover:bg-sky-50"
                                                            }`}
                                                        >
                                                            {p.nomor_rm} - {p.nama_pasien}
                                                        </button>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setPickerOpen((p) => !p)}
                                    className="px-3 py-1.5 rounded-r bg-[#00c0ef] hover:bg-[#00a7d0] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                                >
                                    <Search className="w-3.5 h-3.5" />
                                    <span>Cari</span>
                                </button>
                            </div>
                        </div>

                        <div className="p-6 min-h-[280px] flex flex-col justify-center">
                            {!activePatient ? (
                                <div className="text-center text-lg opacity-65 py-16">
                                    Belum ada pasien yang dipilih
                                </div>
                            ) : (
                                <div className="space-y-5">
                                    <div
                                        className={`rounded-lg border p-4 flex flex-wrap items-center justify-between gap-3 ${boxClass}`}
                                    >
                                        <div>
                                            <div className="text-sm font-bold">
                                                {activePatient.nama_pasien} ({activePatient.nomor_rm})
                                            </div>
                                            <div className="text-xs opacity-75 mt-0.5">
                                                DPJP: {activePatient.dpjp} • Payor:{" "}
                                                {activePatient.idpayor} • Bed:{" "}
                                                {activePatient.bed_terakhir}
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={processing}
                                            onClick={handlePulangkan}
                                            className="px-4 py-2 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-50"
                                        >
                                            <LogOut className="w-3.5 h-3.5" />
                                            <span>Pulangkan Pasien</span>
                                        </button>
                                    </div>

                                    {/* Pindah Ruang / Bed */}
                                    <div className={`rounded-lg border p-4 space-y-3 ${boxClass}`}>
                                        <h4 className="text-xs font-bold uppercase flex items-center gap-1.5">
                                            <ArrowRightLeft className="w-4 h-4 text-[#2b7bba]" />
                                            <span>Pindah Ruang / Bed Pasien</span>
                                        </h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                                            <div className="space-y-1">
                                                <label className="text-xs font-bold block">
                                                    Ruang Tujuan
                                                </label>
                                                <select
                                                    value={targetRoom}
                                                    onChange={(e) => setTargetRoom(e.target.value)}
                                                    className={`w-full rounded border px-3 py-2 text-xs ${boxClass}`}
                                                >
                                                    <option value="">--Pilih Bangsal--</option>
                                                    {rooms
                                                        .filter(
                                                            (r) => r.kode_ruang !== activeRoomCode
                                                        )
                                                        .map((r) => (
                                                            <option
                                                                key={r.kode_ruang}
                                                                value={r.kode_ruang}
                                                            >
                                                                {r.kode_ruang} - {r.nama_ruang}
                                                            </option>
                                                        ))}
                                                </select>
                                            </div>

                                            <div className="space-y-1">
                                                <label className="text-xs font-bold block">
                                                    Bed Tujuan
                                                </label>
                                                <select
                                                    value={targetBed}
                                                    onChange={(e) => setTargetBed(e.target.value)}
                                                    className={`w-full rounded border px-3 py-2 text-xs ${boxClass}`}
                                                >
                                                    <option value="Bed 1">Bed 1</option>
                                                    <option value="Bed 2">Bed 2</option>
                                                    <option value="Bed 3">Bed 3</option>
                                                </select>
                                            </div>

                                            <button
                                                type="button"
                                                disabled={processing || !targetRoom}
                                                onClick={handlePindahRuang}
                                                className="px-4 py-2 rounded bg-[#2b7bba] hover:bg-[#2469a0] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                                            >
                                                Proses Pindah Ruang
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {activeModal === "permintaan_ranap" && (
                <PermintaanBangsalModal
                    jenis="rawat_inap"
                    isNight={isNight}
                    onClose={() => setActiveModal(null)}
                    onAccepted={() => reloadMainData(selectedRoom)}
                />
            )}
            {activeModal === "permintaan_pindah" && (
                <PermintaanBangsalModal
                    jenis="pindah_bed"
                    isNight={isNight}
                    onClose={() => setActiveModal(null)}
                    onAccepted={() => reloadMainData(selectedRoom)}
                />
            )}
            {activeModal === "info_bangsal" && (
                <InfoBangsalModal
                    rooms={rooms}
                    initialRoomCode={activeRoomCode}
                    isNight={isNight}
                    onClose={() => setActiveModal(null)}
                />
            )}
        </>
    );
}
