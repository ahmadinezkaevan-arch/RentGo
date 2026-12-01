import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  const body = (await request.json()) as {
    order_id: string;
    status_code: string;
    gross_amount: string;
    signature_key: string;
    transaction_status: string;
    fraud_status?: string;
  };

  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }

  const expected = createHash("sha512")
    .update(`${body.order_id}${body.status_code}${body.gross_amount}${key}`)
    .digest("hex");

  if (body.signature_key !== expected) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
  }

  const booking = await prisma.booking.findUnique({ where: { code: body.order_id } });
  if (!booking) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const paid =
    ["settlement", "capture"].includes(body.transaction_status) &&
    body.fraud_status !== "deny";

  await prisma.$transaction([
    prisma.payment.updateMany({
      where: { bookingId: booking.id, type: "DP" },
      data: {
        status: paid ? "PAID" : body.transaction_status === "pending" ? "PENDING" : "UNPAID",
        ...(paid ? { verifiedAt: new Date() } : {}),
      },
    }),
    prisma.booking.update({
      where: { id: booking.id },
      data: {
        status: paid ? "CONFIRMED" : "PENDING_PAYMENT",
      },
    }),
  ]);

  ["/admin", "/admin/pemesanan", "/profile", `/payment/${booking.code}`].forEach((path) => {
    revalidatePath(path);
  });

  return NextResponse.json({ ok: true });
}
