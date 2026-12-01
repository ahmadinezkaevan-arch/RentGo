import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { syncMidtransBookingStatus } from "@/lib/midtrans";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let bookingCode = "";
  try {
    const body = (await request.json()) as { bookingCode?: string };
    bookingCode = typeof body.bookingCode === "string" ? body.bookingCode.trim() : "";
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!bookingCode) {
    return NextResponse.json({ error: "Kode booking wajib diisi" }, { status: 400 });
  }

  const booking = await prisma.booking.findFirst({
    where: { code: bookingCode, userId: user.id },
    select: { id: true, code: true },
  });

  if (!booking) {
    return NextResponse.json({ error: "Booking tidak ditemukan" }, { status: 404 });
  }

  try {
    const result = await syncMidtransBookingStatus(booking.code);
    if (!result) {
      return NextResponse.json({ error: "Booking tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error("[midtrans/verify] Error:", error);
    return NextResponse.json(
      { error: "Gagal memverifikasi status pembayaran ke Midtrans." },
      { status: 502 }
    );
  }
}
