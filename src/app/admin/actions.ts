"use server";

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

const allowedImageMimeToExt: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_VEHICLE_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

async function saveUploadedVehicleImage(file: File, slug: string): Promise<string> {
  const ext = allowedImageMimeToExt[file.type];
  if (!ext || file.size <= 0 || file.size > MAX_VEHICLE_IMAGE_BYTES) {
    fail("/admin/kendaraan", "invalid-image");
  }

  const safeSlug = slug.replace(/[^a-z0-9-]/g, "") || "vehicle";
  const filename = `${safeSlug}-${Date.now()}.${ext}`;
  const uploadDir = path.join(process.cwd(), "public", "vehicles");
  await mkdir(uploadDir, { recursive: true });

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(uploadDir, filename), buffer);

  return `/api/vehicles/image/${filename}`;
}

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function numeric(formData: FormData, key: string, minimum = 0) {
  const value = Number(text(formData, key));
  return Number.isSafeInteger(value) && value >= minimum ? value : null;
}

function slugify(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") redirect("/login?error=admin-required");
  return user;
}

function fail(path: string, error: string): never {
  redirect(`${path}?error=${error}`);
}

export async function createCategory(formData: FormData) {
  await requireAdmin();
  const name = text(formData, "name");
  const slug = slugify(text(formData, "slug") || name);
  if (name.length < 2 || !slug) fail("/admin/kategori", "invalid-category");
  const exists = await prisma.category.findFirst({ where: { OR: [{ name }, { slug }] } });
  if (exists) fail("/admin/kategori", "duplicate-category");
  await prisma.category.create({ data: { name, slug } });
  revalidatePath("/admin");
  revalidatePath("/admin/kategori");
  revalidatePath("/admin/kendaraan");
}

export async function updateCategory(formData: FormData) {
  await requireAdmin();
  const id = text(formData, "id");
  const name = text(formData, "name");
  const slug = slugify(text(formData, "slug") || name);
  if (!id || name.length < 2 || !slug) fail("/admin/kategori", "invalid-category");
  const conflict = await prisma.category.findFirst({ where: { AND: [{ id: { not: id } }, { OR: [{ name }, { slug }] }] } });
  if (conflict) fail("/admin/kategori", "duplicate-category");
  await prisma.category.update({ where: { id }, data: { name, slug } });
  revalidatePath("/admin");
  revalidatePath("/admin/kategori");
  revalidatePath("/admin/kendaraan");
}

export async function deleteCategory(formData: FormData) {
  await requireAdmin();
  const id = text(formData, "id");
  if (!id) fail("/admin/kategori", "invalid-category");
  const category = await prisma.category.findUnique({ where: { id }, select: { _count: { select: { vehicles: true } } } });
  if (!category) fail("/admin/kategori", "invalid-category");
  if (category._count.vehicles > 0) fail("/admin/kategori", "category-in-use");
  await prisma.category.delete({ where: { id } });
  revalidatePath("/admin");
  revalidatePath("/admin/kategori");
}

