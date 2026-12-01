"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

async function verifyAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    throw new Error("Akses ditolak. Hanya administrator yang dapat mengelola ulasan.");
  }
  return user;
}

export async function toggleFeaturedReview(reviewId: string) {
  await verifyAdmin();

  const review = await prisma.review.findUnique({
    where: { id: reviewId },
  });

  if (!review) {
    return { error: "Ulasan tidak ditemukan." };
  }

  // If turning ON, check max 4 limit
  if (!review.isFeatured) {
    const currentFeaturedCount = await prisma.review.count({
      where: { isFeatured: true, isPublished: true },
    });

    if (currentFeaturedCount >= 4) {
      return {
        error: "Maksimal 4 ulasan pilihan untuk landing page. Nonaktifkan salah satu ulasan pilihan terlebih dahulu.",
      };
    }
  }

  await prisma.review.update({
    where: { id: reviewId },
    data: { isFeatured: !review.isFeatured },
  });

  revalidatePath("/admin/ulasan");
  revalidatePath("/");
  revalidatePath(`/kendaraan`);

  return { success: true, isFeatured: !review.isFeatured };
}

export async function togglePublishReview(reviewId: string) {
  await verifyAdmin();

  const review = await prisma.review.findUnique({
    where: { id: reviewId },
  });

  if (!review) {
    return { error: "Ulasan tidak ditemukan." };
  }

  const nextPublished = !review.isPublished;

  await prisma.review.update({
    where: { id: reviewId },
    data: {
      isPublished: nextPublished,
      // If hidden from public, also remove from landing page featured
      isFeatured: nextPublished ? review.isFeatured : false,
    },
  });

  revalidatePath("/admin/ulasan");
  revalidatePath("/");
  revalidatePath(`/kendaraan`);

  return { success: true, isPublished: nextPublished };
}

export async function deleteReview(reviewId: string) {
  await verifyAdmin();

  try {
    await prisma.review.delete({
      where: { id: reviewId },
    });

    revalidatePath("/admin/ulasan");
    revalidatePath("/");
    revalidatePath(`/kendaraan`);

    return { success: true };
  } catch (error: any) {
    return { error: error.message || "Gagal menghapus ulasan." };
  }
}
