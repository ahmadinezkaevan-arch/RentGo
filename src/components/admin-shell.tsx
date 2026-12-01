import Image from "next/image";
import Link from "next/link";
import { AdminLogoutButton } from "@/components/admin-logout-button";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

const links = [
  ["Dashboard", "/admin"],
  ["Laporan", "/admin/laporan"],
  ["Pemesanan", "/admin/pemesanan"],
  ["Ulasan", "/admin/ulasan"],
  ["Verifikasi dokumen", "/admin/verifikasi"],
  ["Pelanggan", "/admin/pelanggan"],
  ["Kendaraan", "/admin/kendaraan"],
  ["Kategori", "/admin/kategori"],
];

export async function AdminShell({ active, children }: { active: string; children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") redirect("/login?error=admin-required");
  return (
    <div className="min-h-screen bg-white text-[#17263B]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-[#E1E6EC] bg-white lg:flex lg:flex-col">
        <div className="flex h-20 items-center gap-3 border-b border-[#E1E6EC] px-6">
          <Image src="/referensi/Logo%20RentGo.svg" alt="RentGo" width={174} height={58} className="h-5 w-auto" />
        </div>
        <nav className="flex-1 p-4" aria-label="Navigasi admin">
          {links.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className={`mb-1 flex rounded-lg px-3 py-3 text-sm font-semibold ${
                href === active
                  ? "bg-[#245FD4] text-white"
                  : "text-[#526177] hover:bg-[#EEF4FF] hover:text-[#245FD4]"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="lg:ml-64">
        <header className="flex h-20 items-center justify-between border-b border-[#E1E6EC] bg-white px-5 lg:px-9">
          <div className="flex items-center gap-3">
            <div className="lg:hidden">
              <Image src="/referensi/Logo%20RentGo.svg" alt="RentGo" width={120} height={40} className="h-5 w-auto" />
            </div>
            <span className="hidden text-sm font-semibold text-[#526177] lg:inline">Portal Administrator RentGo</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-[#17263B]">{user.name}</p>
              <p className="text-xs text-[#66758A]">{user.email}</p>
            </div>
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#EBF1FC] text-xs font-bold text-[#245FD4]">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <AdminLogoutButton />
          </div>
        </header>
        <div className="mx-auto max-w-7xl px-5 py-8 lg:px-9">{children}</div>
      </main>
    </div>
  );
}