export async function createVehicle(formData: FormData) {
  await requireAdmin();
  const name = text(formData, "name");
  const categoryId = text(formData, "categoryId");
  const year = numeric(formData, "year", 1900);
  const seats = numeric(formData, "seats", 1);
  const dailyRate = numeric(formData, "dailyRate", 1);
  const transmission = text(formData, "transmission");
  const status = text(formData, "status");
  const fuel = text(formData, "fuel") || "Bensin";
  const baggage = text(formData, "baggage");
  const description = text(formData, "description");
  const slug = slugify(text(formData, "slug") || name);

  if (
    !name ||
    !categoryId ||
    !year ||
    !seats ||
    !dailyRate ||
    !slug ||
    !["Manual", "Matic"].includes(transmission) ||
    !["AVAILABLE", "RENTED", "MAINTENANCE", "INACTIVE"].includes(status)
  ) {
    fail("/admin/kendaraan", "invalid-vehicle");
  }

  const exists = await prisma.vehicle.findUnique({ where: { slug } });
  if (exists) fail("/admin/kendaraan", "duplicate-vehicle");

  const imageFile = formData.get("imageFile");
  let finalImageUrl = text(formData, "imageUrl") || null;
  if (imageFile instanceof File && imageFile.size > 0) {
    finalImageUrl = await saveUploadedVehicleImage(imageFile, slug);
  }

  await prisma.vehicle.create({
    data: {
      slug,
      name,
      year,
      categoryId,
      seats,
      dailyRate,
      transmission,
      fuel,
      baggage: baggage || null,
      description: description || null,
      status: status as "AVAILABLE" | "RENTED" | "MAINTENANCE" | "INACTIVE",
      features: [],
      imageUrl: finalImageUrl,
    },
  });

  ["/", "/admin", "/admin/kendaraan", "/kendaraan"].forEach((p) => revalidatePath(p));
}

export async function updateVehicle(formData: FormData) {
  await requireAdmin();
  const id = text(formData, "id");
  if (!id) fail("/admin/kendaraan", "invalid-vehicle");

  const name = text(formData, "name");
  const dailyRate = numeric(formData, "dailyRate", 1);
  const status = text(formData, "status");

  if (name) {
    const categoryId = text(formData, "categoryId");
    const year = numeric(formData, "year", 1900);
    const seats = numeric(formData, "seats", 1);
    const transmission = text(formData, "transmission");
    const fuel = text(formData, "fuel") || "Bensin";
    const baggage = text(formData, "baggage");
    const description = text(formData, "description");
    const slug = slugify(text(formData, "slug") || name);

    if (
      !name ||
      !categoryId ||
      !year ||
      !seats ||
      !dailyRate ||
      !slug ||
      !["Manual", "Matic"].includes(transmission) ||
      !["AVAILABLE", "RENTED", "MAINTENANCE", "INACTIVE"].includes(status)
    ) {
      fail("/admin/kendaraan", "invalid-vehicle");
    }

    const conflict = await prisma.vehicle.findFirst({
      where: {
        slug,
        id: { not: id },
      },
    });
    if (conflict) fail("/admin/kendaraan", "duplicate-vehicle");

    const imageFile = formData.get("imageFile");
    let finalImageUrl = text(formData, "imageUrl") || null;
    if (imageFile instanceof File && imageFile.size > 0) {
      finalImageUrl = await saveUploadedVehicleImage(imageFile, slug);
    }

    await prisma.vehicle.update({
      where: { id },
      data: {
        name,
        slug,
        categoryId,
        year,
        seats,
        transmission,
        fuel,
        baggage: baggage || null,
        description: description || null,
        dailyRate,
        status: status as "AVAILABLE" | "RENTED" | "MAINTENANCE" | "INACTIVE",
        imageUrl: finalImageUrl,
      },
    });
  } else {
    if (!dailyRate || !["AVAILABLE", "RENTED", "MAINTENANCE", "INACTIVE"].includes(status)) {
      fail("/admin/kendaraan", "invalid-vehicle");
    }
    await prisma.vehicle.update({
      where: { id },
      data: { dailyRate, status: status as "AVAILABLE" | "RENTED" | "MAINTENANCE" | "INACTIVE" },
    });
  }

  ["/", "/admin", "/admin/kendaraan", "/kendaraan"].forEach((p) => revalidatePath(p));
}

