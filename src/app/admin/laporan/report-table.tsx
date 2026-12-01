"use client";

import { useMemo, useState } from "react";

export type CompletedBookingReport = {
  id: string;
  code: string;
  startDate: Date | string;
  endDate: Date | string;
  days: number;
  dailyRate: number;
  discountPct: number;
  totalAmount: number;
  dpAmount: number;
  remainder: number;
  note: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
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
    category: {
      name: string;
    };
  };
  payments: {
    id: string;
    type: "DP" | "REMAINDER" | "REFUND";
    amount: number;
    method: "TRANSFER" | "QRIS" | "CASH" | "ONLINE_GATEWAY";
    status: "UNPAID" | "PENDING" | "PAID" | "REFUNDED" | "PARTIALLY_REFUNDED";
    createdAt: Date | string;
  }[];
};

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const methodLabels: Record<string, string> = {
  TRANSFER: "Transfer Bank",
  QRIS: "QRIS",
  CASH: "Tunai",
  ONLINE_GATEWAY: "Midtrans",
};

const paymentTypeLabels: Record<string, string> = {
  DP: "Uang Muka (DP)",
  REMAINDER: "Pelunasan",
  REFUND: "Refund",
};

function formatDate(dateVal: Date | string | null) {
  if (!dateVal) return "-";
  return new Date(dateVal).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function toDateInputValue(dateVal: Date | string) {
  const d = new Date(dateVal);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

type SortKey = "code" | "user" | "vehicle" | "days" | "totalAmount" | "updatedAt";
type SortDir = "asc" | "desc";

export function ReportTable({ initialBookings }: { initialBookings: CompletedBookingReport[] }) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [sortKey, setSortKey] = useState<SortKey>("updatedAt");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [detailItem, setDetailItem] = useState<CompletedBookingReport | null>(null);

  // Unique categories from completed bookings
  const categories = useMemo(() => {
    const set = new Set<string>();
    initialBookings.forEach((b) => {
      if (b.vehicle.category?.name) set.add(b.vehicle.category.name);
    });
    return Array.from(set).sort();
  }, [initialBookings]);

  // Filter
  const filteredBookings = useMemo(() => {
    return initialBookings.filter((b) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchCode = b.code.toLowerCase().includes(q);
        const matchUser = b.user.name.toLowerCase().includes(q);
        const matchEmail = b.user.email.toLowerCase().includes(q);
        const matchVehicle = b.vehicle.name.toLowerCase().includes(q);
        if (!matchCode && !matchUser && !matchEmail && !matchVehicle) return false;
      }

      if (selectedCategory !== "ALL" && b.vehicle.category?.name !== selectedCategory) {
        return false;
      }

      const completedDateStr = toDateInputValue(b.updatedAt);
      if (dateFrom && completedDateStr < dateFrom) return false;
      if (dateTo && completedDateStr > dateTo) return false;

      return true;
    });
  }, [initialBookings, search, selectedCategory, dateFrom, dateTo]);

  // Sort
  const sortedBookings = useMemo(() => {
    return [...filteredBookings].sort((a, b) => {
      let valA: string | number = "";
      let valB: string | number = "";

      switch (sortKey) {
        case "code":
          valA = a.code.toLowerCase();
          valB = b.code.toLowerCase();
          break;
        case "user":
          valA = a.user.name.toLowerCase();
          valB = b.user.name.toLowerCase();
          break;
        case "vehicle":
          valA = a.vehicle.name.toLowerCase();
          valB = b.vehicle.name.toLowerCase();
          break;
        case "days":
          valA = a.days;
          valB = b.days;
          break;
        case "totalAmount":
          valA = a.totalAmount;
          valB = b.totalAmount;
          break;
        case "updatedAt":
          valA = new Date(a.updatedAt).getTime();
          valB = new Date(b.updatedAt).getTime();
          break;
      }

      if (valA < valB) return sortDir === "asc" ? -1 : 1;
      if (valA > valB) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [filteredBookings, sortKey, sortDir]);

  // Metrics based on filtered bookings
  const metrics = useMemo(() => {
    const totalTransactions = filteredBookings.length;
    const totalRevenue = filteredBookings.reduce((acc, b) => acc + b.totalAmount, 0);
    const totalDays = filteredBookings.reduce((acc, b) => acc + b.days, 0);
    const avgRevenue = totalTransactions > 0 ? Math.round(totalRevenue / totalTransactions) : 0;

    return { totalTransactions, totalRevenue, totalDays, avgRevenue };
  }, [filteredBookings]);

  // Pagination
  const totalItems = sortedBookings.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const paginatedBookings = sortedBookings.slice(startIndex, startIndex + pageSize);

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
    setCurrentPage(1);
  }

  function resetFilters() {
    setSearch("");
    setSelectedCategory("ALL");
    setDateFrom("");
    setDateTo("");
    setCurrentPage(1);
  }

  function exportCsv() {
    const headers = [
      "No",
      "Kode Booking",
      "Pelanggan",
      "Email",
      "Kendaraan",
      "Kategori",
      "Tanggal Mulai",
      "Tanggal Kembali",
      "Durasi (Hari)",
      "Total Pendapatan (IDR)",
      "Tanggal Selesai",
    ];

    const rows = sortedBookings.map((b, idx) => [
      idx + 1,
      b.code,
      `"${b.user.name.replace(/"/g, '""')}"`,
      b.user.email,
      `"${b.vehicle.name.replace(/"/g, '""')}"`,
      `"${(b.vehicle.category?.name ?? "-").replace(/"/g, '""')}"`,
      formatDate(b.startDate),
      formatDate(b.endDate),
      b.days,
      b.totalAmount,
      formatDate(b.updatedAt),
    ]);

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `laporan-rentgo-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function renderSortIcon(key: SortKey) {
    if (sortKey !== key) {
      return (
        <svg className="h-3.5 w-3.5 text-[#A0AEC0]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 15l5 5 5-5M7 9l5-5 5 5" />
        </svg>
      );
    }
    return sortDir === "asc" ? (
      <svg className="h-3.5 w-3.5 text-[#245FD4]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
      </svg>
    ) : (
      <svg className="h-3.5 w-3.5 text-[#245FD4]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
      </svg>
    );
  }

  const hasActiveFilter = search.trim() !== "" || selectedCategory !== "ALL" || dateFrom !== "" || dateTo !== "";

  return (
    <div className="mt-6 space-y-6">
      {/* Metric Strip */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-5">
          <p className="text-xs font-medium text-[#66758A]">Transaksi Selesai</p>
          <p className="mt-2 text-2xl font-bold text-[#17263B]">{metrics.totalTransactions}</p>
          <p className="mt-1 text-[11px] text-[#8A94A6]">Booking berstatus Selesai</p>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-5">
          <p className="text-xs font-medium text-[#66758A]">Total Pendapatan</p>
          <p className="mt-2 text-2xl font-bold text-[#137333]">{rupiah.format(metrics.totalRevenue)}</p>
          <p className="mt-1 text-[11px] text-[#8A94A6]">Akumulasi nilai sewa selesai</p>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-5">
          <p className="text-xs font-medium text-[#66758A]">Total Hari Sewa</p>
          <p className="mt-2 text-2xl font-bold text-[#245FD4]">{metrics.totalDays} hari</p>
          <p className="mt-1 text-[11px] text-[#8A94A6]">Akumulasi durasi penyewaan</p>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-5">
          <p className="text-xs font-medium text-[#66758A]">Rata-rata / Transaksi</p>
          <p className="mt-2 text-2xl font-bold text-[#17263B]">{rupiah.format(metrics.avgRevenue)}</p>
          <p className="mt-1 text-[11px] text-[#8A94A6]">Nilai rata-rata per booking</p>
        </div>
      </section>

      {/* Filters & Export Card */}
      <section className="rounded-xl border border-[#E1E6EC] bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {/* Search */}
            <div>
              <label className="block text-[11px] font-semibold text-[#526177]">Cari Transaksi</label>
              <div className="relative mt-1">
                <svg
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A94A6]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="M21 21l-4.35-4.35" />
                </svg>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Kode, pelanggan, armada..."
                  className="h-9 w-full rounded-lg border border-[#DDE5EB] bg-white pl-9 pr-3 text-xs text-[#17263B] placeholder:text-[#8A94A6] outline-none focus:border-[#245FD4]"
                />
              </div>
            </div>

            {/* Category filter */}
            <div>
              <label className="block text-[11px] font-semibold text-[#526177]">Kategori Armada</label>
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setCurrentPage(1);
                }}
                className="mt-1 h-9 w-full rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs text-[#17263B] outline-none focus:border-[#245FD4]"
              >
                <option value="ALL">Semua Kategori</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Date From */}
            <div>
              <label className="block text-[11px] font-semibold text-[#526177]">Dari Tanggal Selesai</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setCurrentPage(1);
                }}
                className="mt-1 h-9 w-full rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs text-[#17263B] outline-none focus:border-[#245FD4]"
              />
            </div>

            {/* Date To */}
            <div>
              <label className="block text-[11px] font-semibold text-[#526177]">Sampai Tanggal Selesai</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setCurrentPage(1);
                }}
                className="mt-1 h-9 w-full rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs text-[#17263B] outline-none focus:border-[#245FD4]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 lg:pt-0">
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-9 items-center rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-semibold text-[#526177] hover:bg-[#F2F5F9]"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              disabled={sortedBookings.length === 0}
              onClick={exportCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#245FD4] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V3" />
              </svg>
              Ekspor CSV
            </button>
          </div>
        </div>
      </section>

      {/* Table Section */}
      <section className="overflow-hidden rounded-xl border border-[#E1E6EC] bg-white">
        <div className="flex flex-col gap-2 border-b border-[#EDF0F3] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-[#17263B]">Riwayat Transaksi Selesai ({totalItems})</h2>
            <p className="mt-0.5 text-xs text-[#66758A]">
              Daftar booking dari menu Pemesanan yang telah berstatus <span className="font-semibold text-[#137333]">Selesai</span>.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#526177]">
            <span>Tampilkan:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="h-8 rounded-lg border border-[#DDE5EB] bg-white px-2 text-xs font-medium text-[#17263B] outline-none focus:border-[#245FD4]"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
            <span>baris</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-[#EDF0F3] bg-white text-xs font-semibold text-[#526177]">
              <tr>
                <th className="w-12 px-4 py-3.5 text-center">No.</th>
                <th className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort("code")}
                    className="inline-flex items-center gap-1 hover:text-[#17263B]"
                  >
                    Kode Booking {renderSortIcon("code")}
                  </button>
                </th>
                <th className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort("user")}
                    className="inline-flex items-center gap-1 hover:text-[#17263B]"
                  >
                    Pelanggan {renderSortIcon("user")}
                  </button>
                </th>
                <th className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort("vehicle")}
                    className="inline-flex items-center gap-1 hover:text-[#17263B]"
                  >
                    Armada {renderSortIcon("vehicle")}
                  </button>
                </th>
                <th className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort("days")}
                    className="inline-flex items-center gap-1 hover:text-[#17263B]"
                  >
                    Periode Sewa {renderSortIcon("days")}
                  </button>
                </th>
                <th className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort("totalAmount")}
                    className="inline-flex items-center gap-1 hover:text-[#17263B]"
                  >
                    Total Pendapatan {renderSortIcon("totalAmount")}
                  </button>
                </th>
                <th className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort("updatedAt")}
                    className="inline-flex items-center gap-1 hover:text-[#17263B]"
                  >
                    Tanggal Selesai {renderSortIcon("updatedAt")}
                  </button>
                </th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF0F3]">
              {paginatedBookings.length > 0 ? (
                paginatedBookings.map((booking, index) => {
                  const rowNumber = startIndex + index + 1;
                  return (
                    <tr key={booking.id} className="transition-colors hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3.5 text-center text-xs font-medium text-[#66758A]">
                        {rowNumber}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-semibold text-[#245FD4]">{booking.code}</span>
                        <div className="mt-0.5">
                          <span className="inline-flex items-center rounded-full bg-[#E6F4EA] px-2 py-0.5 text-[10px] font-semibold text-[#137333]">
                            Selesai
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#17263B]">{booking.user.name}</p>
                        <p className="text-xs text-[#66758A]">{booking.user.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#17263B]">{booking.vehicle.name}</p>
                        <p className="text-xs text-[#66758A]">{booking.vehicle.category?.name ?? "-"}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-medium text-[#17263B]">
                          {formatDate(booking.startDate)} – {formatDate(booking.endDate)}
                        </p>
                        <p className="text-[11px] text-[#66758A]">{booking.days} hari</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-[#17263B]">{rupiah.format(booking.totalAmount)}</p>
                        {booking.discountPct > 0 && (
                          <p className="text-[11px] text-[#137333]">Diskon {booking.discountPct}%</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#526177]">
                        {formatDate(booking.updatedAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setDetailItem(booking)}
                          className="rounded-lg border border-[#DDE5EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#245FD4] transition-colors hover:bg-[#EAF1FF]"
                        >
                          Detail
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center">
                    <p className="text-sm font-semibold text-[#17263B]">Belum ada transaksi selesai</p>
                    <p className="mt-1 text-xs text-[#66758A]">
                      {hasActiveFilter
                        ? "Tidak ada data laporan yang cocok dengan filter yang dipilih."
                        : "Transaksi yang statusnya diubah menjadi Selesai di menu Pemesanan akan otomatis masuk ke sini."}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalItems > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-[#EDF0F3] px-5 py-3.5 sm:flex-row">
            <p className="text-xs text-[#66758A]">
              Menampilkan <span className="font-semibold text-[#17263B]">{startIndex + 1}</span>–
              <span className="font-semibold text-[#17263B]">{Math.min(startIndex + pageSize, totalItems)}</span> dari{" "}
              <span className="font-semibold text-[#17263B]">{totalItems}</span> transaksi
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safeCurrentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="h-8 rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-semibold text-[#526177] hover:bg-[#F2F5F9] disabled:opacity-40"
              >
                ‹ Sebelumnya
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((p) => p === 1 || p === totalPages || Math.abs(p - safeCurrentPage) <= 1)
                .map((page, idx, arr) => {
                  const prev = arr[idx - 1];
                  return (
                    <span key={page} className="inline-flex items-center gap-1">
                      {prev && page - prev > 1 && <span className="px-1 text-xs text-[#8A94A6]">...</span>}
                      <button
                        type="button"
                        onClick={() => setCurrentPage(page)}
                        className={`h-8 min-w-[32px] rounded-lg px-2 text-xs font-semibold transition-colors ${
                          safeCurrentPage === page
                            ? "bg-[#245FD4] text-white"
                            : "border border-[#DDE5EB] bg-white text-[#526177] hover:bg-[#F2F5F9]"
                        }`}
                      >
                        {page}
                      </button>
                    </span>
                  );
                })}
              <button
                type="button"
                disabled={safeCurrentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="h-8 rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-semibold text-[#526177] hover:bg-[#F2F5F9] disabled:opacity-40"
              >
                Berikutnya ›
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Detail Transaction Modal */}
      {detailItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[#E1E6EC] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#EDF0F3] pb-4">
              <div>
                <p className="text-xs font-semibold text-[#245FD4]">{detailItem.code}</p>
                <h3 className="mt-0.5 text-lg font-bold text-[#17263B]">Rincian Laporan Transaksi</h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="grid h-8 w-8 place-items-center rounded-lg text-lg text-[#526177] hover:bg-[#F2F5F9]"
                aria-label="Tutup detail"
              >
                ×
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#EDF0F3] p-4">
                <div>
                  <p className="text-[#66758A]">Pelanggan</p>
                  <p className="mt-0.5 font-semibold text-[#17263B]">{detailItem.user.name}</p>
                  <p className="text-[#66758A]">{detailItem.user.email}</p>
                  {detailItem.user.phone && <p className="text-[#66758A]">{detailItem.user.phone}</p>}
                </div>
                <div>
                  <p className="text-[#66758A]">Armada Disewa</p>
                  <p className="mt-0.5 font-semibold text-[#17263B]">{detailItem.vehicle.name}</p>
                  <p className="text-[#66758A]">{detailItem.vehicle.category?.name ?? "-"}</p>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-[#EDF0F3] p-4">
                <div className="flex justify-between">
                  <span className="text-[#66758A]">Periode Sewa</span>
                  <span className="font-semibold text-[#17263B]">
                    {formatDate(detailItem.startDate)} – {formatDate(detailItem.endDate)} ({detailItem.days} hari)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#66758A]">Tarif Harian</span>
                  <span className="font-medium text-[#17263B]">{rupiah.format(detailItem.dailyRate)} / hari</span>
                </div>
                {detailItem.discountPct > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#66758A]">Diskon Sewa</span>
                    <span className="font-medium text-[#137333]">{detailItem.discountPct}%</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#EDF0F3] pt-2">
                  <span className="font-semibold text-[#17263B]">Total Pendapatan</span>
                  <span className="text-sm font-bold text-[#137333]">{rupiah.format(detailItem.totalAmount)}</span>
                </div>
              </div>

              <div>
                <p className="mb-2 font-semibold text-[#17263B]">Riwayat Pembayaran ({detailItem.payments.length})</p>
                {detailItem.payments.length > 0 ? (
                  <div className="divide-y divide-[#EDF0F3] rounded-xl border border-[#EDF0F3]">
                    {detailItem.payments.map((p) => (
                      <div key={p.id} className="flex items-center justify-between px-3.5 py-2.5">
                        <div>
                          <p className="font-semibold text-[#17263B]">
                            {paymentTypeLabels[p.type] ?? p.type}
                          </p>
                          <p className="text-[11px] text-[#66758A]">
                            {methodLabels[p.method] ?? p.method} • {formatDate(p.createdAt)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-[#17263B]">{rupiah.format(p.amount)}</p>
                          <span className="text-[10px] font-semibold text-[#137333]">{p.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl border border-[#EDF0F3] px-3.5 py-3 text-[#66758A]">
                    Belum ada catatan pembayaran terlampir.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex justify-end border-t border-[#EDF0F3] pt-4">
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="h-9 rounded-lg bg-[#245FD4] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
