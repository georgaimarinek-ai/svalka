"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/Icon";

const items: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Лента", icon: "home" },
  { href: "/favorites", label: "Избранное", icon: "heart" },
  { href: "/listings/new", label: "Разместить", icon: "plus" },
  { href: "/chats", label: "Сообщения", icon: "chat" },
  { href: "/profile", label: "Профиль", icon: "user" },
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
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 rounded-full bg-ink px-1.5 shadow-lg shadow-ink/20 sm:hidden"
    >
      <ul className="mx-auto flex max-w-5xl">
        {items.map((item) => {
          const active =
            pathname === item.href ||
            (item.href === "/chats" && pathname?.startsWith("/chats/"));
          return (
            <li key={item.href} className="flex-1">
              {item.icon === "plus" ? (
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  aria-label={item.label}
                  className="flex h-16 items-center justify-center"
                >
                  <span className="flex size-12 items-center justify-center rounded-full bg-brand text-white">
                    <Icon name="plus" size={24} />
                  </span>
                </Link>
              ) : (
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-16 flex-col items-center justify-center gap-1 text-[10.5px] font-medium ${
                    active ? "text-white" : "text-[#b9ac9c]"
                  }`}
                >
                  <span className="relative leading-none">
                    <Icon name={item.icon} />
                    {item.href === "/chats" && chatBadge}
                  </span>
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
