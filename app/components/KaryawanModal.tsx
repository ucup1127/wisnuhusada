"use client";

import React, { useState, useEffect } from "react";
import { UserPlus, Save, X, Image as ImageIcon } from "lucide-react";

export type Karyawan = {
  id?: number;
  nik: string;
  nip: string;
  ruang_kerja: string;
  nama_lengkap: string;
  gelar_depan: string;
  gelar_belakang: string;
  kategori_pegawai: string;
  sip: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  jenis_kelamin: string;
  provinsi: string;
  kabupaten: string;
  kecamatan: string;
  desa: string;
  alamat: string;
  agama: string;
  pendidikan_terakhi: string;
  status_nikah: string;
  golongan_darah: string;
  nomor_hp: string;
  email: string;
  npwp: string;
  status_keaktifan: string;
  pas_foto: string | null;
  created_at?: string;
  updated_at?: string;
};

type KaryawanModalProps = {
  isOpen: boolean;
  isNight: boolean;
  editingData: Karyawan | null;
  onClose: () => void;
  onSave: (data: Karyawan, isEdit: boolean) => void;
};

const EMPTY_FORM: Karyawan = {
  nik: "",
  nip: "",
  ruang_kerja: "UGD",
  nama_lengkap: "",
  gelar_depan: "",
  gelar_belakang: "",
  kategori_pegawai: "Perawat",
  sip: "",
  tempat_lahir: "",
  tanggal_lahir: "",
  jenis_kelamin: "Laki-laki",
  provinsi: "Jawa Tengah",
  kabupaten: "",
  kecamatan: "",
  desa: "",
  alamat: "",
  agama: "Islam",
  pendidikan_terakhi: "S1 Keperawatan / Ners",
  status_nikah: "Menikah",
  golongan_darah: "O",
  nomor_hp: "",
  email: "",
  npwp: "",
  status_keaktifan: "Aktif",
  pas_foto: "",
};

