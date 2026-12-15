"use client";

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Search, User, X, FileCheck2 } from "lucide-react";
import type { PasienSearchItem } from "@/app/api/keperawatan/pasien-search/route";

type PencarianPasienSectionProps = {
    isNight: boolean;
    title?: string;
};

export default function PencarianPasienSection({
    isNight,
    title = "SEP",
}: PencarianPasienSectionProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [searchText, setSearchText] = useState("");
    const [results, setResults] = useState<PasienSearchItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedPatient, setSelectedPatient] = useState<PasienSearchItem | null>(null);

    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === "Escape") setIsOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleEscape);
            if (debounceRef.current) clearTimeout(debounceRef.current);
        };
    }, []);

    const fetchPatients = async (query: string) => {
        setLoading(true);
        try {
            const res = await fetch(
                `/api/keperawatan/pasien-search?q=${encodeURIComponent(query)}`,
                { cache: "no-store" }
            );
            if (!res.ok) return;
            const data = (await res.json()) as { items?: PasienSearchItem[] };
            if (Array.isArray(data.items)) {
                setResults(data.items);
            }
        } catch (err) {
            console.error("Gagal mencari data pasien:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenDropdown = () => {
        const nextOpen = !isOpen;
        setIsOpen(nextOpen);
        if (nextOpen) {
            fetchPatients(searchText);
            setTimeout(() => inputRef.current?.focus(), 0);
        }
    };

    const handleSearchInput = (value: string) => {
        setSearchText(value);
        if (!isOpen) setIsOpen(true);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            fetchPatients(value);
        }, 250);
    };

    const handleSelectPatient = (patient: PasienSearchItem) => {
        setSelectedPatient(patient);
        setIsOpen(false);
    };

    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation();
        setSelectedPatient(null);
        setSearchText("");
        setResults([]);
    };

    const panelClass = isNight
        ? "skeuo-metal-dark text-stone-200 border border-stone-800"
        : "skeuo-metal-light text-stone-800 border border-stone-400";

    const boxClass = isNight
        ? "bg-[#171b1f] text-stone-100 border-stone-700"
        : "bg-white text-stone-800 border-stone-300";

    return (
        <div className="space-y-5">
            {/* BOX PENCARIAN DATA PASIEN (BORDER ATAS MERAH) */}
            <div className={`rounded-xl border-t-4 border-t-red-500 ${panelClass}`}>
                <div className="p-5 space-y-2.5" ref={containerRef}>
                    <label
                        htmlFor="pencarian-data-pasien-input"
                        className="block text-xs font-bold"
                    >
                        Pencarian Data Pasien:
                    </label>

                    <div className="relative">
                        {/* Trigger / Select2 Box */}
                        <div
                            onClick={handleOpenDropdown}
                            role="combobox"
                            aria-expanded={isOpen}
                            aria-controls="pencarian-pasien-listbox"
                            tabIndex={0}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    handleOpenDropdown();
                                }
                            }}
                            className={`w-full rounded border px-3 py-2 text-xs flex items-center justify-between gap-2 cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-[#5bc0eb]/60 ${boxClass}`}
                        >
                            <span
                                className={`truncate ${
                                    selectedPatient
                                        ? "font-medium"
                                        : isNight
                                          ? "text-stone-400"
                                          : "text-stone-400"
                                }`}
                            >
                                {selectedPatient
                                    ? `${selectedPatient.no_rm} — ${selectedPatient.nama_lengkap}`
                                    : "masukkan nama / nomor rm"}
                            </span>

                            <div className="flex items-center gap-1.5 shrink-0">
                                {selectedPatient && (
                                    <button
                                        type="button"
                                        onClick={handleClear}
                                        className="p-0.5 rounded hover:bg-stone-500/20 text-stone-400 hover:text-red-400 cursor-pointer"
                                        aria-label="Hapus pilihan pasien"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                )}
                                <ChevronDown
                                    className={`w-4 h-4 text-stone-400 transition-transform duration-200 ${
                                        isOpen ? "rotate-180" : ""
                                    }`}
                                />
                            </div>
                        </div>

                        {/* Dropdown Pencarian Select2 */}
                        {isOpen && (
                            <div
                                id="pencarian-pasien-listbox"
                                role="listbox"
                                className={`absolute left-0 right-0 mt-1 rounded-md border shadow-xl z-40 overflow-hidden ${boxClass}`}
                            >
                                <div
                                    className={`p-2 border-b flex items-center gap-2 ${
                                        isNight ? "border-stone-700" : "border-stone-200"
                                    }`}
                                >
                                    <Search className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                                    <input
                                        id="pencarian-data-pasien-input"
                                        ref={inputRef}
                                        type="text"
                                        value={searchText}
                                        onChange={(e) => handleSearchInput(e.target.value)}
                                        placeholder="Ketik nama pasien, nomor RM, atau NIK..."
                                        className="w-full bg-transparent text-xs focus:outline-none"
                                    />
                                </div>

                                <div className="max-h-64 overflow-y-auto divide-y divide-stone-500/15">
                                    {loading ? (
                                        <div className="px-3 py-3 text-xs opacity-70">
                                            Mencari data di tabel pasien...
                                        </div>
                                    ) : results.length === 0 ? (
                                        <div className="px-3 py-3 text-xs opacity-70">
                                            Data pasien tidak ditemukan di database (`public.pasien`).
                                        </div>
                                    ) : (
                                        results.map((patient) => (
                                            <button
                                                key={patient.no_rm}
                                                type="button"
                                                role="option"
                                                aria-selected={
                                                    selectedPatient?.no_rm === patient.no_rm
                                                }
                                                onClick={() => handleSelectPatient(patient)}
                                                className={`w-full px-3 py-2.5 text-left text-xs flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                                                    isNight
                                                        ? "hover:bg-[#5bc0eb]/15"
                                                        : "hover:bg-sky-50"
                                                }`}
                                            >
                                                <div className="min-w-0">
                                                    <div className="font-bold truncate">
                                                        {patient.nama_lengkap}
                                                    </div>
                                                    <div className="text-[11px] font-mono opacity-75">
                                                        RM: {patient.no_rm}
                                                        {patient.no_identitas
                                                            ? ` • NIK: ${patient.no_identitas}`
                                                            : ""}
                                                        {patient.tanggal_lahir
                                                            ? ` • Lahir: ${patient.tanggal_lahir}`
                                                            : ""}
                                                    </div>
                                                </div>
                                                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#2b7bba]/15 text-[#2b7bba] shrink-0">
                                                    Pilih
                                                </span>
                                            </button>
                                        ))
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* DETAIL PASIEN & DATA SEP KETIKA PASIEN DIPILIH */}
            {selectedPatient && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className={`lg:col-span-5 rounded-xl overflow-hidden ${panelClass}`}>
                        <div
                            className={`px-4 py-3 border-b flex items-center gap-2 font-bold text-xs uppercase ${
                                isNight
                                    ? "bg-black/40 border-stone-800 text-stone-100"
                                    : "bg-stone-300/80 border-stone-400 text-stone-800"
                            }`}
                        >
                            <User className="w-4 h-4 text-[#5bc0eb]" />
                            <span>Identitas Pasien</span>
                        </div>
                        <div className="p-4">
                            <div className={`rounded-lg overflow-hidden border text-xs ${boxClass}`}>
                                <table className="w-full border-collapse">
                                    <tbody>
                                        {[
                                            ["No. RM", selectedPatient.no_rm],
                                            ["NIK", selectedPatient.no_identitas || "-"],
                                            ["Nama Lengkap", selectedPatient.nama_lengkap],
                                            [
                                                "TTL",
                                                [
                                                    selectedPatient.tempat_lahir,
                                                    selectedPatient.tanggal_lahir,
                                                ]
                                                    .filter(Boolean)
                                                    .join(", ") || "-",
                                            ],
                                            ["Jenis Kelamin", selectedPatient.jenis_kelamin || "-"],
                                            ["No. Telepon", selectedPatient.no_telepon || "-"],
                                            ["Alamat", selectedPatient.alamat || "-"],
                                            [
                                                "Penanggung Jawab",
                                                selectedPatient.nama_pj
                                                    ? `${selectedPatient.nama_pj} (${selectedPatient.hubungan_pj || "-"})`
                                                    : "-",
                                            ],
                                        ].map(([label, value]) => (
                                            <tr
                                                key={label}
                                                className={`border-b last:border-b-0 ${
                                                    isNight
                                                        ? "border-stone-800"
                                                        : "border-stone-200"
                                                }`}
                                            >
                                                <td className="w-36 px-3 py-2 font-bold opacity-80">
                                                    {label}
                                                </td>
                                                <td className="px-3 py-2 font-mono">: {value}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <div className={`lg:col-span-7 rounded-xl overflow-hidden ${panelClass}`}>
                        <div
                            className={`px-4 py-3 border-b flex items-center justify-between font-bold text-xs uppercase ${
                                isNight
                                    ? "bg-black/40 border-stone-800 text-stone-100"
                                    : "bg-stone-300/80 border-stone-400 text-stone-800"
                            }`}
                        >
                            <div className="flex items-center gap-2">
                                <FileCheck2 className="w-4 h-4 text-emerald-400" />
                                <span>Riwayat {title} Pasien</span>
                            </div>
                            <span className="font-mono text-[11px] text-[#5bc0eb]">
                                RM: {selectedPatient.no_rm}
                            </span>
                        </div>
                        <div className="p-4">
                            <div className={`rounded-lg overflow-x-auto border ${boxClass}`}>
                                <table className="w-full text-left text-xs">
                                    <thead className="bg-stone-700 text-white font-bold">
                                        <tr>
                                            <th className="py-2.5 px-3">No</th>
                                            <th className="py-2.5 px-3">No. SEP</th>
                                            <th className="py-2.5 px-3">Tgl. SEP</th>
                                            <th className="py-2.5 px-3">Poli Tujuan</th>
                                            <th className="py-2.5 px-3">No. Rujukan</th>
                                            <th className="py-2.5 px-3">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td
                                                colSpan={6}
                                                className="py-6 px-4 text-center opacity-70"
                                            >
                                                Belum ada data {title} untuk pasien{" "}
                                                {selectedPatient.nama_lengkap}.
                                            </td>
                                        </tr>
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
