"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateCategory } from "@/app/admin/actions";

type EditCategoryDialogProps = {
  category: {
    id: string;
    name: string;
    slug: string;
  };
  open: boolean;
  onClose: () => void;
};

export function EditCategoryDialog({ category, open, onClose }: EditCategoryDialogProps) {
  const [name, setName] = useState(category.name);
  const [slug, setSlug] = useState(category.slug);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  if (!open) return null;

  function submit(formData: FormData) {
    startTransition(async () => {
      await updateCategory(formData);
      onClose();
      router.refresh();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs animate-in fade-in duration-150"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-category-title"
        className="w-full max-w-md rounded-2xl border border-[#E1E6EC] bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-[#EDF0F3] pb-4">
          <div>
            <h2 id="edit-category-title" className="text-lg font-bold text-[#17263B]">
              Ubah Data Kategori
            </h2>
            <p className="mt-1 text-xs text-[#66758A]">Perbarui nama atau slug URL kategori.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-lg text-lg text-[#526177] hover:bg-[#F2F5F9]"
            aria-label="Tutup form"
          >
            ×
          </button>
        </div>

        <form action={submit} className="mt-4 space-y-4">
          <input type="hidden" name="id" value={category.id} />

          <div>
            <label className="block text-xs font-semibold text-[#34445B]">
              Nama Kategori <span className="text-[#C23B4A]">*</span>
            </label>
            <input
              name="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: MPV Keluarga"
              className="mt-1.5 h-10 w-full rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs text-[#17263B] outline-none focus:border-[#245FD4]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#34445B]">Slug URL</label>
            <input
              name="slug"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="Contoh: mpv-keluarga"
              className="mt-1.5 h-10 w-full rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs text-[#17263B] outline-none focus:border-[#245FD4]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EDF0F3]">
            <button
              type="button"
              disabled={pending}
              onClick={onClose}
              className="h-10 rounded-lg border border-[#DDE5EB] px-4 text-xs font-semibold text-[#526177] hover:bg-[#F2F5F9] disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-[#245FD4] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {pending ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
