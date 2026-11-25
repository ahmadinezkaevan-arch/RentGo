"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleCustomerActive } from "@/app/admin/actions";

export type CustomerItem = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  isActive: boolean;
  createdAt: Date | string;
  identityDocs: Array<{
    id: string;
    type: string;
    status: "PENDING" | "VERIFIED" | "REJECTED";
    fileUrl: string;
    createdAt: Date | string;
  }>;
  bookings: Array<{
    id: string;
    code: string;
    status: string;
    totalAmount: number;
    startDate: Date | string;
    endDate: Date | string;
    createdAt: Date | string;
    vehicle: {
      name: string;
    };
  }>;
  _count: {
    bookings: number;
  };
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

function docStatusBadge(status?: "PENDING" | "VERIFIED" | "REJECTED") {
  if (status === "VERIFIED") {
    return <span className="rounded-full bg-[#DDF8E7] px-2 py-0.5 text-xs font-semibold text-[#147C4C]">Terverifikasi</span>;
  }
  if (status === "PENDING") {
    return <span className="rounded-full bg-[#FFF4E5] px-2 py-0.5 text-xs font-semibold text-[#B54708]">Menunggu Review</span>;
  }
  if (status === "REJECTED") {
    return <span className="rounded-full bg-[#FDE5E7] px-2 py-0.5 text-xs font-semibold text-[#B42318]">Ditolak</span>;
  }
  return <span className="rounded-full bg-[#F2F5F9] px-2 py-0.5 text-xs font-semibold text-[#66758A]">Belum Unggah</span>;
}

export function CustomerDetailModal({
  customer,
  onClose,
}: {
  customer: CustomerItem;
  onClose: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const ktpDoc = customer.identityDocs.find((d) => d.type === "KTP");

  function handleToggleActive() {
    const actionLabel = customer.isActive ? "menonaktifkan" : "mengaktifkan";
    if (!confirm(`Apakah Anda yakin ingin ${actionLabel} akun ${customer.name}?`)) {
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.set("id", customer.id);
      formData.set("active", String(!customer.isActive));
      await toggleCustomerActive(formData);
      onClose();
      router.refresh();
    });
  }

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
        aria-labelledby="customer-detail-title"
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E1E6EC] bg-white px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-full bg-[#EEF4FF] text-sm font-bold text-[#245FD4]">
              {customer.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="customer-detail-title" className="text-lg font-bold text-[#17263B]">
                  {customer.name}
                </h2>
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                    customer.isActive
                      ? "bg-[#DDF8E7] text-[#147C4C]"
                      : "bg-[#FDE5E7] text-[#B42318]"
                  }`}
                >
                  {customer.isActive ? "Akun Aktif" : "Dinonaktifkan"}
                </span>
              </div>
              <p className="text-xs text-[#66758A]">
                Terdaftar sejak: {formatDate(customer.createdAt)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="grid h-9 w-9 place-items-center rounded-lg text-xl text-[#526177] hover:bg-[#F2F5F9] disabled:opacity-50"
            aria-label="Tutup detail pelanggan"
          >
            ×
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          {/* Informasi Profil */}
          <div className="rounded-xl border border-[#E1E6EC] p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#66758A]">
              Informasi Kontak & Alamat
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 text-xs">
              <div>
                <span className="text-[#8A94A6]">Email:</span>
                <p className="mt-0.5 font-medium text-[#17263B]">{customer.email}</p>
              </div>
              <div>
                <span className="text-[#8A94A6]">Nomor Telepon / WhatsApp:</span>
                <p className="mt-0.5 font-medium text-[#17263B]">
                  {customer.phone || "Belum dicantumkan"}
                </p>
              </div>
              <div className="sm:col-span-2">
                <span className="text-[#8A94A6]">Alamat Tempat Tinggal:</span>
                <p className="mt-0.5 font-medium text-[#17263B]">
                  {customer.address || "Belum mengisi alamat domisili"}
                </p>
              </div>
            </div>
          </div>

          {/* Status Dokumen Identitas */}
          <div className="rounded-xl border border-[#E1E6EC] p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#66758A]">
              Dokumen Identitas
            </h3>
            <div className="mt-3 text-xs">
              {/* KTP Box */}
              <div className="flex items-center justify-between rounded-lg border border-[#EDF0F3] bg-[#F8FAFC] p-3">
                <div>
                  <p className="font-bold text-[#17263B]">KTP (Kartu Tanda Penduduk)</p>
                  <p className="mt-0.5 text-[11px] text-[#66758A]">
                    {ktpDoc ? "Berkas diunggah" : "Belum diunggah"}
                  </p>
                </div>
                <div>{docStatusBadge(ktpDoc?.status)}</div>
              </div>
            </div>
          </div>

          {/* Riwayat Pemesanan Terakhir */}
          <div className="rounded-xl border border-[#E1E6EC] p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#66758A]">
                Riwayat Pemesanan ({customer._count.bookings})
              </h3>
            </div>
            {customer.bookings.length ? (
              <div className="mt-3 divide-y divide-[#EDF0F3] text-xs">
                {customer.bookings.slice(0, 5).map((b) => (
                  <div key={b.id} className="flex items-center justify-between py-2.5">
                    <div>
                      <p className="font-semibold text-[#17263B]">
                        {b.code} · <span className="font-normal text-[#526177]">{b.vehicle.name}</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#8A94A6]">
                        {formatDate(b.startDate)} s/d {formatDate(b.endDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-[#17263B]">{rupiah.format(b.totalAmount)}</p>
                      <span className="text-[11px] font-medium text-[#66758A]">{b.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#8A94A6]">Pelanggan ini belum melakukan pemesanan.</p>
            )}
          </div>

          {/* Action Footer */}
          <div className="flex flex-col-reverse gap-2 border-t border-[#EDF0F3] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={handleToggleActive}
              disabled={pending}
              className={`inline-flex h-9 items-center justify-center rounded-lg px-4 text-xs font-semibold transition-colors disabled:opacity-50 ${
                customer.isActive
                  ? "border border-[#F6C5CB] bg-white text-[#C23B4A] hover:bg-[#FDE5E7]"
                  : "bg-[#147C4C] text-white hover:bg-[#116940]"
              }`}
            >
              {pending
                ? "Memproses..."
                : customer.isActive
                ? "Tangguhkan / Nonaktifkan Akun"
                : "Aktifkan Kembali Akun"}
            </button>

            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              className="h-9 rounded-lg border border-[#DDE5EB] bg-white px-4 text-xs font-semibold text-[#526177] hover:bg-[#F8FAFC] disabled:opacity-50"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
