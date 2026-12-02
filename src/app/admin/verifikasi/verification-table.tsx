"use client";

import { useMemo, useState } from "react";

type DocVerifyStatus = "PENDING" | "VERIFIED" | "REJECTED" | "INCOMPLETE";

type VerificationItem = {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  docType: "KTP" | "SIM";
  docNumber: string;
  uploadedAt: string; // ISO date
  status: DocVerifyStatus;
  note?: string;
};

const initialVerificationItems: VerificationItem[] = [
  {
    id: "ver-01",
    customerName: "Budi Santoso",
    customerEmail: "budi.santoso@email.com",
    customerPhone: "0812-3456-7890",
    docType: "KTP",
    docNumber: "3273011504950003",
    uploadedAt: "2026-12-01T09:15:00Z",
    status: "PENDING",
  },
  {
    id: "ver-02",
    customerName: "Dewi Kartika",
    customerEmail: "dewi.kartika@email.com",
    customerPhone: "0813-9876-5432",
    docType: "KTP",
    docNumber: "3273085208970001",
    uploadedAt: "2026-12-01T08:40:00Z",
    status: "PENDING",
  },
  {
    id: "ver-03",
    customerName: "Nadia Putri",
    customerEmail: "nadia.putri@email.com",
    customerPhone: "0857-2211-4433",
    docType: "KTP",
    docNumber: "3273046411960002",
    uploadedAt: "2026-11-30T14:20:00Z",
    status: "VERIFIED",
  },
  {
    id: "ver-04",
    customerName: "Rizky Pratama",
    customerEmail: "rizky.pratama@email.com",
    customerPhone: "0821-5566-7788",
    docType: "SIM",
    docNumber: "960412050188",
    uploadedAt: "2026-11-30T11:05:00Z",
    status: "VERIFIED",
  },
  {
    id: "ver-05",
    customerName: "Fajar Nugraha",
    customerEmail: "fajar.nugraha@email.com",
    customerPhone: "0819-3344-5566",
    docType: "KTP",
    docNumber: "-",
    uploadedAt: "2026-11-29T16:50:00Z",
    status: "INCOMPLETE",
    note: "Pelanggan belum mengunggah foto KTP.",
  },
  {
    id: "ver-06",
    customerName: "Siti Rahma",
    customerEmail: "siti.rahma@email.com",
    customerPhone: "0852-8899-0011",
    docType: "KTP",
    docNumber: "3273024803980005",
    uploadedAt: "2026-11-29T10:10:00Z",
    status: "VERIFIED",
  },
  {
    id: "ver-07",
    customerName: "Andi Wijaya",
    customerEmail: "andi.wijaya@email.com",
    customerPhone: "0817-6655-4433",
    docType: "KTP",
    docNumber: "3273051907920004",
    uploadedAt: "2026-11-28T15:30:00Z",
    status: "REJECTED",
    note: "Foto KTP buram dan NIK tidak terbaca jelas.",
  },
];

