"use client";

import React, { useState, useEffect } from "react";
import { UserPlus, Save, X, Image as ImageIcon, UserCheck } from "lucide-react";

export type Dokter = {
  nip_dokter: string;
  nm_dokter: string;
  jenis_kelamin: "Laki-laki" | "Perempuan";
  kd_spesialis: string;
  alamat: string;
  no_telp: string;
  tgl_masuk: string;
  foto: string | null;
  keterangan: string;
};

type PegawaiDokterOption = {
  id: number;
  nip: string | null;
  gelar_depan: string | null;
  nama_lengkap: string;
  gelar_belakang: string | null;
  jenis_kelamin: string | null;
  alamat: string | null;
  nomor_hp: string | null;
  sip: string | null;
  pas_foto: string | null;
};

type DokterModalProps = {
  isOpen: boolean;
  isNight: boolean;
  editingData: Dokter | null;
  nextNip: string;
  onClose: () => void;
  onSave: (data: Dokter, isEdit: boolean) => void;
};

const SPESIALIS_OPTIONS = [
  { kode: "SP01", label: "SP01 - Penyakit Dalam" },
  { kode: "SP02", label: "SP02 - Kesehatan Anak" },
  { kode: "SP03", label: "SP03 - Bedah Umum & Ortopedi" },
  { kode: "SP04", label: "SP04 - Dokter Umum / UGD" },
  { kode: "SP05", label: "SP05 - Patologi Klinik" },
];

