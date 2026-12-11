"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/technical-support", label: "Technical After Services" },
  { href: "/claims", label: "Claim Management" },
  { href: "/pdi", label: "PDI" },
  { href: "/manuals", label: "Manuale de reparație" },
  { href: "/software-updates", label: "Update software" },
  { href: "/technical-upgrades", label: "Technical Upgrades" },
  { href: "/feedback", label: "Feedback" },
];

/**
 * One row of links when they fit, a fold-out menu below that width. The importer has one
 * more link than a dealer, so its row needs a wider screen.
 */
export function MainNav({ isImporter }: { isImporter: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const links = isImporter ? [...LINKS, { href: "/admin", label: "Dealeri și conturi" }] : LINKS;
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const current = links.find((l) => isActive(l.href));

  return (
    <>
      <nav
        className={`hidden gap-x-5 whitespace-nowrap text-sm ${isImporter ? "2xl:flex" : "min-[1440px]:flex"}`}
      >
        {links.map((l) => {
          const active = isActive(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={`relative py-5 transition after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:transition ${
                active
                  ? "font-medium text-white after:bg-orange"
                  : "text-white/65 after:bg-transparent hover:text-white"
              }`}
            >
              {l.label}
            </Link>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="main-menu"
        className={`flex min-w-0 items-center gap-2 py-4 text-sm font-medium text-white ${
          isImporter ? "2xl:hidden" : "min-[1440px]:hidden"
        }`}
      >
        <svg aria-hidden viewBox="0 0 20 20" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          {open ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M3 6h14M3 10h14M3 14h14" />}
        </svg>
        <span className="truncate">{current?.label ?? "Meniu"}</span>
      </button>

      {open && (
        <nav
          id="main-menu"
          className={`order-last -mx-4 basis-full border-t border-white/15 px-4 py-2 text-sm ${
            isImporter ? "2xl:hidden" : "min-[1440px]:hidden"
          }`}
        >
          {links.map((l) => {
            const active = isActive(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`block border-l-2 py-2.5 pl-3 transition ${
                  active ? "border-orange font-medium text-white" : "border-transparent text-white/70 hover:text-white"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
