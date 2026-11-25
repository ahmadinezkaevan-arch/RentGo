"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateBookingStatus } from "@/app/admin/actions";

export type BookingItem = {
  id: string;
  code: string;
  userId: string;
  vehicleId: string;
  startDate: Date | string;
  endDate: Date | string;
  days: number;
  dailyRate: number;
  discountPct: number;
  totalAmount: number;
  dpAmount: number;
  remainder: number;
  status:
    | "PENDING_PAYMENT"
    | "AWAITING_VERIFICATION"
    | "CONFIRMED"
    | "ACTIVE"
    | "COMPLETED"
    | "CANCELLED"
    | "REJECTED";
  note: string | null;
  cancelReason: string | null;
  cancelledAt: Date | string | null;
  createdAt: Date | string;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
  };
  vehicle: {
    id: string;
    name: string;
    slug: string;
    imageUrl: string | null;
    transmission: string;
    category: {
      name: string;
    };
  };
  payments: Array<{
    id: string;
    type: string;
    amount: number;
    method: string;
    status: string;
    proofUrl: string | null;
    createdAt: Date | string;
  }>;
};

const statusLabels: Record<BookingItem["status"], { label: string; badge: string }> = {
  PENDING_PAYMENT: { label: "Menunggu Pembayaran", badge: "bg-[#FFF4E5] text-[#B54708]" },
  AWAITING_VERIFICATION: { label: "Menunggu Verifikasi", badge: "bg-[#EAF1FF] text-[#245FD4]" },
  CONFIRMED: { label: "Dikonfirmasi", badge: "bg-[#DDF8E7] text-[#147C4C]" },
  ACTIVE: { label: "Sedang Berjalan", badge: "bg-[#F3E8FF] text-[#7E22CE]" },
  COMPLETED: { label: "Selesai", badge: "bg-[#E6F4EA] text-[#137333]" },
  CANCELLED: { label: "Dibatalkan", badge: "bg-[#FDE5E7] text-[#B42318]" },
  REJECTED: { label: "Ditolak", badge: "bg-[#FEE4E2] text-[#D92D20]" },
};

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

