"use client";

import { useEffect, useRef, useState } from "react";

type SectionId = "profile" | "bookings" | "documents";

type ProfileSidebarNavProps = {
  locale: "id" | "en";
};

export function ProfileSidebarNav({ locale }: ProfileSidebarNavProps) {
  const [active, setActive] = useState<SectionId>("profile");
  const manualLockUntil = useRef<number>(0);

  const items: Array<{ id: SectionId; label: string }> = [
    { id: "profile", label: locale === "en" ? "My Profile" : "Profil Saya" },
    { id: "bookings", label: locale === "en" ? "Booking History" : "Riwayat Booking" },
    { id: "documents", label: locale === "en" ? "Documents" : "Dokumen" },
  ];

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace("#", "");
      if (hash === "profile" || hash === "bookings" || hash === "documents") {
        setActive(hash);
      }
    };

    const handleScroll = () => {
      if (Date.now() < manualLockUntil.current) return;

      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
      if (atBottom) {
        setActive("documents");
        return;
      }

      const ids: SectionId[] = ["documents", "bookings", "profile"];
      const triggerOffset = 180;

      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= triggerOffset) {
          setActive(id);
          return;
        }
      }

      setActive("profile");
    };

    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("hashchange", syncFromHash);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  function handleClick(id: SectionId) {
    manualLockUntil.current = Date.now() + 700;
    setActive(id);
  }

  return (
    <nav className="mt-5 rounded-xl border border-[#D5DDEA] bg-white p-3 shadow-sm">
      {items.map((item) => {
        const isActive = active === item.id;
        return (
          <a
            key={item.id}
            href={`#${item.id}`}
            onClick={() => handleClick(item.id)}
            className={`block rounded-lg px-4 py-3 text-sm font-semibold transition-colors ${
              isActive
                ? "bg-[#EEF5FF] text-[#0E3FA8]"
                : "text-[#526176] hover:bg-[#F5F7FC]"
            }`}
          >
            {item.label}
          </a>
        );
      })}
    </nav>
  );
}
