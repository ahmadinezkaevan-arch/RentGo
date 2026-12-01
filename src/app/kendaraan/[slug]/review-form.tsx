"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { createReview } from "../review-actions";

type ReviewFormProps = {
  vehicleId: string;
  vehicleSlug: string;
  isLoggedIn: boolean;
};

export function ReviewForm({ vehicleId, vehicleSlug, isLoggedIn }: ReviewFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  if (!isLoggedIn) {
    return (
      <div className="rounded-xl border border-[#D5DDEA] bg-[#F8FAFD] p-5 text-center">
        <p className="text-sm font-semibold text-[#132033]">Pernah menyewa kendaraan ini?</p>
        <p className="mt-1 text-xs text-[#667085]">
          Masuk ke akun Anda untuk membagikan pengalaman sewa dan ulasan.
        </p>
        <Link
          href={`/login?next=${encodeURIComponent(`/kendaraan/${vehicleSlug}`)}`}
          className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#0E3FA8] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B348D]"
        >
          Masuk untuk Memberi Ulasan
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#D5DDEA] bg-white p-5 shadow-xs">
      {!isOpen ? (
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h4 className="text-sm font-bold text-[#132033]">Bagikan Pengalaman Anda</h4>
            <p className="mt-0.5 text-xs text-[#667085]">
              Bantu calon penyewa lain dengan memberikan ulasan kendaraan ini.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E3FA8] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B348D]"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Tulis Ulasan
          </button>
        </div>
      ) : (
        <form
          action={(formData) => {
            setError("");
            startTransition(async () => {
              try {
                await createReview(formData);
                setIsOpen(false);
                setComment("");
              } catch (err: any) {
                setError(err.message || "Gagal mengirim ulasan.");
              }
            });
          }}
          className="space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#EDF0F3] pb-3">
            <h4 className="text-base font-bold text-[#132033]">Beri Ulasan Kendaraan</h4>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-md p-1 text-xs font-semibold text-[#667085] hover:bg-[#F2F5F9]"
            >
              Batal
            </button>
          </div>

          <input type="hidden" name="vehicleId" value={vehicleId} />
          <input type="hidden" name="vehicleSlug" value={vehicleSlug} />
          <input type="hidden" name="rating" value={rating} />

          {error && (
            <div className="rounded-lg bg-[#FDE5E7] p-3 text-xs font-semibold text-[#B42318]">
              {error}
            </div>
          )}

          {/* Star Selection */}
          <div>
            <label className="block text-xs font-semibold text-[#526177]">Rating Anda</label>
            <div className="mt-2 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-1 transition-transform hover:scale-110 focus:outline-none"
                  aria-label={`Bintang ${star}`}
                >
                  <svg
                    className={`h-7 w-7 transition-colors ${
                      (hoverRating || rating) >= star
                        ? "fill-[#F59E0B] text-[#F59E0B]"
                        : "fill-transparent text-[#CBD5E1]"
                    }`}
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
                    />
                  </svg>
                </button>
              ))}
              <span className="ml-2 text-xs font-bold text-[#17263B]">
                {rating === 5
                  ? "Sangat Bagus (5/5)"
                  : rating === 4
                  ? "Bagus (4/5)"
                  : rating === 3
                  ? "Cukup (3/5)"
                  : rating === 2
                  ? "Kurang (2/5)"
                  : "Buruk (1/5)"}
              </span>
            </div>
          </div>

          {/* Comment Field */}
          <div>
            <label className="block text-xs font-semibold text-[#526177]">Pengalaman Sewa</label>
            <textarea
              name="comment"
              required
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Ceritakan kondisi unit, kebersihan armada, kenyamanan berkendara, atau pelayanan RentGo..."
              className="mt-1.5 w-full rounded-lg border border-[#DDE5EB] bg-white p-3 text-xs text-[#17263B] placeholder:text-[#8C9BAE] outline-none focus:border-[#0E3FA8]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={isPending}
              onClick={() => setIsOpen(false)}
              className="rounded-lg border border-[#DDE5EB] px-4 py-2 text-xs font-semibold text-[#526177] hover:bg-[#F2F5F9] disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending || !comment.trim()}
              className="rounded-lg bg-[#0E3FA8] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B348D] disabled:opacity-50"
            >
              {isPending ? "Mengirim..." : "Kirim Ulasan"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
