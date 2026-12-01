"use client";

import { useMemo, useState } from "react";
import { deleteVehicle } from "@/app/admin/actions";
import { EditVehicleDialog, type CategoryOption, type VehicleItem } from "./edit-vehicle-dialog";

const statusConfig: Record<string, { label: string; badge: string }> = {
  AVAILABLE: { label: "Tersedia", badge: "bg-[#DDF8E7] text-[#147C4C]" },
  RENTED: { label: "Disewa", badge: "bg-[#EEF4FF] text-[#245FD4]" },
  MAINTENANCE: { label: "Perawatan", badge: "bg-[#FFF4E5] text-[#B54708]" },
  INACTIVE: { label: "Nonaktif", badge: "bg-[#FDE5E7] text-[#B42318]" },
};

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

type SortKey = "name" | "category" | "year" | "dailyRate" | "status" | "bookings";
type SortDirection = "asc" | "desc";

export function VehicleTable({
  initialVehicles,
  categories,
}: {
  initialVehicles: VehicleItem[];
  categories: CategoryOption[];
}) {
  // State for search & filters
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedTransmission, setSelectedTransmission] = useState("");

  // State for sorting
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDir, setSortDir] = useState<SortDirection>("asc");

  // State for pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // State for editing modal
  const [editingVehicle, setEditingVehicle] = useState<VehicleItem | null>(null);

  // Filtered vehicles
  const filteredVehicles = useMemo(() => {
    return initialVehicles.filter((v) => {
      // Search term
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchName = v.name.toLowerCase().includes(q);
        const matchCat = v.category.name.toLowerCase().includes(q);
        const matchSlug = v.slug.toLowerCase().includes(q);
        const matchYear = String(v.year).includes(q);
        const matchTrans = v.transmission.toLowerCase().includes(q);
        if (!matchName && !matchCat && !matchSlug && !matchYear && !matchTrans) {
          return false;
        }
      }

      // Category filter
      if (selectedCategory && v.categoryId !== selectedCategory) {
        return false;
      }

      // Status filter
      if (selectedStatus && v.status !== selectedStatus) {
        return false;
      }

      // Transmission filter
      if (selectedTransmission && v.transmission !== selectedTransmission) {
        return false;
      }

      return true;
    });
  }, [initialVehicles, search, selectedCategory, selectedStatus, selectedTransmission]);

  // Sorted vehicles
  const sortedVehicles = useMemo(() => {
    if (!sortKey) return filteredVehicles;

    return [...filteredVehicles].sort((a, b) => {
      let valA: string | number = "";
      let valB: string | number = "";

      switch (sortKey) {
        case "name":
          valA = a.name.toLowerCase();
          valB = b.name.toLowerCase();
          break;
        case "category":
          valA = a.category.name.toLowerCase();
          valB = b.category.name.toLowerCase();
          break;
        case "year":
          valA = a.year;
          valB = b.year;
          break;
        case "dailyRate":
          valA = a.dailyRate;
          valB = b.dailyRate;
          break;
        case "status":
          valA = statusConfig[a.status]?.label || a.status;
          valB = statusConfig[b.status]?.label || b.status;
          break;
        case "bookings":
          valA = a._count.bookings;
          valB = b._count.bookings;
          break;
      }

      if (valA < valB) return sortDir === "asc" ? -1 : 1;
      if (valA > valB) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [filteredVehicles, sortKey, sortDir]);

  // Pagination calculation
  const totalItems = sortedVehicles.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedVehicles = sortedVehicles.slice(startIndex, endIndex);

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
    setSelectedCategory("");
    setSelectedStatus("");
    setSelectedTransmission("");
    setSortKey(null);
    setCurrentPage(1);
  }

  const hasActiveFilters = Boolean(
    search || selectedCategory || selectedStatus || selectedTransmission || sortKey
  );

  return (
    <>
      {/* Search and Filters Bar */}
      <section className="mt-6 rounded-xl border border-[#E1E6EC] bg-white p-4 sm:p-5">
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
              placeholder="Cari armada, kategori, transmisi, tahun..."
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

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter kategori"
              className="h-10 rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-medium text-[#414B5D] outline-none focus:border-[#245FD4]"
            >
              <option value="">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter status"
              className="h-10 rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-medium text-[#414B5D] outline-none focus:border-[#245FD4]"
            >
              <option value="">Semua Status</option>
              <option value="AVAILABLE">Tersedia</option>
              <option value="RENTED">Disewa</option>
              <option value="MAINTENANCE">Perawatan</option>
              <option value="INACTIVE">Nonaktif</option>
            </select>

            {/* Transmission Filter */}
            <select
              value={selectedTransmission}
              onChange={(e) => {
                setSelectedTransmission(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter transmisi"
              className="h-10 rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-medium text-[#414B5D] outline-none focus:border-[#245FD4]"
            >
              <option value="">Semua Transmisi</option>
              <option value="Matic">Matic</option>
              <option value="Manual">Manual</option>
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
            <span className="font-semibold text-[#17263B]">{initialVehicles.length}</span> kendaraan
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

      {/* Vehicles Table */}
      <section className="mt-4 overflow-hidden rounded-xl border border-[#E1E6EC] bg-white shadow-xs">
        {sortedVehicles.length ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-white text-xs font-semibold text-[#526177]">
                <tr className="border-b border-[#EDF0F3]">
                  {/* Numbering Header */}
                  <th scope="col" className="w-14 px-4 py-3.5 text-center">
                    No.
                  </th>

                  {/* Kendaraan Header */}
                  <th scope="col" className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("name")}
                      className="group inline-flex items-center gap-1.5 hover:text-[#245FD4]"
                    >
                      <span>Kendaraan</span>
                      <SortIndicator active={sortKey === "name"} dir={sortDir} />
                    </button>
                  </th>

                  {/* Kategori Header */}
                  <th scope="col" className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("category")}
                      className="group inline-flex items-center gap-1.5 hover:text-[#245FD4]"
                    >
                      <span>Kategori</span>
                      <SortIndicator active={sortKey === "category"} dir={sortDir} />
                    </button>
                  </th>

                  {/* Tahun Header */}
                  <th scope="col" className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("year")}
                      className="group inline-flex items-center gap-1.5 hover:text-[#245FD4]"
                    >
                      <span>Tahun</span>
                      <SortIndicator active={sortKey === "year"} dir={sortDir} />
                    </button>
                  </th>

                  {/* Harga / hari Header */}
                  <th scope="col" className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("dailyRate")}
                      className="group inline-flex items-center gap-1.5 hover:text-[#245FD4]"
                    >
                      <span>Harga / hari</span>
                      <SortIndicator active={sortKey === "dailyRate"} dir={sortDir} />
                    </button>
                  </th>

                  {/* Status Header */}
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

                  {/* Booking Header */}
                  <th scope="col" className="px-4 py-3.5 text-center">
                    <button
                      type="button"
                      onClick={() => handleSort("bookings")}
                      className="group inline-flex items-center gap-1.5 hover:text-[#245FD4]"
                    >
                      <span>Booking</span>
                      <SortIndicator active={sortKey === "bookings"} dir={sortDir} />
                    </button>
                  </th>

                  {/* Aksi Header */}
                  <th scope="col" className="px-5 py-3.5 text-right">
                    Aksi
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#EDF0F3]">
                {paginatedVehicles.map((vehicle, index) => {
                  // Calculate continuous numbering across pages
                  const rowNumber = startIndex + index + 1;
                  const statusInfo = statusConfig[vehicle.status] || {
                    label: vehicle.status,
                    badge: "bg-gray-100 text-gray-700",
                  };

                  return (
                    <tr key={vehicle.id} className="transition-colors hover:bg-[#F9FBFE]">
                      {/* Numbering */}
                      <td className="px-4 py-4 text-center font-medium text-[#66758A]">
                        {rowNumber}
                      </td>

                      {/* Kendaraan */}
                      <td className="px-5 py-4">
                        <div className="flex flex-col">
                          <p className="font-semibold text-[#17263B]">{vehicle.name}</p>
                          <p className="mt-0.5 text-xs text-[#66758A]">
                            {vehicle.seats} kursi · {vehicle.transmission}
                            {vehicle.fuel ? ` · ${vehicle.fuel}` : ""}
                          </p>
                        </div>
                      </td>

                      {/* Kategori */}
                      <td className="px-5 py-4 text-[#526177]">
                        <span className="inline-block rounded-md bg-[#F2F5F9] px-2 py-0.5 text-xs font-medium text-[#414B5D]">
                          {vehicle.category.name}
                        </span>
                      </td>

                      {/* Tahun */}
                      <td className="px-4 py-4 text-xs font-medium text-[#526177]">
                        {vehicle.year}
                      </td>

                      {/* Harga / hari */}
                      <td className="px-5 py-4 font-semibold text-[#17263B]">
                        {rupiah.format(vehicle.dailyRate)}
                      </td>

                      {/* Status */}
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${statusInfo.badge}`}
                        >
                          {statusInfo.label}
                        </span>
                      </td>

                      {/* Booking Count */}
                      <td className="px-4 py-4 text-center text-xs font-medium text-[#526177]">
                        <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-[#F0F3F7] px-2 py-0.5 font-semibold text-[#34445B]">
                          {vehicle._count.bookings}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Edit Button */}
                          <button
                            type="button"
                            onClick={() => setEditingVehicle(vehicle)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#D5E1F7] bg-[#EEF4FF] px-2.5 py-1.5 text-xs font-semibold text-[#245FD4] transition-colors hover:bg-[#245FD4] hover:text-white"
                            title="Edit data kendaraan"
                          >
                            <svg
                              className="h-3.5 w-3.5"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                              />
                            </svg>
                            <span>Edit</span>
                          </button>

                          {/* Delete Form */}
                          <form
                            action={deleteVehicle}
                            onSubmit={(e) => {
                              if (!confirm(`Hapus armada "${vehicle.name}" dari sistem?`)) {
                                e.preventDefault();
                              }
                            }}
                          >
                            <input type="hidden" name="id" value={vehicle.id} />
                            <button
                              type="submit"
                              disabled={vehicle._count.bookings > 0}
                              title={
                                vehicle._count.bookings > 0
                                  ? "Tidak dapat dihapus karena memiliki pemesanan aktif atau selesai"
                                  : "Hapus armada"
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-[#F6C5CB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#C23B4A] transition-colors hover:bg-[#FDE5E7] disabled:cursor-not-allowed disabled:border-[#E1E6EC] disabled:bg-[#F8FAFC] disabled:text-[#AEB8C8]"
                            >
                              <svg
                                className="h-3.5 w-3.5"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                              </svg>
                              <span>Hapus</span>
                            </button>
                          </form>
                        </div>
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
                  d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <p className="mt-3 text-base font-semibold text-[#17263B]">
              Tidak ada kendaraan yang sesuai
            </p>
            <p className="mt-1 text-sm text-[#66758A]">
              {hasActiveFilters
                ? "Coba ubah kata kunci pencarian atau sesuaikan opsi filter Anda."
                : "Belum ada armada yang terdaftar di database."}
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
        {sortedVehicles.length > 0 ? (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-[#EDF0F3] bg-white px-5 py-3.5 sm:flex-row">
            <div className="text-xs text-[#66758A]">
              Menampilkan{" "}
              <span className="font-semibold text-[#17263B]">
                {totalItems === 0 ? 0 : startIndex + 1}
              </span>{" "}
              sampai <span className="font-semibold text-[#17263B]">{endIndex}</span> dari{" "}
              <span className="font-semibold text-[#17263B]">{totalItems}</span> kendaraan
            </div>

            {/* Pagination Controls */}
            <div className="flex items-center gap-1">
              {/* Prev Button */}
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-[#DDE5EB] bg-white px-2.5 text-xs font-semibold text-[#526177] hover:bg-[#F2F5F9] disabled:cursor-not-allowed disabled:opacity-40"
              >
                ‹ Prev
              </button>

              {/* Page Number Pills */}
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                // If total pages > 7, do windowing around current page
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

              {/* Next Button */}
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

      {/* Edit Vehicle Dialog Modal */}
      {editingVehicle ? (
        <EditVehicleDialog
          vehicle={editingVehicle}
          categories={categories}
          onClose={() => setEditingVehicle(null)}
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
