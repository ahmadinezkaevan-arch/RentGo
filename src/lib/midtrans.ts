import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";

export type MidtransVerifyResult = {
  found: boolean;
  paid: boolean;
  pending: boolean;
  failed: boolean;
  transactionStatus: string;
  paymentType?: string;
  bookingStatus: string;
};

/**
 * Mengecek status transaksi langsung ke API Midtrans (v2/status)
 * dan otomatis memperbarui status pembayaran & booking di database.
 * Berfungsi baik di localhost (dengan Payment Simulator) maupun di server hosting.
 */
export async function syncMidtransBookingStatus(bookingCode: string): Promise<MidtransVerifyResult | null> {
  const booking = await prisma.booking.findUnique({
    where: { code: bookingCode },
    include: {
      payments: {
        where: { type: "DP" },
        take: 1,
      },
    },
  });

  if (!booking) return null;

  // Jika status booking sudah bukan PENDING_PAYMENT dan DP sudah PAID, langsung kembalikan statusnya
  const dpPayment = booking.payments[0];
  if (booking.status !== "PENDING_PAYMENT" && dpPayment?.status === "PAID") {
    return {
      found: true,
      paid: true,
      pending: false,
      failed: false,
      transactionStatus: "settlement",
      bookingStatus: booking.status,
    };
  }

  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) {
    throw new Error("MIDTRANS_SERVER_KEY belum dikonfigurasi.");
  }

  const apiBase =
    process.env.MIDTRANS_IS_PRODUCTION === "true"
      ? "https://api.midtrans.com"
      : "https://api.sandbox.midtrans.com";

  const res = await fetch(`${apiBase}/v2/${encodeURIComponent(booking.code)}/status`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Basic ${Buffer.from(`${key}:`).toString("base64")}`,
    },
    cache: "no-store",
  });

  const data = (await res.json()) as {
    status_code?: string;
    transaction_status?: string;
    fraud_status?: string;
    payment_type?: string;
  };

  // Status 404 dari Midtrans berarti transaksi belum sempat dibuat / dipilih metode pembayarannya
  if (res.status === 404 || data.status_code === "404") {
    return {
      found: false,
      paid: false,
      pending: false,
      failed: false,
      transactionStatus: "not_found",
      bookingStatus: booking.status,
    };
  }

  const txStatus = data.transaction_status ?? "unknown";
  const fraudStatus = data.fraud_status ?? "accept";

  const paid = (txStatus === "settlement" || txStatus === "capture") && fraudStatus !== "deny";
  const pending = txStatus === "pending";
  const failed = ["deny", "cancel", "expire", "failure"].includes(txStatus);

  let nextBookingStatus = booking.status;

  if (paid && booking.status === "PENDING_PAYMENT") {
    nextBookingStatus = "CONFIRMED";
    await prisma.$transaction([
      prisma.payment.updateMany({
        where: { bookingId: booking.id, type: "DP" },
        data: {
          status: "PAID",
          verifiedAt: new Date(),
        },
      }),
      prisma.booking.update({
        where: { id: booking.id },
        data: {
          status: "CONFIRMED",
        },
      }),
    ]);

    ["/admin", "/admin/pemesanan", "/profile", `/payment/${booking.code}`].forEach((path) => {
      revalidatePath(path);
    });
  } else if (pending && dpPayment?.status === "UNPAID") {
    await prisma.payment.updateMany({
      where: { bookingId: booking.id, type: "DP" },
      data: { status: "PENDING" },
    });
  } else if (failed && dpPayment?.status !== "PAID") {
    await prisma.payment.updateMany({
      where: { bookingId: booking.id, type: "DP" },
      data: { status: "UNPAID" },
    });
  }

  return {
    found: true,
    paid,
    pending,
    failed,
    transactionStatus: txStatus,
    paymentType: data.payment_type,
    bookingStatus: nextBookingStatus,
  };
}
