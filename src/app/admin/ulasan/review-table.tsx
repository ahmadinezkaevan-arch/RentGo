"use client";

import { useMemo, useState, useTransition } from "react";
import { deleteReview, toggleFeaturedReview, togglePublishReview } from "./actions";

export type AdminReview = {
  id: string;
  rating: number;
  comment: string;
  isFeatured: boolean;
  isPublished: boolean;
  createdAt: Date;
  user: {
    name: string;
    email: string;
  };
  vehicle: {
    name: string;
    category: {
      name: string;
    };
  };
};

type SortKey = "createdAt" | "rating" | "customerName" | "vehicleName";
type SortOrder = "asc" | "desc";

export function ReviewTable({ initialReviews }: { initialReviews: AdminReview[] }) {
  const [reviews, setReviews] = useState<AdminReview[]>(initialReviews);
  const [searchQuery, setSearchQuery] = useState("");
  const [ratingFilter, setRatingFilter] = useState<string>("ALL");
  const [featuredFilter, setFeaturedFilter] = useState<string>("ALL");
  const [publishFilter, setPublishFilter] = useState<string>("ALL");

  const [sortKey, setSortKey] = useState<SortKey>("createdAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function showToast(message: string, type: "success" | "error" = "success") {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3500);
  }

  // Filter logic
  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      // Search
      const query = searchQuery.toLowerCase().trim();
      if (query) {
        const matchCustomer = r.user.name.toLowerCase().includes(query) || r.user.email.toLowerCase().includes(query);
        const matchVehicle = r.vehicle.name.toLowerCase().includes(query) || r.vehicle.category.name.toLowerCase().includes(query);
        const matchComment = r.comment.toLowerCase().includes(query);
        if (!matchCustomer && !matchVehicle && !matchComment) return false;
      }

      // Rating filter
      if (ratingFilter !== "ALL") {
        const targetRating = Number.parseInt(ratingFilter, 10);
        if (targetRating === 2) {
          if (r.rating > 2) return false;
        } else if (r.rating !== targetRating) {
          return false;
        }
      }

      // Featured filter
      if (featuredFilter === "FEATURED" && !r.isFeatured) return false;
      if (featuredFilter === "NOT_FEATURED" && r.isFeatured) return false;

      // Published filter
      if (publishFilter === "PUBLISHED" && !r.isPublished) return false;
      if (publishFilter === "HIDDEN" && r.isPublished) return false;

      return true;
    });
  }, [reviews, searchQuery, ratingFilter, featuredFilter, publishFilter]);

  // Sort logic
  const sortedReviews = useMemo(() => {
    const list = [...filteredReviews];
    list.sort((a, b) => {
      let valA: any = a.createdAt;
      let valB: any = b.createdAt;

      if (sortKey === "createdAt") {
        valA = new Date(a.createdAt).getTime();
        valB = new Date(b.createdAt).getTime();
      } else if (sortKey === "rating") {
        valA = a.rating;
        valB = b.rating;
      } else if (sortKey === "customerName") {
        valA = a.user.name.toLowerCase();
        valB = b.user.name.toLowerCase();
      } else if (sortKey === "vehicleName") {
        valA = a.vehicle.name.toLowerCase();
        valB = b.vehicle.name.toLowerCase();
      }

      if (valA < valB) return sortOrder === "asc" ? -1 : 1;
      if (valA > valB) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });
    return list;
  }, [filteredReviews, sortKey, sortOrder]);

  // Pagination
  const totalItems = sortedReviews.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedReviews = sortedReviews.slice(startIndex, endIndex);

  // Metrics
  const totalCount = reviews.length;
  const avgRating = totalCount
    ? (reviews.reduce((acc, r) => acc + r.rating, 0) / totalCount).toFixed(1)
    : "0.0";
  const featuredCount = reviews.filter((r) => r.isFeatured).length;
  const fiveStarCount = reviews.filter((r) => r.rating === 5).length;
  const hiddenCount = reviews.filter((r) => !r.isPublished).length;

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortOrder("desc");
    }
  }

  function resetFilters() {
    setSearchQuery("");
    setRatingFilter("ALL");
    setFeaturedFilter("ALL");
    setPublishFilter("ALL");
    setCurrentPage(1);
  }

  const hasActiveFilters =
    searchQuery !== "" || ratingFilter !== "ALL" || featuredFilter !== "ALL" || publishFilter !== "ALL";

  function onToggleFeatured(review: AdminReview) {
    startTransition(async () => {
      const res = await toggleFeaturedReview(review.id);
      if (res.error) {
        showToast(res.error, "error");
      } else {
        setReviews((prev) =>
          prev.map((r) => (r.id === review.id ? { ...r, isFeatured: res.isFeatured ?? !r.isFeatured } : r))
        );
        showToast(
          res.isFeatured
            ? `Ulasan dari ${review.user.name} berhasil ditampilkan di Landing Page.`
            : `Ulasan dari ${review.user.name} tidak lagi ditampilkan di Landing Page.`
        );
      }
    });
  }

  function onTogglePublish(review: AdminReview) {
    startTransition(async () => {
      const res = await togglePublishReview(review.id);
      if (res.error) {
        showToast(res.error, "error");
      } else {
        setReviews((prev) =>
          prev.map((r) =>
            r.id === review.id
              ? {
                  ...r,
                  isPublished: res.isPublished ?? !r.isPublished,
                  isFeatured: res.isPublished ? r.isFeatured : false,
                }
              : r
          )
        );
        showToast(
          res.isPublished
            ? `Ulasan dari ${review.user.name} kini ditayangkan.`
            : `Ulasan dari ${review.user.name} berhasil disembunyikan.`
        );
      }
    });
  }

  function onDelete(id: string) {
    startTransition(async () => {
      const res = await deleteReview(id);
      if (res.error) {
        showToast(res.error, "error");
      } else {
        setReviews((prev) => prev.filter((r) => r.id !== id));
        setDeleteConfirmId(null);
        showToast("Ulasan berhasil dihapus secara permanen.");
      }
    });
  }

  return (
    <div>
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold shadow-xl border animate-in fade-in slide-in-from-bottom-3 duration-200 ${
            toast.type === "error"
              ? "border-[#F6C5CB] bg-[#FDE5E7] text-[#B42318]"
              : "border-[#BCE8CB] bg-[#F2FBF6] text-[#147C4C]"
          }`}
        >
          {toast.type === "error" ? (
            <svg className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                clipRule="evenodd"
              />
            </svg>
          ) : (
            <svg className="h-5 w-5 shrink-0" viewBox="0 0 20 20" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Metric Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-5">
          <p className="text-xs font-semibold text-[#66758A]">Total Ulasan</p>
          <p className="mt-2 text-2xl font-bold text-[#17263B]">{totalCount}</p>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-5">
          <p className="text-xs font-semibold text-[#66758A]">Rata-rata Rating</p>
          <div className="mt-2 flex items-center gap-1.5">
            <svg className="h-5 w-5 fill-[#F59E0B] text-[#F59E0B]" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            <span className="text-2xl font-bold text-[#17263B]">{avgRating}</span>
            <span className="text-xs text-[#66758A]">/ 5.0</span>
          </div>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#66758A]">Tampil di Landing Page</p>
            <span className="rounded-full bg-[#EEF4FF] px-2 py-0.5 text-[10px] font-bold text-[#245FD4]">
              Maks 4
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-2xl font-bold text-[#245FD4]">{featuredCount}</span>
            <span className="text-sm font-semibold text-[#66758A]">/ 4 ulasan</span>
          </div>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-5">
          <p className="text-xs font-semibold text-[#66758A]">Ulasan Bintang 5</p>
          <p className="mt-2 text-2xl font-bold text-[#147C4C]">{fiveStarCount}</p>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-5">
          <p className="text-xs font-semibold text-[#66758A]">Disembunyikan</p>
          <p className="mt-2 text-2xl font-bold text-[#C23B4A]">{hiddenCount}</p>
        </div>
      </section>

      {/* Filter Strip */}
      <section className="mt-6 rounded-xl border border-[#E1E6EC] bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Bar */}
          <div className="relative flex-1">
            <svg
              className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A94A6]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.35-4.35" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari pelanggan, email, kendaraan, atau isi ulasan..."
              className="h-10 w-full rounded-lg border border-[#DDE5EB] bg-white pl-10 pr-4 text-xs text-[#17263B] placeholder:text-[#8A94A6] outline-none focus:border-[#245FD4]"
            />
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Rating Filter */}
            <select
              value={ratingFilter}
              onChange={(e) => {
                setRatingFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-10 rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-semibold text-[#526177] outline-none focus:border-[#245FD4]"
              aria-label="Filter Rating"
            >
              <option value="ALL">Semua Rating</option>
              <option value="5">⭐⭐⭐⭐⭐ (5 Bintang)</option>
              <option value="4">⭐⭐⭐⭐ (4 Bintang)</option>
              <option value="3">⭐⭐⭐ (3 Bintang)</option>
              <option value="2">⭐ & ⭐⭐ (≤ 2 Bintang)</option>
            </select>

            {/* Landing Page Filter */}
            <select
              value={featuredFilter}
              onChange={(e) => {
                setFeaturedFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-10 rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-semibold text-[#526177] outline-none focus:border-[#245FD4]"
              aria-label="Filter Landing Page"
            >
              <option value="ALL">Semua Tampilan</option>
              <option value="FEATURED">Tampil di Beranda</option>
              <option value="NOT_FEATURED">Tidak Tampil</option>
            </select>

            {/* Status Publikasi */}
            <select
              value={publishFilter}
              onChange={(e) => {
                setPublishFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-10 rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-semibold text-[#526177] outline-none focus:border-[#245FD4]"
              aria-label="Filter Publikasi"
            >
              <option value="ALL">Semua Status</option>
              <option value="PUBLISHED">Ditayangkan</option>
              <option value="HIDDEN">Disembunyikan</option>
            </select>

            {/* Reset */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-semibold text-[#526177] hover:bg-[#EEF4FF] hover:text-[#245FD4]"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Info Strip */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF0F3] pt-3 text-xs text-[#66758A]">
          <div>
            Menampilkan <span className="font-semibold text-[#17263B]">{totalItems}</span> dari total{" "}
            <span className="font-semibold text-[#17263B]">{reviews.length}</span> ulasan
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

      {/* Table Section */}
      <section className="mt-4 overflow-hidden rounded-xl border border-[#E1E6EC] bg-white shadow-xs">
        {paginatedReviews.length ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-white text-xs font-semibold text-[#526177]">
                <tr className="border-b border-[#EDF0F3]">
                  <th scope="col" className="w-12 px-4 py-3.5 text-center">
                    No.
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("customerName")}
                      className="group inline-flex items-center gap-1 hover:text-[#245FD4]"
                    >
                      Pelanggan
                      <span className="text-[10px] text-[#A0AEC0] group-hover:text-[#245FD4]">↕</span>
                    </button>
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("vehicleName")}
                      className="group inline-flex items-center gap-1 hover:text-[#245FD4]"
                    >
                      Kendaraan
                      <span className="text-[10px] text-[#A0AEC0] group-hover:text-[#245FD4]">↕</span>
                    </button>
                  </th>
                  <th scope="col" className="px-5 py-3.5 min-w-[22rem]">
                    <button
                      type="button"
                      onClick={() => handleSort("rating")}
                      className="group inline-flex items-center gap-1 hover:text-[#245FD4]"
                    >
                      Rating & Ulasan
                      <span className="text-[10px] text-[#A0AEC0] group-hover:text-[#245FD4]">↕</span>
                    </button>
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-center whitespace-nowrap">
                    Tampil di Landing Page
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-center whitespace-nowrap">
                    Status Tayang
                  </th>
                  <th scope="col" className="px-5 py-3.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort("createdAt")}
                      className="group inline-flex items-center gap-1 hover:text-[#245FD4]"
                    >
                      Tanggal
                      <span className="text-[10px] text-[#A0AEC0] group-hover:text-[#245FD4]">↕</span>
                    </button>
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-center">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF0F3]">
                {paginatedReviews.map((review, idx) => (
                  <tr key={review.id} className="transition-colors hover:bg-[#F9FBFE]">
                    {/* No. */}
                    <td className="px-4 py-4 text-center text-xs font-semibold text-[#8A94A6]">
                      {startIndex + idx + 1}
                    </td>

                    {/* Pelanggan */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#EBF1FC] text-xs font-bold text-[#245FD4]">
                          {review.user.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#17263B] text-xs">{review.user.name}</p>
                          <p className="text-[11px] text-[#66758A] truncate">{review.user.email}</p>
                        </div>
                      </div>
                    </td>

                    {/* Kendaraan */}
                    <td className="px-5 py-4 whitespace-nowrap">
                      <p className="font-semibold text-xs text-[#17263B]">{review.vehicle.name}</p>
                      <p className="text-[11px] text-[#66758A]">{review.vehicle.category.name}</p>
                    </td>

                    {/* Rating & Komentar */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1 text-[#F59E0B]">
                        {Array.from({ length: 5 }, (_, i) => (
                          <svg
                            key={i}
                            className={`h-3.5 w-3.5 ${
                              i < review.rating
                                ? "fill-current"
                                : "fill-transparent stroke-current text-[#CBD5E1]"
                            }`}
                            viewBox="0 0 20 20"
                          >
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                        ))}
                        <span className="ml-1 text-xs font-bold text-[#17263B]">{review.rating}.0</span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#526177] line-clamp-2 leading-relaxed">
                        {review.comment}
                      </p>
                    </td>

                    {/* Tampil di Landing Page Toggle */}
                    <td className="px-5 py-4 text-center whitespace-nowrap">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => onToggleFeatured(review)}
                        title={
                          review.isFeatured
                            ? "Klik untuk membatalkan tampil di beranda"
                            : "Klik untuk menampilkan di beranda"
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                          review.isFeatured
                            ? "bg-[#DDF8E7] text-[#147C4C] hover:bg-[#C2F0D4] border border-[#BCE8CB]"
                            : "bg-[#F2F5F9] text-[#66758A] hover:bg-[#EAF1FF] hover:text-[#245FD4] border border-[#DDE5EB]"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            review.isFeatured ? "bg-[#147C4C]" : "bg-[#8A94A6]"
                          }`}
                        />
                        {review.isFeatured ? "Tampil di Beranda" : "Tidak Tampil"}
                      </button>
                    </td>

                    {/* Status Tayang Toggle */}
                    <td className="px-5 py-4 text-center whitespace-nowrap">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => onTogglePublish(review)}
                        title={review.isPublished ? "Klik untuk sembunyikan ulasan" : "Klik untuk tayangkan ulasan"}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                          review.isPublished
                            ? "bg-[#EEF4FF] text-[#245FD4] hover:bg-[#DCE7FC]"
                            : "bg-[#FDE5E7] text-[#B42318] hover:bg-[#FCD4D7]"
                        }`}
                      >
                        {review.isPublished ? "Tayang" : "Disembunyikan"}
                      </button>
                    </td>

                    {/* Tanggal */}
                    <td className="px-5 py-4 text-xs text-[#66758A] whitespace-nowrap">
                      {new Intl.DateTimeFormat("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      }).format(new Date(review.createdAt))}
                    </td>

                    {/* Aksi */}
                    <td className="px-5 py-4 text-center whitespace-nowrap">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => setDeleteConfirmId(review.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#F6C5CB] bg-white px-2.5 py-1 text-xs font-semibold text-[#C23B4A] transition-colors hover:bg-[#FDE5E7]"
                        title="Hapus ulasan"
                      >
                        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-[#17263B]">Tidak ada data ulasan ditemukan</p>
            <p className="mt-1 text-xs text-[#66758A]">
              Coba sesuaikan kata pencarian atau atur ulang filter Anda.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 text-xs font-semibold text-[#245FD4] hover:underline"
              >
                Reset Semua Filter
              </button>
            )}
          </div>
        )}

        {/* Pagination Footer */}
        {sortedReviews.length > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-[#EDF0F3] bg-white px-5 py-3.5 sm:flex-row">
            <div className="text-xs text-[#66758A]">
              Menampilkan <span className="font-semibold text-[#17263B]">{startIndex + 1}</span> sampai{" "}
              <span className="font-semibold text-[#17263B]">{endIndex}</span> dari{" "}
              <span className="font-semibold text-[#17263B]">{totalItems}</span> ulasan
            </div>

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
        )}
      </section>

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl border border-[#E1E6EC]">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#FEE4E2] text-[#D92D20]">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </div>
            <div className="mt-4 text-center">
              <h3 className="text-base font-bold text-[#17263B]">Hapus Ulasan?</h3>
              <p className="mt-1.5 text-xs leading-5 text-[#59687B]">
                Apakah Anda yakin ingin menghapus ulasan ini secara permanen? Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 rounded-lg border border-[#DDE5EB] bg-white py-2.5 text-xs font-semibold text-[#526177] hover:bg-[#F2F5F9] disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={() => onDelete(deleteConfirmId)}
                className="flex-1 rounded-lg bg-[#D92D20] py-2.5 text-xs font-semibold text-white hover:bg-[#B42318] disabled:opacity-50"
              >
                {isPending ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
