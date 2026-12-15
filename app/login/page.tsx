"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { getUnitRoute } from "@/lib/auth-role";
import {
  User,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck,
  AlertCircle,
  Database,
} from "lucide-react";

export default function SkeuomorphicLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password.trim()) {
      setError("Username dan Password wajib diisi.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          password: password.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Login gagal. Periksa kembali akun Anda.");
        setIsLoading(false);
        return;
      }

      // Simpan data sesi (termasuk unit dari pegawai.ruang_kerja) ke localStorage
      localStorage.setItem("nextdash_user", JSON.stringify(data.user));
      const targetRoute = getUnitRoute(
        data.user?.ruang_kerja,
        Boolean(data.user?.is_superadmin),
        data.user?.kategori_pegawai
      );
      router.push(targetRoute);
    } catch (err) {
      console.error(err);
      setError("Gagal terhubung ke server PostgreSQL.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#dfd9cd] flex items-center justify-center p-4 select-none relative overflow-hidden">
      {/* Tekstur Latar Belakang */}
      <div className="absolute inset-0 opacity-20 pointer-events-none bg-[radial-gradient(#2b3036_1px,transparent_1px)] [background-size:16px_16px]" />

      {/* KARTU LOGIN UTAMA */}
      <div className="w-full max-w-md skeuo-metal-light rounded-2xl p-1 shadow-[0_20px_45px_rgba(0,0,0,0.35)] relative z-10">
        {/* Sekrup Dekoratif di 4 Sudut */}
        <span className="w-2.5 h-2.5 rounded-full bg-stone-400 border border-stone-600 shadow-inner absolute top-3 left-3" />
        <span className="w-2.5 h-2.5 rounded-full bg-stone-400 border border-stone-600 shadow-inner absolute top-3 right-3" />
        <span className="w-2.5 h-2.5 rounded-full bg-stone-400 border border-stone-600 shadow-inner absolute bottom-3 left-3" />
        <span className="w-2.5 h-2.5 rounded-full bg-stone-400 border border-stone-600 shadow-inner absolute bottom-3 right-3" />

        {/* HEADER KULIT GELAP */}
        <div className="skeuo-leather rounded-t-xl px-6 py-6 text-center border-b-2 border-black relative">
          <div className="pointer-events-none absolute inset-x-3 bottom-1.5 h-px border-b border-dashed border-stone-500/40" />
          <div className="w-14 h-14 mx-auto rounded-full skeuo-btn-dark flex items-center justify-center border-2 border-[#5bc0eb]/60 shadow-[0_0_15px_rgba(91,192,235,0.35)] mb-3">
            <ShieldCheck className="w-7 h-7 text-[#5bc0eb] drop-shadow-[0_0_6px_rgba(91,192,235,0.8)]" />
          </div>
          <h1 className="text-xl font-bold text-stone-100 tracking-wide">
            RS. Wisnu Husada
          </h1>
          <p className="text-xs text-[#5bc0eb] uppercase tracking-widest mt-1">
            Portal Autentikasi Petugas SIMRS
          </p>
        </div>

        {/* FORM LOGIN */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 text-stone-800">
          {error && (
            <div className="skeuo-screen rounded-lg px-3.5 py-2.5 flex items-center gap-2.5 border border-red-500/50">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span className="text-xs font-mono text-red-300">{error}</span>
            </div>
          )}

          {/* INPUT USERNAME */}
          <div className="space-y-1.5">
            <label
              htmlFor="username"
              className="block text-xs font-bold uppercase tracking-wider text-stone-700"
            >
              Username Petugas
            </label>
            <div className="skeuo-screen rounded-lg px-3.5 py-2.5 flex items-center gap-3 focus-within:ring-2 focus-within:ring-[#5bc0eb]/60 transition-all">
              <User className="w-4 h-4 text-[#5bc0eb] shrink-0" />
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username akun..."
                className="bg-transparent text-sm text-stone-100 placeholder-stone-500 focus:outline-none w-full font-mono"
                autoComplete="username"
                autoFocus
              />
            </div>
          </div>

          {/* INPUT PASSWORD */}
          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="block text-xs font-bold uppercase tracking-wider text-stone-700"
            >
              Password
            </label>
            <div className="skeuo-screen rounded-lg px-3.5 py-2.5 flex items-center gap-3 focus-within:ring-2 focus-within:ring-[#5bc0eb]/60 transition-all">
              <Lock className="w-4 h-4 text-[#5bc0eb] shrink-0" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="bg-transparent text-sm text-stone-100 placeholder-stone-500 focus:outline-none w-full font-mono"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-stone-400 hover:text-[#5bc0eb] transition-colors cursor-pointer"
                aria-label="Tampilkan atau sembunyikan password"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* INFO AUTO-ROLE */}
          <div className="rounded-lg bg-stone-300/70 border border-stone-400/80 px-3.5 py-2 flex items-center gap-2 text-[11px] text-stone-700">
            <Database className="w-3.5 h-3.5 text-sky-700 shrink-0" />
            <span>
              Unit kerja &amp; hak akses terdeteksi otomatis dari <strong>Master Pegawai</strong>.
            </span>
          </div>

          {/* TOMBOL LOGIN */}
          <div className="pt-1">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl skeuo-btn-dark text-stone-100 font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2.5 hover:text-[#5bc0eb] transition-all disabled:opacity-60 cursor-pointer"
            >
              <span
                className={`w-2.5 h-2.5 rounded-full ${isLoading
                    ? "bg-amber-400 animate-ping"
                    : "bg-[#5bc0eb] shadow-[0_0_8px_#5bc0eb]"
                  }`}
              />
              <LogIn className="w-4 h-4" />
              <span>{isLoading ? "Memverifikasi Akun..." : "Masuk ke Dashboard"}</span>
            </button>
          </div>
        </form>

        {/* FOOTER */}
        <div className="px-6 py-3 border-t border-stone-400/70 text-center">
          <p className="text-[11px] font-mono text-stone-600">
            POSTGRESQL AUTH • ROLE SYNC: PEGAWAI.RUANG_KERJA
          </p>
        </div>
      </div>
    </div>
  );
}