"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Stethoscope,
  FlaskConical,
  Pill,
  Receipt,
  FileText,
  Settings,
  Database,
  Sun,
  Moon,
  Search,
  Bell,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Plus,
  Minus,
  LogOut,
  Hospital,
  ArrowUpDown,
  Filter,
  Activity,
  ClipboardList,
  CreditCard,
} from "lucide-react";
import MasterDokterSection from "./components/MasterDokterSection";
import MasterKaryawanSection from "./components/MasterKaryawanSection";
import MasterSatuanSection from "./components/MasterSatuanSection";
import MasterSuplierSection from "./components/MasterSuplierSection";
import MasterPabrikSection from "./components/MasterPabrikSection";
import MasterUserSection from "./components/MasterUserSection";

type MenuItem = {
  id: string;
  label: string;
  icon: React.ElementType;
  subItems?: { id: string; label: string }[];
};

const MENU_ITEMS: MenuItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  {
    id: "master",
    label: "Master",
    icon: Database,
    subItems: [
      { id: "master-dokter", label: "Dokter" },
      { id: "master-karyawan", label: "Karyawan" },
      { id: "master-user", label: "User" },
    ],
  },
  {
    id: "pelayanan",
    label: "Pelayanan Medis",
    icon: Stethoscope,
    subItems: [
      { id: "ugd", label: "Instalasi Gawat Darurat (UGD)" },
      { id: "rawat-jalan", label: "Poliklinik Rawat Jalan" },
      { id: "rawat-inap", label: "Rawat Inap" },
    ],
  },
  {
    id: "penunjang",
    label: "Penunjang Medis",
    icon: FlaskConical,
    subItems: [
      { id: "laboratorium", label: "Laboratorium" },
      { id: "radiologi", label: "Radiologi" },
    ],
  },
  { id: "farmasi", label: "Farmasi & Apotek", icon: Pill },
  { id: "kasir", label: "Kasir & Billing", icon: Receipt },
  { id: "reports", label: "Laporan SIMRS", icon: FileText },
  {
    id: "settings", label: "Pengaturan", icon: Settings,
    subItems: [
      { id: "settings-satuan", label: "Satuan" },
      { id: "settings-suplier", label: "Suplier" },
      { id: "settings-pabrik", label: "Pabrik" },
    ],
  },
];

const ZOOM_LEVELS = [80, 100, 120, 150];

const PATIENT_LOGS = [
  {
    id: "RM-00412",
    nama: "Budi Santoso",
    umur: "42 Thn / L",
    unit: "UGD",
    dokter: "Dr. Andi Pratama",
    waktu: "13:45",
    status: "Ditangani",
    diagnosa: "Observasi Febris & Nyeri Abdomen Akut (R10.4)",
    tandaVital: "TD: 130/85 mmHg • Nadi: 92x/m • Suhu: 38.4°C • SpO2: 98%",
    tindakanObat: ["Infus RL 500ml (20 tpm)", "Injeksi Ranitidine 50mg", "Cek Darah Lengkap"],
    totalTagihan: "Rp 485.000",
  },
  {
    id: "RM-00413",
    nama: "Siti Aminah",
    umur: "34 Thn / P",
    unit: "Laboratorium",
    dokter: "Dr. Siti Lestari",
    waktu: "13:30",
    status: "Menunggu Hasil",
    diagnosa: "Medical Check-Up & Profil Lipid / Gula Darah Puasa",
    tandaVital: "TD: 118/78 mmHg • Nadi: 76x/m • Suhu: 36.6°C • SpO2: 99%",
    tindakanObat: ["Hematologi Rutin (CBC)", "Kolesterol Total & Trigliserida", "HbA1c"],
    totalTagihan: "Rp 620.000",
  },
];

