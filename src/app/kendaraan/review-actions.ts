"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function createReview(formData: FormData) {
  const user = await getCurrentUser();
  const vehicleSlug = formData.get("vehicleSlug") as string;
  const vehicleId = formData.get("vehicleId") as string;
  const ratingStr = formData.get("rating") as string;
  const comment = (formData.get("comment") as string)?.trim();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/kendaraan/${vehicleSlug}`)}`);
  }

  if (!vehicleId || !vehicleSlug) {
    throw new Error("Kendaraan tidak ditemukan.");
  }

  const rating = Number.parseInt(ratingStr, 10);
  if (!rating || rating < 1 || rating > 5) {
    throw new Error("Rating harus antara 1 sampai 5 bintang.");
  }

  if (!comment || comment.length < 5) {
    throw new Error("Ulasan minimal 5 karakter.");
  }

  // Create review
  await prisma.review.create({
    data: {
      vehicleId,
      userId: user.id,
      rating,
      comment,
      isPublished: true,
      isFeatured: false,
    },
  });

  revalidatePath(`/kendaraan/${vehicleSlug}`);
  revalidatePath("/kendaraan");
  revalidatePath("/");
}
