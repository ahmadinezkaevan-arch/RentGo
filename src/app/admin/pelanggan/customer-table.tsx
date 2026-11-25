"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleCustomerActive } from "@/app/admin/actions";
import { CustomerDetailModal, type CustomerItem } from "./customer-detail-modal";

function formatDate(dateVal: Date | string | null) {
  if (!dateVal) return "-";
  return new Date(dateVal).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

type SortKey = "name" | "email" | "phone" | "bookings" | "createdAt" | "status";
type SortDirection = "asc" | "desc";

export function CustomerTable({ initialCustomers }: { initialCustomers: CustomerItem[] }) {
  // State for search & filters
  const [search, setSearch] = useState("");
  const [selectedActive, setSelectedActive] = useState("");
  const [selectedDocFilter, setSelectedDocFilter] = useState("");

  // State for sorting
  const [sortKey, setSortKey] = useState<SortKey | null>("createdAt");
  const [sortDir, setSortDir] = useState<SortDirection>("desc");

  // State for pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Selected customer for modal
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerItem | null>(null);

  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const router = useRouter();

  // Statistics calculation
  const stats = useMemo(() => {
    const verifiedKtp = initialCustomers.filter((c) =>
      c.identityDocs.some((d) => d.type === "KTP" && d.status === "VERIFIED")
    ).length;

    return {
      total: initialCustomers.length,
      active: initialCustomers.filter((c) => c.isActive).length,
      inactive: initialCustomers.filter((c) => !c.isActive).length,
      verifiedDocs: verifiedKtp,
    };
  }, [initialCustomers]);

  // Filtered customers
  const filteredCustomers = useMemo(() => {
    return initialCustomers.filter((c) => {
      // Search term
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchName = c.name.toLowerCase().includes(q);
        const matchEmail = c.email.toLowerCase().includes(q);
        const matchPhone = c.phone ? c.phone.toLowerCase().includes(q) : false;
        const matchAddress = c.address ? c.address.toLowerCase().includes(q) : false;
        if (!matchName && !matchEmail && !matchPhone && !matchAddress) {
          return false;
        }
      }

      // Status Akun filter
      if (selectedActive !== "") {
        const isActiveFilter = selectedActive === "active";
        if (c.isActive !== isActiveFilter) return false;
      }

      // Dokumen filter
      if (selectedDocFilter !== "") {
        const hasVerifiedKtp = c.identityDocs.some((d) => d.type === "KTP" && d.status === "VERIFIED");
        const hasPending = c.identityDocs.some((d) => d.status === "PENDING");

        if (selectedDocFilter === "complete") {
          if (!hasVerifiedKtp) return false;
        } else if (selectedDocFilter === "pending") {
          if (!hasPending) return false;
        } else if (selectedDocFilter === "incomplete") {
          if (hasVerifiedKtp) return false;
        }
      }

      return true;
    });
  }, [initialCustomers, search, selectedActive, selectedDocFilter]);

  // Sorted customers
  const sortedCustomers = useMemo(() => {
    if (!sortKey) return filteredCustomers;

    return [...filteredCustomers].sort((a, b) => {
      let valA: string | number = "";
      let valB: string | number = "";

      switch (sortKey) {
        case "name":
          valA = a.name.toLowerCase();
          valB = b.name.toLowerCase();
          break;
        case "email":
          valA = a.email.toLowerCase();
          valB = b.email.toLowerCase();
          break;
        case "phone":
          valA = a.phone || "";
          valB = b.phone || "";
          break;
        case "bookings":
          valA = a._count.bookings;
          valB = b._count.bookings;
          break;
        case "status":
          valA = a.isActive ? 1 : 0;
          valB = b.isActive ? 1 : 0;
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
  }, [filteredCustomers, sortKey, sortDir]);

  // Pagination calculation
  const totalItems = sortedCustomers.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedCustomers = sortedCustomers.slice(startIndex, endIndex);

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

  function handleQuickToggle(customer: CustomerItem) {
    const actionLabel = customer.isActive ? "menonaktifkan" : "mengaktifkan";
    if (!confirm(`Konfirmasi: apakah Anda ingin ${actionLabel} akun ${customer.name}?`)) {
      return;
    }

    setPendingId(customer.id);
    startTransition(async () => {
      try {
        const formData = new FormData();
        formData.set("id", customer.id);
        formData.set("active", String(!customer.isActive));
        await toggleCustomerActive(formData);
        router.refresh();
      } finally {
        setPendingId(null);
      }
    });
  }

  function resetFilters() {
    setSearch("");
    setSelectedActive("");
    setSelectedDocFilter("");
    setSortKey("createdAt");
    setSortDir("desc");
    setCurrentPage(1);
  }

  const hasActiveFilters = Boolean(search || selectedActive !== "" || selectedDocFilter !== "");

  return (
    <>
      {/* Quick Statistics Strip */}
      <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-4">
          <p className="text-xs font-medium text-[#66758A]">Total Pelanggan</p>
          <p className="mt-1 text-2xl font-bold text-[#17263B]">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-4">
          <p className="text-xs font-medium text-[#66758A]">Akun Aktif</p>
          <p className="mt-1 text-2xl font-bold text-[#147C4C]">{stats.active}</p>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-4">
          <p className="text-xs font-medium text-[#66758A]">KTP Terverifikasi</p>
          <p className="mt-1 text-2xl font-bold text-[#245FD4]">{stats.verifiedDocs}</p>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-4">
          <p className="text-xs font-medium text-[#66758A]">Akun Dinonaktifkan</p>
          <p className="mt-1 text-2xl font-bold text-[#B42318]">{stats.inactive}</p>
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
              placeholder="Cari nama, email, nomor HP, alamat domisili..."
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
            {/* Status Akun */}
            <select
              value={selectedActive}
              onChange={(e) => {
                setSelectedActive(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter status akun"
              className="h-10 rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-medium text-[#414B5D] outline-none focus:border-[#245FD4]"
            >
              <option value="">Semua Status Akun</option>
              <option value="active">Akun Aktif</option>
              <option value="inactive">Dinonaktifkan</option>
            </select>

            {/* Dokumen Filter */}
            <select
              value={selectedDocFilter}
              onChange={(e) => {
                setSelectedDocFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter status dokumen identitas"
              className="h-10 rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-medium text-[#414B5D] outline-none focus:border-[#245FD4]"
            >
              <option value="">Semua Dokumen</option>
              <option value="complete">KTP Lengkap (Terverifikasi)</option>
              <option value="pending">KTP Pending Review</option>
              <option value="incomplete">Belum Unggah / Terverifikasi</option>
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
            <span className="font-semibold text-[#17263B]">{initialCustomers.length}</span> pelanggan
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

      {/* Customer Table */}
      <section className="mt-4 overflow-hidden rounded-xl border border-[#E1E6EC] bg-white shadow-xs">
        {sortedCustomers.length ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-white text-xs font-semibold text-[#526177]">
                <tr className="border-b border-[#EDF0F3]">
                  {/* Numbering Header */}
                  <th scope="col" className="w-14 px-4 py-3.5 text-center">
                    No.
                  </th>

                  {/* Pelanggan */}
                  <th scope="col" className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("name")}
                      className="group inline-flex items-center gap-1.5 hover:text-[#245FD4]"
                    >
                      <span>Pelanggan</span>
                      <SortIndicator active={sortKey === "name"} dir={sortDir} />
                    </button>
                  </th>

                  {/* Kontak */}
                  <th scope="col" className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("phone")}
                      className="group inline-flex items-center gap-1.5 hover:text-[#245FD4]"
                    >
                      <span>Kontak & Alamat</span>
                      <SortIndicator active={sortKey === "phone"} dir={sortDir} />
                    </button>
                  </th>

                  {/* Status Dokumen */}
                  <th scope="col" className="px-5 py-3.5">
                    Dokumen KTP
                  </th>

                  {/* Riwayat Sewa */}
                  <th scope="col" className="px-4 py-3.5 text-center">
                    <button
                      type="button"
                      onClick={() => handleSort("bookings")}
                      className="group inline-flex items-center gap-1.5 hover:text-[#245FD4]"
                    >
                      <span>Total Booking</span>
                      <SortIndicator active={sortKey === "bookings"} dir={sortDir} />
                    </button>
                  </th>

                  {/* Status Akun */}
                  <th scope="col" className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("status")}
                      className="group inline-flex items-center gap-1.5 hover:text-[#245FD4]"
                    >
                      <span>Status Akun</span>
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
                {paginatedCustomers.map((customer, index) => {
                  const rowNumber = startIndex + index + 1;
                  const verifiedDocs = customer.identityDocs.filter((d) => d.status === "VERIFIED");
                  const pendingDocs = customer.identityDocs.filter((d) => d.status === "PENDING");

                  return (
                    <tr key={customer.id} className="transition-colors hover:bg-[#F9FBFE]">
                      {/* Numbering */}
                      <td className="px-4 py-4 text-center font-medium text-[#66758A]">
                        {rowNumber}
                      </td>

                      {/* Nama Pelanggan */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#EBF1FC] text-xs font-bold text-[#245FD4]">
                            {customer.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-[#17263B]">{customer.name}</p>
                            <p className="text-xs text-[#66758A]">{customer.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Kontak & Alamat */}
                      <td className="px-5 py-4 text-xs text-[#526177]">
                        <p className="font-medium text-[#17263B]">
                          {customer.phone || <span className="text-[#8A94A6]">Tidak ada nomor</span>}
                        </p>
                        <p className="mt-0.5 line-clamp-1 text-[#66758A]">
                          {customer.address || "Belum ada alamat"}
                        </p>
                      </td>

                      {/* Dokumen Identitas */}
                      <td className="px-5 py-4 text-xs">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {customer.identityDocs.some((d) => d.type === "KTP" && d.status === "VERIFIED") ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#DDF8E7] px-2 py-0.5 font-semibold text-[#147C4C]">
                              ✓ KTP Terverifikasi
                            </span>
                          ) : customer.identityDocs.some((d) => d.type === "KTP" && d.status === "PENDING") ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#FFF4E5] px-2 py-0.5 font-semibold text-[#B54708]">
                              Menunggu Verifikasi
                            </span>
                          ) : customer.identityDocs.some((d) => d.type === "KTP" && d.status === "REJECTED") ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#FDE5E7] px-2 py-0.5 font-semibold text-[#B42318]">
                              KTP Ditolak
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#F2F5F9] px-2 py-0.5 text-[#526177]">
                              Belum Unggah KTP
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Total Booking */}
                      <td className="px-4 py-4 text-center">
                        <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-[#F0F3F7] px-2.5 py-0.5 text-xs font-bold text-[#34445B]">
                          {customer._count.bookings}
                        </span>
                      </td>

                      {/* Status Akun */}
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                            customer.isActive
                              ? "bg-[#DDF8E7] text-[#147C4C]"
                              : "bg-[#FDE5E7] text-[#B42318]"
                          }`}
                        >
                          {customer.isActive ? "Aktif" : "Dinonaktifkan"}
                        </span>
                      </td>

                      {/* Aksi */}
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedCustomer(customer)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#D5E1F7] bg-[#EEF4FF] px-2.5 py-1.5 text-xs font-semibold text-[#245FD4] transition-colors hover:bg-[#245FD4] hover:text-white"
                          >
                            <span>Detail</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleQuickToggle(customer)}
                            disabled={pendingId === customer.id}
                            className={`inline-flex items-center rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                              customer.isActive
                                ? "border-[#F6C5CB] bg-white text-[#C23B4A] hover:bg-[#FDE5E7]"
                                : "border-[#BCE8CB] bg-[#F2FBF6] text-[#147C4C] hover:bg-[#DDF8E7]"
                            }`}
                          >
                            {pendingId === customer.id
                              ? "..."
                              : customer.isActive
                              ? "Nonaktifkan"
                              : "Aktifkan"}
                          </button>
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
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
            </div>
            <p className="mt-3 text-base font-semibold text-[#17263B]">
              Data pelanggan tidak ditemukan
            </p>
            <p className="mt-1 text-sm text-[#66758A]">
              {hasActiveFilters
                ? "Coba sesuaikan kata kunci pencarian atau bersihkan filter status."
                : "Belum ada pelanggan terdaftar di sistem."}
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
        {sortedCustomers.length > 0 ? (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-[#EDF0F3] bg-white px-5 py-3.5 sm:flex-row">
            <div className="text-xs text-[#66758A]">
              Menampilkan{" "}
              <span className="font-semibold text-[#17263B]">
                {totalItems === 0 ? 0 : startIndex + 1}
              </span>{" "}
              sampai <span className="font-semibold text-[#17263B]">{endIndex}</span> dari{" "}
              <span className="font-semibold text-[#17263B]">{totalItems}</span> pelanggan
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

      {/* Customer Detail Modal */}
      {selectedCustomer ? (
        <CustomerDetailModal
          customer={selectedCustomer}
          onClose={() => setSelectedCustomer(null)}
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
