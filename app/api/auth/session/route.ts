import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
    const sessionCookie = request.cookies.get("rswisnu_session")?.value;

    if (!sessionCookie) {
        return NextResponse.json({ error: "Tidak ada sesi aktif" }, { status: 401 });
    }

    try {
        const user = JSON.parse(sessionCookie);
        return NextResponse.json({ user });
    } catch {
        return NextResponse.json({ error: "Sesi tidak valid" }, { status: 401 });
    }
}
