import { AdminShell } from "@/components/admin-shell";
import { prisma } from "@/lib/db";
import { BookingTable } from "./booking-table";

export default async function AdminBookingsPage() {
  const bookings = await prisma.booking.findMany({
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
          imageUrl: true,
          transmission: true,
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
          proofUrl: true,
          createdAt: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <AdminShell active="/admin/pemesanan">
      {/* Page Header */}
      <section className="flex flex-col gap-4 border-b border-[#E1E6EC] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#245FD4]">Operasional</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#17263B]">Pemesanan</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#59687B]">
            Pantau booking penyewaan, verifikasi konfirmasi uang muka, kelola serah terima unit, dan selesaikan transaksi.
          </p>
        </div>
      </section>

      {/* Bookings Management Table */}
      <BookingTable initialBookings={bookings} />
    </AdminShell>
  );
}
