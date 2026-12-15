"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  CheckSquare,
  Square,
  ChevronLeft,
  ChevronRight,
  Save,
  Trash2,
  ArrowUpDown,
} from "lucide-react";

type TindakanItem = {
  id: string;
  kode: string;
  nama: string;
  kategori: "Laboratorium" | "Farmasi" | "Tindakan UGD";
  tarif: number;
};

const DATA_TINDAKAN: TindakanItem[] = [
  { id: "1", kode: "LAB-01", nama: "Cek Darah Lengkap (CBC)", kategori: "Laboratorium", tarif: 120000 },
  { id: "2", kode: "LAB-02", nama: "Gula Darah Sewaktu (GDS)", kategori: "Laboratorium", tarif: 45000 },
  { id: "3", kode: "FRM-01", nama: "Paracetamol 500mg (Strip)", kategori: "Farmasi", tarif: 15000 },
  { id: "4", kode: "FRM-02", nama: "Amoxicillin 500mg (Strip)", kategori: "Farmasi", tarif: 28000 },
  { id: "5", kode: "UGD-01", nama: "Jahit Luka Ringan (1-3 Jahitan)", kategori: "Tindakan UGD", tarif: 175000 },
  { id: "6", kode: "UGD-02", nama: "Pemasangan Infus Dewasa", kategori: "Tindakan UGD", tarif: 95000 },
];

