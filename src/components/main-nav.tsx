"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/technical-support", label: "Technical After Services" },
  { href: "/claims", label: "Claim Management" },
  { href: "/manuals", label: "Manuale de reparație" },
  { href: "/software-updates", label: "Update software" },
  { href: "/technical-upgrades", label: "Technical Upgrades" },
];

export function MainNav({ isImporter }: { isImporter: boolean }) {
  const pathname = usePathname();
  const links = isImporter ? [...LINKS, { href: "/admin", label: "Dealeri și conturi" }] : LINKS;

  return (
    <nav className="flex flex-wrap gap-x-6 text-sm">
      {links.map((l) => {
        const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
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
  );
}
