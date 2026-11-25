"use client";

import { useMemo, useState } from "react";
import { BookingDetailModal, type BookingItem } from "./booking-detail-modal";

const statusConfig: Record<BookingItem["status"], { label: string; badge: string }> = {
  PENDING_PAYMENT: { label: "Menunggu Pembayaran", badge: "bg-[#FFF4E5] text-[#B54708]" },
  AWAITING_VERIFICATION: { label: "Menunggu Verifikasi", badge: "bg-[#EAF1FF] text-[#245FD4]" },
  CONFIRMED: { label: "Dikonfirmasi", badge: "bg-[#DDF8E7] text-[#147C4C]" },
  ACTIVE: { label: "Sedang Berjalan", badge: "bg-[#F3E8FF] text-[#7E22CE]" },
  COMPLETED: { label: "Selesai", badge: "bg-[#E6F4EA] text-[#137333]" },
  CANCELLED: { label: "Dibatalkan", badge: "bg-[#FDE5E7] text-[#B42318]" },
  REJECTED: { label: "Ditolak", badge: "bg-[#FEE4E2] text-[#D92D20]" },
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

type SortKey = "code" | "user" | "vehicle" | "startDate" | "totalAmount" | "status" | "createdAt";
type SortDirection = "asc" | "desc";

export function BookingTable({ initialBookings }: { initialBookings: BookingItem[] }) {
  // State for search & filters
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  // State for sorting
  const [sortKey, setSortKey] = useState<SortKey | null>("createdAt");
  const [sortDir, setSortDir] = useState<SortDirection>("desc");

  // State for pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Selected booking for modal
  const [selectedBooking, setSelectedBooking] = useState<BookingItem | null>(null);

  // Stats calculation
  const stats = useMemo(() => {
    return {
      total: initialBookings.length,
      pending: initialBookings.filter(
        (b) => b.status === "AWAITING_VERIFICATION" || b.status === "PENDING_PAYMENT"
      ).length,
      active: initialBookings.filter((b) => b.status === "ACTIVE" || b.status === "CONFIRMED").length,
      completed: initialBookings.filter((b) => b.status === "COMPLETED").length,
    };
  }, [initialBookings]);

  // Filtered bookings
  const filteredBookings = useMemo(() => {
    return initialBookings.filter((b) => {
      // Search term
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchCode = b.code.toLowerCase().includes(q);
        const matchUser = b.user.name.toLowerCase().includes(q);
        const matchEmail = b.user.email.toLowerCase().includes(q);
        const matchVehicle = b.vehicle.name.toLowerCase().includes(q);
        if (!matchCode && !matchUser && !matchEmail && !matchVehicle) {
          return false;
        }
      }

      // Status filter
      if (selectedStatus && b.status !== selectedStatus) {
        return false;
      }

      return true;
    });
  }, [initialBookings, search, selectedStatus]);

  // Sorted bookings
  const sortedBookings = useMemo(() => {
    if (!sortKey) return filteredBookings;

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
        case "startDate":
          valA = new Date(a.startDate).getTime();
          valB = new Date(b.startDate).getTime();
          break;
        case "totalAmount":
          valA = a.totalAmount;
          valB = b.totalAmount;
          break;
        case "status":
          valA = statusConfig[a.status]?.label || a.status;
          valB = statusConfig[b.status]?.label || b.status;
          break;
        case "createdAt":
          valA = new Date(a.createdAt).getTime();
          valB = new Date(b.createdAt).getTime();
          break;
      }

      if (valA < valB) return sortDir === "asc" ? -1 : 1;
      if (valA > valB) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [filteredBookings, sortKey, sortDir]);

  // Pagination calculation
  const totalItems = sortedBookings.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedBookings = sortedBookings.slice(startIndex, endIndex);

  // Sort handler
  function handleSort(key: SortKey) {
    if (sortKey === key) {
      if (sortDir === "asc") {
        setSortDir("desc");
      } else {
        setSortKey(null);
        setSortDir("asc");
      }
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  // Reset all filters
  function resetFilters() {
    setSearch("");
    setSelectedStatus("");
    setSortKey("createdAt");
    setSortDir("desc");
    setCurrentPage(1);
  }

  const hasActiveFilters = Boolean(search || selectedStatus);

  return (
    <>
      {/* Quick Statistics Strip */}
      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-4">
          <p className="text-xs font-medium text-[#66758A]">Total Pemesanan</p>
          <p className="mt-1 text-2xl font-bold text-[#17263B]">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-4">
          <p className="text-xs font-medium text-[#66758A]">Perlu Tindakan</p>
          <p className="mt-1 text-2xl font-bold text-[#B54708]">{stats.pending}</p>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-4">
          <p className="text-xs font-medium text-[#66758A]">Aktif / Berjalan</p>
          <p className="mt-1 text-2xl font-bold text-[#7E22CE]">{stats.active}</p>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-4">
          <p className="text-xs font-medium text-[#66758A]">Selesai</p>
          <p className="mt-1 text-2xl font-bold text-[#147C4C]">{stats.completed}</p>
        </div>
      </section>

      {/* Search and Filters Bar */}
      <section className="mt-4 rounded-xl border border-[#E1E6EC] bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Input */}
          <div className="relative min-w-0 flex-1 sm:max-w-md">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#8A94A6]">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </span>
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari kode booking, nama pemesan, email, armada..."
              className="h-10 w-full rounded-lg border border-[#DDE5EB] bg-white pl-9 pr-9 text-sm text-[#17263B] placeholder:text-[#8A94A6] outline-none transition-colors focus:border-[#245FD4]"
            />
            {search ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCurrentPage(1);
                }}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#8A94A6] hover:text-[#17263B]"
                title="Hapus pencarian"
              >
                ×
              </button>
            ) : null}
          </div>

          {/* Filter Dropdown */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter status booking"
              className="h-10 rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-medium text-[#414B5D] outline-none focus:border-[#245FD4]"
            >
              <option value="">Semua Status</option>
              <option value="PENDING_PAYMENT">Menunggu Pembayaran</option>
              <option value="AWAITING_VERIFICATION">Menunggu Verifikasi</option>
              <option value="CONFIRMED">Dikonfirmasi</option>
              <option value="ACTIVE">Sedang Berjalan</option>
              <option value="COMPLETED">Selesai</option>
              <option value="CANCELLED">Dibatalkan</option>
              <option value="REJECTED">Ditolak</option>
            </select>

            {/* Reset Filters Button */}
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-semibold text-[#526177] hover:bg-[#EEF4FF] hover:text-[#245FD4]"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                Reset
              </button>
            ) : null}
          </div>
        </div>

        {/* Info Strip */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF0F3] pt-3 text-xs text-[#66758A]">
          <div>
            Menampilkan <span className="font-semibold text-[#17263B]">{totalItems}</span> dari total{" "}
            <span className="font-semibold text-[#17263B]">{initialBookings.length}</span> pemesanan
            {hasActiveFilters && " (difilter)"}
          </div>

          <div className="flex items-center gap-2">
            <span>Per halaman:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              aria-label="Baris per halaman"
              className="rounded border border-[#DDE5EB] bg-white px-2 py-1 text-xs text-[#17263B] outline-none focus:border-[#245FD4]"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>
      </section>

      {/* Bookings Table */}
      <section className="mt-4 overflow-hidden rounded-xl border border-[#E1E6EC] bg-white shadow-xs">
        {sortedBookings.length ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-white text-xs font-semibold text-[#526177]">
                <tr className="border-b border-[#EDF0F3]">
                  {/* Numbering Header */}
                  <th scope="col" className="w-14 px-4 py-3.5 text-center">
                    No.
                  </th>

                  {/* Kode Booking */}
                  <th scope="col" className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("code")}
                      className="group inline-flex items-center gap-1.5 hover:text-[#245FD4]"
                    >
                      <span>Kode</span>
                      <SortIndicator active={sortKey === "code"} dir={sortDir} />
                    </button>
                  </th>

                  {/* Pelanggan */}
                  <th scope="col" className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("user")}
                      className="group inline-flex items-center gap-1.5 hover:text-[#245FD4]"
                    >
                      <span>Pelanggan</span>
                      <SortIndicator active={sortKey === "user"} dir={sortDir} />
                    </button>
                  </th>

                  {/* Kendaraan */}
                  <th scope="col" className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("vehicle")}
                      className="group inline-flex items-center gap-1.5 hover:text-[#245FD4]"
                    >
                      <span>Kendaraan</span>
                      <SortIndicator active={sortKey === "vehicle"} dir={sortDir} />
                    </button>
                  </th>

                  {/* Periode Sewa */}
                  <th scope="col" className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("startDate")}
                      className="group inline-flex items-center gap-1.5 hover:text-[#245FD4]"
                    >
                      <span>Periode Sewa</span>
                      <SortIndicator active={sortKey === "startDate"} dir={sortDir} />
                    </button>
                  </th>

                  {/* Total Biaya */}
                  <th scope="col" className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("totalAmount")}
                      className="group inline-flex items-center gap-1.5 hover:text-[#245FD4]"
                    >
                      <span>Total</span>
                      <SortIndicator active={sortKey === "totalAmount"} dir={sortDir} />
                    </button>
                  </th>

                  {/* Status */}
                  <th scope="col" className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("status")}
                      className="group inline-flex items-center gap-1.5 hover:text-[#245FD4]"
                    >
                      <span>Status</span>
                      <SortIndicator active={sortKey === "status"} dir={sortDir} />
                    </button>
                  </th>

                  {/* Aksi */}
                  <th scope="col" className="px-5 py-3.5 text-right">
                    Aksi
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#EDF0F3]">
                {paginatedBookings.map((booking, index) => {
                  const rowNumber = startIndex + index + 1;
                  const statusInfo = statusConfig[booking.status] || {
                    label: booking.status,
                    badge: "bg-gray-100 text-gray-700",
                  };

                  return (
                    <tr key={booking.id} className="transition-colors hover:bg-[#F9FBFE]">
                      {/* Numbering */}
                      <td className="px-4 py-4 text-center font-medium text-[#66758A]">
                        {rowNumber}
                      </td>

                      {/* Kode Booking */}
                      <td className="px-5 py-4 font-bold text-[#245FD4]">
                        {booking.code}
                      </td>

                      {/* Pelanggan */}
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#17263B]">{booking.user.name}</p>
                        <p className="text-xs text-[#66758A]">{booking.user.email}</p>
                      </td>

                      {/* Kendaraan */}
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#17263B]">{booking.vehicle.name}</p>
                        <p className="text-xs text-[#66758A]">
                          {booking.vehicle.category.name} · {booking.vehicle.transmission}
                        </p>
                      </td>

                      {/* Periode Sewa */}
                      <td className="px-5 py-4 text-xs">
                        <p className="font-medium text-[#17263B]">
                          {formatDate(booking.startDate)} – {formatDate(booking.endDate)}
                        </p>
                        <p className="mt-0.5 text-[#66758A]">{booking.days} hari sewa</p>
                      </td>

                      {/* Total Biaya */}
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#17263B]">
                          {rupiah.format(booking.totalAmount)}
                        </p>
                        <p className="text-[11px] text-[#66758A]">
                          DP: {rupiah.format(booking.dpAmount)}
                        </p>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${statusInfo.badge}`}
                        >
                          {statusInfo.label}
                        </span>
                      </td>

                      {/* Aksi */}
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedBooking(booking)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D5E1F7] bg-[#EEF4FF] px-3 py-1.5 text-xs font-semibold text-[#245FD4] transition-colors hover:bg-[#245FD4] hover:text-white"
                        >
                          <span>Tinjau & Kelola</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-5 py-12 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#F2F5F9] text-[#66758A]">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </div>
            <p className="mt-3 text-base font-semibold text-[#17263B]">
              Data pemesanan tidak ditemukan
            </p>
            <p className="mt-1 text-sm text-[#66758A]">
              {hasActiveFilters
                ? "Coba ubah kata kunci pencarian atau sesuaikan opsi filter status."
                : "Belum ada pesanan penyewaan yang masuk ke sistem."}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 rounded-lg bg-[#245FD4] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E50B3]"
              >
                Bersihkan Filter & Pencarian
              </button>
            ) : null}
          </div>
        )}

        {/* Pagination Footer */}
        {sortedBookings.length > 0 ? (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-[#EDF0F3] bg-white px-5 py-3.5 sm:flex-row">
            <div className="text-xs text-[#66758A]">
              Menampilkan{" "}
              <span className="font-semibold text-[#17263B]">
                {totalItems === 0 ? 0 : startIndex + 1}
              </span>{" "}
              sampai <span className="font-semibold text-[#17263B]">{endIndex}</span> dari{" "}
              <span className="font-semibold text-[#17263B]">{totalItems}</span> pemesanan
            </div>

            {/* Pagination Controls */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-[#DDE5EB] bg-white px-2.5 text-xs font-semibold text-[#526177] hover:bg-[#F2F5F9] disabled:cursor-not-allowed disabled:opacity-40"
              >
                ‹ Prev
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                if (
                  totalPages > 7 &&
                  page !== 1 &&
                  page !== totalPages &&
                  Math.abs(page - safePage) > 1
                ) {
                  if (page === 2 || page === totalPages - 1) {
                    return (
                      <span key={page} className="px-1 text-xs text-[#8A94A6]">
                        …
                      </span>
                    );
                  }
                  return null;
                }

                const isActive = page === safePage;
                return (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`h-8 min-w-8 rounded-md px-2 text-xs font-semibold transition-colors ${
                      isActive
                        ? "bg-[#245FD4] text-white"
                        : "border border-[#DDE5EB] bg-white text-[#526177] hover:bg-[#F2F5F9]"
                    }`}
                  >
                    {page}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-[#DDE5EB] bg-white px-2.5 text-xs font-semibold text-[#526177] hover:bg-[#F2F5F9] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next ›
              </button>
            </div>
          </div>
        ) : null}
      </section>

      {/* Booking Detail & Management Modal */}
      {selectedBooking ? (
        <BookingDetailModal
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
        />
      ) : null}
    </>
  );
}

function SortIndicator({ active, dir }: { active: boolean; dir: SortDirection }) {
  if (!active) {
    return (
      <span className="text-[#AEB8C8] group-hover:text-[#526177]" title="Urutkan">
        ↕
      </span>
    );
  }
  return (
    <span className="font-bold text-[#245FD4]" title={dir === "asc" ? "Menaik" : "Menurun"}>
      {dir === "asc" ? "↑" : "↓"}
    </span>
  );
}