export default function FormDenganDataTable({ isNight = false }: { isNight?: boolean }) {
  // State Form Utama
  const [noRM, setNoRM] = useState("");
  const [namaPasien, setNamaPasien] = useState("");
  const [catatan, setCatatan] = useState("");

  // State DataTable (Pencarian, Sort, Pagination, dan Item Terpilih)
  const [searchQuery, setSearchQuery] = useState("");
  const [sortAsc, setSortAsc] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>(["1", "3"]); // ID item yang dicentang
  const [submitResult, setSubmitResult] = useState<string | null>(null);

  const itemsPerPage = 4;

  // Filter & Sort DataTable
  const filteredData = useMemo(() => {
    return DATA_TINDAKAN.filter(
      (item) =>
        item.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.kode.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.kategori.toLowerCase().includes(searchQuery.toLowerCase())
    ).sort((a, b) => (sortAsc ? a.tarif - b.tarif : b.tarif - a.tarif));
  }, [searchQuery, sortAsc]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredData.length / itemsPerPage));
  const paginatedData = filteredData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Toggle pilih baris di dalam DataTable
  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Hitung total biaya dari item yang dicentang
  const selectedItems = DATA_TINDAKAN.filter((item) => selectedIds.includes(item.id));
  const totalBiaya = selectedItems.reduce((sum, item) => sum + item.tarif, 0);

  // Handler Submit Form Utama
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noRM.trim() || !namaPasien.trim()) {
      alert("Harap isi Nomor Rekam Medis dan Nama Pasien terlebih dahulu.");
      return;
    }
    if (selectedItems.length === 0) {
      alert("Pilih minimal 1 item pada DataTable.");
      return;
    }

    setSubmitResult(
      `Tersimpan! Pasien ${namaPasien} (${noRM}) • ${selectedItems.length} item • Total Rp ${totalBiaya.toLocaleString("id-ID")}`
    );
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className={`p-6 rounded-2xl space-y-6 ${
        isNight ? "skeuo-metal-dark text-stone-200" : "skeuo-metal-light text-stone-800"
      }`}
    >
      {/* JUDUL FORM */}
      <div className="border-b border-stone-500/30 pb-3 flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold uppercase tracking-wider">
            Formulir Input Tindakan & Resep Pasien
          </h3>
          <p className="text-xs opacity-70">
            Pilih item layanan pada DataTable di bawah untuk dimasukkan ke tagihan pasien
          </p>
        </div>
        <span className="skeuo-screen px-3 py-1.5 rounded-lg font-mono text-xs text-[#5bc0eb]">
          {selectedIds.length} ITEM DIPILIH
        </span>
      </div>

      {/* BAGIAN 1: INPUT IDENTITAS PASIEN */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-1">
          <label className="text-xs font-bold uppercase tracking-wider opacity-80">
            No. Rekam Medis
          </label>
          <div className="skeuo-screen rounded-lg px-3 py-2">
            <input
              type="text"
              value={noRM}
              onChange={(e) => setNoRM(e.target.value)}
              placeholder="Contoh: RM-00415"
              className="bg-transparent text-sm text-stone-100 placeholder-stone-500 focus:outline-none w-full font-mono"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold uppercase tracking-wider opacity-80">
            Nama Pasien
          </label>
          <div className="skeuo-screen rounded-lg px-3 py-2">
            <input
              type="text"
              value={namaPasien}
              onChange={(e) => setNamaPasien(e.target.value)}
              placeholder="Nama lengkap pasien..."
              className="bg-transparent text-sm text-stone-100 placeholder-stone-500 focus:outline-none w-full"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold uppercase tracking-wider opacity-80">
            Catatan Dokter / Unit
          </label>
          <div className="skeuo-screen rounded-lg px-3 py-2">
            <input
              type="text"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Keterangan tambahan..."
              className="bg-transparent text-sm text-stone-100 placeholder-stone-500 focus:outline-none w-full"
            />
          </div>
        </div>
      </div>

      {/* BAGIAN 2: DATATABLE DI DALAM FORM */}
      <div className="space-y-3">
        {/* Toolbar Pencarian & Urutkan */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="skeuo-screen rounded-lg px-3 py-2 flex items-center gap-2 w-full sm:w-72">
            <Search className="w-4 h-4 text-[#5bc0eb]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari kode, nama obat, atau lab..."
              className="bg-transparent text-xs text-stone-100 placeholder-stone-500 focus:outline-none w-full"
            />
          </div>

          {/* PENTING: Selalu beri type="button" agar tidak men-submit form */}
          <button
            type="button"
            onClick={() => setSortAsc(!sortAsc)}
            className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              isNight ? "skeuo-btn-dark" : "skeuo-btn-light"
            }`}
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[#5bc0eb]" />
            <span>Urutkan Tarif ({sortAsc ? "Termurah" : "Termahal"})</span>
          </button>
        </div>

        {/* Layar Cekung DataTable */}
        <div className="skeuo-screen rounded-xl overflow-hidden">
          <table className="w-full text-left text-xs font-mono text-stone-300">
            <thead className="bg-black/50 text-stone-400 uppercase border-b border-stone-800">
              <tr>
                <th className="py-3 px-4 w-12 text-center">Pilih</th>
                <th className="py-3 px-4">Kode</th>
                <th className="py-3 px-4">Nama Layanan / Obat</th>
                <th className="py-3 px-4">Unit Kategori</th>
                <th className="py-3 px-4 text-right">Tarif (Rp)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-800/80">
              {paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-stone-500">
                    Data tidak ditemukan.
                  </td>
                </tr>
              ) : (
                paginatedData.map((item) => {
                  const isChecked = selectedIds.includes(item.id);
                  return (
                    <tr
                      key={item.id}
                      onClick={() => toggleSelectRow(item.id)}
                      className={`cursor-pointer transition-colors ${
                        isChecked ? "bg-[#5bc0eb]/15" : "hover:bg-white/5"
                      }`}
                    >
                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSelectRow(item.id);
                          }}
                          className="text-[#5bc0eb] inline-flex items-center justify-center"
                        >
                          {isChecked ? (
                            <CheckSquare className="w-4 h-4" />
                          ) : (
                            <Square className="w-4 h-4 text-stone-500" />
                          )}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-[#5bc0eb] font-bold">{item.kode}</td>
                      <td className="py-3 px-4 font-sans text-stone-100 font-medium">
                        {item.nama}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-stone-800 border border-stone-700 text-[10px]">
                          {item.kategori}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-emerald-400">
                        {item.tarif.toLocaleString("id-ID")}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {/* Footer Pagination DataTable */}
          <div className="bg-black/40 px-4 py-2.5 border-t border-stone-800 flex items-center justify-between text-xs text-stone-400">
            <span>
              Halaman {currentPage} dari {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded skeuo-btn-dark disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded skeuo-btn-dark disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* BAGIAN 3: RINGKASAN TOTAL & TOMBOL SUBMIT FORM */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-stone-500/30">
        <div className="skeuo-screen px-4 py-2.5 rounded-xl flex items-center gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-stone-400">
              Total Tagihan Terpilih
            </p>
            <p className="text-lg font-mono font-bold text-emerald-400">
              Rp {totalBiaya.toLocaleString("id-ID")}
            </p>
          </div>
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              title="Reset Pilihan"
              className="p-2 rounded-lg skeuo-btn-dark text-red-400 hover:text-red-300 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Tombol Submit Utama (type="submit") */}
        <button
          type="submit"
          className="px-6 py-3 rounded-xl skeuo-btn-dark text-stone-100 font-bold text-xs uppercase tracking-wider flex items-center gap-2 hover:text-[#5bc0eb] cursor-pointer"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
          <Save className="w-4 h-4" />
          <span>Simpan Data Formulir</span>
        </button>
      </div>

      {/* Notifikasi Berhasil Submit */}
      {submitResult && (
        <div className="skeuo-screen p-3 rounded-lg border border-emerald-500/40 text-xs font-mono text-emerald-300">
          ✓ {submitResult}
        </div>
      )}
    </form>
  );
}