export default function DokterModal({
  isOpen,
  isNight,
  editingData,
  nextNip,
  onClose,
  onSave,
}: DokterModalProps) {
  const today = new Date().toISOString().split("T")[0];
  const [pegawaiDokterList, setPegawaiDokterList] = useState<PegawaiDokterOption[]>([]);
  const [selectedPegawaiId, setSelectedPegawaiId] = useState<string>("");

  const [form, setForm] = useState<Dokter>({
    nip_dokter: nextNip,
    nm_dokter: "",
    jenis_kelamin: "Laki-laki",
    kd_spesialis: "SP01",
    alamat: "",
    no_telp: "",
    tgl_masuk: today,
    foto: "",
    keterangan: "",
  });

  // Ambil daftar pegawai yang berprofesi sebagai Dokter saat modal dibuka
  useEffect(() => {
    if (!isOpen) return;
    fetch("/api/dokter?mode=pegawai-dokter")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setPegawaiDokterList(data);
      })
      .catch(() => {});
  }, [isOpen]);

  useEffect(() => {
    setSelectedPegawaiId("");
    if (editingData) {
      setForm({
        ...editingData,
        foto: editingData.foto ?? "",
      });
    } else {
      setForm({
        nip_dokter: nextNip,
        nm_dokter: "",
        jenis_kelamin: "Laki-laki",
        kd_spesialis: "SP01",
        alamat: "",
        no_telp: "",
        tgl_masuk: today,
        foto: "",
        keterangan: "",
      });
    }
  }, [editingData, nextNip, isOpen, today]);

  if (!isOpen) return null;

  // Handler saat memilih pegawai dokter dari dropdown
  const handleSelectPegawai = (pegawaiId: string) => {
    setSelectedPegawaiId(pegawaiId);
    const found = pegawaiDokterList.find((p) => String(p.id) === pegawaiId);
    if (!found) return;

    const depan = found.gelar_depan ? `${found.gelar_depan} ` : "";
    const belakang = found.gelar_belakang ? `, ${found.gelar_belakang}` : "";
    const namaGelar = `${depan}${found.nama_lengkap}${belakang}`.trim();

    setForm((prev) => ({
      ...prev,
      nip_dokter: found.nip && found.nip.trim() !== "" ? found.nip : prev.nip_dokter,
      nm_dokter: namaGelar,
      jenis_kelamin: found.jenis_kelamin === "Perempuan" ? "Perempuan" : "Laki-laki",
      alamat: found.alamat || "",
      no_telp: found.nomor_hp || "",
      foto: found.pas_foto || "",
      keterangan: found.sip ? `No. SIP: ${found.sip}` : prev.keterangan,
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setForm((prev) => ({ ...prev, foto: `${Date.now()}_${file.name}` }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nip_dokter.trim() || !form.nm_dokter.trim()) {
      alert("NIP Dokter dan Nama Dokter wajib diisi!");
      return;
    }
    onSave(
      {
        ...form,
        foto: form.foto && form.foto.trim() !== "" ? form.foto.trim() : null,
      },
      Boolean(editingData)
    );
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl rounded-2xl p-1 shadow-[0_25px_60px_rgba(0,0,0,0.7)] relative my-auto ${
          isNight ? "skeuo-metal-dark text-stone-200" : "skeuo-metal-light text-stone-800"
        }`}
      >
        {/* Header Modal */}
        <div className="skeuo-leather rounded-t-xl px-6 py-4 flex items-center justify-between border-b-2 border-black relative">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full skeuo-btn-dark flex items-center justify-center border border-[#5bc0eb]/50">
              <UserPlus className="w-5 h-5 text-[#5bc0eb]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-100 tracking-wide">
                {editingData
                  ? `Edit Data Dokter (${form.nip_dokter})`
                  : "Tambah Data Dokter (Sinkron Pegawai)"}
              </h3>
              <p className="text-[11px] font-mono text-[#5bc0eb]">
                RELASI: public.pegawai → public.dokter
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg skeuo-btn-dark flex items-center justify-center text-stone-300 hover:text-red-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Modal */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Pemilih dari Tabel Pegawai (Hanya tampil saat Tambah Baru) */}
          {!editingData && (
            <div className="p-3.5 rounded-xl bg-[#5bc0eb]/10 border border-[#5bc0eb]/40 space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#5bc0eb] flex items-center gap-1.5">
                <UserCheck className="w-4 h-4" />
                <span>Ambil Otomatis dari Master Pegawai (Kategori / Gelar Dokter)</span>
              </label>
              <div className="skeuo-screen rounded-lg px-3 py-2">
                <select
                  value={selectedPegawaiId}
                  onChange={(e) => handleSelectPegawai(e.target.value)}
                  className="bg-[#1b2025] text-xs text-stone-100 focus:outline-none w-full cursor-pointer"
                >
                  <option value="">-- Pilih Pegawai Dokter (atau isi manual di bawah) --</option>
                  {pegawaiDokterList.map((p) => {
                    const labelNama = `${p.gelar_depan ? p.gelar_depan + " " : ""}${p.nama_lengkap}${
                      p.gelar_belakang ? ", " + p.gelar_belakang : ""
                    }`;
                    return (
                      <option key={p.id} value={p.id}>
                        {p.nip ? `[${p.nip}] ` : ""}
                        {labelNama} — {p.kategori_pegawai || "Dokter"}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* nip_dokter */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                NIP Dokter *
              </label>
              <div className="skeuo-screen rounded-lg px-3 py-2">
                <input
                  type="text"
                  maxLength={20}
                  disabled={Boolean(editingData)}
                  value={form.nip_dokter}
                  onChange={(e) => setForm({ ...form, nip_dokter: e.target.value })}
                  className="bg-transparent text-xs font-mono text-[#5bc0eb] font-bold focus:outline-none w-full disabled:opacity-60"
                  required
                />
              </div>
            </div>

            {/* kd_spesialis */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                Kode Spesialis
              </label>
              <div className="skeuo-screen rounded-lg px-3 py-2">
                <select
                  value={form.kd_spesialis}
                  onChange={(e) => setForm({ ...form, kd_spesialis: e.target.value })}
                  className="bg-[#1b2025] text-xs text-stone-100 focus:outline-none w-full cursor-pointer"
                >
                  {SPESIALIS_OPTIONS.map((sp) => (
                    <option key={sp.kode} value={sp.kode}>
                      {sp.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* nm_dokter */}
            <div className="sm:col-span-2 space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                Nama Dokter & Gelar *
              </label>
              <div className="skeuo-screen rounded-lg px-3 py-2.5">
                <input
                  type="text"
                  maxLength={100}
                  value={form.nm_dokter}
                  onChange={(e) => setForm({ ...form, nm_dokter: e.target.value })}
                  placeholder="Otomatis terisi saat memilih pegawai di atas..."
                  className="bg-transparent text-sm text-stone-100 placeholder-stone-500 focus:outline-none w-full"
                  required
                />
              </div>
            </div>

            {/* jenis_kelamin */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                Jenis Kelamin
              </label>
              <div className="skeuo-screen rounded-lg px-3 py-2">
                <select
                  value={form.jenis_kelamin}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      jenis_kelamin: e.target.value as "Laki-laki" | "Perempuan",
                    })
                  }
                  className="bg-[#1b2025] text-xs text-stone-100 focus:outline-none w-full cursor-pointer"
                >
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>
            </div>

            {/* no_telp */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                No. Telepon
              </label>
              <div className="skeuo-screen rounded-lg px-3 py-2">
                <input
                  type="text"
                  maxLength={20}
                  value={form.no_telp}
                  onChange={(e) => setForm({ ...form, no_telp: e.target.value })}
                  className="bg-transparent text-xs font-mono text-stone-100 focus:outline-none w-full"
                />
              </div>
            </div>

            {/* tgl_masuk */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                Tanggal Masuk
              </label>
              <div className="skeuo-screen rounded-lg px-3 py-2">
                <input
                  type="date"
                  value={form.tgl_masuk}
                  onChange={(e) => setForm({ ...form, tgl_masuk: e.target.value })}
                  className="bg-transparent text-xs font-mono text-stone-100 focus:outline-none w-full scheme-dark"
                />
              </div>
            </div>

            {/* foto */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                Foto Profil
              </label>
              <div className="skeuo-screen rounded-lg px-3 py-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-stone-400 truncate">
                  {form.foto || "Belum ada file"}
                </span>
                <label className="px-2.5 py-1 rounded skeuo-btn-dark text-[10px] font-bold text-[#5bc0eb] flex items-center gap-1 cursor-pointer shrink-0">
                  <ImageIcon className="w-3 h-3" />
                  <span>Ganti</span>
                  <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                </label>
              </div>
            </div>

            {/* alamat */}
            <div className="sm:col-span-2 space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                Alamat Lengkap
              </label>
              <div className="skeuo-screen rounded-lg px-3 py-2">
                <input
                  type="text"
                  value={form.alamat}
                  onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                  className="bg-transparent text-xs text-stone-100 focus:outline-none w-full"
                />
              </div>
            </div>

            {/* keterangan */}
            <div className="sm:col-span-2 space-y-1">
              <label className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                Keterangan / Catatan Praktik
              </label>
              <div className="skeuo-screen rounded-lg px-3 py-2">
                <textarea
                  rows={2}
                  value={form.keterangan}
                  onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                  className="bg-transparent text-xs text-stone-100 focus:outline-none w-full resize-none"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-stone-500/30">
            <button
              type="button"
              onClick={onClose}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer ${
                isNight ? "skeuo-btn-dark text-stone-300" : "skeuo-btn-light text-stone-700"
              }`}
            >
              <X className="w-3.5 h-3.5" />
              <span>Batal</span>
            </button>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl skeuo-btn-dark text-stone-100 font-bold text-xs uppercase flex items-center gap-2 hover:text-[#5bc0eb] cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              <Save className="w-3.5 h-3.5" />
              <span>{editingData ? "Update Dokter" : "Simpan Dokter"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
