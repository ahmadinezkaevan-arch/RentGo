"use client";

import { useState } from "react";
import { logout } from "@/app/auth/actions";

export function AdminLogoutButton() {
  const [showConfirm, setShowConfirm] = useState(false);
  const [isPending, setIsPending] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setShowConfirm(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#F6C5CB] bg-white px-3 py-2 text-xs font-semibold text-[#C23B4A] transition-colors hover:bg-[#FDE5E7]"
        title="Keluar dari akun admin"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
          />
        </svg>
        Keluar
      </button>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-dialog-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#E1E6EC] bg-white p-6 shadow-xl">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#FEE4E2] text-[#D92D20]">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
            </div>

            <div className="mt-4 text-center">
              <h3 id="logout-dialog-title" className="text-base font-bold text-[#17263B]">
                Konfirmasi Keluar
              </h3>
              <p className="mt-1.5 text-xs leading-5 text-[#59687B]">
                Apakah Anda yakin ingin keluar dari portal administrator RentGo?
              </p>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setShowConfirm(false)}
                className="flex-1 rounded-lg border border-[#DDE5EB] bg-white py-2.5 text-xs font-semibold text-[#526177] transition-colors hover:bg-[#F2F5F9] disabled:opacity-50"
              >
                Batal
              </button>

              <form action={logout} onSubmit={() => setIsPending(true)} className="flex-1">
                <button
                  type="submit"
                  disabled={isPending}
                  className="w-full rounded-lg bg-[#D92D20] py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B42318] disabled:opacity-50"
                >
                  {isPending ? "Keluar..." : "Ya, Keluar"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
