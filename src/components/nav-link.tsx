"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      className={cx(
        "whitespace-nowrap rounded px-3 py-1.5 text-sm font-medium transition-colors",
        active ? "bg-steel-900 text-white" : "text-steel-600 hover:bg-steel-100 hover:text-steel-900",
      )}
    >
      {children}
    </Link>
  );
}
