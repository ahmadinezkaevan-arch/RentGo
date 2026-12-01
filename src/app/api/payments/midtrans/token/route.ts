import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { syncMidtransBookingStatus } from "@/lib/midtrans";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { bookingCode } = (await request.json()) as { bookingCode?: string };
  if (!bookingCode) {
    return NextResponse.json({ error: "Kode booking tidak valid" }, { status: 400 });
  }

  const booking = await prisma.booking.findFirst({
    where: { code: bookingCode, userId: user.id },
    include: {
      payments: {
        where: { type: "DP" },
        take: 1,
      },
    },
  });

  if (!booking) {
    return NextResponse.json({ error: "Booking tidak tersedia" }, { status: 404 });
  }

  if (booking.status !== "PENDING_PAYMENT") {
    return NextResponse.json({ alreadyPaid: true });
  }

  // Cek terlebih dahulu ke Midtrans apakah pembayaran ternyata sudah selesai (misal via Simulator)
  try {
    const currentSync = await syncMidtransBookingStatus(booking.code);
    if (currentSync?.paid) {
      return NextResponse.json({ alreadyPaid: true });
    }
  } catch {
    // Abaikan jika gagal cek status awal, lanjut ke pembuatan/pemakaian token
  }

  // Jika sebelumnya sudah pernah generate Snap token dan belum gagal/kadaluarsa, pakai ulang token tsb
  const existingPayment = booking.payments[0];
  if (existingPayment?.proofUrl && existingPayment.status === "PENDING") {
    return NextResponse.json({ token: existingPayment.proofUrl });
  }

  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) {
    return NextResponse.json({ error: "Midtrans belum dikonfigurasi" }, { status: 503 });
  }

  const base =
    process.env.MIDTRANS_IS_PRODUCTION === "true"
      ? "https://app.midtrans.com"
      : "https://app.sandbox.midtrans.com";

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  const res = await fetch(`${base}/snap/v1/transactions`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${key}:`).toString("base64")}`,
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: booking.code,
        gross_amount: booking.dpAmount,
      },
      customer_details: {
        first_name: user.name,
        email: user.email,
        phone: user.phone ?? undefined,
      },
      callbacks: {
        finish: `${appUrl}/payment/${encodeURIComponent(booking.code)}/success`,
      },
    }),
  });

  const data = (await res.json()) as { token?: string; error_messages?: string[] };

  if (!res.ok || !data.token) {
    return NextResponse.json(
      { error: data.error_messages?.[0] ?? "Gagal membuat pembayaran" },
      { status: 502 }
    );
  }

  await prisma.payment.updateMany({
    where: { bookingId: booking.id, type: "DP" },
    data: {
      status: "PENDING",
      proofUrl: data.token,
    },
  });

  return NextResponse.json({ token: data.token });
}
