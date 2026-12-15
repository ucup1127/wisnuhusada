"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  UserPlus,
  Search,
  Filter,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  UserCircle2,
  RefreshCw,
} from "lucide-react";
import DokterModal, { Dokter } from "./DokterModal";

type MasterDokterProps = {
  isNight: boolean;
  onDataChange?: (total: number) => void;
};

export default function MasterDokterSection({ isNight, onDataChange }: MasterDokterProps) {
  const [dokterList, setDokterList] = useState<Dokter[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDokter, setEditingDokter] = useState<Dokter | null>(null);
  const [search, setSearch] = useState("");
  const [spesialisFilter, setSpesialisFilter] = useState("SEMUA");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10); // Default 10 entries
  const [notif, setNotif] = useState<string | null>(null);

  const showNotif = (msg: string) => {
    setNotif(msg);
    setTimeout(() => setNotif(null), 3500);
  };

  const fetchDokter = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/dokter", { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal mengambil data");
      const data: Dokter[] = await res.json();
      setDokterList(data);
      onDataChange?.(data.length);
    } catch (err) {
      console.error(err);
      showNotif("Gagal memuat data dari PostgreSQL.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDokter();
  }, []);

  const handleSave = async (formData: Dokter, isEdit: boolean) => {
    try {
      const res = await fetch("/api/dokter", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const result = await res.json();
      if (!res.ok) {
        alert(result.error || "Terjadi kesalahan saat menyimpan");
        return;
      }

      await fetchDokter();
      showNotif(
        isEdit
          ? `Data ${formData.nm_dokter} (${formData.nip_dokter}) berhasil diperbarui.`
          : `Dokter baru ${formData.nm_dokter} tersimpan di PostgreSQL.`
      );
      setIsModalOpen(false);
      setEditingDokter(null);
      if (!isEdit) setPage(1);
    } catch (err) {
      console.error(err);
      alert("Gagal terhubung ke server API.");
    }
  };

  const handleDelete = async (nip: string, nama: string) => {
    if (!confirm(`Yakin ingin menghapus data ${nama} (${nip}) dari database?`)) return;
    try {
      const res = await fetch(`/api/dokter?nip=${encodeURIComponent(nip)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Gagal menghapus");
      await fetchDokter();
      showNotif(`Data ${nama} telah dihapus dari database.`);
    } catch (err) {
      console.error(err);
      alert("Gagal menghapus data dokter.");
    }
  };

  const filteredData = useMemo(() => {
    return dokterList.filter((d) => {
      const matchSp = spesialisFilter === "SEMUA" || d.kd_spesialis === spesialisFilter;
      const q = search.toLowerCase();
      return (
        matchSp &&
        (d.nip_dokter.toLowerCase().includes(q) ||
          d.nm_dokter.toLowerCase().includes(q) ||
          d.kd_spesialis.toLowerCase().includes(q) ||
          (d.alamat || "").toLowerCase().includes(q) ||
          (d.keterangan || "").toLowerCase().includes(q))
      );
    });
  }, [dokterList, search, spesialisFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / perPage));
  const startIndex = (page - 1) * perPage;
  const paginatedData = filteredData.slice(startIndex, startIndex + perPage);

  const nextNip = useMemo(() => {
    const maxNum = dokterList.reduce((max, d) => {
      const num = parseInt(d.nip_dokter.replace(/\D/g, ""), 10);
      return !isNaN(num) && num > max ? num : max;
    }, 0);
    return `DOK${String(maxNum + 1).padStart(3, "0")}`;
  }, [dokterList]);

  return (
    <div className="space-y-5">
      {notif && (
        <div className="skeuo-screen px-4 py-3 rounded-xl border border-emerald-500/50 flex items-center gap-2.5 text-xs font-mono text-emerald-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{notif}</span>
        </div>
      )}

      <div
        className={`p-5 rounded-xl space-y-4 ${isNight ? "skeuo-metal-dark" : "skeuo-metal-light"
          }`}
      >
        {/* Header & Tombol Tambah Data */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-500/30 pb-4">
          <div>
            <h3 className="font-bold text-sm uppercase tracking-wider">
              Master Data Dokter ({filteredData.length})
            </h3>
            <p className="text-[11px] opacity-70">
              Live Data PostgreSQL • Tabel <code>public.dokter</code> &amp; <code>public.pegawai</code>
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={fetchDokter}
              title="Muat Ulang Data"
              className="p-2.5 rounded-xl skeuo-btn-dark text-[#5bc0eb] hover:text-white cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingDokter(null);
                setIsModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl skeuo-btn-dark text-stone-100 font-bold text-xs uppercase tracking-wider flex items-center gap-2 hover:text-[#5bc0eb] cursor-pointer shadow-lg"
            >
              <span className="w-2 h-2 rounded-full bg-[#5bc0eb] shadow-[0_0_8px_#5bc0eb]" />
              <UserPlus className="w-4 h-4 text-[#5bc0eb]" />
              <span>+ Tambah Data Dokter</span>
            </button>
          </div>
        </div>

        {/* Toolbar Entries per Page, Search & Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Dropdown Show 10, 25, 50, 100 entries */}
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold opacity-80">Show</span>
            <div className="skeuo-screen rounded-lg px-2.5 py-1.5">
              <select
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setPage(1);
                }}
                className="bg-[#1b2025] text-xs font-mono text-[#5bc0eb] font-bold focus:outline-none cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
            <span className="font-semibold opacity-80">entries</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="skeuo-screen rounded-lg px-3 py-1.5 flex items-center gap-2 w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-[#5bc0eb] shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari NIP, nama dokter, alamat..."
                className="bg-transparent text-xs text-stone-100 placeholder-stone-500 focus:outline-none w-full"
              />
            </div>

            <div className="skeuo-screen rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-[#5bc0eb]" />
              <select
                value={spesialisFilter}
                onChange={(e) => {
                  setSpesialisFilter(e.target.value);
                  setPage(1);
                }}
                className="bg-[#1b2025] text-xs text-stone-100 focus:outline-none cursor-pointer"
              >
                <option value="SEMUA">Semua Kode Spesialis</option>
                <option value="SP01">SP01 - Penyakit Dalam</option>
                <option value="SP02">SP02 - Kesehatan Anak</option>
                <option value="SP03">SP03 - Bedah Umum</option>
                <option value="SP04">SP04 - Dokter Umum</option>
              </select>
            </div>
          </div>
        </div>

        {/* DataTable */}
        <div className="skeuo-screen rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono text-stone-300">
              <thead className="bg-black/50 text-stone-400 uppercase border-b border-stone-800">
                <tr>
                  <th className="py-3 px-3">NIP</th>
                  <th className="py-3 px-3">Foto</th>
                  <th className="py-3 px-3">Nama Dokter</th>
                  <th className="py-3 px-3">Gender</th>
                  <th className="py-3 px-3">Spesialis</th>
                  <th className="py-3 px-3">Alamat &amp; Telp</th>
                  <th className="py-3 px-3">Tgl Masuk</th>
                  <th className="py-3 px-3">Keterangan</th>
                  <th className="py-3 px-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800/80">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-[#5bc0eb]">
                      Memuat data dari PostgreSQL...
                    </td>
                  </tr>
                ) : paginatedData.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-stone-500">
                      Belum ada data dokter di database.
                    </td>
                  </tr>
                ) : (
                  paginatedData.map((dok) => (
                    <tr key={dok.nip_dokter} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 px-3 text-[#5bc0eb] font-bold whitespace-nowrap">
                        {dok.nip_dokter}
                      </td>
                      <td className="py-3 px-3">
                        {dok.foto ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[10px]">
                            {dok.foto}
                          </span>
                        ) : (
                          <span className="text-stone-600 flex items-center gap-1 text-[10px]">
                            <UserCircle2 className="w-4 h-4" /> NULL
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-sans font-bold text-stone-100 whitespace-nowrap">
                        {dok.nm_dokter}
                      </td>
                      <td className="py-3 px-3 font-sans whitespace-nowrap">
                        {dok.jenis_kelamin}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/40 font-bold">
                          {dok.kd_spesialis}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-sans">
                        <div className="text-stone-200">{dok.alamat || "-"}</div>
                        <div className="text-[10px] font-mono text-stone-400">
                          {dok.no_telp || "-"}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-stone-400 whitespace-nowrap">
                        {dok.tgl_masuk || "-"}
                      </td>
                      <td className="py-3 px-3 font-sans text-stone-300 max-w-xs truncate">
                        {dok.keterangan || "-"}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDokter(dok);
                              setIsModalOpen(true);
                            }}
                            title="Edit Dokter"
                            className="p-1.5 rounded skeuo-btn-dark text-[#5bc0eb] hover:text-white cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(dok.nip_dokter, dok.nm_dokter)}
                            title="Hapus Dokter"
                            className="p-1.5 rounded skeuo-btn-dark text-red-400 hover:text-red-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="bg-black/40 px-4 py-2.5 border-t border-stone-800 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-400">
            <span>
              Menampilkan{" "}
              <strong className="text-stone-200">
                {filteredData.length === 0 ? 0 : startIndex + 1}
              </strong>{" "}
              -{" "}
              <strong className="text-stone-200">
                {Math.min(startIndex + perPage, filteredData.length)}
              </strong>{" "}
              dari <strong className="text-stone-200">{filteredData.length}</strong> entries (Hal{" "}
              {page}/{totalPages})
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded skeuo-btn-dark disabled:opacity-40 flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1 rounded skeuo-btn-dark disabled:opacity-40 flex items-center gap-1 cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <DokterModal
        isOpen={isModalOpen}
        isNight={isNight}
        editingData={editingDokter}
        nextNip={nextNip}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
      />
    </div>
  );
}