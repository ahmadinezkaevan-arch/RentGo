"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteCategory } from "@/app/admin/actions";
import { EditCategoryDialog } from "./edit-category-dialog";

export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  _count: {
    vehicles: number;
  };
};

type SortKey = "name" | "slug" | "vehicles";
type SortOrder = "asc" | "desc";

export function CategoryTable({ initialCategories }: { initialCategories: AdminCategory[] }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [fleetFilter, setFleetFilter] = useState<string>("ALL");
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [editingCategory, setEditingCategory] = useState<AdminCategory | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<AdminCategory | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  // Metrics
  const totalCategories = initialCategories.length;
  const totalVehiclesCount = initialCategories.reduce((acc, c) => acc + c._count.vehicles, 0);
  const activeCategoriesCount = initialCategories.filter((c) => c._count.vehicles > 0).length;
  const emptyCategoriesCount = initialCategories.filter((c) => c._count.vehicles === 0).length;

  // Filter
  const filteredCategories = useMemo(() => {
    return initialCategories.filter((cat) => {
      const query = searchQuery.toLowerCase().trim();
      if (query) {
        const matchName = cat.name.toLowerCase().includes(query);
        const matchSlug = cat.slug.toLowerCase().includes(query);
        if (!matchName && !matchSlug) return false;
      }

      if (fleetFilter === "HAS_VEHICLES" && cat._count.vehicles === 0) return false;
      if (fleetFilter === "EMPTY" && cat._count.vehicles > 0) return false;

      return true;
    });
  }, [initialCategories, searchQuery, fleetFilter]);

  // Sort
  const sortedCategories = useMemo(() => {
    const list = [...filteredCategories];
    list.sort((a, b) => {
      let valA: any = a.name.toLowerCase();
      let valB: any = b.name.toLowerCase();

      if (sortKey === "slug") {
        valA = a.slug.toLowerCase();
        valB = b.slug.toLowerCase();
      } else if (sortKey === "vehicles") {
        valA = a._count.vehicles;
        valB = b._count.vehicles;
      }

      if (valA < valB) return sortOrder === "asc" ? -1 : 1;
      if (valA > valB) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });
    return list;
  }, [filteredCategories, sortKey, sortOrder]);

  // Pagination
  const totalItems = sortedCategories.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedCategories = sortedCategories.slice(startIndex, endIndex);

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortOrder("asc");
    }
  }

  function resetFilters() {
    setSearchQuery("");
    setFleetFilter("ALL");
    setCurrentPage(1);
  }

  const hasActiveFilters = searchQuery !== "" || fleetFilter !== "ALL";

  function handleDelete(category: AdminCategory) {
    const formData = new FormData();
    formData.append("id", category.id);
    startTransition(async () => {
      await deleteCategory(formData);
      setDeletingCategory(null);
      router.refresh();
    });
  }

  return (
    <div className="mt-6">
      {/* Metric Strip Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-5">
          <p className="text-xs font-semibold text-[#66758A]">Total Kategori</p>
          <p className="mt-2 text-2xl font-bold text-[#17263B]">{totalCategories}</p>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-5">
          <p className="text-xs font-semibold text-[#66758A]">Total Armada Terkategori</p>
          <p className="mt-2 text-2xl font-bold text-[#245FD4]">{totalVehiclesCount} unit</p>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-5">
          <p className="text-xs font-semibold text-[#66758A]">Kategori Terisi Armada</p>
          <p className="mt-2 text-2xl font-bold text-[#147C4C]">{activeCategoriesCount}</p>
        </div>
        <div className="rounded-xl border border-[#E1E6EC] bg-white p-5">
          <p className="text-xs font-semibold text-[#66758A]">Kategori Kosong</p>
          <p className="mt-2 text-2xl font-bold text-[#66758A]">{emptyCategoriesCount}</p>
        </div>
      </section>

      {/* Filter and Search Bar */}
      <section className="mt-6 rounded-xl border border-[#E1E6EC] bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Box */}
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
              placeholder="Cari nama kategori atau slug..."
              className="h-10 w-full rounded-lg border border-[#DDE5EB] bg-white pl-10 pr-4 text-xs text-[#17263B] placeholder:text-[#8A94A6] outline-none focus:border-[#245FD4]"
            />
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={fleetFilter}
              onChange={(e) => {
                setFleetFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-10 rounded-lg border border-[#DDE5EB] bg-white px-3 text-xs font-semibold text-[#526177] outline-none focus:border-[#245FD4]"
              aria-label="Filter Kepemilikan Armada"
            >
              <option value="ALL">Semua Kategori</option>
              <option value="HAS_VEHICLES">Memiliki Armada</option>
              <option value="EMPTY">Kosong (0 Kendaraan)</option>
            </select>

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
            <span className="font-semibold text-[#17263B]">{initialCategories.length}</span> kategori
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
        {paginatedCategories.length ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-white text-xs font-semibold text-[#526177]">
                <tr className="border-b border-[#EDF0F3]">
                  <th scope="col" className="w-14 px-4 py-3.5 text-center">
                    No.
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("name")}
                      className="group inline-flex items-center gap-1 hover:text-[#245FD4]"
                    >
                      Nama Kategori
                      <span className="text-[10px] text-[#A0AEC0] group-hover:text-[#245FD4]">↕</span>
                    </button>
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort("slug")}
                      className="group inline-flex items-center gap-1 hover:text-[#245FD4]"
                    >
                      Slug URL
                      <span className="text-[10px] text-[#A0AEC0] group-hover:text-[#245FD4]">↕</span>
                    </button>
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-center">
                    <button
                      type="button"
                      onClick={() => handleSort("vehicles")}
                      className="group inline-flex items-center gap-1 hover:text-[#245FD4]"
                    >
                      Jumlah Armada
                      <span className="text-[10px] text-[#A0AEC0] group-hover:text-[#245FD4]">↕</span>
                    </button>
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-center">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF0F3]">
                {paginatedCategories.map((cat, idx) => (
                  <tr key={cat.id} className="transition-colors hover:bg-[#F9FBFE]">
                    {/* Numbering */}
                    <td className="px-4 py-4 text-center text-xs font-semibold text-[#8A94A6]">
                      {startIndex + idx + 1}
                    </td>

                    {/* Nama Kategori */}
                    <td className="px-5 py-4">
                      <p className="font-bold text-xs text-[#17263B]">{cat.name}</p>
                    </td>

                    {/* Slug */}
                    <td className="px-5 py-4">
                      <code className="rounded bg-[#F2F5F9] px-2 py-1 text-xs text-[#245FD4] font-mono">
                        {cat.slug}
                      </code>
                    </td>

                    {/* Jumlah Kendaraan */}
                    <td className="px-5 py-4 text-center">
                      <span
                        className={`inline-flex min-w-6 items-center justify-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          cat._count.vehicles > 0
                            ? "bg-[#EEF4FF] text-[#245FD4]"
                            : "bg-[#F2F5F9] text-[#8A94A6]"
                        }`}
                      >
                        {cat._count.vehicles} kendaraan
                      </span>
                    </td>

                    {/* Aksi */}
                    <td className="px-5 py-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {/* Edit Button */}
                        <button
                          type="button"
                          onClick={() => setEditingCategory(cat)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D5E1F7] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#245FD4] transition-colors hover:bg-[#EEF4FF]"
                        >
                          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          Edit
                        </button>

                        {/* Delete Button */}
                        <button
                          type="button"
                          disabled={cat._count.vehicles > 0}
                          onClick={() => setDeletingCategory(cat)}
                          title={
                            cat._count.vehicles > 0
                              ? "Kategori ini masih digunakan oleh armada kendaraan dan tidak dapat dihapus."
                              : "Hapus kategori"
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-[#F6C5CB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#C23B4A] transition-colors hover:bg-[#FDE5E7] disabled:cursor-not-allowed disabled:border-[#E1E6EC] disabled:bg-[#F8FAFC] disabled:text-[#AEB8C8]"
                        >
                          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-[#17263B]">Data kategori tidak ditemukan</p>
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
        {sortedCategories.length > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-[#EDF0F3] bg-white px-5 py-3.5 sm:flex-row">
            <div className="text-xs text-[#66758A]">
              Menampilkan <span className="font-semibold text-[#17263B]">{startIndex + 1}</span> sampai{" "}
              <span className="font-semibold text-[#17263B]">{endIndex}</span> dari{" "}
              <span className="font-semibold text-[#17263B]">{totalItems}</span> kategori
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

      {/* Edit Category Dialog Modal */}
      {editingCategory && (
        <EditCategoryDialog
          category={editingCategory}
          open={!!editingCategory}
          onClose={() => setEditingCategory(null)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingCategory && (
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
              <h3 className="text-base font-bold text-[#17263B]">Hapus Kategori?</h3>
              <p className="mt-1.5 text-xs leading-5 text-[#59687B]">
                Apakah Anda yakin ingin menghapus kategori{" "}
                <span className="font-semibold text-[#17263B]">{deletingCategory.name}</span>?
              </p>
            </div>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                disabled={pending}
                onClick={() => setDeletingCategory(null)}
                className="flex-1 rounded-lg border border-[#DDE5EB] bg-white py-2.5 text-xs font-semibold text-[#526177] hover:bg-[#F2F5F9] disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => handleDelete(deletingCategory)}
                className="flex-1 rounded-lg bg-[#D92D20] py-2.5 text-xs font-semibold text-white hover:bg-[#B42318] disabled:opacity-50"
              >
                {pending ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