export async function deleteVehicle(formData: FormData) {
  await requireAdmin();
  const id = text(formData, "id");
  if (!id) fail("/admin/kendaraan", "invalid-vehicle");

  const vehicle = await prisma.vehicle.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!vehicle) fail("/admin/kendaraan", "invalid-vehicle");

  // Hanya booking aktif atau selesai yang memblokir penghapusan kendaraan
  const blockingBookings = await prisma.booking.count({
    where: {
      vehicleId: id,
      status: { notIn: ["CANCELLED", "REJECTED"] },
    },
  });
  if (blockingBookings > 0) fail("/admin/kendaraan", "vehicle-in-use");

  await prisma.$transaction(async (tx) => {
    await tx.booking.deleteMany({
      where: {
        vehicleId: id,
        status: { in: ["CANCELLED", "REJECTED"] },
      },
    });
    await tx.vehicle.delete({ where: { id } });
  });

  ["/", "/admin", "/admin/kendaraan", "/admin/pemesanan", "/kendaraan"].forEach((p) =>
    revalidatePath(p)
  );
}
export async function updateBookingStatus(formData: FormData) {
  await requireAdmin();
  const id = text(formData, "id");
  const status = text(formData, "status");
  const note = text(formData, "note");
  const cancelReason = text(formData, "cancelReason");

  if (!id || !["PENDING_PAYMENT", "CONFIRMED", "ACTIVE", "COMPLETED", "CANCELLED", "REJECTED"].includes(status)) {
    fail("/admin/pemesanan", "invalid-booking");
  }

  const existingBooking = await prisma.booking.findUnique({
    where: { id },
    select: { vehicleId: true, status: true },
  });
  if (!existingBooking) fail("/admin/pemesanan", "invalid-booking");

  const updateData: {
    status: "PENDING_PAYMENT" | "CONFIRMED" | "ACTIVE" | "COMPLETED" | "CANCELLED" | "REJECTED";
    note?: string | null;
    cancelledAt?: Date;
    rejectedAt?: Date;
    cancelReason?: string | null;
  } = {
    status: status as "PENDING_PAYMENT" | "CONFIRMED" | "ACTIVE" | "COMPLETED" | "CANCELLED" | "REJECTED",
  };

  if (note) updateData.note = note;

  if (status === "CANCELLED") {
    updateData.cancelledAt = new Date();
    if (cancelReason) updateData.cancelReason = cancelReason;
  } else if (status === "REJECTED") {
    updateData.rejectedAt = new Date();
    if (cancelReason) updateData.cancelReason = cancelReason;
  }

  await prisma.booking.update({
    where: { id },
    data: updateData,
  });

  // Otomatis sinkronisasi status ketersediaan armada kendaraan
  if (status === "ACTIVE") {
    await prisma.vehicle.update({
      where: { id: existingBooking.vehicleId },
      data: { status: "RENTED" },
    });
  } else if (["COMPLETED", "CANCELLED", "REJECTED"].includes(status)) {
    const otherActive = await prisma.booking.findFirst({
      where: {
        vehicleId: existingBooking.vehicleId,
        id: { not: id },
        status: { in: ["ACTIVE", "CONFIRMED"] },
      },
    });
    if (!otherActive) {
      await prisma.vehicle.update({
        where: { id: existingBooking.vehicleId },
        data: { status: "AVAILABLE" },
      });
    }
  }

  ["/admin", "/admin/pemesanan", "/admin/kendaraan", "/admin/laporan", "/profile"].forEach((path) =>
    revalidatePath(path)
  );
}
export async function updateDocumentStatus(formData: FormData) { const admin=await requireAdmin(),id=text(formData,"id"),status=text(formData,"status"); if(!id||!["VERIFIED","REJECTED"].includes(status)) fail("/admin/verifikasi","invalid-document"); await prisma.identityDoc.update({where:{id},data:{status:status as never,reviewedBy:admin.id,reviewedAt:new Date()}}); ["/admin","/admin/verifikasi","/admin/pelanggan","/profile"].forEach((path) => revalidatePath(path)); }
export async function toggleCustomerActive(formData: FormData) { await requireAdmin(); const id=text(formData,"id"),active=text(formData,"active")==="true"; if(!id) fail("/admin/pelanggan","invalid-customer"); await prisma.user.update({where:{id},data:{isActive:active}}); revalidatePath("/admin/pelanggan"); }