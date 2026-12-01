import { AdminShell } from "@/components/admin-shell";
import { CreateCategoryDialog } from "./create-category-dialog";
import { CategoryTable } from "./category-table";
import { prisma } from "@/lib/db";

const errors: Record<string, string> = {
  "invalid-category": "Nama kategori belum valid.",
  "duplicate-category": "Nama atau slug kategori sudah digunakan.",
  "category-in-use": "Kategori masih dipakai kendaraan dan tidak dapat dihapus.",
};

export default async function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ error }, categories] = await Promise.all([
    searchParams,
    prisma.category.findMany({
      include: { _count: { select: { vehicles: true } } },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <AdminShell active="/admin/kategori">
      {/* Page Header */}
      <section className="flex flex-col gap-4 border-b border-[#E1E6EC] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#245FD4]">Master data</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#17263B]">Kategori kendaraan</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#59687B]">
            Kelompokkan armada agar kendaraan mudah dikelola dan ditemukan pelanggan saat mencari armada sewa.
          </p>
        </div>
        <CreateCategoryDialog />
      </section>

      {/* Error Alert */}
      {error && errors[error] ? (
        <p role="alert" className="mt-5 rounded-lg bg-[#FDE5E7] px-4 py-3 text-sm font-medium text-[#B42318]">
          {errors[error]}
        </p>
      ) : null}

      {/* Category Table & Metrics */}
      <CategoryTable initialCategories={categories} />
    </AdminShell>
  );
}
