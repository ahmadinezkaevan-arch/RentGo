"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createVehicle } from "@/app/admin/actions";
import { VehicleImageInput } from "./vehicle-image-input";

type CategoryOption = { id: string; name: string };

export function CreateVehicleDialog({ categories }: { categories: CategoryOption[] }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const router = useRouter();

  function submit(formData: FormData) {
    setErrorMessage(null);
    startTransition(async () => {
      try {
        await createVehicle(formData);
        setOpen(false);
        router.refresh();
      } catch (err: unknown) {
        if (err && typeof err === "object" && "digest" in err) {
          const digest = String((err as { digest?: string }).digest || "");
          if (digest.includes("NEXT_REDIRECT")) {
            setOpen(false);
            throw err;
          }
        }
        setErrorMessage("Gagal menyimpan kendaraan. Pastikan format gambar (maks. 5 MB) dan data sudah benar.");
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setErrorMessage(null);
          setOpen(true);
        }}
        className="inline-flex h-10 items-center rounded-lg bg-[#245FD4] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
      >
        Tambah Kendaraan
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 grid place-items-end bg-[#17263B]/40 p-4 backdrop-blur-xs sm:place-items-center"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !pending) setOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-vehicle-title"
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-start justify-between border-b border-[#E1E6EC] bg-white px-5 py-4 sm:px-6">
              <div>
                <h2 id="create-vehicle-title" className="text-lg font-bold text-[#17263B]">
                  Tambah kendaraan
                </h2>
                <p className="mt-1 text-sm text-[#66758A]">
                  Data dan foto yang disimpan akan langsung muncul di armada.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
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
              <label className="text-sm font-semibold text-[#34445B]">
                Nama kendaraan <span className="text-red-500">*</span>
                <input
                  name="name"
                  required
                  placeholder="Contoh: Toyota Rush"
                  className="mt-2 h-10 w-full rounded-lg border border-[#DDE5EB] px-3 text-sm font-normal outline-none focus:border-[#245FD4]"
                />
              </label>
              <label className="text-sm font-semibold text-[#34445B]">
                Slug
                <input
                  name="slug"
                  placeholder="Otomatis dari nama"
                  className="mt-2 h-10 w-full rounded-lg border border-[#DDE5EB] px-3 text-sm font-normal outline-none focus:border-[#245FD4]"
                />
              </label>
              <label className="text-sm font-semibold text-[#34445B]">
                Kategori <span className="text-red-500">*</span>
                <select
                  name="categoryId"
                  required
                  defaultValue=""
                  className="mt-2 h-10 w-full rounded-lg border border-[#DDE5EB] bg-white px-3 text-sm font-normal outline-none focus:border-[#245FD4]"
                >
                  <option value="" disabled>
                    Pilih kategori
                  </option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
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
                  placeholder="7"
                  className="mt-2 h-10 w-full rounded-lg border border-[#DDE5EB] px-3 text-sm font-normal outline-none focus:border-[#245FD4]"
                />
              </label>
              <label className="text-sm font-semibold text-[#34445B]">
                Transmisi <span className="text-red-500">*</span>
                <select
                  name="transmission"
                  defaultValue="Matic"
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
                  defaultValue="Bensin"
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
                  placeholder="350000"
                  className="mt-2 h-10 w-full rounded-lg border border-[#DDE5EB] px-3 text-sm font-normal outline-none focus:border-[#245FD4]"
                />
              </label>
              <label className="text-sm font-semibold text-[#34445B]">
                Status awal <span className="text-red-500">*</span>
                <select
                  name="status"
                  defaultValue="AVAILABLE"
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
                  placeholder="Contoh: 2 Koper besar"
                  className="mt-2 h-10 w-full rounded-lg border border-[#DDE5EB] px-3 text-sm font-normal outline-none focus:border-[#245FD4]"
                />
              </label>

              {/* Upload Foto dari Perangkat */}
              <VehicleImageInput />

              <label className="text-sm font-semibold text-[#34445B] sm:col-span-2">
                Deskripsi (opsional)
                <textarea
                  name="description"
                  rows={2}
                  placeholder="Rincian informasi tambahan mengenai kendaraan..."
                  className="mt-2 w-full rounded-lg border border-[#DDE5EB] p-3 text-sm font-normal outline-none focus:border-[#245FD4]"
                />
              </label>

              <div className="flex flex-col-reverse gap-2 pt-2 sm:col-span-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  disabled={pending}
                  className="h-10 rounded-lg border border-[#DDE5EB] px-4 text-sm font-semibold text-[#526177] disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="h-10 rounded-lg bg-[#245FD4] px-4 text-sm font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-60"
                >
                  {pending ? "Menyimpan..." : "Simpan kendaraan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
