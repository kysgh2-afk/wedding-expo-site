"use client";

import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

function PendingHint() {
  const { pending } = useLinkStatus();
  return <span aria-hidden="true" className={`absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-current transition-opacity motion-reduce:transition-none ${pending ? "opacity-70" : "opacity-0"}`} />;
}

export function CategoryLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  const router = useRouter();
  const prepare = () => {
    // Keep ranking navigation fresh; other categories are warmed on intent,
    // rather than downloading every full page on initial load.
    if (href !== "/popular") router.prefetch(href);
  };
  return (
    <Link href={href} prefetch={href === "/popular" ? false : null}
      onMouseEnter={prepare} onFocus={prepare} onTouchStart={prepare}
      className={`relative ${className}`}>
      {children}<PendingHint />
    </Link>
  );
}
