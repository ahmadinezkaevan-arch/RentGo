"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createCategory } from "@/app/admin/actions";

export function CreateCategoryDialog() {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function submit(formData: FormData) {
    startTransition(async () => {
      await createCategory(formData);
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#245FD4] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
        Tambah Kategori
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs animate-in fade-in duration-150"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-category-title"
            className="w-full max-w-md rounded-2xl border border-[#E1E6EC] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#EDF0F3] pb-4">
              <div>
                <h2 id="create-category-title" className="text-lg font-bold text-[#17263B]">
                  Tambah Kategori Kendaraan
                </h2>
                <p className="mt-1 text-xs text-[#66758A]">
                  Kelompokkan armada untuk memudahkan pencarian oleh pelanggan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-lg text-lg text-[#526177] hover:bg-[#F2F5F9]"
                aria-label="Tutup form"
              >
                ×
              </button>
            </div>

            <form action={submit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#34445B]">
                  Nama Kategori <span className="text-[#C23B4A]">*</span>
                </label>
                <input
                  name="name"
                  required
                  placeholder="Contoh: MPV Keluarga, City Car, Motor Matic"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs text-[#17263B] placeholder:text-[#8A94A6] outline-none focus:border-[#245FD4]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#34445B]">
                  Slug URL <span className="text-xs font-normal text-[#8A94A6]">(Opsional)</span>
                </label>
                <input
                  name="slug"
                  placeholder="Contoh: mpv-keluarga (otomatis dari nama)"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs text-[#17263B] placeholder:text-[#8A94A6] outline-none focus:border-[#245FD4]"
                />
                <p className="mt-1 text-[11px] text-[#8A94A6]">
                  Biarkan kosong untuk membuat slug secara otomatis dari nama kategori.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EDF0F3]">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => setOpen(false)}
                  className="h-10 rounded-lg border border-[#DDE5EB] px-4 text-xs font-semibold text-[#526177] hover:bg-[#F2F5F9] disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-[#245FD4] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  {pending ? "Menyimpan..." : "Simpan Kategori"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
