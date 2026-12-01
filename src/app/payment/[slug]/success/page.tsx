import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getLocale, pick } from "@/lib/i18n";
import { syncMidtransBookingStatus } from "@/lib/midtrans";

type PaymentSuccessPageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pembayaran Berhasil - RentGo",
  description: "Konfirmasi pembayaran DP dan detail booking kendaraan RentGo.",
};

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: Date, locale: "id" | "en") {
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(value);
}

export default async function PaymentSuccessPage({ params }: PaymentSuccessPageProps) {
  const { slug: bookingCode } = await params;
  const [user, locale] = await Promise.all([getCurrentUser(), getLocale()]);

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/payment/${bookingCode}/success`)}`);
  }

  let booking = await prisma.booking.findFirst({
    where: { code: bookingCode, userId: user.id },
    include: {
      vehicle: {
        include: {
          category: { select: { name: true } },
        },
      },
      user: { select: { name: true, email: true } },
      payments: { where: { type: "DP" }, take: 1 },
    },
  });

  if (!booking) {
    notFound();
  }

  // Jika user tiba di halaman sukses melalui redirect Midtrans sebelum webhook sempat masuk,
  // sinkronkan status langsung dari Midtrans API
  if (booking.status === "PENDING_PAYMENT") {
    try {
      const sync = await syncMidtransBookingStatus(booking.code);
      if (sync?.paid) {
        const updated = await prisma.booking.findFirst({
          where: { code: bookingCode, userId: user.id },
          include: {
            vehicle: { include: { category: { select: { name: true } } } },
            user: { select: { name: true, email: true } },
            payments: { where: { type: "DP" }, take: 1 },
          },
        });
        if (updated) booking = updated;
      } else {
        redirect(`/payment/${encodeURIComponent(booking.code)}`);
      }
    } catch {
      redirect(`/payment/${encodeURIComponent(booking.code)}`);
    }
  }

  const t = (id: string, en: string) => pick(locale, { id, en });
  const dpPayment = booking.payments[0];

  const statusInfo = (() => {
    switch (booking.status) {
      case "CONFIRMED":
        return {
          label: t("Dikonfirmasi (DP Terverifikasi)", "Confirmed (Deposit Verified)"),
          badge: "bg-[#DDF8E7] text-[#147C4C]",
        };
      case "ACTIVE":
        return {
          label: t("Sedang disewa", "Active rental"),
          badge: "bg-[#EEF5FF] text-[#0E3FA8]",
        };
      case "COMPLETED":
        return {
          label: t("Selesai", "Completed"),
          badge: "bg-[#DDF8E7] text-[#147C4C]",
        };
      default:
        return {
          label: booking.status,
          badge: "bg-[#F2F5F9] text-[#526177]",
        };
    }
  })();

  return (
    <main className="min-h-screen bg-[#F5F7FC]">
      <SiteHeader activePage="kendaraan" />

      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="overflow-hidden rounded-xl border border-[#D5DDEA] bg-white shadow-sm">
          {/* Header Banner */}
          <div className="bg-[#EAF8F0] px-5 py-10 text-center sm:px-8">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#147C4C] text-white">
              <svg className="h-9 w-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
            </span>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-[#101B2D] sm:text-4xl">
              {t("Pembayaran DP Berhasil", "Deposit Payment Successful")}
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-base leading-7 text-[#526176]">
              {t("Booking atas nama", "Booking under")} <span className="font-semibold text-[#132033]">{booking.user.name}</span>{" "}
              {t(
                "telah terverifikasi pembayarannya secara otomatis dan berstatus Dikonfirmasi.",
                "has been automatically verified and your booking is now Confirmed."
              )}
            </p>
          </div>

          <div className="p-5 sm:p-8">
            {/* Highlight Cards */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-[#DDE5F0] bg-[#F8FAFE] p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-[#667085]">
                  <svg className="h-5 w-5 text-[#0E3FA8]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
                    <path d="M9 8h6M9 12h6M9 16h4" />
                  </svg>
                  {t("Nomor booking", "Booking number")}
                </p>
                <p className="mt-2 text-xl font-semibold text-[#132033]">{booking.code}</p>
                <span className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusInfo.badge}`}>
                  {statusInfo.label}
                </span>
              </div>

              <div className="rounded-lg border border-[#DDE5F0] bg-[#F8FAFE] p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-[#667085]">
                  <svg className="h-5 w-5 text-[#0E3FA8]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11" />
                    <path d="M16 13h5" />
                  </svg>
                  {t("DP dibayar (Lunas)", "Deposit paid")}
                </p>
                <p className="mt-2 text-xl font-semibold text-[#0E3FA8]">
                  {formatRupiah(dpPayment?.amount ?? booking.dpAmount)}
                </p>
                <p className="mt-2 text-xs font-medium text-[#147C4C]">
                  ✓ {t("Terverifikasi via Midtrans", "Verified via Midtrans")}
                </p>
              </div>
            </div>

            {/* Rental Summary */}
            <div className="mt-6 border-t border-[#DDE5F0] pt-6">
              <h2 className="text-xl font-semibold text-[#132033]">
                {t("Ringkasan Penyewaan", "Rental Summary")}
              </h2>
              <dl className="mt-4 divide-y divide-[#E5EAF2] rounded-lg border border-[#DDE5F0] px-4 text-sm">
                <div className="flex items-center justify-between gap-4 py-4">
                  <dt className="text-[#667085]">{t("Kendaraan", "Vehicle")}</dt>
                  <dd className="text-right font-semibold text-[#132033]">
                    {booking.vehicle.name} ({booking.vehicle.category.name})
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-4">
                  <dt className="flex items-center gap-2 text-[#667085]">
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M7 3v4M17 3v4" />
                      <rect x="4" y="5" width="16" height="16" rx="2" />
                      <path d="M4 10h16" />
                    </svg>
                    {t("Jadwal Sewa", "Schedule")}
                  </dt>
                  <dd className="text-right font-semibold text-[#132033]">
                    {formatDate(booking.startDate, locale)} – {formatDate(booking.endDate, locale)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-4">
                  <dt className="text-[#667085]">{t("Durasi", "Duration")}</dt>
                  <dd className="text-right font-semibold text-[#132033]">
                    {booking.days} {t("hari", "days")}
                  </dd>
                </div>
                {booking.discountPct > 0 && (
                  <div className="flex items-center justify-between gap-4 py-4">
                    <dt className="text-[#667085]">{t("Diskon Durasi", "Duration Discount")}</dt>
                    <dd className="text-right font-semibold text-[#147C4C]">-{booking.discountPct}%</dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-4 py-4">
                  <dt className="text-[#667085]">{t("Total Harga Sewa", "Total Rental Fee")}</dt>
                  <dd className="text-right font-semibold text-[#132033]">{formatRupiah(booking.totalAmount)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-4">
                  <dt className="text-[#667085]">
                    {t("Sisa Pelunasan (Dibayar offline saat ambil unit)", "Remaining Balance (Paid offline at pickup)")}
                  </dt>
                  <dd className="text-right font-bold text-[#0E3FA8]">{formatRupiah(booking.remainder)}</dd>
                </div>
              </dl>
            </div>

            {/* Next Step Info */}
            <div className="mt-6 rounded-lg border border-[#D5E1F7] bg-[#EEF5FF] p-4 text-xs leading-5 text-[#34445B]">
              <p className="font-semibold text-[#0E3FA8]">
                {t("Langkah Selanjutnya:", "Next Steps:")}
              </p>
              <p className="mt-1">
                {t(
                  "Pesanan Anda sudah terkonfirmasi. Pastikan Anda sudah mengunggah foto KTP di halaman Profil dan siapkan sisa pelunasan saat serah terima unit di lokasi.",
                  "Your booking is confirmed. Please ensure you have uploaded your ID card photo on your Profile page and prepare the remaining balance at vehicle pickup."
                )}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/profile#bookings"
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#0E3FA8] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B348D]"
              >
                {t("Lihat Pesanan Saya", "View My Bookings")}
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m9 18 6-6-6-6" />
                </svg>
              </Link>
              <Link
                href="/kendaraan"
                className="flex flex-1 items-center justify-center rounded-lg border border-[#C8D0DD] px-5 py-3.5 text-sm font-semibold text-[#344054] transition-colors hover:border-[#0E3FA8] hover:text-[#0E3FA8]"
              >
                {t("Kembali ke Daftar Kendaraan", "Back to Vehicles")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
