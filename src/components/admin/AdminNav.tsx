"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function AdminNav({ links }: { links: { href: string; label: string; icon?: string; count: number }[] }) {
  const pathname = usePathname();
  return (
    <nav className="adm-nav">
      {links.map((l) => {
        const active = l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href);
        return (
          <Link key={l.href} href={l.href} className={active ? "active" : ""}>
            {l.icon && <span className="adm-nav-icon" aria-hidden="true">{l.icon}</span>}
            {l.label}
            {l.count > 0 && <span className="count">{l.count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
