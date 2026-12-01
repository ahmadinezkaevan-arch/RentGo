"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { calculateDiscountPct } from "@/lib/discounts";

export type CheckoutVehicle = {
  id: string;
  name: string;
  slug: string;
  dailyRate: number;
  status: string;
  imageUrl: string | null;
  transmission: string;
  category: {
    name: string;
  };
};

export type CheckoutUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
};

type CheckoutFormProps = {
  vehicle: CheckoutVehicle;
  user: CheckoutUser;
  locale: "id" | "en";
  error?: string;
  action: (formData: FormData) => void;
};

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function getTodayString(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function CheckoutForm({ vehicle, user, locale, error, action }: CheckoutFormProps) {
  const t = (idText: string, enText: string) => (locale === "en" ? enText : idText);

  const defaultStart = useMemo(() => getTodayString(1), []);
  const defaultEnd = useMemo(() => getTodayString(4), []);

  const [startDate, setStartDate] = useState(defaultStart);
  const [endDate, setEndDate] = useState(defaultEnd);
  const [fullName, setFullName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [voucherCode, setVoucherCode] = useState("");
  const [voucherMsg, setVoucherMsg] = useState("");

  const available = vehicle.status === "AVAILABLE";

  // Hitung durasi hari
  const { isValidRange, rentalDays, dateError } = useMemo(() => {
    if (!startDate || !endDate) {
      return { isValidRange: false, rentalDays: 0, dateError: t("Pilih tanggal sewa.", "Choose rental dates.") };
    }
    const start = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T00:00:00`);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return { isValidRange: false, rentalDays: 0, dateError: t("Format tanggal tidak valid.", "Invalid date format.") };
    }

    if (end <= start) {
      return {
        isValidRange: false,
        rentalDays: 0,
        dateError: t("Tanggal selesai harus lebih besar dari tanggal mulai.", "End date must be after start date."),
      };
    }

    const diffDays = Math.round((end.getTime() - start.getTime()) / 86_400_000);
    if (diffDays < 1) {
      return { isValidRange: false, rentalDays: 0, dateError: t("Minimal sewa 1 hari.", "Minimum rental is 1 day.") };
    }
    if (diffDays > 30) {
      return { isValidRange: false, rentalDays: diffDays, dateError: t("Maksimal sewa online 30 hari.", "Maximum rental is 30 days.") };
    }

    return { isValidRange: true, rentalDays: diffDays, dateError: null };
  }, [startDate, endDate, locale]);

  // Kalkulasi diskon & biaya
  const { discountPct, subtotal, discountAmount, totalAmount, dpAmount, remainder } = useMemo(() => {
    const days = isValidRange ? rentalDays : 0;
    const pct = calculateDiscountPct(days);
    const sub = vehicle.dailyRate * (days || 1);
    const disc = Math.round((sub * pct) / 100);
    const tot = sub - disc;
    const dp = Math.ceil(tot / 2);
    const rem = tot - dp;

    return {
      discountPct: pct,
      subtotal: sub,
      discountAmount: disc,
      totalAmount: tot,
      dpAmount: dp,
      remainder: rem,
    };
  }, [isValidRange, rentalDays, vehicle.dailyRate]);

  // Pesan promo berjenjang
  const promoTip = useMemo(() => {
    if (!isValidRange) return null;
    if (rentalDays < 4) {
      return {
        type: "info",
        text: t("Sewa 4–7 hari untuk mendapatkan Diskon 5%!", "Rent 4–7 days to get a 5% discount!"),
      };
    }
    if (rentalDays <= 7) {
      return {
        type: "success",
        text: t(`Diskon durasi sewa 5% aktif! Tambah jadi 8 hari untuk diskon 10%.`, `5% duration discount applied! Increase to 8 days for 10% off.`),
      };
    }
    if (rentalDays <= 10) {
      return {
        type: "success",
        text: t(`Diskon durasi sewa 10% aktif! Tambah jadi 11 hari untuk diskon 15%.`, `10% duration discount applied! Increase to 11 days for 15% off.`),
      };
    }
    if (rentalDays <= 14) {
      return {
        type: "success",
        text: t(`Diskon durasi sewa 15% aktif! Tambah jadi >14 hari untuk diskon maksimal 20%.`, `15% duration discount applied! Increase to >14 days for max 20% off.`),
      };
    }
    return {
      type: "success",
      text: t("Selamat! Anda mendapatkan diskon durasi sewa maksimal 20%!", "Congrats! You got the maximum 20% duration discount!"),
    };
  }, [isValidRange, rentalDays, locale]);

  function handleApplyVoucher() {
    if (!voucherCode.trim()) {
      setVoucherMsg("");
      return;
    }
    setVoucherMsg(t("Voucher belum tersedia untuk armada ini.", "Voucher is not valid for this vehicle."));
  }

  return (
    <form action={action} className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_25rem]">
      <input type="hidden" name="vehicleSlug" value={vehicle.slug} />

      {error ? (
        <p
          role="alert"
          className="lg:col-span-2 rounded-lg border border-[#F6C5CB] bg-[#FDE5E7] px-4 py-3 text-sm font-medium text-[#B42318]"
        >
          {error === "date-unavailable"
            ? t("Kendaraan sudah dipesan pada rentang tanggal tersebut. Pilih jadwal lain.", "This vehicle is already booked for that date range. Choose another schedule.")
            : error === "phone-in-use"
            ? t("Nomor HP ini sudah digunakan oleh akun lain.", "This phone number is already used by another account.")
            : error === "vehicle-unavailable"
            ? t("Kendaraan saat ini tidak tersedia untuk dipesan.", "This vehicle is currently unavailable for booking.")
            : t("Lengkapi data pemesanan dengan benar.", "Complete the booking details correctly.")}
        </p>
      ) : null}

      {/* Bagian Kiri: Formulir Data Pemesan & Jadwal */}
      <section className="overflow-hidden rounded-xl border border-[#D5DDEA] bg-white p-5 shadow-sm sm:p-6">
        {/* Informasi Lokasi & Jadwal Sewa */}
        <section>
          <h2 className="text-xl font-semibold text-[#132033]">
            {t("Informasi Pemesanan", "Booking Information")}
          </h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-[#D5DDEA] bg-[#F8FAFE] p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#667085]">
                <svg className="h-5 w-5 text-[#0E3FA8]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s7-4.4 7-11a7 7 0 1 0-14 0c0 6.6 7 11 7 11Z" />
                  <circle cx="12" cy="10" r="2.5" />
                </svg>
                {t("Lokasi Pengambilan", "Pickup Location")}
              </p>
              <p className="mt-2 text-base font-semibold text-[#132033]">RentGo Cabang Bandung</p>
              <p className="mt-1 text-sm text-[#667085]">Jl. Asia Afrika No. 12, Bandung</p>
            </div>

            <div className="rounded-lg border border-[#D5DDEA] bg-[#F8FAFE] p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#667085]">
                <svg className="h-5 w-5 text-[#0E3FA8]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                {t("Jadwal Sewa", "Rental Schedule")}
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold text-[#667085]">{t("Tanggal mulai", "Start date")}</span>
                  <input
                    type="date"
                    name="startDate"
                    value={startDate}
                    min={getTodayString(0)}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                    className="mt-1.5 h-11 w-full rounded-lg border border-[#C8D0DD] bg-white px-3 text-sm font-medium text-[#132033] outline-none focus:border-[#0E3FA8]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-[#667085]">{t("Tanggal selesai", "End date")}</span>
                  <input
                    type="date"
                    name="endDate"
                    value={endDate}
                    min={startDate || getTodayString(1)}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                    className="mt-1.5 h-11 w-full rounded-lg border border-[#C8D0DD] bg-white px-3 text-sm font-medium text-[#132033] outline-none focus:border-[#0E3FA8]"
                  />
                </label>
              </div>

              {dateError ? (
                <p className="mt-2 text-xs font-medium text-[#B42318]">{dateError}</p>
              ) : (
                <p className="mt-2 text-xs font-semibold text-[#0E3FA8]">
                  ✓ {rentalDays} {t("hari penyewaan", "rental days")}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Tabel Ketentuan Diskon */}
        <section className="mt-6 rounded-lg border border-[#E1EAF7] bg-[#F7FAFF] p-4 text-xs">
          <p className="font-semibold text-[#17263B]">
            {t("Ketentuan Diskon Durasi Sewa:", "Rental Duration Discount Terms:")}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5 text-center">
            <div className={`rounded-md border p-2 ${rentalDays >= 1 && rentalDays <= 3 ? "border-[#0E3FA8] bg-white font-bold text-[#0E3FA8] shadow-xs" : "border-[#E1EAF7] bg-white/70 text-[#667085]"}`}>
              <p className="font-semibold">1–3 hari</p>
              <p className="text-[11px] text-[#8A94A6]">Tanpa Diskon</p>
            </div>
            <div className={`rounded-md border p-2 ${rentalDays >= 4 && rentalDays <= 7 ? "border-[#0E3FA8] bg-white font-bold text-[#0E3FA8] shadow-xs" : "border-[#E1EAF7] bg-white/70 text-[#667085]"}`}>
              <p className="font-semibold">4–7 hari</p>
              <p className="text-[11px] text-[#137333]">Diskon 5%</p>
            </div>
            <div className={`rounded-md border p-2 ${rentalDays >= 8 && rentalDays <= 10 ? "border-[#0E3FA8] bg-white font-bold text-[#0E3FA8] shadow-xs" : "border-[#E1EAF7] bg-white/70 text-[#667085]"}`}>
              <p className="font-semibold">8–10 hari</p>
              <p className="text-[11px] text-[#137333]">Diskon 10%</p>
            </div>
            <div className={`rounded-md border p-2 ${rentalDays >= 11 && rentalDays <= 14 ? "border-[#0E3FA8] bg-white font-bold text-[#0E3FA8] shadow-xs" : "border-[#E1EAF7] bg-white/70 text-[#667085]"}`}>
              <p className="font-semibold">11–14 hari</p>
              <p className="text-[11px] text-[#137333]">Diskon 15%</p>
            </div>
            <div className={`col-span-2 sm:col-span-1 rounded-md border p-2 ${rentalDays > 14 ? "border-[#0E3FA8] bg-white font-bold text-[#0E3FA8] shadow-xs" : "border-[#E1EAF7] bg-white/70 text-[#667085]"}`}>
              <p className="font-semibold">&gt; 14 hari</p>
              <p className="text-[11px] text-[#137333]">Diskon 20%</p>
            </div>
          </div>
        </section>

        {/* Data Pemesan */}
        <section className="mt-8 border-t border-[#DDE5F0] pt-8">
          <h2 className="text-xl font-semibold text-[#132033]">
            {t("Data Pemesan", "Customer Details")}
          </h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="text-sm font-semibold text-[#344054]">{t("Nama Lengkap", "Full Name")}</span>
              <input
                className="mt-2 h-12 w-full rounded-lg border border-[#C8D0DD] bg-white px-4 text-base outline-none focus:border-[#0E3FA8]"
                name="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-[#344054]">{t("Nomor HP", "Phone Number")}</span>
              <input
                className="mt-2 h-12 w-full rounded-lg border border-[#C8D0DD] bg-white px-4 text-base outline-none focus:border-[#0E3FA8]"
                name="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </label>
            <label className="block md:col-span-2">
              <span className="text-sm font-semibold text-[#344054]">Email</span>
              <input
                className="mt-2 h-12 w-full rounded-lg border border-[#C8D0DD] bg-white px-4 text-base outline-none focus:border-[#0E3FA8]"
                type="email"
                name="email"
                defaultValue={user.email}
                readOnly
              />
            </label>
          </div>
          <div className="mt-5 flex items-start gap-3 rounded-lg bg-[#EEF5FF] p-4 text-sm font-medium text-[#4B5565]">
            <svg className="mt-0.5 h-5 w-5 shrink-0 text-[#0E3FA8]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M7 3h7l4 4v14H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M14 3v5h5" />
            </svg>
            <p>
              {t(
                "Dokumen KTP akan diverifikasi kembali oleh admin sebelum unit diserahkan.",
                "Your ID will be verified again before the vehicle is handed over."
              )}
            </p>
          </div>
        </section>
      </section>

      {/* Bagian Kanan: Kotak Rincian Biaya Dinamis */}
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <section className="overflow-hidden rounded-xl border border-[#D5DDEA] bg-white shadow-sm">
          <div className="relative h-52 bg-[#E7EEF8]">
            <Image
              src={vehicle.imageUrl ?? "/rentgo-hero.png"}
              alt={`${vehicle.name} untuk checkout`}
              fill
              sizes="(min-width: 1024px) 25rem, 100vw"
              className={`object-cover ${available ? "" : "grayscale"}`}
            />
          </div>

          <div className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold leading-tight text-[#132033]">{vehicle.name}</h2>
                <p className="mt-1 text-sm font-medium text-[#667085]">
                  {vehicle.category.name} - {vehicle.transmission}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  available ? "bg-[#DDF8E7] text-[#147C4C]" : "bg-[#FDE5E7] text-[#C74A58]"
                }`}
              >
                {vehicle.status}
              </span>
            </div>

            {/* Kotak Rincian Biaya Realtime */}
            <div className="mt-6 rounded-lg bg-[#F8FAFE] p-4 text-sm text-[#5D6677]">
              {/* Tarif x Hari */}
              <div className="flex justify-between gap-4">
                <span>
                  {formatRupiah(vehicle.dailyRate)} x {isValidRange ? rentalDays : 0} {t("hari", "days")}
                </span>
                <span className="font-semibold text-[#132033]">{formatRupiah(subtotal)}</span>
              </div>

              {/* Biaya Layanan */}
              <div className="mt-3 flex justify-between gap-4">
                <span>{t("Biaya layanan", "Service fee")}</span>
                <span className="font-semibold text-[#137333]">{t("Gratis", "Free")}</span>
              </div>

              {/* Supir Tambahan */}
              <div className="mt-3 flex justify-between gap-4">
                <span>{t("Supir tambahan", "Additional driver")}</span>
                <span className="font-semibold text-[#667085]">{t("Lepas Kunci", "Self Drive")}</span>
              </div>

              {/* Diskon Durasi Sewa */}
              <div className="mt-3 flex items-center justify-between gap-4">
                <span className="flex items-center gap-1.5">
                  {t("Diskon durasi sewa", "Duration discount")}
                  {discountPct > 0 && (
                    <span className="rounded-full bg-[#E6F4EA] px-2 py-0.5 text-[11px] font-bold text-[#137333]">
                      -{discountPct}%
                    </span>
                  )}
                </span>
                <span className={`font-semibold ${discountAmount > 0 ? "text-[#147C4C]" : "text-[#667085]"}`}>
                  {discountAmount > 0 ? `-${formatRupiah(discountAmount)}` : "-Rp 0"}
                </span>
              </div>

              {/* Total Keseluruhan */}
              <div className="mt-4 flex justify-between gap-4 border-t border-[#DDE5F0] pt-4 text-lg font-semibold text-[#132033]">
                <span>Total Sewa</span>
                <span className="text-[#0E3FA8]">{formatRupiah(totalAmount)}</span>
              </div>

              {/* Rincian DP & Pelunasan */}
              <div className="mt-3 space-y-2 rounded-lg border border-[#DCE6F5] bg-white p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#0E3FA8] flex items-center gap-1">
                    <span className="inline-block h-2 w-2 rounded-full bg-[#0E3FA8]"></span>
                    Uang Muka (DP 50% Online)
                  </span>
                  <span className="font-bold text-[#0E3FA8]">{formatRupiah(dpAmount)}</span>
                </div>
                <div className="flex items-center justify-between text-[#5D6677]">
                  <span className="flex items-center gap-1">
                    <span className="inline-block h-2 w-2 rounded-full bg-[#8A94A6]"></span>
                    Sisa Pelunasan (Offline di Lokasi)
                  </span>
                  <span className="font-semibold text-[#17263B]">{formatRupiah(remainder)}</span>
                </div>
              </div>
            </div>

            {/* Banner Promo Tip */}
            {promoTip && (
              <div
                className={`mt-3 rounded-lg p-3 text-xs font-medium ${
                  promoTip.type === "success"
                    ? "bg-[#E6F4EA] text-[#137333]"
                    : "bg-[#FFF4E5] text-[#B54708]"
                }`}
              >
                <p>{promoTip.text}</p>
              </div>
            )}

            {/* Voucher Code */}
            <div className="mt-5">
              <label className="block text-sm font-semibold text-[#344054]">
                {t("Kode Voucher", "Voucher Code")}
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  value={voucherCode}
                  onChange={(e) => {
                    setVoucherCode(e.target.value);
                    setVoucherMsg("");
                  }}
                  className="h-11 min-w-0 flex-1 rounded-lg border border-[#C8D0DD] bg-white px-3 text-sm outline-none placeholder:text-[#8A94A6] focus:border-[#0E3FA8]"
                  placeholder={t("Masukkan kode", "Enter code")}
                />
                <button
                  type="button"
                  onClick={handleApplyVoucher}
                  className="rounded-lg border border-[#0E3FA8] px-4 text-xs font-semibold text-[#0E3FA8] hover:bg-[#EEF4FF]"
                >
                  {t("Pakai", "Apply")}
                </button>
              </div>
              {voucherMsg && <p className="mt-1 text-xs text-[#B42318]">{voucherMsg}</p>}
            </div>

            {/* Syarat & Ketentuan */}
            <label className="mt-5 flex items-start gap-3 text-xs font-medium text-[#5D6677]">
              <input
                type="checkbox"
                name="terms"
                value="accepted"
                required
                defaultChecked
                className="mt-0.5 h-4 w-4 rounded border-[#C8D0DD] text-[#0E3FA8]"
              />
              <span>
                {t(
                  "Saya menyetujui syarat penyewaan dan kebijakan pembatalan RentGo.",
                  "I agree to RentGo rental terms and cancellation policy."
                )}
              </span>
            </label>

            {/* Tombol Lanjut ke Pembayaran */}
            <button
              type="submit"
              disabled={!available || !isValidRange}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-[#0E3FA8] px-5 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#0B348D] disabled:bg-[#AEB8C8] disabled:cursor-not-allowed"
            >
              {t("Lanjut ke Pembayaran DP", "Continue to Deposit Payment")}
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="m9 18 6-6-6-6" />
              </svg>
            </button>

            <p className="mt-3 text-center text-xs font-medium text-[#667085]">
              {t(
                "Instruksi pembayaran DP dikirim setelah checkout dibuat.",
                "Deposit payment instructions are provided after checkout."
              )}
            </p>
          </div>
        </section>
      </aside>
    </form>
  );
}
