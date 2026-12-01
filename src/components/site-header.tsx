import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LanguageSwitcher } from "@/components/language-switcher";
import { UserNavDropdown } from "@/components/user-nav-dropdown";
import { getCurrentUser } from "@/lib/auth";
import { getLocale, pick } from "@/lib/i18n";

type SiteHeaderProps = {
  activePage?: "home" | "kendaraan" | "tentang" | "faq";
};

const navLinks = [
  { id: "Beranda", en: "Home", href: "/", key: "home" },
  { id: "Kendaraan", en: "Vehicles", href: "/kendaraan", key: "kendaraan" },
  { id: "Tentang Kami", en: "About Us", href: "/tentang-kami", key: "tentang" },
  { id: "Bantuan", en: "Help", href: "/faq", key: "faq" },
] as const;

export async function SiteHeader({ activePage }: SiteHeaderProps) {
  const [user, locale] = await Promise.all([getCurrentUser(), getLocale()]);
  if (user?.role === "ADMIN") {
    redirect("/admin");
  }
  const roleLabel = pick(locale, { id: "Pelanggan RentGo", en: "RentGo Customer" });

  return (
    <header className="sticky top-0 z-50 border-b border-[#E4E9F2] bg-white">
      <div className="mx-auto flex h-20 max-w-[1232px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center" aria-label={pick(locale, { id: "Beranda RentGo", en: "RentGo home" })}>
          <Image src="/referensi/Logo%20RentGo.svg" alt="RentGo" width={174} height={58} priority className="h-6 w-auto" />
        </Link>
        <nav className="hidden items-center gap-8 text-base font-semibold text-[#4B5565] md:flex" aria-label={pick(locale, { id: "Navigasi utama", en: "Main navigation" })}>
          {navLinks.map((link) => <Link key={link.key} href={link.href} className={link.key === activePage ? "text-[#0E3FA8]" : "hover:text-[#0E3FA8]"}>{link[locale]}</Link>)}
        </nav>
        <div className="flex items-center gap-2 sm:gap-4">
          <LanguageSwitcher locale={locale} />
          {user ? (
            <UserNavDropdown user={user} roleLabel={roleLabel} locale={locale} />
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-[#0E3FA8] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0B348D] sm:px-5 sm:py-3 sm:text-sm"
            >
              {pick(locale, { id: "Masuk", en: "Login" })}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}