"use client";

import React from "react";
import { ClipboardList, Printer, X } from "lucide-react";
import type { AsuhanKeperawatanItem } from "@/app/api/keperawatan/asuhan-keperawatan/route";

type AsuhanKeperawatanDetailModalProps = {
    isNight: boolean;
    item: AsuhanKeperawatanItem;
    onClose: () => void;
};

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function formatMultilineHtml(text: string): string {
    return escapeHtml(text || "-").replace(/\r?\n/g, "<br/>");
}

function getStatusBadgeClass(status: string): string {
    if (status === "Teratasi") {
        return "bg-emerald-500/15 text-emerald-500 border-emerald-500/40";
    }
    if (status === "Belum Teratasi") {
        return "bg-red-500/15 text-red-500 border-red-500/40";
    }
    return "bg-amber-500/15 text-amber-500 border-amber-500/40";
}

export default function AsuhanKeperawatanDetailModal({
    isNight,
    item,
    onClose,
}: AsuhanKeperawatanDetailModalProps) {
    const handlePrintLembarAskep = () => {
        const printWindow = window.open("", "_blank", "width=960,height=780");
        if (!printWindow) {
            window.print();
            return;
        }

        printWindow.document.write(`
            <!doctype html>
            <html>
            <head>
                <meta charset="utf-8" />
                <title>Lembar Asuhan Keperawatan - ${escapeHtml(item.nama_pasien)}</title>
                <style>
                    @page { size: A4 portrait; margin: 12mm; }
                    body { font-family: Arial, sans-serif; color: #111827; font-size: 11px; line-height: 1.45; }
                    .header { border-bottom: 2px solid #111827; padding-bottom: 8px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: flex-end; }
                    .header h1 { margin: 0; font-size: 16px; }
                    .header p { margin: 2px 0 0 0; font-size: 11px; color: #374151; }
                    .doc-title { text-align: center; font-size: 13px; font-weight: bold; text-transform: uppercase; margin: 8px 0 12px 0; letter-spacing: 0.5px; }
                    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
                    th, td { border: 1px solid #9ca3af; padding: 6px 8px; vertical-align: top; text-align: left; }
                    th { background: #f3f4f6; font-weight: bold; width: 22%; }
                    .section-head { background: #e5e7eb; font-weight: bold; text-transform: uppercase; font-size: 11px; }
                    .ttv-grid td { width: 20%; text-align: center; }
                    .sign-box { margin-top: 22px; display: flex; justify-content: flex-end; }
                    .sign-inner { text-align: center; width: 240px; }
                    .sign-space { height: 55px; }
                </style>
            </head>
            <body>
                <div class="header">
                    <div>
                        <h1>RS. WISNU HUSADA</h1>
                        <p>Instalasi Keperawatan &mdash; Dokumentasi Asuhan Keperawatan Terstandar</p>
                    </div>
                    <div style="text-align:right; font-size:10px;">
                        <div><strong>No. Admisi:</strong> ${escapeHtml(item.no_admisi)}</div>
                        <div><strong>No. RM:</strong> ${escapeHtml(item.nomor_rm)}</div>
                    </div>
                </div>

                <div class="doc-title">Lembar Asuhan Keperawatan (SDKI - SLKI - SIKI)</div>

                <table>
                    <tr>
                        <th>Nama Pasien</th>
                        <td><strong>${escapeHtml(item.nama_pasien)}</strong></td>
                        <th>Tanggal / Jam</th>
                        <td>${escapeHtml(item.tanggal)} ${escapeHtml(item.jam_catat || "")}</td>
                    </tr>
                    <tr>
                        <th>Unit Layanan</th>
                        <td>${escapeHtml(item.unit_layanan)} (${escapeHtml(item.sumber_layanan)})</td>
                        <th>Shift</th>
                        <td>${escapeHtml(item.shift)}</td>
                    </tr>
                    <tr>
                        <th>Perawat Pengisi</th>
                        <td colspan="3">${escapeHtml(item.nama_perawat)} ${item.nip_perawat ? `(NIP: ${escapeHtml(item.nip_perawat)})` : ""}</td>
                    </tr>
                </table>

                <table>
                    <tr><td colspan="5" class="section-head">A. Pengkajian & Tanda-Tanda Vital</td></tr>
                    <tr class="ttv-grid">
                        <td><strong>TD:</strong> ${escapeHtml(item.tekanan_darah || "-")} mmHg</td>
                        <td><strong>Nadi:</strong> ${escapeHtml(item.nadi || "-")} x/mnt</td>
                        <td><strong>Suhu:</strong> ${escapeHtml(item.suhu || "-")} &deg;C</td>
                        <td><strong>RR:</strong> ${escapeHtml(item.rr || "-")} x/mnt</td>
                        <td><strong>SpO2:</strong> ${escapeHtml(item.spo2 || "-")}%</td>
                    </tr>
                    <tr>
                        <th>Keluhan Utama</th>
                        <td colspan="4">${formatMultilineHtml(item.keluhan_utama)}</td>
                    </tr>
                    <tr>
                        <th>Pengkajian Ringkas</th>
                        <td colspan="4">${formatMultilineHtml(item.pengkajian_ringkas)}</td>
                    </tr>
                </table>

                <table>
                    <tr><td colspan="2" class="section-head">B. Diagnosa, Luaran & Intervensi (SDKI - SLKI - SIKI)</td></tr>
                    <tr>
                        <th>Diagnosa (SDKI)</th>
                        <td><strong>[${escapeHtml(item.kode_sdki)}] ${escapeHtml(item.nama_diagnosa)}</strong></td>
                    </tr>
                    <tr>
                        <th>Luaran (SLKI)</th>
                        <td>
                            <strong>[${escapeHtml(item.kode_slki)}] ${escapeHtml(item.nama_luaran)}</strong>
                            <div style="margin-top:4px;">${formatMultilineHtml(item.target_luaran)}</div>
                            <div style="margin-top:6px;">
                                <strong>Skala Awal:</strong> ${item.skala_awal} &nbsp;|&nbsp;
                                <strong>Target:</strong> ${item.skala_target} &nbsp;|&nbsp;
                                <strong>Capaian:</strong> ${item.skala_capaian}
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <th>Intervensi (SIKI)</th>
                        <td>
                            <strong>[${escapeHtml(item.kode_siki)}] ${escapeHtml(item.nama_intervensi)}</strong>
                            <div style="margin-top:4px;">${formatMultilineHtml(item.intervensi_siki)}</div>
                        </td>
                    </tr>
                    <tr>
                        <th>Implementasi</th>
                        <td>${formatMultilineHtml(item.implementasi)}</td>
                    </tr>
                </table>

                <table>
                    <tr><td colspan="2" class="section-head">C. Evaluasi Keperawatan (SOAP)</td></tr>
                    <tr><th>S (Subjektif)</th><td>${formatMultilineHtml(item.soap_s)}</td></tr>
                    <tr><th>O (Objektif)</th><td>${formatMultilineHtml(item.soap_o)}</td></tr>
                    <tr><th>A (Analisis)</th><td>${formatMultilineHtml(item.soap_a)}</td></tr>
                    <tr><th>P (Planning)</th><td>${formatMultilineHtml(item.soap_p)}</td></tr>
                    <tr><th>Status Masalah</th><td><strong>${escapeHtml(item.status_masalah)}</strong></td></tr>
                </table>

                <div class="sign-box">
                    <div class="sign-inner">
                        <div>Perawat Pelaksana,</div>
                        <div class="sign-space"></div>
                        <div><strong>(${escapeHtml(item.nama_perawat)})</strong></div>
                    </div>
                </div>
            </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
    };

    const cardBoxClass = isNight
        ? "bg-black/25 border-stone-800"
        : "bg-stone-50 border-stone-200";

    return (
        <div
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-4xl rounded-xl overflow-hidden shadow-2xl border my-auto ${
                    isNight
                        ? "bg-[#1a1f24] text-stone-200 border-stone-700"
                        : "bg-white text-stone-800 border-stone-300"
                }`}
            >
                <div className="bg-[#2b7bba] text-white px-5 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-sm">
                        <ClipboardList className="w-4 h-4" />
                        <span>Detail Lembar Asuhan Keperawatan ({item.kode_sdki})</span>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1 rounded hover:bg-white/20 cursor-pointer"
                        aria-label="Tutup detail"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto text-xs">
                    {/* Identitas */}
                    <div className={`p-3.5 rounded-lg border grid grid-cols-2 sm:grid-cols-4 gap-3 ${cardBoxClass}`}>
                        <div>
                            <div className="text-[11px] opacity-65">Pasien</div>
                            <div className="font-bold">{item.nama_pasien}</div>
                            <div className="font-mono text-[11px] opacity-80">
                                RM: {item.nomor_rm} | {item.no_admisi}
                            </div>
                        </div>
                        <div>
                            <div className="text-[11px] opacity-65">Unit Layanan</div>
                            <div className="font-bold">{item.unit_layanan}</div>
                            <div className="text-[11px] opacity-80">{item.sumber_layanan}</div>
                        </div>
                        <div>
                            <div className="text-[11px] opacity-65">Tanggal / Shift</div>
                            <div className="font-bold font-mono">
                                {item.tanggal} {item.jam_catat}
                            </div>
                            <div className="text-[11px] opacity-80">Shift {item.shift}</div>
                        </div>
                        <div>
                            <div className="text-[11px] opacity-65">Perawat & Status</div>
                            <div className="font-bold">{item.nama_perawat}</div>
                            <span
                                className={`inline-block mt-1 px-2 py-0.5 rounded border text-[10px] font-bold ${getStatusBadgeClass(
                                    item.status_masalah
                                )}`}
                            >
                                {item.status_masalah}
                            </span>
                        </div>
                    </div>

                    {/* TTV & Pengkajian */}
                    <div className={`p-3.5 rounded-lg border space-y-2.5 ${cardBoxClass}`}>
                        <div className="font-bold text-[#2b7bba] uppercase text-[11px]">
                            Pengkajian & Tanda Vital
                        </div>
                        <div className="grid grid-cols-5 gap-2 text-center font-mono">
                            {[
                                { label: "TD", val: item.tekanan_darah ? `${item.tekanan_darah} mmHg` : "-" },
                                { label: "Nadi", val: item.nadi ? `${item.nadi} x/mnt` : "-" },
                                { label: "Suhu", val: item.suhu ? `${item.suhu} °C` : "-" },
                                { label: "RR", val: item.rr ? `${item.rr} x/mnt` : "-" },
                                { label: "SpO2", val: item.spo2 ? `${item.spo2}%` : "-" },
                            ].map((v) => (
                                <div
                                    key={v.label}
                                    className={`p-2 rounded border ${
                                        isNight ? "border-stone-800 bg-black/30" : "border-stone-200 bg-white"
                                    }`}
                                >
                                    <div className="text-[10px] opacity-65">{v.label}</div>
                                    <div className="font-bold">{v.val}</div>
                                </div>
                            ))}
                        </div>
                        <div>
                            <span className="font-bold">Keluhan Utama: </span>
                            <span>{item.keluhan_utama || "-"}</span>
                        </div>
                        <div>
                            <span className="font-bold">Pengkajian Ringkas: </span>
                            <span className="whitespace-pre-line">{item.pengkajian_ringkas || "-"}</span>
                        </div>
                    </div>

                    {/* SDKI SLKI SIKI */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className={`p-3.5 rounded-lg border space-y-2 ${cardBoxClass}`}>
                            <div className="font-bold text-emerald-500 uppercase text-[11px]">
                                Diagnosa (SDKI) & Luaran (SLKI)
                            </div>
                            <div className="font-bold">
                                [{item.kode_sdki}] {item.nama_diagnosa}
                            </div>
                            <div className="pt-1 border-t border-stone-500/20">
                                <div className="font-bold">
                                    SLKI [{item.kode_slki}] {item.nama_luaran}
                                </div>
                                <div className="whitespace-pre-line mt-1 opacity-90">
                                    {item.target_luaran}
                                </div>
                                <div className="mt-2 flex flex-wrap gap-2 font-mono text-[11px]">
                                    <span className="px-2 py-0.5 rounded bg-stone-500/15">
                                        Awal: {item.skala_awal}/5
                                    </span>
                                    <span className="px-2 py-0.5 rounded bg-[#2b7bba]/15 text-[#2b7bba]">
                                        Target: {item.skala_target}/5
                                    </span>
                                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 font-bold">
                                        Capaian: {item.skala_capaian}/5
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className={`p-3.5 rounded-lg border space-y-2 ${cardBoxClass}`}>
                            <div className="font-bold text-emerald-500 uppercase text-[11px]">
                                Intervensi (SIKI) & Implementasi
                            </div>
                            <div className="font-bold">
                                [{item.kode_siki}] {item.nama_intervensi}
                            </div>
                            <div className="whitespace-pre-line opacity-90">
                                {item.intervensi_siki}
                            </div>
                            <div className="pt-2 border-t border-stone-500/20">
                                <span className="font-bold">Implementasi: </span>
                                <span className="whitespace-pre-line">
                                    {item.implementasi || "-"}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Evaluasi SOAP */}
                    <div className={`p-3.5 rounded-lg border space-y-2 ${cardBoxClass}`}>
                        <div className="font-bold text-purple-400 uppercase text-[11px]">
                            Evaluasi Keperawatan (SOAP)
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                                <span className="font-bold">S: </span>
                                <span className="whitespace-pre-line">{item.soap_s || "-"}</span>
                            </div>
                            <div>
                                <span className="font-bold">O: </span>
                                <span className="whitespace-pre-line">{item.soap_o || "-"}</span>
                            </div>
                            <div>
                                <span className="font-bold">A: </span>
                                <span className="whitespace-pre-line">{item.soap_a || "-"}</span>
                            </div>
                            <div>
                                <span className="font-bold">P: </span>
                                <span className="whitespace-pre-line">{item.soap_p || "-"}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div
                    className={`px-5 py-3 border-t flex items-center justify-end gap-2 ${
                        isNight ? "border-stone-800" : "border-stone-200"
                    }`}
                >
                    <button
                        type="button"
                        onClick={handlePrintLembarAskep}
                        className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Cetak Lembar Askep</span>
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-1.5 rounded bg-stone-500 hover:bg-stone-600 text-white text-xs font-bold cursor-pointer"
                    >
                        Tutup
                    </button>
                </div>
            </div>
        </div>
    );
}
