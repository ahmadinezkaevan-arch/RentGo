"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { cancelCustomerBooking } from "../actions";

type OrderActionsProps = {
  bookingCode: string;
  bookingStatus: string;
  vehicleName: string;
  startDate: string; // ISO string
  endDate: string; // ISO string
  dpPaidAmount: number;
  locale: "id" | "en";
};

function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDateRange(startIso: string, endIso: string, locale: "id" | "en") {
  const fmt = new Intl.DateTimeFormat(locale === "en" ? "en-US" : "id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return `${fmt.format(new Date(startIso))} – ${fmt.format(new Date(endIso))}`;
}

export function OrderActions({
  bookingCode,
  bookingStatus,
  vehicleName,
  startDate,
  endDate,
  dpPaidAmount,
  locale,
}: OrderActionsProps) {
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setMounted(true);
  }, []);

  const t = (idText: string, enText: string) => (locale === "en" ? enText : idText);

  const canAct = ["PENDING_PAYMENT", "AWAITING_VERIFICATION", "CONFIRMED"].includes(bookingStatus);

  // Hitung estimasi refund berdasarkan H- sebelum tanggal sewa sesuai referensi
  const refundInfo = useMemo(() => {
    const now = new Date();
    const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const start = new Date(startDate);
    const startUtc = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
    const daysBefore = Math.floor((startUtc - todayUtc) / 86_400_000);

    let pct = 0;
    let tierLabel = t("Hari H / lewat (0% refund)", "Same day / passed (0% refund)");
    if (daysBefore > 7) {
      pct = 100;
      tierLabel = t("> 7 HARI", "> 7 DAYS");
    } else if (daysBefore >= 3) {
      pct = 90;
      tierLabel = t("3–7 HARI", "3–7 DAYS");
    } else if (daysBefore > 0) {
      pct = 75;
      tierLabel = t("< 3 HARI", "< 3 DAYS");
    }

    const estimatedRefund = Math.round((dpPaidAmount * pct) / 100);
    return { pct, tierLabel, estimatedRefund };
  }, [startDate, dpPaidAmount, locale]);

  function handleConfirmCancel(formData: FormData) {
    startTransition(async () => {
      await cancelCustomerBooking(formData);
    });
  }

  return (
    <>
      <div className="mt-5">
        <button
          type="button"
          disabled={!canAct}
          onClick={() => setShowCancelModal(true)}
          className="flex w-full items-center justify-center rounded-lg bg-[#C81E1E] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#9B1C1C] disabled:cursor-not-allowed disabled:bg-[#E5B8B8]"
        >
          {t("Batalkan Pesanan", "Cancel Booking")}
        </button>
      </div>

      {/* Modal Pembatalan Pesanan Sesuai Referensi "Pop Up Pembatalan Booking.jpg" */}
      {showCancelModal &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-xs animate-in fade-in duration-150"
            role="dialog"
            aria-modal="true"
          >
            <div className="my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-[#D5DDEA] bg-white shadow-2xl">
              {/* Header Merah */}
              <div className="bg-[#FCE8E8] px-6 py-5 text-center">
                <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-white text-[#C81E1E] shadow-xs">
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
                  </svg>
                </div>
                <h3 className="mt-3 text-xl font-bold text-[#9B1C1C]">
                  {t("Pembatalan Pesanan", "Cancel Booking")}
                </h3>
                <p className="mt-1 text-xs font-medium text-[#B42318]">
                  {t("Apakah Anda yakin ingin membatalkan pesanan ini?", "Are you sure you want to cancel this booking?")}
                </p>
              </div>

              <form action={handleConfirmCancel} className="p-5 sm:p-6">
                <input type="hidden" name="bookingCode" value={bookingCode} />

                {/* Ringkasan Pesanan */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D5DDEA] bg-[#F8FAFE] p-4 text-xs">
                  <div>
                    <p className="font-semibold text-[#667085]">{t("Detail Pesanan", "Order Details")}</p>
                    <p className="mt-1 text-sm font-bold text-[#132033]">{vehicleName}</p>
                    <p className="mt-0.5 text-[#667085]">ID Pesanan: #{bookingCode}</p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="font-semibold text-[#667085]">{t("Tanggal Sewa", "Rental Dates")}</p>
                    <p className="mt-1 font-semibold text-[#132033]">
                      {formatDateRange(startDate, endDate, locale)}
                    </p>
                  </div>
                </div>

                {/* Estimasi Pengembalian Dana */}
                <div className="mt-5">
                  <h4 className="text-sm font-bold text-[#132033]">
                    {t("Estimasi Pengembalian Dana", "Estimated Refund")}
                  </h4>
                  <div className="mt-2.5 rounded-xl border border-[#D5DDEA] bg-[#F8FAFE] p-4">
                    <div className="grid grid-cols-2 gap-4 border-b border-[#E5EAF2] pb-3">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#667085]">
                          {t("Total Pembayaran (DP 50%)", "Total Paid (50% Deposit)")}
                        </p>
                        <p className="mt-1 text-base font-bold text-[#132033]">
                          {formatRupiah(dpPaidAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#667085]">
                          {t("Persentase Refund", "Refund Percentage")} ({refundInfo.tierLabel})
                        </p>
                        <p className="mt-1 text-base font-bold text-[#087E9F]">{refundInfo.pct}%</p>
                      </div>
                    </div>
                    <div className="pt-3">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#667085]">
                        {t("Estimasi Dana Dikembalikan", "Estimated Refund Amount")}
                      </p>
                      <p className="mt-1 text-xl font-bold text-[#0E3FA8]">
                        {formatRupiah(refundInfo.estimatedRefund)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Alasan Pembatalan */}
                <div className="mt-5">
                  <label className="block text-xs font-bold text-[#132033]">
                    {t("Alasan Pembatalan", "Cancellation Reason")}
                  </label>
                  <select
                    name="cancelReason"
                    required
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="mt-2 h-11 w-full rounded-lg border border-[#C8D0DD] bg-white px-3 text-xs font-medium text-[#132033] outline-none focus:border-[#0E3FA8]"
                  >
                    <option value="">{t("Pilih alasan pembatalan...", "Select cancellation reason...")}</option>
                    <option value="Perubahan rencana perjalanan">
                      {t("Perubahan rencana perjalanan", "Change of travel plans")}
                    </option>
                    <option value="Menemukan kendaraan lain yang lebih sesuai">
                      {t("Menemukan kendaraan lain yang lebih sesuai", "Found another more suitable vehicle")}
                    </option>
                    <option value="Kendala jadwal atau tanggal sewa">
                      {t("Kendala jadwal atau tanggal sewa", "Schedule or date conflict")}
                    </option>
                    <option value="Salah memasukkan data pemesanan">
                      {t("Salah memasukkan data pemesanan", "Incorrect booking data entered")}
                    </option>
                    <option value="Lainnya">{t("Lainnya", "Other")}</option>
                  </select>
                </div>

                {/* Kebijakan Pengembalian Dana */}
                <div className="mt-5 rounded-xl border border-[#DCE6F5] bg-[#F4F7FC] p-4 text-xs text-[#344054]">
                  <p className="flex items-center gap-1.5 font-bold text-[#132033]">
                    <svg className="h-4 w-4 text-[#0E3FA8]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 3 5 6v5c0 4.5 2.8 8.2 7 10 4.2-1.8 7-5.5 7-10V6l-7-3Z" />
                    </svg>
                    {t("Kebijakan Pengembalian Dana", "Refund Policy")}
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] leading-5 text-[#526176]">
                    <li>{t("> 7 hari sebelum sewa: 100% refund", "> 7 days before rental: 100% refund")}</li>
                    <li>{t("3–7 hari sebelum sewa: 90% refund", "3–7 days before rental: 90% refund")}</li>
                    <li>{t("< 3 hari sebelum sewa: 75% refund", "< 3 days before rental: 75% refund")}</li>
                    <li>{t("No show / Hari H: 0% refund", "No show / Same day: 0% refund")}</li>
                    <li>{t("Pembatalan oleh Admin (Masalah RentGo): 100% refund", "Cancelled by Admin (RentGo issue): 100% refund")}</li>
                  </ul>
                </div>

                {/* Footer Buttons */}
                <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#EDF0F3] pt-4">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => setShowCancelModal(false)}
                    className="rounded-lg border border-[#C8D0DD] bg-white px-5 py-2.5 text-xs font-semibold text-[#344054] hover:bg-[#F8FAFC] disabled:opacity-50"
                  >
                    {t("Kembali", "Back")}
                  </button>
                  <button
                    type="submit"
                    disabled={pending || !cancelReason}
                    className="rounded-lg bg-[#C81E1E] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#9B1C1C] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {pending
                      ? t("Membatalkan...", "Cancelling...")
                      : t("Konfirmasi Pembatalan", "Confirm Cancellation")}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
