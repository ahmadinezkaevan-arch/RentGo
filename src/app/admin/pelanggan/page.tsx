import { AdminShell } from "@/components/admin-shell";
import { prisma } from "@/lib/db";
import { CustomerTable } from "./customer-table";

export default async function AdminCustomersPage() {
  const customers = await prisma.user.findMany({
    where: {
      role: "CUSTOMER",
    },
    include: {
      identityDocs: {
        select: {
          id: true,
          type: true,
          status: true,
          fileUrl: true,
          createdAt: true,
        },
      },
      bookings: {
        select: {
          id: true,
          code: true,
          status: true,
          totalAmount: true,
          startDate: true,
          endDate: true,
          createdAt: true,
          vehicle: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      },
      _count: {
        select: {
          bookings: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <AdminShell active="/admin/pelanggan">
      {/* Page Header */}
      <section className="flex flex-col gap-4 border-b border-[#E1E6EC] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#245FD4]">Data Pelanggan</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#17263B]">Pelanggan</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#59687B]">
            Kelola akun pelanggan, pantau kelengkapan dokumen identitas KTP, serta tinjau riwayat penyewaan armada.
          </p>
        </div>
      </section>

      {/* Customer Management Table */}
      <CustomerTable initialCustomers={customers} />
    </AdminShell>
  );
}