const statusConfig: Record<DocVerifyStatus, { label: string; badge: string }> = {
  PENDING: { label: "Menunggu", badge: "bg-[#FFF4E5] text-[#B54708]" },
  VERIFIED: { label: "Terverifikasi", badge: "bg-[#DDF8E7] text-[#147C4C]" },
  REJECTED: { label: "Ditolak", badge: "bg-[#FEE4E2] text-[#D92D20]" },
  INCOMPLETE: { label: "Belum Lengkap", badge: "bg-[#F2F5F9] text-[#526177]" },
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

type SortKey = "customerName" | "docType" | "uploadedAt" | "status";
type SortDir = "asc" | "desc";

export function VerificationTable() {
  const [items, setItems] = useState<VerificationItem[]>(initialVerificationItems);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [docTypeFilter, setDocTypeFilter] = useState("ALL");

  const [sortKey, setSortKey] = useState<SortKey>("uploadedAt");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [selectedItem, setSelectedItem] = useState<VerificationItem | null>(null);

  // Metrics
  const metrics = useMemo(() => {
    return {
      total: items.length,
      pending: items.filter((i) => i.status === "PENDING").length,
      verified: items.filter((i) => i.status === "VERIFIED").length,
      rejectedOrIncomplete: items.filter((i) => i.status === "REJECTED" || i.status === "INCOMPLETE").length,
    };
  }, [items]);

  // Filter
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchName = item.customerName.toLowerCase().includes(q);
        const matchEmail = item.customerEmail.toLowerCase().includes(q);
        const matchNumber = item.docNumber.toLowerCase().includes(q);
        if (!matchName && !matchEmail && !matchNumber) return false;
      }

      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (docTypeFilter !== "ALL" && item.docType !== docTypeFilter) return false;

      return true;
    });
  }, [items, search, statusFilter, docTypeFilter]);

  // Sort
  const sortedItems = useMemo(() => {
    return [...filteredItems].sort((a, b) => {
      let valA: string | number = "";
      let valB: string | number = "";

      switch (sortKey) {
        case "customerName":
          valA = a.customerName.toLowerCase();
          valB = b.customerName.toLowerCase();
          break;
        case "docType":
          valA = a.docType;
          valB = b.docType;
          break;
        case "uploadedAt":
          valA = new Date(a.uploadedAt).getTime();
          valB = new Date(b.uploadedAt).getTime();
          break;
        case "status":
          valA = statusConfig[a.status].label;
          valB = statusConfig[b.status].label;
          break;
      }

      if (valA < valB) return sortDir === "asc" ? -1 : 1;
      if (valA > valB) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [filteredItems, sortKey, sortDir]);

  // Pagination
  const totalItems = sortedItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedItems = sortedItems.slice(startIndex, startIndex + pageSize);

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
    setStatusFilter("ALL");
    setDocTypeFilter("ALL");
    setCurrentPage(1);
  }

  function updateItemStatus(id: string, nextStatus: DocVerifyStatus) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
    );
    setSelectedItem(null);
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

  const hasActiveFilter = search.trim() !== "" || statusFilter !== "ALL" || docTypeFilter !== "ALL";

  return (
    <div className="mt-6 space-y-6">
      {/* Metric Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-5">
          <p className="text-xs font-medium text-[#66758A]">Total Antrean</p>
          <p className="mt-2 text-2xl font-bold text-[#17263B]">{metrics.total}</p>
          <p className="mt-1 text-[11px] text-[#8A94A6]">Dokumen identitas terdaftar</p>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-5">
          <p className="text-xs font-medium text-[#66758A]">Menunggu Verifikasi</p>
          <p className="mt-2 text-2xl font-bold text-[#B54708]">{metrics.pending}</p>
          <p className="mt-1 text-[11px] text-[#8A94A6]">Perlu peninjauan admin</p>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-5">
          <p className="text-xs font-medium text-[#66758A]">Terverifikasi</p>
          <p className="mt-2 text-2xl font-bold text-[#147C4C]">{metrics.verified}</p>
          <p className="mt-1 text-[11px] text-[#8A94A6]">Dokumen valid & disetujui</p>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-5">
          <p className="text-xs font-medium text-[#66758A]">Ditolak / Belum Lengkap</p>
          <p className="mt-2 text-2xl font-bold text-[#D92D20]">{metrics.rejectedOrIncomplete}</p>
          <p className="mt-1 text-[11px] text-[#8A94A6]">Perlu unggah ulang pelanggan</p>
        </div>
      </section>

      {/* Search & Filter Bar */}
      <section className="rounded-xl border border-[#E1E6EC] bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-md">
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
              placeholder="Cari nama pelanggan, email, atau nomor dokumen..."
              className="h-10 w-full rounded-lg border border-[#DDE5EB] bg-white pl-9 pr-3 text-xs text-[#17263B] placeholder:text-[#8A94A6] outline-none focus:border-[#245FD4]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={docTypeFilter}
              onChange={(e) => {
                setDocTypeFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter jenis dokumen"
              className="h-10 rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-medium text-[#414B5D] outline-none focus:border-[#245FD4]"
            >
              <option value="ALL">Semua Dokumen</option>
              <option value="KTP">KTP</option>
              <option value="SIM">SIM</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter status verifikasi"
              className="h-10 rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-medium text-[#414B5D] outline-none focus:border-[#245FD4]"
            >
              <option value="ALL">Semua Status</option>
              <option value="PENDING">Menunggu</option>
              <option value="VERIFIED">Terverifikasi</option>
              <option value="REJECTED">Ditolak</option>
              <option value="INCOMPLETE">Belum Lengkap</option>
            </select>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-10 items-center rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-semibold text-[#526177] hover:bg-[#F2F5F9]"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Table Card */}
      <section className="overflow-hidden rounded-xl border border-[#E1E6EC] bg-white">
        <div className="flex flex-col gap-2 border-b border-[#EDF0F3] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-[#17263B]">Antrean Verifikasi ({totalItems})</h2>
            <p className="mt-0.5 text-xs text-[#66758A]">
              Daftar dokumen identitas pelanggan yang masuk untuk ditinjau.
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
                    onClick={() => handleSort("customerName")}
                    className="inline-flex items-center gap-1 hover:text-[#17263B]"
                  >
                    Pelanggan {renderSortIcon("customerName")}
                  </button>
                </th>
                <th className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort("docType")}
                    className="inline-flex items-center gap-1 hover:text-[#17263B]"
                  >
                    Dokumen {renderSortIcon("docType")}
                  </button>
                </th>
                <th className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort("uploadedAt")}
                    className="inline-flex items-center gap-1 hover:text-[#17263B]"
                  >
                    Tanggal Unggah {renderSortIcon("uploadedAt")}
                  </button>
                </th>
                <th className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort("status")}
                    className="inline-flex items-center gap-1 hover:text-[#17263B]"
                  >
                    Status {renderSortIcon("status")}
                  </button>
                </th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF0F3]">
              {paginatedItems.length > 0 ? (
                paginatedItems.map((item, idx) => {
                  const rowNum = startIndex + idx + 1;
                  const s = statusConfig[item.status];
                  return (
                    <tr key={item.id} className="transition-colors hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3.5 text-center text-xs font-medium text-[#66758A]">
                        {rowNum}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#17263B]">{item.customerName}</p>
                        <p className="text-xs text-[#66758A]">{item.customerEmail}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-md bg-[#EEF4FF] px-2 py-0.5 text-xs font-semibold text-[#245FD4]">
                          {item.docType}
                        </span>
                        <p className="mt-1 text-xs text-[#66758A]">
                          {item.docNumber !== "-" ? item.docNumber : "Belum diunggah"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#526177]">
                        {formatDate(item.uploadedAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${s.badge}`}>
                          {s.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedItem(item)}
                          className="rounded-lg border border-[#D5E1F7] bg-[#EEF4FF] px-3 py-1.5 text-xs font-semibold text-[#245FD4] transition-colors hover:bg-[#245FD4] hover:text-white"
                        >
                          Periksa
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <p className="text-sm font-semibold text-[#17263B]">Data tidak ditemukan</p>
                    <p className="mt-1 text-xs text-[#66758A]">
                      Tidak ada antrean dokumen yang cocok dengan pencarian atau filter yang dipilih.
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
              <span className="font-semibold text-[#17263B]">{totalItems}</span> dokumen
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="h-8 rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-semibold text-[#526177] hover:bg-[#F2F5F9] disabled:opacity-40"
              >
                ‹ Sebelumnya
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`h-8 min-w-[32px] rounded-lg px-2 text-xs font-semibold transition-colors ${
                    safePage === page
                      ? "bg-[#245FD4] text-white"
                      : "border border-[#DDE5EB] bg-white text-[#526177] hover:bg-[#F2F5F9]"
                  }`}
                >
                  {page}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="h-8 rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-semibold text-[#526177] hover:bg-[#F2F5F9] disabled:opacity-40"
              >
                Berikutnya ›
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Modal Pemeriksaan Dokumen */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E1E6EC] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#EDF0F3] pb-4">
              <div>
                <p className="text-xs font-semibold text-[#245FD4]">Pemeriksaan {selectedItem.docType}</p>
                <h3 className="mt-0.5 text-lg font-bold text-[#17263B]">{selectedItem.customerName}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="grid h-8 w-8 place-items-center rounded-lg text-lg text-[#526177] hover:bg-[#F2F5F9]"
                aria-label="Tutup modal"
              >
                ×
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="rounded-xl border border-[#EDF0F3] bg-[#F8FAFC] p-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#66758A]">Email</span>
                  <span className="font-semibold text-[#17263B]">{selectedItem.customerEmail}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#66758A]">Nomor Telepon</span>
                  <span className="font-semibold text-[#17263B]">{selectedItem.customerPhone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#66758A]">Nomor {selectedItem.docType}</span>
                  <span className="font-semibold text-[#17263B]">
                    {selectedItem.docNumber !== "-" ? selectedItem.docNumber : "Belum diunggah"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#66758A]">Tanggal Unggah</span>
                  <span className="font-semibold text-[#17263B]">{formatDate(selectedItem.uploadedAt)}</span>
                </div>
              </div>

              {/* Pratinjau Kartu Identitas */}
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFE] p-6 text-center">
                <div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-[#EEF4FF] text-[#245FD4]">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <circle cx="8.5" cy="11.5" r="2" />
                    <path d="M13 10h5M13 14h4" />
                  </svg>
                </div>
                <p className="mt-2 font-semibold text-[#17263B]">
                  {selectedItem.status === "INCOMPLETE"
                    ? "Dokumen Belum Diunggah"
                    : `Berkas ${selectedItem.docType} Tersedia`}
                </p>
                <p className="mt-1 text-[11px] text-[#66758A]">
                  {selectedItem.note ?? "Pastikan foto identitas terlihat jelas dan sesuai dengan profil penyewa."}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-[#EDF0F3] pt-4">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="h-9 rounded-lg border border-[#DDE5EB] bg-white px-4 text-xs font-semibold text-[#526177] hover:bg-[#F2F5F9]"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => updateItemStatus(selectedItem.id, "REJECTED")}
                className="h-9 rounded-lg border border-[#F6C5CB] bg-[#FEF2F2] px-4 text-xs font-semibold text-[#C23B4A] hover:bg-[#FDE5E7]"
              >
                Tolak
              </button>
              <button
                type="button"
                onClick={() => updateItemStatus(selectedItem.id, "VERIFIED")}
                className="h-9 rounded-lg bg-[#245FD4] px-4 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                Setujui Dokumen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
