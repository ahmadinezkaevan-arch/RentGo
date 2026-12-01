"use client";

import { useEffect, useRef, useState } from "react";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

type VehicleImageInputProps = {
  defaultUrl?: string | null;
};

export function VehicleImageInput({ defaultUrl }: VehicleImageInputProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [manualPath, setManualPath] = useState(defaultUrl ?? "");
  const [previewUrl, setPreviewUrl] = useState<string | null>(defaultUrl ?? null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [showManual, setShowManual] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setFileError("Format file harus JPG, PNG, atau WEBP.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_BYTES) {
      setFileError("Ukuran gambar maksimal 5 MB.");
      e.target.value = "";
      return;
    }

    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }

    const blobUrl = URL.createObjectURL(file);
    setPreviewUrl(blobUrl);
    setSelectedFileName(file.name);
  }

  function handleClear() {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setPreviewUrl(null);
    setSelectedFileName(null);
    setManualPath("");
    setFileError(null);
  }

  return (
    <div className="sm:col-span-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-[#34445B]">Foto Kendaraan</span>
        <button
          type="button"
          onClick={() => setShowManual((prev) => !prev)}
          className="text-xs font-semibold text-[#245FD4] hover:underline"
        >
          {showManual ? "Sembunyikan path manual" : "Atau isi path manual"}
        </button>
      </div>

      {/* Hidden input keeps existing/manual path when no new file is uploaded */}
      {!showManual && <input type="hidden" name="imageUrl" value={manualPath} />}

      <div className="mt-2 flex flex-col gap-4 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center">
        {/* Preview Thumbnail */}
        <div className="relative flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E1E6EC] bg-white sm:w-44">
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt="Preview kendaraan"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-1 text-[#8A94A6]">
              <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <circle cx="8.5" cy="10.5" r="1.5" />
                <path d="m21 15-5-5L5 19" />
              </svg>
              <span className="text-[11px] font-medium">Belum ada foto</span>
            </div>
          )}
        </div>

        {/* Upload Controls */}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#245FD4] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 4v11m0-11-4 4m4-4 4 4" />
              </svg>
              {previewUrl ? "Ganti Foto dari Perangkat" : "Upload Foto dari Perangkat"}
              <input
                ref={fileInputRef}
                type="file"
                name="imageFile"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            {previewUrl && (
              <button
                type="button"
                onClick={handleClear}
                className="rounded-lg border border-[#DDE5EB] bg-white px-3 py-2 text-xs font-semibold text-[#C23B4A] hover:bg-[#FEF2F2]"
              >
                Hapus Foto
              </button>
            )}
          </div>

          <p className="text-[11px] text-[#66758A]">
            {selectedFileName
              ? `File dipilih: ${selectedFileName}`
              : "Pilih file JPG, PNG, atau WEBP dari komputer/HP (Maks. 5 MB)."}
          </p>

          {fileError && <p className="text-xs font-semibold text-[#B42318]">{fileError}</p>}
        </div>
      </div>

      {showManual && (
        <div className="mt-2">
          <input
            name="imageUrl"
            value={manualPath}
            onChange={(e) => {
              const val = e.target.value;
              setManualPath(val);
              if (!selectedFileName) {
                setPreviewUrl(val.trim() || null);
              }
            }}
            placeholder="/referensi/nama-gambar.jpg atau /vehicles/nama-gambar.jpg"
            className="h-10 w-full rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs text-[#17263B] outline-none focus:border-[#245FD4]"
          />
        </div>
      )}
    </div>
  );
}
