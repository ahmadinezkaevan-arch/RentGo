import { AdminShell } from "@/components/admin-shell";
import { prisma } from "@/lib/db";
import { ReportTable } from "./report-table";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const completedBookings = await prisma.booking.findMany({
    where: {
      status: "COMPLETED",
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
      vehicle: {
        select: {
          id: true,
          name: true,
          slug: true,
          category: {
            select: {
              name: true,
            },
          },
        },
      },
      payments: {
        select: {
          id: true,
          type: true,
          amount: true,
          method: true,
          status: true,
          createdAt: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      },
    },
    orderBy: {
      updatedAt: "desc",
    },
  });

  return (
    <AdminShell active="/admin/laporan">
      {/* Page Header */}
      <section className="flex flex-col gap-4 border-b border-[#E1E6EC] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#245FD4]">Analitik & Keuangan</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#17263B]">Laporan Transaksi</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#59687B]">
            Rekapitulasi transaksi penyewaan yang telah berstatus selesai dari menu Pemesanan, lengkap dengan filter periode dan ekspor CSV.
          </p>
        </div>
      </section>

      {/* Report Table & Metrics */}
      <ReportTable initialBookings={completedBookings} />
    </AdminShell>
  );
}