function formatDate(dateVal: Date | string | null) {
  if (!dateVal) return "-";
  return new Date(dateVal).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(dateVal: Date | string | null) {
  if (!dateVal) return "-";
  return new Date(dateVal).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function BookingDetailModal({
  booking,
  onClose,
}: {
  booking: BookingItem;
  onClose: () => void;
}) {
  const [selectedStatus, setSelectedStatus] = useState<BookingItem["status"]>(booking.status);
  const [note, setNote] = useState(booking.note || "");
  const [cancelReason, setCancelReason] = useState(booking.cancelReason || "");
  const [pending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const router = useRouter();

  function handleSubmit(formData: FormData) {
    setErrorMessage(null);
    startTransition(async () => {
      try {
        await updateBookingStatus(formData);
        onClose();
        router.refresh();
      } catch (err: unknown) {
        if (err && typeof err === "object" && "digest" in err) {
          const digest = String((err as { digest?: string }).digest || "");
          if (digest.includes("NEXT_REDIRECT")) {
            onClose();
            router.refresh();
            return;
          }
        }
        setErrorMessage("Gagal memperbarui status pemesanan. Silakan coba kembali.");
      }
    });
  }

  const currentStatusInfo = statusLabels[booking.status] || {
    label: booking.status,
    badge: "bg-gray-100 text-gray-700",
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-end bg-[#17263B]/45 p-4 backdrop-blur-xs sm:place-items-center"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !pending) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-detail-title"
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        {/* Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E1E6EC] bg-white px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="booking-detail-title" className="text-xl font-bold text-[#17263B]">
              {booking.code}
            </h2>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${currentStatusInfo.badge}`}
            >
              {currentStatusInfo.label}
            </span>
            <span className="text-xs text-[#66758A]">
              Dibuat: {formatDateTime(booking.createdAt)}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="grid h-9 w-9 place-items-center rounded-lg text-xl text-[#526177] hover:bg-[#F2F5F9] disabled:opacity-50"
            aria-label="Tutup detail pemesanan"
          >
            ×
          </button>
        </div>

        {errorMessage ? (
          <div className="mx-5 mt-4 rounded-lg bg-[#FDE5E7] px-4 py-2.5 text-sm font-medium text-[#B42318] sm:mx-6">
            {errorMessage}
          </div>
        ) : null}

        <div className="space-y-6 p-5 sm:p-6">
          {/* Section 1: Ringkasan Pemesan & Kendaraan */}
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Customer Box */}
            <div className="rounded-xl border border-[#E1E6EC] bg-[#F8FAFC] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#66758A]">
                Data Pelanggan
              </p>
              <p className="mt-2 text-base font-bold text-[#17263B]">{booking.user.name}</p>
              <div className="mt-2 space-y-1 text-xs text-[#526177]">
                <p className="flex items-center gap-1.5">
                  <span className="font-medium text-[#17263B]">Email:</span> {booking.user.email}
                </p>
                <p className="flex items-center gap-1.5">
                  <span className="font-medium text-[#17263B]">Telepon:</span>{" "}
                  {booking.user.phone || "Tidak ada nomor"}
                </p>
              </div>
            </div>

            {/* Vehicle Box */}
            <div className="rounded-xl border border-[#E1E6EC] bg-[#F8FAFC] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#66758A]">
                Armada Disewa
              </p>
              <p className="mt-2 text-base font-bold text-[#17263B]">{booking.vehicle.name}</p>
              <div className="mt-2 space-y-1 text-xs text-[#526177]">
                <p className="flex items-center gap-1.5">
                  <span className="font-medium text-[#17263B]">Kategori:</span>{" "}
                  {booking.vehicle.category.name}
                </p>
                <p className="flex items-center gap-1.5">
                  <span className="font-medium text-[#17263B]">Transmisi:</span>{" "}
                  {booking.vehicle.transmission}
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: Jadwal Sewa & Rincian Pembayaran */}
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Schedule Box */}
            <div className="rounded-xl border border-[#E1E6EC] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#66758A]">
                Periode & Durasi Sewa
              </p>
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between border-b border-[#EDF0F3] pb-2">
                  <span className="text-[#66758A]">Tanggal Mulai:</span>
                  <span className="font-semibold text-[#17263B]">
                    {formatDate(booking.startDate)}
                  </span>
                </div>
                <div className="flex justify-between border-b border-[#EDF0F3] pb-2">
                  <span className="text-[#66758A]">Tanggal Selesai:</span>
                  <span className="font-semibold text-[#17263B]">
                    {formatDate(booking.endDate)}
                  </span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-[#66758A]">Total Durasi:</span>
                  <span className="font-bold text-[#245FD4]">{booking.days} Hari</span>
                </div>
              </div>
            </div>

            {/* Financial Box */}
            <div className="rounded-xl border border-[#E1E6EC] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#66758A]">
                Kalkulasi Biaya
              </p>
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between border-b border-[#EDF0F3] pb-2">
                  <span className="text-[#66758A]">Tarif Harian:</span>
                  <span className="font-medium text-[#17263B]">
                    {rupiah.format(booking.dailyRate)}/hari
                  </span>
                </div>
                {booking.discountPct > 0 ? (
                  <div className="flex justify-between border-b border-[#EDF0F3] pb-2 text-emerald-600">
                    <span>Diskon Durasi:</span>
                    <span className="font-medium">-{booking.discountPct}%</span>
                  </div>
                ) : null}
                <div className="flex justify-between border-b border-[#EDF0F3] pb-2">
                  <span className="text-[#66758A]">Uang Muka (DP 50%):</span>
                  <span className="font-medium text-[#17263B]">
                    {rupiah.format(booking.dpAmount)}
                  </span>
                </div>
                <div className="flex justify-between border-b border-[#EDF0F3] pb-2">
                  <span className="text-[#66758A]">Sisa Pelunasan:</span>
                  <span className="font-medium text-[#17263B]">
                    {rupiah.format(booking.remainder)}
                  </span>
                </div>
                <div className="flex justify-between pt-1 text-base">
                  <span className="font-bold text-[#17263B]">Total Keseluruhan:</span>
                  <span className="font-bold text-[#245FD4]">
                    {rupiah.format(booking.totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Riwayat Pembayaran (Payments) */}
          <div className="rounded-xl border border-[#E1E6EC] p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#66758A]">
              Riwayat Pembayaran ({booking.payments.length})
            </p>
            {booking.payments.length ? (
              <div className="mt-3 divide-y divide-[#EDF0F3] overflow-x-auto text-xs">
                {booking.payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <span className="font-semibold text-[#17263B]">{p.type}</span> ·{" "}
                      <span className="text-[#66758A]">{p.method}</span>
                      <p className="text-[11px] text-[#8A94A6]">{formatDateTime(p.createdAt)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-[#17263B]">{rupiah.format(p.amount)}</p>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          p.status === "PAID"
                            ? "bg-[#DDF8E7] text-[#147C4C]"
                            : p.status === "PENDING"
                            ? "bg-[#FFF4E5] text-[#B54708]"
                            : "bg-[#F2F5F9] text-[#66758A]"
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#8A94A6]">Belum ada data pembayaran yang tercatat.</p>
            )}
          </div>

          {/* Section 4: Form Perubahan Status Operasional */}
          <form
            action={handleSubmit}
            className="rounded-xl border-2 border-[#D5E1F7] bg-[#F7FAFF] p-4 sm:p-5"
          >
            <input type="hidden" name="id" value={booking.id} />
            <h3 className="text-sm font-bold text-[#17263B]">Kelola Status Operasional</h3>
            <p className="mt-1 text-xs text-[#526177]">
              Pembaruan status akan otomatis menyinkronkan ketersediaan armada kendaraan.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold text-[#34445B]">
                Ubah Status Pemesanan
                <select
                  name="status"
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value as BookingItem["status"])}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#CCD8EB] bg-white px-3 text-xs font-semibold text-[#17263B] outline-none focus:border-[#245FD4]"
                >
                  <option value="PENDING_PAYMENT">Menunggu Pembayaran</option>
                  <option value="AWAITING_VERIFICATION">Menunggu Verifikasi</option>
                  <option value="CONFIRMED">Dikonfirmasi (DP Terverifikasi)</option>
                  <option value="ACTIVE">Sedang Berjalan (Unit Diserahterimakan)</option>
                  <option value="COMPLETED">Selesai (Kendaraan Dikembalikan)</option>
                  <option value="CANCELLED">Dibatalkan</option>
                  <option value="REJECTED">Ditolak</option>
                </select>
              </label>

              <label className="text-xs font-semibold text-[#34445B]">
                Catatan Operasional Admin (Opsional)
                <input
                  name="note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: Unit diambil di bandara pukul 09.00"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#CCD8EB] bg-white px-3 text-xs font-normal outline-none focus:border-[#245FD4]"
                />
              </label>

              {["CANCELLED", "REJECTED"].includes(selectedStatus) ? (
                <label className="text-xs font-semibold text-[#B42318] sm:col-span-2">
                  Alasan Pembatalan / Penolakan <span className="text-red-500">*</span>
                  <input
                    name="cancelReason"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    required
                    placeholder="Contoh: Kendaraan mengalami kendala mesin / Dokumen tidak valid"
                    className="mt-1.5 h-10 w-full rounded-lg border border-[#F6C5CB] bg-white px-3 text-xs font-normal outline-none focus:border-[#B42318]"
                  />
                </label>
              ) : null}
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-[#E1EAF7] pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={pending}
                className="h-9 rounded-lg border border-[#DDE5EB] bg-white px-4 text-xs font-semibold text-[#526177] hover:bg-[#F8FAFC] disabled:opacity-50"
              >
                Tutup
              </button>
              <button
                type="submit"
                disabled={pending}
                className="inline-flex h-9 items-center justify-center rounded-lg bg-[#245FD4] px-5 text-xs font-semibold text-white shadow-xs hover:bg-[#1E50B3] disabled:opacity-60"
              >
                {pending ? "Menyimpan..." : "Simpan Perubahan Status"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
