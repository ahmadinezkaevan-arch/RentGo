import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { createBooking } from "@/app/checkout/actions";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getLocale, pick } from "@/lib/i18n";
import { CheckoutForm } from "./checkout-form";

type CheckoutPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string }>;
};

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: CheckoutPageProps): Promise<Metadata> {
  const { slug } = await params;
  const vehicle = await prisma.vehicle.findUnique({ where: { slug }, select: { name: true } });

  if (!vehicle) {
    return {
      title: "Checkout - RentGo",
    };
  }

  return {
    title: `Checkout ${vehicle.name} - RentGo`,
    description: `Lengkapi data booking dan pembayaran untuk menyewa ${vehicle.name} di RentGo.`,
  };
}

export default async function CheckoutPage({ params, searchParams }: CheckoutPageProps) {
  const { slug } = await params;
  const [query, locale, user, vehicle] = await Promise.all([
    searchParams,
    getLocale(),
    getCurrentUser(),
    prisma.vehicle.findUnique({
      where: { slug },
      include: { category: { select: { name: true } } },
    }),
  ]);

  if (!user) redirect(`/login?next=${encodeURIComponent(`/checkout/${slug}`)}`);
  if (!vehicle || vehicle.status === "INACTIVE") notFound();

  const t = (id: string, en: string) => pick(locale, { id, en });

  return (
    <main className="min-h-screen bg-[#F5F7FC]">
      <SiteHeader activePage="kendaraan" />

      <section className="mx-auto max-w-[1232px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <nav className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#667085]" aria-label="Breadcrumb">
          <Link href="/kendaraan" className="hover:text-[#0E3FA8]">
            {t("Kendaraan", "Vehicles")}
          </Link>
          <span className="text-[#8A94A6]">/</span>
          <Link href={`/kendaraan/${vehicle.slug}`} className="hover:text-[#0E3FA8]">
            {vehicle.name}
          </Link>
          <span className="text-[#8A94A6]">/</span>
          <span className="text-[#132033]">Checkout</span>
        </nav>

        <CheckoutForm
          vehicle={vehicle}
          user={user}
          locale={locale}
          error={query.error}
          action={createBooking}
        />
      </section>

      <SiteFooter />
    </main>
  );
}
