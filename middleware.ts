import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getUnitRoute, isPerawatKeperawatan } from "@/lib/auth-role";

export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const sessionCookie = request.cookies.get("rswisnu_session")?.value;

    const protectedRoutes = [
        "/",
        "/keperawatan",
        "/kasir",
        "/farmasi",
        "/ugd",
        "/laboratorium",
        "/dokter",
    ];
    const isProtected = protectedRoutes.some(
        (route) => pathname === route || pathname.startsWith(`${route}/`)
    );

    // 1. Belum login → paksa ke /login
    if (!sessionCookie && isProtected) {
        return NextResponse.redirect(new URL("/login", request.url));
    }

    // 2. Sudah login → parsing sesi dari cookie
    if (sessionCookie) {
        try {
            const user = JSON.parse(sessionCookie);
            const homeRoute = getUnitRoute(
                user.ruang_kerja,
                Boolean(user.is_superadmin),
                user.kategori_pegawai
            );

            // Jika buka /login padahal sudah login → lempar ke dashboard unitnya
            if (pathname === "/login") {
                return NextResponse.redirect(new URL(homeRoute, request.url));
            }

            // Hanya role Perawat (ruang_kerja = 'Keperawatan') yang boleh membuka /keperawatan
            const isAccessingKeperawatan =
                pathname === "/keperawatan" || pathname.startsWith("/keperawatan/");
            if (isAccessingKeperawatan && !isPerawatKeperawatan(user)) {
                return NextResponse.redirect(new URL(homeRoute, request.url));
            }

            // Jika bukan Superadmin dan mencoba buka dashboard unit lain → kembalikan ke unitnya
            const isOnHomeRoute =
                pathname === homeRoute ||
                (homeRoute !== "/" && pathname.startsWith(`${homeRoute}/`));
            if (!user.is_superadmin && !isOnHomeRoute) {
                return NextResponse.redirect(new URL(homeRoute, request.url));
            }
        } catch {
            return NextResponse.redirect(new URL("/login", request.url));
        }
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        "/",
        "/login",
        "/keperawatan/:path*",
        "/kasir/:path*",
        "/farmasi/:path*",
        "/ugd/:path*",
        "/laboratorium/:path*",
        "/dokter/:path*",
    ],
};