"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { logout } from "@/app/auth/actions";
import type { Locale } from "@/lib/i18n";

type UserNavDropdownProps = {
  user: {
    name: string;
    email: string;
  };
  roleLabel: string;
  locale: Locale;
};

function pick<T>(locale: Locale, values: { id: T; en: T }): T {
  return values[locale];
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

export function UserNavDropdown({ user, roleLabel, locale }: UserNavDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Profile Button Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2.5 rounded-xl p-1 text-left transition-colors hover:bg-[#F2F5F9] focus:outline-none"
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="Menu akun profil"
      >
        <span className="hidden text-right lg:block">
          <span className="block text-sm font-semibold text-[#132033]">{user.name}</span>
          <span className="block text-xs font-semibold text-[#667085]">{roleLabel}</span>
        </span>
        <span className="grid h-10 w-10 place-items-center rounded-full bg-[#0E3FA8] text-sm font-semibold text-white sm:h-11 sm:w-11">
          {initials(user.name)}
        </span>
        <svg
          className={`h-4 w-4 text-[#667085] transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {/* Pop-up Menu */}
      {isOpen && (
        <div
          className="absolute right-0 mt-2 w-60 origin-top-right rounded-2xl bg-white p-2 shadow-xl animate-in fade-in zoom-in-95 duration-150 z-50"
          role="menu"
          aria-orientation="vertical"
        >
          {/* User Header */}
          <div className="flex items-center gap-3 border-b border-[#EDF0F3] px-3 py-2.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#EBF1FC] text-xs font-bold text-[#0E3FA8]">
              {initials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-[#132033]">{user.name}</p>
              <p className="truncate text-xs text-[#667085]">{user.email}</p>
            </div>
          </div>

          <div className="mt-1 space-y-0.5">
            {/* Opsi 1: Ke Halaman Profil */}
            <Link
              href="/profile"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#344054] transition-colors hover:bg-[#F2F5F9] hover:text-[#0E3FA8]"
              role="menuitem"
            >
              <svg className="h-4 w-4 text-[#667085]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>{pick(locale, { id: "Halaman Profil", en: "Profile Page" })}</span>
            </Link>

            {/* Opsi 2: Log Out */}
            <form action={logout}>
              <button
                type="submit"
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#D92D20] transition-colors hover:bg-[#FEE4E2]"
                role="menuitem"
              >
                <svg className="h-4 w-4 text-[#D92D20]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span>{pick(locale, { id: "Keluar (Log out)", en: "Log out" })}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
