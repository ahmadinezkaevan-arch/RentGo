import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getLocale, pick } from "@/lib/i18n";
import { OrderActions } from "./order-actions";

type OrderDetailPageProps = {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ cancelled?: string; error?: string }>;
};

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: OrderDetailPageProps): Promise<Metadata> {
  const { code } = await params;
  return {
    title: `Detail Pesanan #${code} - RentGo`,
  };
}

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(dateVal: Date, locale: "id" | "en") {
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(dateVal);
}

export default async function OrderDetailPage({ params, searchParams }: OrderDetailPageProps) {
  const [{ code }, query, user, locale] = await Promise.all([
    params,
    searchParams,
    getCurrentUser(),
    getLocale(),
  ]);

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/pesanan/${code}`)}`);
  }

  const booking = await prisma.booking.findFirst({
    where: {
      code,
      userId: user.id,
    },
    include: {
      vehicle: {
        include: {
          category: { select: { name: true } },
        },
      },
      payments: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!booking) {
    notFound();
  }

  const t = (idText: string, enText: string) => pick(locale, { id: idText, en: enText });

  const dpPayment = booking.payments.find((p) => p.type === "DP");
  const isDpPaid = dpPayment?.status === "PAID" || ["AWAITING_VERIFICATION", "CONFIRMED", "ACTIVE", "COMPLETED"].includes(booking.status);
  const dpPaidAmount = isDpPaid ? booking.dpAmount : 0;
  const subtotal = booking.dailyRate * booking.days;
  const discountAmount = Math.max(0, subtotal - booking.totalAmount);

  // Sisa pembayaran: jika sudah COMPLETED atau REMAINDER PAID = 0, jika DP sudah bayar = remainder, jika belum DP = totalAmount (atau remainder)
  const remainderPaymentPaid = booking.payments.some((p) => p.type === "REMAINDER" && p.status === "PAID");
  const remainingDue =
    booking.status === "COMPLETED" || remainderPaymentPaid
      ? 0
      : isDpPaid
      ? booking.remainder
      : booking.totalAmount;

  const isCancelled = booking.status === "CANCELLED" || booking.status === "REJECTED";
  const isActiveBooking = ["PENDING_PAYMENT", "AWAITING_VERIFICATION", "CONFIRMED", "ACTIVE"].includes(
    booking.status
  );

  // Stepper logic (1..5):
  // 1: Booking Dibuat, 2: DP Dibayar, 3: Menunggu Pelunasan, 4: Lunas, 5: Sedang Disewa
  const currentStep = (() => {
    switch (booking.status) {
      case "PENDING_PAYMENT":
        return 2; // Step 1 done, Step 2 current
      case "AWAITING_VERIFICATION":
      case "CONFIRMED":
        return 3; // Step 1 & 2 done, Step 3 current (Menunggu Pelunasan)
      case "ACTIVE":
        return 5; // Step 1-4 done, Step 5 current (Sedang Disewa)
      case "COMPLETED":
        return 6; // All 5 steps done
      default:
        return 1;
    }
  })();

  const steps = [
    { num: 1, label: t("Booking Dibuat", "Booking Created") },
    { num: 2, label: t("DP Dibayar", "Deposit Paid") },
    { num: 3, label: t("Menunggu Pelunasan", "Awaiting Balance") },
    { num: 4, label: t("Lunas", "Paid in Full") },
    { num: 5, label: t("Sedang Disewa", "On Rent") },
  ];

  const statusBadge = (() => {
    switch (booking.status) {
      case "PENDING_PAYMENT":
        return { label: t("Menunggu Pembayaran DP", "Awaiting Deposit"), cls: "bg-[#FFF3D6] text-[#9A6700]" };
      case "AWAITING_VERIFICATION":
      case "CONFIRMED":
        return { label: t("Menunggu Pelunasan", "Awaiting Balance"), cls: "bg-[#EEF5FF] text-[#0E3FA8]" };
      case "ACTIVE":
        return { label: t("Sedang Disewa", "Active Rental"), cls: "bg-[#F3E8FF] text-[#7E22CE]" };
      case "COMPLETED":
        return { label: t("Selesai", "Completed"), cls: "bg-[#DDF8E7] text-[#147C4C]" };
      case "CANCELLED":
        return { label: t("Dibatalkan", "Cancelled"), cls: "bg-[#FDE5E7] text-[#B42318]" };
      case "REJECTED":
        return { label: t("Ditolak", "Rejected"), cls: "bg-[#FEE4E2] text-[#D92D20]" };
      default:
        return { label: booking.status, cls: "bg-[#F2F5F9] text-[#526177]" };
    }
  })();

  return (
    <main className="min-h-screen bg-[#F5F7FC]">
      <SiteHeader activePage="kendaraan" />

      <section className="mx-auto max-w-[1232px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {/* Back Breadcrumb */}
        <Link
          href="/profile#bookings"
          className="inline-flex items-center text-sm font-semibold text-[#526176] transition-colors hover:text-[#0E3FA8]"
        >
          {t("Kembali ke Riwayat Booking", "Back to Booking History")}
        </Link>

        {/* Feedback Alert */}
        {query.cancelled ? (
          <div
            role="status"
            className="mt-4 rounded-xl border border-[#F6C5CB] bg-[#FDE5E7] px-4 py-3 text-sm font-medium text-[#B42318]"
          >
            {t("Pesanan Anda berhasil dibatalkan.", "Your booking has been cancelled.")}
          </div>
        ) : query.error ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[#F6C5CB] bg-[#FDE5E7] px-4 py-3 text-sm font-medium text-[#B42318]"
          >
            {t("Tidak dapat memproses pembatalan pesanan.", "Unable to process booking cancellation.")}
          </div>
        ) : null}

        {/* Page Title & Status Badges */}
        <header className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[#132033]">
              {t("Detail Pesanan", "Order Details")}
            </h1>
            <p className="mt-1 text-sm font-medium text-[#667085]">
              {t("ID Pesanan", "Order ID")}: <span className="font-semibold text-[#344054]">#{booking.code}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${statusBadge.cls}`}>
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="9" />
                <path strokeLinecap="round" d="M12 7v5l3 2" />
              </svg>
              {statusBadge.label}
            </span>
            {isActiveBooking && (
              <span className="inline-flex rounded-full bg-[#DCEBFF] px-3.5 py-1.5 text-xs font-semibold text-[#0E3FA8]">
                {t("Booking Aktif", "Active Booking")}
              </span>
            )}
          </div>
        </header>

        {/* Main 2-Column Content */}
        <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_23rem]">
          {/* Left Column */}
          <div className="space-y-6">
            {/* Stepper Card: Status Pemesanan */}
            <section className="rounded-2xl border border-[#D5DDEA] bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-[#132033]">
                {t("Status Pemesanan", "Booking Status")}
              </h2>

              {isCancelled ? (
                <div className="mt-4 rounded-xl border border-[#F6C5CB] bg-[#FEF2F2] p-4">
                  <p className="text-sm font-bold text-[#B42318]">
                    {booking.status === "REJECTED"
                      ? t("Pesanan Ditolak oleh Admin", "Booking Rejected by Admin")
                      : t("Pesanan Dibatalkan", "Booking Cancelled")}
                  </p>
                  {booking.cancelReason && (
                    <p className="mt-1 text-xs text-[#7F1D1D]">
                      {t("Alasan", "Reason")}: {booking.cancelReason}
                    </p>
                  )}
                  {booking.cancelledAt && (
                    <p className="mt-1 text-[11px] text-[#991B1B]">
                      {t("Pada", "On")}: {formatDate(booking.cancelledAt, locale)}
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-6 overflow-x-auto pb-1">
                  <div className="relative flex min-w-[460px] items-start justify-between">
                    {/* Background progress bar */}
                    <div className="absolute left-8 right-8 top-4 h-0.5 bg-[#E2E8F0]" aria-hidden="true" />
                    {/* Active progress bar */}
                    <div
                      className="absolute left-8 top-4 h-0.5 bg-[#0E3FA8] transition-all"
                      style={{
                        width: `${Math.min(100, Math.max(0, ((currentStep - 1) / (steps.length - 1)) * 100))}%`,
                        maxWidth: "calc(100% - 4rem)",
                      }}
                      aria-hidden="true"
                    />

                    {steps.map((step) => {
                      const isDone = step.num < currentStep;
                      const isCurrent = step.num === currentStep;
                      return (
                        <div key={step.num} className="relative z-10 flex w-24 flex-col items-center text-center">
                          <div
                            className={`grid h-8 w-8 place-items-center rounded-full text-xs font-bold transition-colors ${
                              isDone
                                ? "bg-[#0E3FA8] text-white"
                                : isCurrent
                                ? "border-2 border-[#0E3FA8] bg-white text-[#0E3FA8] shadow-xs"
                                : "bg-[#E8EEF6] text-[#667085]"
                            }`}
                          >
                            {isDone ? "✓" : step.num}
                          </div>
                          <p
                            className={`mt-2.5 text-xs leading-4 ${
                              isCurrent
                                ? "font-bold text-[#0E3FA8]"
                                : isDone
                                ? "font-semibold text-[#132033]"
                                : "font-medium text-[#8A94A6]"
                            }`}
                          >
                            {step.label}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* Bottom 2 Cards: Armada & Detail Sewa */}
            <div className="grid gap-6 md:grid-cols-2">
              {/* Vehicle Card */}
              <article className="overflow-hidden rounded-2xl border border-[#D5DDEA] bg-white shadow-xs">
                <div className="relative h-48 bg-[#E7EEF8]">
                  <Image
                    src={booking.vehicle.imageUrl ?? "/rentgo-hero.png"}
                    alt={booking.vehicle.name}
                    fill
                    sizes="(min-width: 768px) 22rem, 100vw"
                    className="object-cover"
                  />
                  <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-[#147C4C] shadow-xs">
                    {booking.vehicle.status === "AVAILABLE"
                      ? t("Tersedia", "Available")
                      : booking.vehicle.status === "RENTED"
                      ? t("Sedang Disewa", "Rented")
                      : booking.vehicle.status}
                  </span>
                </div>

                <div className="p-5">
                  <h2 className="text-xl font-bold text-[#132033]">{booking.vehicle.name}</h2>
                  <p className="mt-1 text-xs font-medium text-[#667085]">
                    {booking.vehicle.category.name} • {booking.vehicle.year}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#EDF0F3] pt-4 text-xs text-[#526176]">
                    <div className="flex items-center gap-2">
                      <svg className="h-4 w-4 text-[#8A94A6]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <circle cx="12" cy="12" r="3" />
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
                      </svg>
                      <span>{booking.vehicle.transmission}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg className="h-4 w-4 text-[#8A94A6]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                      </svg>
                      <span>{booking.vehicle.seats} {t("Kursi", "Seats")}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg className="h-4 w-4 text-[#8A94A6]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                        <path d="M5 19V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v14M4 19h13" />
                      </svg>
                      <span>{booking.vehicle.fuel}</span>
                    </div>
                  </div>
                </div>
              </article>

              {/* Rental Details Card */}
              <article className="rounded-2xl border border-[#D5DDEA] bg-white p-6 shadow-xs">
                <h2 className="text-lg font-bold text-[#132033]">{t("Detail Sewa", "Rental Details")}</h2>

                <div className="mt-5 space-y-5">
                  <div className="flex items-start gap-3.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#EEF5FF] text-[#0E3FA8]">
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="4" width="18" height="18" rx="2" />
                        <path d="M16 2v4M8 2v4M3 10h18" />
                      </svg>
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                        {t("Tanggal Sewa", "Rental Dates")}
                      </p>
                      <p className="mt-1 text-sm font-bold text-[#132033]">
                        {formatDate(booking.startDate, locale)} – {formatDate(booking.endDate, locale)}
                      </p>
                      <p className="mt-0.5 text-xs text-[#667085]">
                        {t("Durasi", "Duration")}: {booking.days} {t("Hari", "Days")}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-[#EDF0F3] pt-5 flex items-start gap-3.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#EEF5FF] text-[#0E3FA8]">
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 21s7-4.4 7-11a7 7 0 1 0-14 0c0 6.6 7 11 7 11Z" />
                        <circle cx="12" cy="10" r="2.5" />
                      </svg>
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                        {t("Lokasi Pengambilan & Pengembalian", "Pickup & Return Location")}
                      </p>
                      <p className="mt-1 text-sm font-bold text-[#132033]">RentGo Cabang Bandung</p>
                      <p className="mt-0.5 text-xs leading-5 text-[#667085]">
                        Jl. Asia Afrika No. 12, Bandung
                      </p>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>

          {/* Right Sticky Sidebar: Ringkasan Pembayaran */}
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <section className="rounded-2xl border border-[#D5DDEA] bg-white p-6 shadow-xs">
              {/* Alert Status Box */}
              {booking.status === "CONFIRMED" || booking.status === "AWAITING_VERIFICATION" ? (
                <div className="mb-5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-xs">
                  <p className="flex items-center gap-1.5 font-bold text-[#B45309]">
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
                    </svg>
                    {t("Pelunasan Dilakukan Offline", "Offline Remaining Payment")}
                  </p>
                  <p className="mt-1 text-[11px] leading-5 text-[#92400E]">
                    {t(
                      "Pembayaran pelunasan dilakukan secara offline di lokasi bersamaan dengan pengambilan unit pada",
                      "Remaining balance is paid offline at the rental location upon vehicle pickup on"
                    )}{" "}
                    <span className="font-semibold">{formatDate(booking.startDate, locale)}</span>.
                  </p>
                </div>
              ) : booking.status === "PENDING_PAYMENT" ? (
                <div className="mb-5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-xs">
                  <p className="font-bold text-[#92400E]">
                    {t("Menunggu Pembayaran DP (50%)", "Awaiting 50% Deposit")}
                  </p>
                  <p className="mt-1 text-[11px] text-[#B45309]">
                    {t("Selesaikan pembayaran DP untuk mengonfirmasi booking.", "Complete deposit payment to confirm this booking.")}
                  </p>
                  <Link
                    href={`/payment/${encodeURIComponent(booking.code)}`}
                    className="mt-2 inline-block font-semibold text-[#0E3FA8] underline"
                  >
                    {t("Lanjutkan ke Pembayaran DP", "Continue to Deposit Payment")}
                  </Link>
                </div>
              ) : booking.status === "COMPLETED" ? (
                <div className="mb-5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3.5 text-xs">
                  <p className="font-bold text-[#147C4C]">{t("Pesanan Selesai", "Order Completed")}</p>
                  <p className="mt-1 text-[11px] text-[#15803D]">
                    {t("Terima kasih telah menyewa armada RentGo.", "Thank you for renting with RentGo.")}
                  </p>
                </div>
              ) : booking.status === "ACTIVE" ? (
                <div className="mb-5 rounded-xl border border-[#DCE6F5] bg-[#EEF5FF] p-3.5 text-xs">
                  <p className="font-bold text-[#0E3FA8]">{t("Unit Sedang Disewa", "Vehicle On Rent")}</p>
                  <p className="mt-1 text-[11px] text-[#344054]">
                    {t("Jadwal pengembalian:", "Return schedule:")} {formatDate(booking.endDate, locale)}
                  </p>
                </div>
              ) : (
                <div className="mb-5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs">
                  <p className="font-bold text-[#B91C1C]">
                    {booking.status === "REJECTED"
                      ? t("Pesanan Ditolak", "Booking Rejected")
                      : t("Pesanan Dibatalkan", "Booking Cancelled")}
                  </p>
                </div>
              )}

              <h2 className="text-lg font-bold text-[#132033]">
                {t("Ringkasan Pembayaran", "Payment Summary")}
              </h2>

              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between gap-4 text-[#526176]">
                  <span>
                    {t("Harga Sewa", "Rental Price")} ({booking.days} {t("Hari", "Days")})
                  </span>
                  <span className="font-semibold text-[#132033]">{formatRupiah(subtotal)}</span>
                </div>

                {discountAmount > 0 && (
                  <div className="flex justify-between gap-4 text-[#087E9F]">
                    <span>
                      {t("Diskon Durasi", "Duration Discount")} ({booking.discountPct}%)
                    </span>
                    <span className="font-semibold">-{formatRupiah(discountAmount)}</span>
                  </div>
                )}

                <div className="flex justify-between gap-4 border-t border-[#EDF0F3] pt-3 text-sm font-bold text-[#132033]">
                  <span>{t("Total Biaya", "Total Cost")}</span>
                  <span>{formatRupiah(booking.totalAmount)}</span>
                </div>

                <div className="flex justify-between gap-4 text-[#526176]">
                  <span>
                    {isDpPaid
                      ? t("DP Dibayar (50%)", "Deposit Paid (50%)")
                      : t("Tagihan DP (50%)", "Deposit Due (50%)")}
                  </span>
                  <span className="font-medium text-[#132033]">
                    {isDpPaid ? `- ${formatRupiah(dpPaidAmount)}` : formatRupiah(booking.dpAmount)}
                  </span>
                </div>
              </div>

              {/* Remaining Balance Highlight Box */}
              <div className="mt-4 rounded-xl bg-[#F4F7FC] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#667085]">
                  {t("Sisa Pembayaran", "Remaining Balance")}
                </p>
                <p className="mt-1 text-2xl font-bold text-[#0E3FA8]">{formatRupiah(remainingDue)}</p>
              </div>

              {/* Tombol Batalkan Pesanan */}
              <OrderActions
                bookingCode={booking.code}
                bookingStatus={booking.status}
                vehicleName={booking.vehicle.name}
                startDate={booking.startDate.toISOString()}
                endDate={booking.endDate.toISOString()}
                dpPaidAmount={dpPaidAmount}
                locale={locale}
              />
            </section>
          </aside>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
