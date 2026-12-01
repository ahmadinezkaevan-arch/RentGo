"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function cancelCustomerBooking(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const bookingCode = String(formData.get("bookingCode") ?? "").trim();
  const reason = String(formData.get("cancelReason") ?? "").trim();

  if (!bookingCode || !reason) {
    redirect(`/pesanan/${encodeURIComponent(bookingCode)}?error=invalid-cancel`);
  }

  const booking = await prisma.booking.findFirst({
    where: {
      code: bookingCode,
      userId: user.id,
    },
    select: {
      id: true,
      code: true,
      status: true,
      vehicleId: true,
    },
  });

  if (!booking) {
    redirect("/profile#bookings");
  }

  // Hanya pesanan yang belum diambil/berjalan yang dapat dibatalkan langsung oleh pelanggan
  if (!["PENDING_PAYMENT", "AWAITING_VERIFICATION", "CONFIRMED"].includes(booking.status)) {
    redirect(`/pesanan/${encodeURIComponent(booking.code)}?error=cannot-cancel`);
  }

  await prisma.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id: booking.id },
      data: {
        status: "CANCELLED",
        cancelledAt: new Date(),
        cancelReason: reason,
      },
    });

    const otherActive = await tx.booking.findFirst({
      where: {
        vehicleId: booking.vehicleId,
        id: { not: booking.id },
        status: { in: ["ACTIVE"] },
      },
      select: { id: true },
    });

    if (!otherActive) {
      await tx.vehicle.update({
        where: { id: booking.vehicleId },
        data: { status: "AVAILABLE" },
      });
    }
  });

  ["/profile", `/pesanan/${booking.code}`, "/admin", "/admin/pemesanan", "/admin/kendaraan"].forEach(
    (path) => revalidatePath(path)
  );

  redirect(`/pesanan/${encodeURIComponent(booking.code)}?cancelled=1`);
}