export default function KaryawanModal({
  isOpen,
  isNight,
  editingData,
  onClose,
  onSave,
}: KaryawanModalProps) {
  const [activeTab, setActiveTab] = useState<"pegawai" | "pribadi" | "alamat" | "kontak">("pegawai");
  const [form, setForm] = useState<Karyawan>(EMPTY_FORM);

  useEffect(() => {
    setActiveTab("pegawai");
    if (editingData) {
      setForm({
        ...EMPTY_FORM,
        ...editingData,
        pas_foto: editingData.pas_foto ?? "",
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [editingData, isOpen]);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setForm((prev) => ({ ...prev, pas_foto: `${Date.now()}_${file.name}` }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama_lengkap.trim()) {
      alert("Nama Lengkap Karyawan wajib diisi!");
      setActiveTab("pegawai");
      return;
    }
    onSave(
      {
        ...form,
        pas_foto: form.pas_foto && form.pas_foto.trim() !== "" ? form.pas_foto.trim() : null,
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
        className={`w-full max-w-3xl rounded-2xl p-1 shadow-[0_25px_60px_rgba(0,0,0,0.75)] relative my-auto ${
          isNight ? "skeuo-metal-dark text-stone-200" : "skeuo-metal-light text-stone-800"
        }`}
      >
        {/* Header Modal */}
        <div className="skeuo-leather rounded-t-xl px-6 py-4 flex items-center justify-between border-b-2 border-black">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full skeuo-btn-dark flex items-center justify-center border border-[#5bc0eb]/50">
              <UserPlus className="w-5 h-5 text-[#5bc0eb]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-100">
                {editingData ? `Edit Karyawan: ${form.nama_lengkap}` : "Tambah Data Karyawan Baru"}
              </h3>
              <p className="text-[11px] font-mono text-[#5bc0eb]">
                POSTGRESQL TABLE: public.karyawan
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

        {/* Navigasi 4 Tab Form */}
        <div className="px-6 pt-4 flex flex-wrap gap-2 border-b border-stone-500/30 pb-3">
          {[
            { id: "pegawai", label: "1. Kepegawaian & SIP" },
            { id: "pribadi", label: "2. Biodata Pribadi" },
            { id: "alamat", label: "3. Alamat Domisili" },
            { id: "kontak", label: "4. Kontak & NPWP" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider cursor-pointer transition-all ${
                activeTab === tab.id
                  ? "skeuo-screen text-[#5bc0eb] border border-[#5bc0eb]/50"
                  : "skeuo-btn-dark text-stone-300 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* TAB 1: KEPEGAWAIAN */}
          {activeTab === "pegawai" && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">NIP (`nip`)</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <input
                    type="text"
                    value={form.nip}
                    onChange={(e) => setForm({ ...form, nip: e.target.value })}
                    placeholder="KRY-001"
                    className="bg-transparent text-xs font-mono text-[#5bc0eb] focus:outline-none w-full"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">NIK KTP (`nik`)</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <input
                    type="text"
                    value={form.nik}
                    onChange={(e) => setForm({ ...form, nik: e.target.value })}
                    placeholder="3303xxxxxxxxxxxx"
                    className="bg-transparent text-xs font-mono text-stone-100 focus:outline-none w-full"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">Status Keaktifan</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <select
                    value={form.status_keaktifan}
                    onChange={(e) => setForm({ ...form, status_keaktifan: e.target.value })}
                    className="bg-[#1b2025] text-xs text-stone-100 focus:outline-none w-full cursor-pointer"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Cuti">Cuti</option>
                    <option value="Non-Aktif">Non-Aktif</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">Gelar Depan</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <input
                    type="text"
                    value={form.gelar_depan}
                    onChange={(e) => setForm({ ...form, gelar_depan: e.target.value })}
                    placeholder="Ns. / Apt. / dr."
                    className="bg-transparent text-xs text-stone-100 focus:outline-none w-full"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">Nama Lengkap *</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <input
                    type="text"
                    required
                    value={form.nama_lengkap}
                    onChange={(e) => setForm({ ...form, nama_lengkap: e.target.value })}
                    placeholder="Nama tanpa gelar"
                    className="bg-transparent text-xs text-stone-100 focus:outline-none w-full"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">Gelar Belakang</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <input
                    type="text"
                    value={form.gelar_belakang}
                    onChange={(e) => setForm({ ...form, gelar_belakang: e.target.value })}
                    placeholder="S.Kep., Ners / S.Farm."
                    className="bg-transparent text-xs text-stone-100 focus:outline-none w-full"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">Kategori Pegawai</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <select
                    value={form.kategori_pegawai}
                    onChange={(e) => setForm({ ...form, kategori_pegawai: e.target.value })}
                    className="bg-[#1b2025] text-xs text-stone-100 focus:outline-none w-full cursor-pointer"
                  >
                    <option value="Perawat">Perawat</option>
                    <option value="Bidan">Bidan</option>
                    <option value="Apoteker / Farmasi">Apoteker / Farmasi</option>
                    <option value="Analis Laboratorium">Analis Laboratorium</option>
                    <option value="Radiografer">Radiografer</option>
                    <option value="Administrasi / Kasir">Administrasi / Kasir</option>
                    <option value="IT & SIMRS">IT & SIMRS</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">Ruang Kerja / Unit</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <input
                    type="text"
                    list="ruang-kerja-options"
                    value={form.ruang_kerja}
                    onChange={(e) => setForm({ ...form, ruang_kerja: e.target.value })}
                    placeholder="Keperawatan / UGD / Poli / Lab / Farmasi"
                    className="bg-transparent text-xs text-stone-100 focus:outline-none w-full"
                  />
                  <datalist id="ruang-kerja-options">
                    <option value="Keperawatan" />
                    <option value="UGD" />
                    <option value="Farmasi" />
                    <option value="Kasir" />
                    <option value="Laboratorium" />
                    <option value="Poliklinik" />
                  </datalist>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">No. SIP / STR</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <input
                    type="text"
                    value={form.sip}
                    onChange={(e) => setForm({ ...form, sip: e.target.value })}
                    placeholder="Opsional (Tenaga Medis)"
                    className="bg-transparent text-xs font-mono text-stone-100 focus:outline-none w-full"
                  />
                </div>
              </div>

              <div className="sm:col-span-3 space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">Pas Foto (`pas_foto`)</label>
                <div className="skeuo-screen rounded-lg px-3 py-1.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-stone-400 truncate">
                    {form.pas_foto || "Belum ada pas foto dipilih"}
                  </span>
                  <label className="px-2.5 py-1 rounded skeuo-btn-dark text-[10px] font-bold text-[#5bc0eb] flex items-center gap-1 cursor-pointer">
                    <ImageIcon className="w-3 h-3" />
                    <span>Pilih Foto</span>
                    <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: BIODATA PRIBADI */}
          {activeTab === "pribadi" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">Tempat Lahir</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <input
                    type="text"
                    value={form.tempat_lahir}
                    onChange={(e) => setForm({ ...form, tempat_lahir: e.target.value })}
                    className="bg-transparent text-xs text-stone-100 focus:outline-none w-full"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">Tanggal Lahir</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <input
                    type="date"
                    value={form.tanggal_lahir}
                    onChange={(e) => setForm({ ...form, tanggal_lahir: e.target.value })}
                    className="bg-transparent text-xs font-mono text-stone-100 focus:outline-none w-full scheme-dark"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">Jenis Kelamin</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <select
                    value={form.jenis_kelamin}
                    onChange={(e) => setForm({ ...form, jenis_kelamin: e.target.value })}
                    className="bg-[#1b2025] text-xs text-stone-100 focus:outline-none w-full cursor-pointer"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">Agama</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <select
                    value={form.agama}
                    onChange={(e) => setForm({ ...form, agama: e.target.value })}
                    className="bg-[#1b2025] text-xs text-stone-100 focus:outline-none w-full cursor-pointer"
                  >
                    <option value="Islam">Islam</option>
                    <option value="Kristen">Kristen</option>
                    <option value="Katolik">Katolik</option>
                    <option value="Hindu">Hindu</option>
                    <option value="Buddha">Buddha</option>
                    <option value="Konghucu">Konghucu</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">
                  Pendidikan Terakhir (`pendidikan_terakhi`)
                </label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <input
                    type="text"
                    value={form.pendidikan_terakhi}
                    onChange={(e) => setForm({ ...form, pendidikan_terakhi: e.target.value })}
                    placeholder="D3 / S1 / Ners / S2"
                    className="bg-transparent text-xs text-stone-100 focus:outline-none w-full"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase opacity-80">Status Nikah</label>
                  <div className="skeuo-screen rounded-lg px-3 py-2">
                    <select
                      value={form.status_nikah}
                      onChange={(e) => setForm({ ...form, status_nikah: e.target.value })}
                      className="bg-[#1b2025] text-xs text-stone-100 focus:outline-none w-full cursor-pointer"
                    >
                      <option value="Belum Menikah">Belum Menikah</option>
                      <option value="Menikah">Menikah</option>
                      <option value="Cerai">Cerai</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase opacity-80">Gol. Darah</label>
                  <div className="skeuo-screen rounded-lg px-3 py-2">
                    <select
                      value={form.golongan_darah}
                      onChange={(e) => setForm({ ...form, golongan_darah: e.target.value })}
                      className="bg-[#1b2025] text-xs text-stone-100 focus:outline-none w-full cursor-pointer"
                    >
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="AB">AB</option>
                      <option value="O">O</option>
                      <option value="-">-</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ALAMAT DOMISILI */}
          {activeTab === "alamat" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">Provinsi</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <input
                    type="text"
                    value={form.provinsi}
                    onChange={(e) => setForm({ ...form, provinsi: e.target.value })}
                    className="bg-transparent text-xs text-stone-100 focus:outline-none w-full"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">Kabupaten / Kota</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <input
                    type="text"
                    value={form.kabupaten}
                    onChange={(e) => setForm({ ...form, kabupaten: e.target.value })}
                    className="bg-transparent text-xs text-stone-100 focus:outline-none w-full"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">Kecamatan</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <input
                    type="text"
                    value={form.kecamatan}
                    onChange={(e) => setForm({ ...form, kecamatan: e.target.value })}
                    className="bg-transparent text-xs text-stone-100 focus:outline-none w-full"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">Desa / Kelurahan</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <input
                    type="text"
                    value={form.desa}
                    onChange={(e) => setForm({ ...form, desa: e.target.value })}
                    className="bg-transparent text-xs text-stone-100 focus:outline-none w-full"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">Alamat Lengkap (Jalan / RT / RW)</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <textarea
                    rows={2}
                    value={form.alamat}
                    onChange={(e) => setForm({ ...form, alamat: e.target.value })}
                    className="bg-transparent text-xs text-stone-100 focus:outline-none w-full resize-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: KONTAK & PAJAK */}
          {activeTab === "kontak" && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">Nomor HP / WA</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <input
                    type="text"
                    value={form.nomor_hp}
                    onChange={(e) => setForm({ ...form, nomor_hp: e.target.value })}
                    placeholder="0812xxxxxxxx"
                    className="bg-transparent text-xs font-mono text-stone-100 focus:outline-none w-full"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">Email</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="nama@rswisnu.id"
                    className="bg-transparent text-xs text-stone-100 focus:outline-none w-full"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase opacity-80">NPWP</label>
                <div className="skeuo-screen rounded-lg px-3 py-2">
                  <input
                    type="text"
                    value={form.npwp}
                    onChange={(e) => setForm({ ...form, npwp: e.target.value })}
                    placeholder="xx.xxx.xxx.x-xxx.xxx"
                    className="bg-transparent text-xs font-mono text-stone-100 focus:outline-none w-full"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Footer Tombol Simpan */}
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
              <span>{editingData ? "Update Karyawan" : "Simpan Karyawan"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}