export type SessionUser = {
    user_id?: number;
    pegawai_id?: number;
    username?: string;
    nip: string;
    nama: string;
    unit?: string;
    ruang_kerja: string;
    kategori_pegawai?: string;
    is_superadmin?: boolean;
    pas_foto?: string | null;
    loginTime: string;
};

/**
 * Hanya pegawai non-superadmin dengan kategori_pegawai "Perawat"
 * atau ruang_kerja "Keperawatan" yang memiliki akses ke modul Keperawatan.
 */
export function isPerawatKeperawatan(
    user:
        | Pick<SessionUser, "ruang_kerja" | "kategori_pegawai" | "is_superadmin">
        | null
        | undefined
): boolean {
    if (!user || user.is_superadmin) return false;
    const kategori = (user.kategori_pegawai || "").trim().toLowerCase();
    const ruang = (user.ruang_kerja || "").trim().toLowerCase();
    return kategori === "perawat" || ruang === "keperawatan";
}

/**
 * Pemetaan role/ruang_kerja dari PostgreSQL ke route folder Next.js.
 */
export function getUnitRoute(
    ruangKerja: string,
    isSuperadmin: boolean,
    kategoriPegawai?: string
): string {
    if (isSuperadmin) return "/";
    const unit = (ruangKerja || "").trim().toLowerCase();
    const kategori = (kategoriPegawai || "").trim().toLowerCase();
    if (kategori === "perawat" || unit === "keperawatan") return "/keperawatan";
    if (unit.includes("kasir")) return "/kasir";
    if (unit.includes("farmasi") || unit.includes("apotek")) return "/farmasi";
    if (unit.includes("ugd")) return "/ugd";
    if (unit.includes("lab")) return "/laboratorium";
    if (unit.includes("dokter") || unit.includes("poli")) return "/dokter";
    return "/";
}
