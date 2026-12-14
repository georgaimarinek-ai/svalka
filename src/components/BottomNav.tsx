"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

const items = [
  { href: "/", label: "Лента", icon: "🏠" },
  { href: "/favorites", label: "Избранное", icon: "♡" },
  { href: "/listings/new", label: "Разместить", icon: "➕" },
  { href: "/chats", label: "Сообщения", icon: "💬" },
  { href: "/profile", label: "Профиль", icon: "👤" },
];

/** Пока адрес страницы неизвестен, показываем меню без выделения. */
export function BottomNav({ chatBadge }: { chatBadge?: ReactNode }) {
  return (
    <Suspense fallback={<NavView pathname={null} chatBadge={chatBadge} />}>
      <CurrentNav chatBadge={chatBadge} />
    </Suspense>
  );
}

function CurrentNav({ chatBadge }: { chatBadge?: ReactNode }) {
  return <NavView pathname={usePathname()} chatBadge={chatBadge} />;
}

function NavView({
  pathname,
  chatBadge,
}: {
  pathname: string | null;
  chatBadge?: ReactNode;
}) {
  return (
    <nav
      aria-label="Основная навигация"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] sm:hidden"
    >
      <ul className="mx-auto flex max-w-5xl">
        {items.map((item) => {
          const active =
            pathname === item.href ||
            (item.href === "/chats" && pathname?.startsWith("/chats/"));
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  active ? "text-brand" : "text-muted"
                }`}
              >
                <span className="relative text-lg leading-none">
                  <span aria-hidden>{item.icon}</span>
                  {item.href === "/chats" && chatBadge}
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
