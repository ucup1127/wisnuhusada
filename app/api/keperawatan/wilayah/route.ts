import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import { isPerawatKeperawatan } from "@/lib/auth-role";

export type WilayahOption = {
    code: string;
    parent_code: string;
    name: string;
};

export async function GET(request: NextRequest) {
    const sessionCookie = request.cookies.get("rswisnu_session")?.value;
    if (!sessionCookie) {
        return NextResponse.json({ error: "Tidak ada sesi aktif" }, { status: 401 });
    }
    try {
        const user = JSON.parse(sessionCookie);
        if (!isPerawatKeperawatan(user)) {
            return NextResponse.json(
                { error: "Akses ditolak. Khusus role Perawat." },
                { status: 403 }
            );
        }
    } catch {
        return NextResponse.json({ error: "Sesi tidak valid" }, { status: 401 });
    }

    try {
        const { searchParams } = new URL(request.url);
        const parentCode = searchParams.get("parent_code") || "0";

        const result = await pool.query<WilayahOption>(
            `SELECT code::text AS code, parent_code::text AS parent_code, name
             FROM wilayah
             WHERE parent_code = $1::bigint
             ORDER BY name ASC`,
            [parentCode]
        );

        return NextResponse.json({ items: result.rows });
    } catch (error: unknown) {
        const err = error as { message?: string };
        console.error("GET /api/keperawatan/wilayah error:", err);
        return NextResponse.json(
            { error: "Gagal mengambil data wilayah", detail: err.message },
            { status: 500 }
        );
    }
}
