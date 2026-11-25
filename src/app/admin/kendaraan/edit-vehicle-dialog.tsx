"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateVehicle } from "@/app/admin/actions";

export type CategoryOption = { id: string; name: string };

export type VehicleItem = {
  id: string;
  slug: string;
  name: string;
  year: number;
  categoryId: string;
  fuel: string;
  seats: number;
  transmission: string;
  baggage: string | null;
  dailyRate: number;
  status: "AVAILABLE" | "RENTED" | "MAINTENANCE" | "INACTIVE";
  description: string | null;
  imageUrl: string | null;
  category: { id: string; name: string };
  _count: { bookings: number };
};

export function EditVehicleDialog({
  vehicle,
  categories,
  onClose,
}: {
  vehicle: VehicleItem;
  categories: CategoryOption[];
  onClose: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const router = useRouter();

  function submit(formData: FormData) {
    setErrorMessage(null);
    startTransition(async () => {
      try {
        await updateVehicle(formData);
        onClose();
        router.refresh();
      } catch (err: unknown) {
        if (err && typeof err === "object" && "digest" in err) {
          // In Next.js, redirect() throws a NEXT_REDIRECT digest error which is expected
          const digest = String((err as { digest?: string }).digest || "");
          if (digest.includes("NEXT_REDIRECT")) {
            onClose();
            router.refresh();
            return;
          }
        }
        setErrorMessage("Gagal memperbarui kendaraan. Periksa kembali kelengkapan formulir.");
      }
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-end bg-[#17263B]/40 p-4 backdrop-blur-xs sm:place-items-center"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !pending) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-vehicle-title"
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between border-b border-[#E1E6EC] bg-white px-5 py-4 sm:px-6">
          <div>
            <h2 id="edit-vehicle-title" className="text-lg font-bold text-[#17263B]">
              Edit Kendaraan
            </h2>
            <p className="mt-1 text-sm text-[#66758A]">
              Perbarui rincian spesifikasi, harga sewa, dan status armada.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="grid h-9 w-9 place-items-center rounded-lg text-xl text-[#526177] hover:bg-[#F2F5F9] disabled:opacity-50"
            aria-label="Tutup form"
          >
            ×
          </button>
        </div>

        {errorMessage ? (
          <div className="mx-5 mt-4 rounded-lg bg-[#FDE5E7] px-4 py-2.5 text-sm font-medium text-[#B42318] sm:mx-6">
            {errorMessage}
          </div>
        ) : null}

        <form action={submit} className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
          <input type="hidden" name="id" value={vehicle.id} />

          <label className="text-sm font-semibold text-[#34445B]">
            Nama kendaraan <span className="text-red-500">*</span>
            <input
              name="name"
              required
              defaultValue={vehicle.name}
              placeholder="Contoh: Toyota Rush"
              className="mt-2 h-10 w-full rounded-lg border border-[#DDE5EB] px-3 text-sm font-normal outline-none focus:border-[#245FD4]"
            />
          </label>

          <label className="text-sm font-semibold text-[#34445B]">
            Slug <span className="text-xs font-normal text-[#66758A]">(URL unik)</span>
            <input
              name="slug"
              defaultValue={vehicle.slug}
              placeholder="toyota-rush"
              className="mt-2 h-10 w-full rounded-lg border border-[#DDE5EB] px-3 text-sm font-normal outline-none focus:border-[#245FD4]"
            />
          </label>

          <label className="text-sm font-semibold text-[#34445B]">
            Kategori <span className="text-red-500">*</span>
            <select
              name="categoryId"
              required
              defaultValue={vehicle.categoryId}
              className="mt-2 h-10 w-full rounded-lg border border-[#DDE5EB] bg-white px-3 text-sm font-normal outline-none focus:border-[#245FD4]"
            >
              <option value="" disabled>
                Pilih kategori
              </option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm font-semibold text-[#34445B]">
            Tahun <span className="text-red-500">*</span>
            <input
              name="year"
              required
              type="number"
              min="1900"
              max="2100"
              defaultValue={vehicle.year}
              placeholder="2024"
              className="mt-2 h-10 w-full rounded-lg border border-[#DDE5EB] px-3 text-sm font-normal outline-none focus:border-[#245FD4]"
            />
          </label>

          <label className="text-sm font-semibold text-[#34445B]">
            Kapasitas kursi <span className="text-red-500">*</span>
            <input
              name="seats"
              required
              type="number"
              min="1"
              defaultValue={vehicle.seats}
              placeholder="7"
              className="mt-2 h-10 w-full rounded-lg border border-[#DDE5EB] px-3 text-sm font-normal outline-none focus:border-[#245FD4]"
            />
          </label>

          <label className="text-sm font-semibold text-[#34445B]">
            Transmisi <span className="text-red-500">*</span>
            <select
              name="transmission"
              defaultValue={vehicle.transmission}
              className="mt-2 h-10 w-full rounded-lg border border-[#DDE5EB] bg-white px-3 text-sm font-normal outline-none focus:border-[#245FD4]"
            >
              <option value="Matic">Matic</option>
              <option value="Manual">Manual</option>
            </select>
          </label>

          <label className="text-sm font-semibold text-[#34445B]">
            Bahan Bakar
            <select
              name="fuel"
              defaultValue={vehicle.fuel || "Bensin"}
              className="mt-2 h-10 w-full rounded-lg border border-[#DDE5EB] bg-white px-3 text-sm font-normal outline-none focus:border-[#245FD4]"
            >
              <option value="Bensin">Bensin</option>
              <option value="Solar / Diesel">Solar / Diesel</option>
              <option value="Listrik / EV">Listrik / EV</option>
              <option value="Hybrid">Hybrid</option>
            </select>
          </label>

          <label className="text-sm font-semibold text-[#34445B]">
            Harga per hari (Rp) <span className="text-red-500">*</span>
            <input
              name="dailyRate"
              required
              type="number"
              min="1"
              defaultValue={vehicle.dailyRate}
              placeholder="350000"
              className="mt-2 h-10 w-full rounded-lg border border-[#DDE5EB] px-3 text-sm font-normal outline-none focus:border-[#245FD4]"
            />
          </label>

          <label className="text-sm font-semibold text-[#34445B]">
            Status armada <span className="text-red-500">*</span>
            <select
              name="status"
              defaultValue={vehicle.status}
              className="mt-2 h-10 w-full rounded-lg border border-[#DDE5EB] bg-white px-3 text-sm font-normal outline-none focus:border-[#245FD4]"
            >
              <option value="AVAILABLE">Tersedia</option>
              <option value="RENTED">Disewa</option>
              <option value="MAINTENANCE">Perawatan</option>
              <option value="INACTIVE">Nonaktif</option>
            </select>
          </label>

          <label className="text-sm font-semibold text-[#34445B]">
            Kapasitas Bagasi
            <input
              name="baggage"
              defaultValue={vehicle.baggage || ""}
              placeholder="Contoh: 2 Koper besar"
              className="mt-2 h-10 w-full rounded-lg border border-[#DDE5EB] px-3 text-sm font-normal outline-none focus:border-[#245FD4]"
            />
          </label>

          <label className="text-sm font-semibold text-[#34445B] sm:col-span-2">
            Path / URL Gambar
            <input
              name="imageUrl"
              defaultValue={vehicle.imageUrl || ""}
              placeholder="/referensi/nama-gambar.jpg"
              className="mt-2 h-10 w-full rounded-lg border border-[#DDE5EB] px-3 text-sm font-normal outline-none focus:border-[#245FD4]"
            />
          </label>

          <label className="text-sm font-semibold text-[#34445B] sm:col-span-2">
            Deskripsi (opsional)
            <textarea
              name="description"
              rows={3}
              defaultValue={vehicle.description || ""}
              placeholder="Rincian informasi tambahan mengenai kendaraan..."
              className="mt-2 w-full rounded-lg border border-[#DDE5EB] p-3 text-sm font-normal outline-none focus:border-[#245FD4]"
            />
          </label>

          <div className="flex flex-col-reverse gap-2 pt-2 sm:col-span-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              className="h-10 rounded-lg border border-[#DDE5EB] px-4 text-sm font-semibold text-[#526177] hover:bg-[#F8FAFC] disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#245FD4] px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1C4EAE] disabled:opacity-60"
            >
              {pending ? "Menyimpan perubahan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
