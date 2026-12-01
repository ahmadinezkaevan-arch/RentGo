import { AdminShell } from "@/components/admin-shell";
import { prisma } from "@/lib/db";
import { ReviewTable, type AdminReview } from "./review-table";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const reviews = await prisma.review.findMany({
    include: {
      user: {
        select: {
          name: true,
          email: true,
        },
      },
      vehicle: {
        select: {
          name: true,
          category: {
            select: {
              name: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AdminShell active="/admin/ulasan">
      <section className="flex flex-col justify-between gap-4 border-b border-[#E1E6EC] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-[#245FD4]">Manajemen Konten</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#17263B]">Kelola Ulasan Pelanggan</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#59687B]">
            Pantau kepuasan penyewa, moderasi ulasan, dan pilih maksimal 4 ulasan terbaik untuk ditampilkan di Landing Page RentGo.
          </p>
        </div>
      </section>

      <div className="mt-6">
        <ReviewTable initialReviews={reviews as unknown as AdminReview[]} />
      </div>
    </AdminShell>
  );
}