export default function SkeuomorphicAdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<{ nama: string; unit: string } | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeMenu, setActiveMenu] = useState("dashboard");
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({ master: true });
  const [isNight, setIsNight] = useState(false);
  const [zoomIndex, setZoomIndex] = useState(1);

  // Jumlah dokter dari PostgreSQL untuk kartu statistik Dashboard
  const [totalDokter, setTotalDokter] = useState(0);

  const [tableSearch, setTableSearch] = useState("");
  const [unitFilter, setUnitFilter] = useState("SEMUA");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({ "RM-00412": true });

  useEffect(() => {
    const saved = localStorage.getItem("nextdash_user");
    if (!saved) {
      router.replace("/login");
      return;
    }

    try {
      const parsedUser = JSON.parse(saved);
      setUser(parsedUser);

      // Arahkan otomatis ke menu sesuai ruang_kerja pegawai (kecuali Superadmin ke Dashboard)
      if (!parsedUser.is_superadmin && parsedUser.ruang_kerja) {
        const unit = parsedUser.ruang_kerja.toLowerCase();
        if (unit.includes("kasir")) setActiveMenu("kasir");
        else if (unit.includes("farmasi") || unit.includes("apotek")) setActiveMenu("farmasi");
        else if (unit.includes("ugd")) setActiveMenu("ugd");
        else if (unit.includes("lab")) setActiveMenu("laboratorium");
        else if (unit.includes("rad")) setActiveMenu("radiologi");
        else if (unit.includes("poli") || unit.includes("rawat jalan")) setActiveMenu("rawat-jalan");
        else if (unit.includes("inap")) setActiveMenu("rawat-inap");
        else setActiveMenu("dashboard");
      }
    } catch {
      localStorage.removeItem("nextdash_user");
      router.replace("/login");
    }
  }, [router]);

  // Ambil jumlah total dokter dari PostgreSQL saat dashboard pertama kali dibuka
  useEffect(() => {
    fetch("/api/dokter")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setTotalDokter(data.length);
      })
      .catch(() => { });
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    localStorage.removeItem("nextdash_user");
    router.replace("/login");
  };

  const toggleSubMenu = (menuId: string) => {
    if (!sidebarOpen) {
      setSidebarOpen(true);
      setExpandedMenus((prev) => ({ ...prev, [menuId]: true }));
      return;
    }
    setExpandedMenus((prev) => ({ ...prev, [menuId]: !prev[menuId] }));
  };

  const getActiveMenuLabel = () => {
    for (const item of MENU_ITEMS) {
      if (item.id === activeMenu) return item.label;
      const foundSub = item.subItems?.find((sub) => sub.id === activeMenu);
      if (foundSub) return `${item.label} / ${foundSub.label}`;
    }
    return "Dashboard";
  };

  const filteredPatients = useMemo(() => {
    return PATIENT_LOGS.filter((p) => {
      const matchUnit = unitFilter === "SEMUA" || p.unit === unitFilter;
      const q = tableSearch.toLowerCase();
      return (
        matchUnit &&
        (p.id.toLowerCase().includes(q) ||
          p.nama.toLowerCase().includes(q) ||
          p.dokter.toLowerCase().includes(q))
      );
    }).sort((a, b) =>
      sortOrder === "desc" ? b.waktu.localeCompare(a.waktu) : a.waktu.localeCompare(b.waktu)
    );
  }, [tableSearch, unitFilter, sortOrder]);

  if (!user) return null;
  const currentZoom = ZOOM_LEVELS[zoomIndex];

  return (
    <div
      className={`min-h-screen flex transition-colors duration-500 select-none ${isNight ? "bg-[#14171a] text-stone-200" : "bg-[#dfd9cd] text-stone-800"
        }`}
    >
      {/* SIDEBAR */}
      <aside
        className={`skeuo-leather relative flex flex-col justify-between border-r-2 border-black/80 shadow-[6px_0_18px_rgba(0,0,0,0.45)] transition-all duration-500 ease-in-out shrink-0 z-20 ${sidebarOpen ? "w-68" : "w-20"
          }`}
      >
        <div className="pointer-events-none absolute top-2 bottom-2 right-1.5 w-px border-r border-dashed border-stone-500/40" />

        <div>
          <div className="h-20 flex items-center px-4 border-b border-black/50">
            <div className="w-11 h-11 rounded-full skeuo-btn-dark flex items-center justify-center shrink-0 border-2 border-[#5bc0eb]/60">
              <Hospital className="w-5 h-5 text-[#5bc0eb]" />
            </div>
            <div
              className={`ml-3 overflow-hidden transition-all duration-500 ${sidebarOpen ? "opacity-100 max-w-[180px]" : "opacity-0 max-w-0"
                }`}
            >
              <h1 className="font-bold text-sm text-stone-100 whitespace-nowrap">
                RS. Wisnu Husada
              </h1>
              <p className="text-[10px] text-[#5bc0eb] uppercase tracking-wider">
                SIMRS Control Unit
              </p>
            </div>
          </div>

          <nav className="p-3 space-y-2.5 mt-2 overflow-y-auto max-h-[calc(100vh-150px)]">
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const hasSub = Boolean(item.subItems?.length);
              const isExpanded = Boolean(expandedMenus[item.id]);
              const isParentActive =
                activeMenu === item.id || item.subItems?.some((sub) => sub.id === activeMenu);

              return (
                <div key={item.id} className="space-y-1.5">
                  <button
                    onClick={() => (hasSub ? toggleSubMenu(item.id) : setActiveMenu(item.id))}
                    className={`w-full flex items-center justify-between px-3 py-3 rounded-lg transition-all cursor-pointer ${isParentActive && !hasSub
                      ? "skeuo-screen text-[#5bc0eb]"
                      : "skeuo-btn-dark text-stone-300 hover:text-white"
                      }`}
                  >
                    <div className="flex items-center min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full mr-3 shrink-0 ${isParentActive
                          ? "bg-[#5bc0eb] shadow-[0_0_8px_#5bc0eb]"
                          : "bg-stone-600"
                          }`}
                      />
                      <Icon className="w-5 h-5 shrink-0" />
                      <span
                        className={`ml-3 font-medium text-sm whitespace-nowrap overflow-hidden transition-all duration-500 ${sidebarOpen ? "opacity-100 max-w-[150px]" : "opacity-0 max-w-0"
                          }`}
                      >
                        {item.label}
                      </span>
                    </div>
                    {hasSub && sidebarOpen && (
                      <ChevronDown
                        className={`w-4 h-4 text-stone-400 transition-transform duration-300 ${isExpanded ? "rotate-180 text-[#5bc0eb]" : ""
                          }`}
                      />
                    )}
                  </button>

                  {hasSub && sidebarOpen && (
                    <div
                      className={`grid transition-all duration-300 ${isExpanded
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0 pointer-events-none"
                        }`}
                    >
                      <div className="overflow-hidden">
                        <div className="skeuo-screen rounded-lg p-1.5 ml-3 space-y-1 border-l-2 border-[#5bc0eb]/40">
                          {item.subItems!.map((sub) => (
                            <button
                              key={sub.id}
                              onClick={() => setActiveMenu(sub.id)}
                              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium cursor-pointer text-left ${activeMenu === sub.id
                                ? "bg-[#5bc0eb]/15 text-[#5bc0eb] font-bold"
                                : "text-stone-400 hover:text-stone-100"
                                }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${activeMenu === sub.id ? "bg-[#5bc0eb]" : "bg-stone-600"
                                  }`}
                              />
                              <span className="truncate">{sub.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-black/50">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="w-full py-2.5 px-3 rounded-lg skeuo-btn-dark flex items-center justify-center gap-2 text-xs font-semibold uppercase text-stone-300 hover:text-[#5bc0eb] cursor-pointer"
          >
            {sidebarOpen ? (
              <>
                <ChevronLeft className="w-4 h-4 text-[#5bc0eb]" />
                <span>Tutup Panel</span>
              </>
            ) : (
              <ChevronRight className="w-4 h-4 text-[#5bc0eb]" />
            )}
          </button>
        </div>
      </aside>

      {/* KONTEN UTAMA */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {/* TOPBAR */}
        <header
          className={`px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 border-b transition-colors duration-500 ${isNight ? "skeuo-metal-dark border-black" : "skeuo-metal-light border-stone-400"
            }`}
        >
          <div className="skeuo-screen px-4 py-2 rounded-xl flex items-center gap-3 border border-[#5bc0eb]/30">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            <div>
              <h1 className="text-base font-extrabold text-stone-100 uppercase leading-tight">
                RS. Wisnu Husada
              </h1>
              <p className="text-[10px] font-mono text-[#5bc0eb] uppercase">
                Sistem Informasi Manajemen Rumah Sakit
              </p>
            </div>
          </div>

          {/* KONTROL ZOOM */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setZoomIndex((p) => Math.max(0, p - 1))}
              disabled={zoomIndex === 0}
              className={`w-8 h-8 rounded-md flex items-center justify-center disabled:opacity-40 cursor-pointer ${isNight ? "skeuo-btn-dark" : "skeuo-btn-light"
                }`}
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="skeuo-screen px-3 py-1.5 rounded text-xs font-mono text-[#5bc0eb]">
              {currentZoom}%
            </span>
            <button
              onClick={() => setZoomIndex((p) => Math.min(ZOOM_LEVELS.length - 1, p + 1))}
              disabled={zoomIndex === ZOOM_LEVELS.length - 1}
              className={`w-8 h-8 rounded-md flex items-center justify-center disabled:opacity-40 cursor-pointer ${isNight ? "skeuo-btn-dark" : "skeuo-btn-light"
                }`}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* MODE SIANG / MALAM */}
          <div className="flex items-center gap-2">
            <Sun className={`w-4 h-4 ${!isNight ? "text-amber-500" : "opacity-40"}`} />
            <button
              onClick={() => setIsNight(!isNight)}
              className="w-14 h-7 rounded-full skeuo-groove p-1 relative cursor-pointer"
            >
              <div
                className={`w-5 h-5 rounded-full transition-all duration-300 ${isNight ? "translate-x-7 skeuo-btn-dark" : "translate-x-0 skeuo-btn-light"
                  }`}
              />
            </button>
            <Moon className={`w-4 h-4 ${isNight ? "text-[#5bc0eb]" : "opacity-40"}`} />
          </div>

          {/* USER & LOGOUT */}
          <div className="flex items-center gap-3">
            <button
              className={`relative w-9 h-9 rounded-full flex items-center justify-center ${isNight ? "skeuo-btn-dark" : "skeuo-btn-light"
                }`}
            >
              <Bell className="w-4 h-4" />
            </button>
            <div className="skeuo-screen px-3 py-1.5 rounded-lg text-right">
              <p className="text-xs font-bold text-stone-100">{user.nama}</p>
              <p className="text-[10px] font-mono text-[#5bc0eb] uppercase">Unit {user.unit}</p>
            </div>
            <button
              onClick={handleLogout}
              className={`px-3 py-2 rounded-lg flex items-center gap-1.5 text-xs font-bold text-red-500 cursor-pointer ${isNight ? "skeuo-btn-dark" : "skeuo-btn-light"
                }`}
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar</span>
            </button>
          </div>
        </header>

        {/* KANVAS UTAMA */}
        <main className="flex-1 p-6 overflow-auto">
          <div
            style={{ zoom: `${currentZoom}%` }}
            className="transition-all duration-300 space-y-6 max-w-7xl mx-auto"
          >
            {/* Header Judul Sub-Halaman */}
            <div
              className={`p-4 rounded-xl flex items-center justify-between ${isNight ? "skeuo-metal-dark" : "skeuo-metal-light"
                }`}
            >
              <div>
                <h2 className="text-lg font-bold">{getActiveMenuLabel()}</h2>
                <p className="text-xs opacity-70">
                  RS. Wisnu Husada • Petugas: {user.nama} (Unit {user.unit})
                </p>
              </div>
              <div className="skeuo-screen px-4 py-2 rounded-lg font-mono text-xs text-[#5bc0eb]">
                11 DEC 2026 • SIMRS AKTIF
              </div>
            </div>

            {/* POSISI POTONGAN KODE TERSEBUT ADA DI SINI */}
            {activeMenu === "master-dokter" ? (
              <MasterDokterSection isNight={isNight}
                onDataChange={(count) => setTotalDokter(count)}
              />
            ) : activeMenu === "master-karyawan" ? (
              <MasterKaryawanSection isNight={isNight} />
            ) : activeMenu === "master-user" ? (
              <MasterUserSection isNight={isNight} />
            ) : activeMenu === "settings-satuan" ? (
              <MasterSatuanSection isNight={isNight} />
            ) : activeMenu === "settings-suplier" ? (
              <MasterSuplierSection isNight={isNight} />
            ) : activeMenu === "settings-pabrik" ? (
              <MasterPabrikSection isNight={isNight} />
            ) :
              (
                <>
                  {/* 4 KARTU METRIK */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {[
                      { title: "Pasien Hari Ini", value: "148", delta: "+12%", color: "text-emerald-400" },
                      { title: "Pasien UGD", value: "19", delta: "3 Kritis", color: "text-[#5bc0eb]" },
                      { title: "Antrean Farmasi", value: "24", delta: "~8 mnt", color: "text-purple-400" },
                      {
                        title: "Total Dokter DB",
                        value: String(totalDokter),
                        delta: "PostgreSQL",
                        color: "text-amber-400",
                      },
                    ].map((stat, idx) => (
                      <div
                        key={idx}
                        className={`p-4 rounded-xl space-y-3 ${isNight ? "skeuo-metal-dark" : "skeuo-metal-light"
                          }`}
                      >
                        <div className="flex justify-between text-xs font-bold">
                          <span className="uppercase opacity-75">{stat.title}</span>
                          <span className={`font-mono ${stat.color}`}>{stat.delta}</span>
                        </div>
                        <div className="skeuo-screen p-3 rounded-lg flex justify-between items-center">
                          <span className={`font-mono text-xl font-bold ${stat.color}`}>
                            {stat.value}
                          </span>
                          <span className="w-2.5 h-2.5 rounded-full bg-[#5bc0eb]" />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* DATATABLE EXPANDABLE PASIEN */}
                  <div
                    className={`p-5 rounded-xl space-y-4 ${isNight ? "skeuo-metal-dark" : "skeuo-metal-light"
                      }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-bold text-sm uppercase">
                        Log Pelayanan Pasien Terkini (Klik Baris untuk Detail)
                      </h3>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="skeuo-screen rounded-lg px-3 py-1.5 flex items-center gap-2">
                          <Search className="w-3.5 h-3.5 text-[#5bc0eb]" />
                          <input
                            type="text"
                            value={tableSearch}
                            onChange={(e) => setTableSearch(e.target.value)}
                            placeholder="Cari pasien / RM..."
                            className="bg-transparent text-xs text-stone-100 focus:outline-none"
                          />
                        </div>
                        <div className="skeuo-screen rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
                          <Filter className="w-3.5 h-3.5 text-[#5bc0eb]" />
                          <select
                            value={unitFilter}
                            onChange={(e) => setUnitFilter(e.target.value)}
                            className="bg-[#1b2025] text-xs text-stone-100 focus:outline-none"
                          >
                            <option value="SEMUA">Semua Unit</option>
                            <option value="UGD">UGD</option>
                            <option value="Laboratorium">Laboratorium</option>
                          </select>
                        </div>
                        <button
                          onClick={() => setSortOrder((p) => (p === "desc" ? "asc" : "desc"))}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${isNight ? "skeuo-btn-dark" : "skeuo-btn-light"
                            }`}
                        >
                          <ArrowUpDown className="w-3.5 h-3.5 text-[#5bc0eb]" />
                          <span>Jam</span>
                        </button>
                      </div>
                    </div>

                    <div className="skeuo-screen rounded-xl overflow-hidden">
                      <table className="w-full text-left text-xs font-mono text-stone-300">
                        <thead className="bg-black/50 text-stone-400 uppercase border-b border-stone-800">
                          <tr>
                            <th className="py-3 px-4 w-10">Detail</th>
                            <th className="py-3 px-4">No. RM</th>
                            <th className="py-3 px-4">Nama Pasien</th>
                            <th className="py-3 px-4">Unit</th>
                            <th className="py-3 px-4">Dokter</th>
                            <th className="py-3 px-4">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-800/80">
                          {filteredPatients.map((pasien) => {
                            const isOpen = Boolean(expandedRows[pasien.id]);
                            return (
                              <React.Fragment key={pasien.id}>
                                <tr
                                  onClick={() =>
                                    setExpandedRows((p) => ({ ...p, [pasien.id]: !p[pasien.id] }))
                                  }
                                  className="cursor-pointer hover:bg-white/5"
                                >
                                  <td className="py-3 px-4 text-center">
                                    <ChevronRight
                                      className={`w-4 h-4 text-[#5bc0eb] transition-transform ${isOpen ? "rotate-90" : ""
                                        }`}
                                    />
                                  </td>
                                  <td className="py-3 px-4 text-[#5bc0eb] font-bold">{pasien.id}</td>
                                  <td className="py-3 px-4 font-sans text-stone-100">
                                    {pasien.nama}
                                  </td>
                                  <td className="py-3 px-4">{pasien.unit}</td>
                                  <td className="py-3 px-4 font-sans">{pasien.dokter}</td>
                                  <td className="py-3 px-4">{pasien.status}</td>
                                </tr>
                                {isOpen && (
                                  <tr className="bg-[#121518] border-l-4 border-[#5bc0eb]">
                                    <td colSpan={6} className="p-4 font-sans">
                                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="bg-black/40 p-3 rounded border border-stone-800">
                                          <p className="text-[#5bc0eb] text-xs font-bold flex items-center gap-1.5">
                                            <Activity className="w-3.5 h-3.5" /> Diagnosa
                                          </p>
                                          <p className="text-xs mt-1">{pasien.diagnosa}</p>
                                        </div>
                                        <div className="bg-black/40 p-3 rounded border border-stone-800">
                                          <p className="text-[#5bc0eb] text-xs font-bold flex items-center gap-1.5">
                                            <ClipboardList className="w-3.5 h-3.5" /> Tindakan
                                          </p>
                                          <p className="text-xs mt-1">
                                            {pasien.tindakanObat.join(", ")}
                                          </p>
                                        </div>
                                        <div className="bg-black/40 p-3 rounded border border-stone-800">
                                          <p className="text-[#5bc0eb] text-xs font-bold flex items-center gap-1.5">
                                            <CreditCard className="w-3.5 h-3.5" /> Estimasi Biaya
                                          </p>
                                          <p className="text-base font-mono font-bold text-emerald-400 mt-1">
                                            {pasien.totalTagihan}
                                          </p>
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                )}
                              </React.Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
          </div>
        </main>
      </div>
    </div>
  );
}