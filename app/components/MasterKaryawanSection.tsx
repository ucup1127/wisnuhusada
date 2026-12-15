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
  RefreshCw,
  User,
  MapPin,
  Briefcase,
} from "lucide-react";
import KaryawanModal, { Karyawan } from "./KaryawanModal";

type MasterKaryawanProps = {
  isNight: boolean;
};

export default function MasterKaryawanSection({ isNight }: MasterKaryawanProps) {
  const [karyawanList, setKaryawanList] = useState<Karyawan[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingKaryawan, setEditingKaryawan] = useState<Karyawan | null>(null);
  const [expandedRows, setExpandedRows] = useState<Record<number, boolean>>({});
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("SEMUA");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10); // Default 10 entries
  const [notif, setNotif] = useState<string | null>(null);

  const showNotif = (msg: string) => {
    setNotif(msg);
    setTimeout(() => setNotif(null), 3500);
  };

  const fetchKaryawan = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/karyawan", { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal memuat data");
      const data: Karyawan[] = await res.json();
      setKaryawanList(data);
    } catch (err) {
      console.error(err);
      showNotif("Gagal memuat data karyawan dari PostgreSQL.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKaryawan();
  }, []);

  const handleSave = async (formData: Karyawan, isEdit: boolean) => {
    try {
      const res = await fetch("/api/karyawan", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const result = await res.json();
      if (!res.ok) {
        alert(result.error || "Gagal menyimpan data");
        return;
      }
      await fetchKaryawan();
      showNotif(
        isEdit
          ? `Data karyawan ${formData.nama_lengkap} berhasil diperbarui.`
          : `Karyawan baru ${formData.nama_lengkap} berhasil disimpan.`
      );
      setIsModalOpen(false);
      setEditingKaryawan(null);
      if (!isEdit) setPage(1);
    } catch (err) {
      console.error(err);
      alert("Gagal terhubung ke server API.");
    }
  };

  const handleDelete = async (id: number, nama: string) => {
    if (!confirm(`Yakin ingin menghapus data karyawan ${nama}?`)) return;
    try {
      const res = await fetch(`/api/karyawan?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Gagal menghapus");
      await fetchKaryawan();
      showNotif(`Data ${nama} telah dihapus.`);
    } catch (err) {
      console.error(err);
      alert("Gagal menghapus data karyawan.");
    }
  };

  const formatNamaGelar = (k: Karyawan) => {
    const depan = k.gelar_depan ? `${k.gelar_depan} ` : "";
    const belakang = k.gelar_belakang ? `, ${k.gelar_belakang}` : "";
    return `${depan}${k.nama_lengkap}${belakang}`;
  };

  const filteredData = useMemo(() => {
    return karyawanList.filter((k) => {
      const matchStatus =
        statusFilter === "SEMUA" ||
        (k.status_keaktifan || "").toLowerCase() === statusFilter.toLowerCase();
      const q = search.toLowerCase();
      return (
        matchStatus &&
        ((k.nip || "").toLowerCase().includes(q) ||
          (k.nik || "").toLowerCase().includes(q) ||
          (k.nama_lengkap || "").toLowerCase().includes(q) ||
          (k.ruang_kerja || "").toLowerCase().includes(q) ||
          (k.kategori_pegawai || "").toLowerCase().includes(q))
      );
    });
  }, [karyawanList, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / perPage));
  const startIndex = (page - 1) * perPage;
  const paginatedData = filteredData.slice(startIndex, startIndex + perPage);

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
        {/* Header & Tombol Tambah */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-500/30 pb-4">
          <div>
            <h3 className="font-bold text-sm uppercase tracking-wider">
              Master Data Karyawan ({filteredData.length}) — Klik Baris untuk Detail Lengkap
            </h3>
            <p className="text-[11px] opacity-70">
              Live Data PostgreSQL • Tabel <code>public.pegawai</code> (28 Atribut)
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={fetchKaryawan}
              title="Muat Ulang Data"
              className="p-2.5 rounded-xl skeuo-btn-dark text-[#5bc0eb] hover:text-white cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingKaryawan(null);
                setIsModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl skeuo-btn-dark text-stone-100 font-bold text-xs uppercase tracking-wider flex items-center gap-2 hover:text-[#5bc0eb] cursor-pointer shadow-lg"
            >
              <span className="w-2 h-2 rounded-full bg-[#5bc0eb] shadow-[0_0_8px_#5bc0eb]" />
              <UserPlus className="w-4 h-4 text-[#5bc0eb]" />
              <span>+ Tambah Karyawan</span>
            </button>
          </div>
        </div>

        {/* Toolbar Show 10, 25, 50, 100 entries + Search + Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3">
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
                placeholder="Cari NIP, NIK, nama, kategori, unit..."
                className="bg-transparent text-xs text-stone-100 placeholder-stone-500 focus:outline-none w-full"
              />
            </div>

            <div className="skeuo-screen rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-[#5bc0eb]" />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="bg-[#1b2025] text-xs text-stone-100 focus:outline-none cursor-pointer"
              >
                <option value="SEMUA">Semua Status</option>
                <option value="Aktif">Aktif</option>
                <option value="Cuti">Cuti</option>
                <option value="Non-Aktif">Non-Aktif</option>
              </select>
            </div>
          </div>
        </div>

        {/* Expandable DataTable */}
        <div className="skeuo-screen rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono text-stone-300">
              <thead className="bg-black/50 text-stone-400 uppercase border-b border-stone-800">
                <tr>
                  <th className="py-3 px-3 w-10 text-center">Detail</th>
                  <th className="py-3 px-3">NIP / NIK</th>
                  <th className="py-3 px-3">Nama Lengkap &amp; Gelar</th>
                  <th className="py-3 px-3">Kategori</th>
                  <th className="py-3 px-3">Ruang Kerja</th>
                  <th className="py-3 px-3">No. HP</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800/80">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-[#5bc0eb]">
                      Memuat data karyawan dari PostgreSQL...
                    </td>
                  </tr>
                ) : paginatedData.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-stone-500">
                      Belum ada data karyawan di database.
                    </td>
                  </tr>
                ) : (
                  paginatedData.map((k) => {
                    const rowId = k.id ?? 0;
                    const isOpen = Boolean(expandedRows[rowId]);
                    return (
                      <React.Fragment key={rowId}>
                        <tr
                          onClick={() =>
                            setExpandedRows((prev) => ({ ...prev, [rowId]: !prev[rowId] }))
                          }
                          className={`cursor-pointer transition-colors ${isOpen ? "bg-[#5bc0eb]/10" : "hover:bg-white/5"
                            }`}
                        >
                          <td className="py-3 px-3 text-center">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedRows((prev) => ({ ...prev, [rowId]: !prev[rowId] }));
                              }}
                              className="w-6 h-6 rounded skeuo-btn-dark inline-flex items-center justify-center text-[#5bc0eb]"
                            >
                              <ChevronRight
                                className={`w-3.5 h-3.5 transition-transform duration-300 ${isOpen ? "rotate-90" : ""
                                  }`}
                              />
                            </button>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <div className="text-[#5bc0eb] font-bold">{k.nip || "-"}</div>
                            <div className="text-[10px] text-stone-400">NIK: {k.nik || "-"}</div>
                          </td>
                          <td className="py-3 px-3 font-sans font-bold text-stone-100 whitespace-nowrap">
                            {formatNamaGelar(k)}
                          </td>
                          <td className="py-3 px-3 font-sans">{k.kategori_pegawai || "-"}</td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded bg-stone-800 border border-stone-700 text-[11px]">
                              {k.ruang_kerja || "-"}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-stone-400 whitespace-nowrap">
                            {k.nomor_hp || "-"}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${k.status_keaktifan === "Aktif"
                                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                                }`}
                            >
                              {k.status_keaktifan || "Aktif"}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingKaryawan(k);
                                  setIsModalOpen(true);
                                }}
                                title="Edit Karyawan"
                                className="p-1.5 rounded skeuo-btn-dark text-[#5bc0eb] hover:text-white cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (k.id) handleDelete(k.id, k.nama_lengkap);
                                }}
                                title="Hapus Karyawan"
                                className="p-1.5 rounded skeuo-btn-dark text-red-400 hover:text-red-300 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>

                        {isOpen && (
                          <tr className="bg-[#121518] border-l-4 border-[#5bc0eb]">
                            <td colSpan={8} className="p-4">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-sans text-xs">
                                <div className="bg-black/40 border border-stone-800 rounded-lg p-3 space-y-1.5">
                                  <div className="flex items-center gap-1.5 text-[#5bc0eb] font-bold uppercase pb-1 border-b border-stone-800">
                                    <User className="w-3.5 h-3.5" />
                                    <span>Biodata Pribadi</span>
                                  </div>
                                  <p>
                                    <span className="text-stone-400">TTL:</span>{" "}
                                    {k.tempat_lahir || "-"}, {k.tanggal_lahir || "-"}
                                  </p>
                                  <p>
                                    <span className="text-stone-400">Gender / Agama:</span>{" "}
                                    {k.jenis_kelamin || "-"} • {k.agama || "-"}
                                  </p>
                                  <p>
                                    <span className="text-stone-400">Pendidikan:</span>{" "}
                                    {k.pendidikan_terakhi || "-"}
                                  </p>
                                  <p>
                                    <span className="text-stone-400">Status Nikah / Gol. Darah:</span>{" "}
                                    {k.status_nikah || "-"} / {k.golongan_darah || "-"}
                                  </p>
                                </div>

                                <div className="bg-black/40 border border-stone-800 rounded-lg p-3 space-y-1.5">
                                  <div className="flex items-center gap-1.5 text-[#5bc0eb] font-bold uppercase pb-1 border-b border-stone-800">
                                    <MapPin className="w-3.5 h-3.5" />
                                    <span>Alamat Domisili</span>
                                  </div>
                                  <p className="text-stone-200">{k.alamat || "-"}</p>
                                  <p>
                                    <span className="text-stone-400">Desa / Kec:</span>{" "}
                                    {k.desa || "-"}, Kec. {k.kecamatan || "-"}
                                  </p>
                                  <p>
                                    <span className="text-stone-400">Kab / Prov:</span>{" "}
                                    {k.kabupaten || "-"}, {k.provinsi || "-"}
                                  </p>
                                </div>

                                <div className="bg-black/40 border border-stone-800 rounded-lg p-3 space-y-1.5">
                                  <div className="flex items-center gap-1.5 text-[#5bc0eb] font-bold uppercase pb-1 border-b border-stone-800">
                                    <Briefcase className="w-3.5 h-3.5" />
                                    <span>Administrasi &amp; Kontak</span>
                                  </div>
                                  <p>
                                    <span className="text-stone-400">No. SIP:</span>{" "}
                                    <span className="font-mono">{k.sip || "-"}</span>
                                  </p>
                                  <p>
                                    <span className="text-stone-400">NPWP:</span>{" "}
                                    <span className="font-mono">{k.npwp || "-"}</span>
                                  </p>
                                  <p>
                                    <span className="text-stone-400">Email:</span>{" "}
                                    {k.email || "-"}
                                  </p>
                                  <p>
                                    <span className="text-stone-400">Pas Foto:</span>{" "}
                                    <span className="font-mono text-[11px] text-emerald-400">
                                      {k.pas_foto || "NULL"}
                                    </span>
                                  </p>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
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

      <KaryawanModal
        isOpen={isModalOpen}
        isNight={isNight}
        editingData={editingKaryawan}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSave}
      />
    </div>
  );
}