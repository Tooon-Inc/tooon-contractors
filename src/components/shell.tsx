"use client";

import { AppShell } from "@tooon-inc/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function Shell(props: { demo: boolean; children: ReactNode }) {
  const path = usePathname();
  const nav = [
    { href: "/", label: "委託先", current: path === "/" || path.startsWith("/partners") || path.startsWith("/orders") },
    { href: "/requests", label: "請求", current: path.startsWith("/requests") },
  ];
  return (
    <AppShell
      brand="業務委託"
      nav={nav}
      as={Link}
      foot={props.demo ? "見本データで動いています" : "Tooon とつながっています"}
    >
      {props.children}
    </AppShell>
  );
}
