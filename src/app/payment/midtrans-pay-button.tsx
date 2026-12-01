"use client";

import Script from "next/script";
import { useRouter } from "next/navigation";
import { useState } from "react";

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        options: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

type MidtransPayButtonProps = {
  bookingCode: string;
  label: string;
  hasPendingPayment?: boolean;
  locale?: "id" | "en";
};

export function MidtransPayButton({
  bookingCode,
  label,
  hasPendingPayment = false,
  locale = "id",
}: MidtransPayButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [ready, setReady] = useState(false);
  const [showCheckButton, setShowCheckButton] = useState(hasPendingPayment);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const t = (idText: string, enText: string) => (locale === "en" ? enText : idText);
  const successUrl = `/payment/${encodeURIComponent(bookingCode)}/success`;

  async function verifyPayment(silent = false): Promise<boolean> {
    if (!silent) {
      setChecking(true);
      setStatusMessage(null);
      setIsError(false);
    }

    try {
      const res = await fetch("/api/payments/midtrans/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingCode }),
      });

      const data = (await res.json()) as {
        paid?: boolean;
        pending?: boolean;
        failed?: boolean;
        transactionStatus?: string;
        error?: string;
      };

      if (res.ok && data.paid) {
        router.push(successUrl);
        router.refresh();
        return true;
      }

      if (!silent) {
        setIsError(!res.ok);
        if (!res.ok) {
          setStatusMessage(data.error ?? t("Gagal memeriksa status pembayaran.", "Failed to check payment status."));
        } else if (data.failed) {
          setIsError(true);
          setStatusMessage(
            t(
              "Transaksi sebelumnya kadaluarsa atau dibatalkan. Silakan klik bayar ulang.",
              "Previous transaction expired or was cancelled. Please pay again."
            )
          );
        } else {
          setStatusMessage(
            t(
              "Pembayaran masih berstatus Menunggu Pembayaran di Midtrans. Selesaikan pembayaran di Simulator lalu klik tombol cek status lagi.",
              "Payment is still pending at Midtrans. Complete the payment in the Simulator then check status again."
            )
          );
        }
      }
      return false;
    } catch {
      if (!silent) {
        setIsError(true);
        setStatusMessage(t("Koneksi gagal saat mengecek status pembayaran.", "Connection failed while checking payment."));
      }
      return false;
    } finally {
      if (!silent) setChecking(false);
    }
  }

  async function pay() {
    setLoading(true);
    setStatusMessage(null);
    setIsError(false);

    try {
      if (!window.snap) {
        throw new Error(
          t(
            "Midtrans Snap belum siap. Tunggu sebentar lalu coba lagi.",
            "Midtrans Snap is not ready yet. Please wait a moment and try again."
          )
        );
      }

      const r = await fetch("/api/payments/midtrans/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingCode }),
      });

      const d = (await r.json()) as { token?: string; alreadyPaid?: boolean; error?: string };

      if (!r.ok) {
        throw new Error(d.error ?? t("Gagal membuat token pembayaran", "Failed to create payment token"));
      }

      if (d.alreadyPaid) {
        router.push(successUrl);
        router.refresh();
        return;
      }

      if (!d.token) {
        throw new Error(t("Token pembayaran tidak ditemukan.", "Payment token missing."));
      }

      window.snap.pay(d.token, {
        onSuccess: async () => {
          setStatusMessage(t("Memverifikasi pembayaran ke Midtrans...", "Verifying payment with Midtrans..."));
          await verifyPayment(true);
          router.push(successUrl);
          router.refresh();
        },
        onPending: async () => {
          const paid = await verifyPayment(true);
          if (!paid) {
            setShowCheckButton(true);
            setLoading(false);
            setStatusMessage(
              t(
                "Instruksi pembayaran telah dibuat. Setelah membayar di Midtrans Payment Simulator, klik 'Cek Status Pembayaran' di bawah.",
                "Payment instruction created. After paying in Midtrans Simulator, click 'Check Payment Status' below."
              )
            );
            router.refresh();
          }
        },
        onError: () => {
          setLoading(false);
          setIsError(true);
          setStatusMessage(t("Pembayaran gagal atau dibatalkan.", "Payment failed or was cancelled."));
        },
        onClose: async () => {
          const paid = await verifyPayment(true);
          if (!paid) {
            setLoading(false);
            setShowCheckButton(true);
            router.refresh();
          }
        },
      });
    } catch (e) {
      setIsError(true);
      setStatusMessage(e instanceof Error ? e.message : t("Gagal memulai pembayaran", "Failed to start payment"));
      setLoading(false);
    }
  }

  return (
    <>
      <Script
        src={
          process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true"
            ? "https://app.midtrans.com/snap/snap.js"
            : "https://app.sandbox.midtrans.com/snap/snap.js"
        }
        data-client-key={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY}
        strategy="afterInteractive"
        onLoad={() => setReady(true)}
        onError={() => setReady(false)}
      />

      <button
        type="button"
        onClick={pay}
        disabled={loading || checking || !ready}
        className="mt-6 flex w-full items-center justify-center rounded-xl bg-[#0E3FA8] px-5 py-4 text-sm font-semibold text-white transition-colors hover:bg-[#0B348D] disabled:bg-[#AEB8C8] disabled:cursor-not-allowed"
      >
        {loading
          ? t("Memuat pembayaran...", "Loading payment...")
          : ready
          ? label
          : t("Menyiapkan Midtrans...", "Preparing Midtrans...")}
      </button>

      {showCheckButton && (
        <button
          type="button"
          onClick={() => verifyPayment(false)}
          disabled={checking || loading}
          className="mt-3 flex w-full items-center justify-center rounded-xl border border-[#0E3FA8] bg-[#EEF5FF] px-4 py-3 text-xs font-semibold text-[#0E3FA8] transition-colors hover:bg-[#DCE9FF] disabled:opacity-60"
        >
          {checking
            ? t("Mengecek status di Midtrans...", "Checking status with Midtrans...")
            : t("Sudah Bayar di Simulator? Cek Status Pembayaran", "Paid in Simulator? Check Payment Status")}
        </button>
      )}

      {statusMessage && (
        <p
          role="status"
          className={`mt-3 rounded-lg px-3 py-2.5 text-xs leading-5 font-medium ${
            isError ? "bg-[#FDE5E7] text-[#B42318]" : "bg-[#EEF5FF] text-[#0E3FA8]"
          }`}
        >
          {statusMessage}
        </p>
      )}
    </>
  );
}
