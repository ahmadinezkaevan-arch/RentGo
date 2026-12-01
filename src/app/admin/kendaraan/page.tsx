import { AdminShell } from "@/components/admin-shell";
import { CreateVehicleDialog } from "./create-vehicle-dialog";
import { VehicleTable } from "./vehicle-table";
import { prisma } from "@/lib/db";

const errors: Record<string, string> = {
  "invalid-vehicle": "Data kendaraan belum lengkap atau tidak valid.",
  "duplicate-vehicle": "Slug kendaraan sudah digunakan.",
  "vehicle-in-use": "Kendaraan memiliki pemesanan aktif atau selesai dan tidak dapat dihapus.",
  "invalid-image": "Format atau ukuran gambar tidak valid (JPG, PNG, WEBP maksimal 5 MB).",
};

export default async function AdminVehiclesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ error }, categories, vehicles] = await Promise.all([
    searchParams,
    prisma.category.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.vehicle.findMany({
      include: {
        category: true,
        _count: {
          select: {
            bookings: {
              where: {
                status: { notIn: ["CANCELLED", "REJECTED"] },
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <AdminShell active="/admin/kendaraan">
      {/* Page Header */}
      <section className="flex flex-col gap-4 border-b border-[#E1E6EC] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#245FD4]">Operasional</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#17263B]">Kendaraan</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#59687B]">
            Kelola armada rental, ubah rincian spesifikasi, pantau status ketersediaan, serta atur tarif sewa harian.
          </p>
        </div>
        {categories.length ? <CreateVehicleDialog categories={categories} /> : null}
      </section>

      {/* Error Alert */}
      {error && errors[error] ? (
        <p role="alert" className="mt-5 rounded-lg bg-[#FDE5E7] px-4 py-3 text-sm font-medium text-[#B42318]">
          {errors[error]}
        </p>
      ) : null}

      {/* No Category Warning */}
      {!categories.length ? (
        <section className="mt-6 rounded-xl border border-[#E1E6EC] bg-white p-5">
          <p className="font-semibold text-[#17263B]">Kategori belum tersedia</p>
          <p className="mt-1 text-sm text-[#66758A]">
            Buat kategori terlebih dahulu di menu Kategori sebelum menambahkan kendaraan.
          </p>
        </section>
      ) : null}

      {/* Vehicle Management: Search, Filter, Sort, Numbering, Pagination & Edit */}
      <VehicleTable initialVehicles={vehicles} categories={categories} />
    </AdminShell>
  );
}
