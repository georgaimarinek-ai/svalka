import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ListingGrid } from "@/components/ListingGrid";
import { logout } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserListings } from "@/lib/listings/queries";

export const metadata: Metadata = { title: "Профиль" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Загрузка…</p>}>
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const listings = await getUserListings(user.id, { onlyActive: false });

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-wrap items-start gap-3 rounded-xl border border-line bg-surface p-5">
        <div className="mr-auto">
          <h1 className="text-xl font-bold">{user.name}</h1>
          <p className="mt-1 text-sm text-muted">{user.email}</p>
          <Link
            href={`/users/${user.id}`}
            className="mt-2 inline-block text-sm font-medium text-brand"
          >
            Как меня видят другие
          </Link>
        </div>
        <form action={logout}>
          <button
            type="submit"
            className="rounded-lg border border-line px-4 py-2.5 text-sm font-medium hover:bg-page"
          >
            Выйти
          </button>
        </form>
      </section>

      <section>
        <div className="mb-3 flex items-center gap-3">
          <h2 className="mr-auto text-lg font-bold">Мои объявления</h2>
          <Link
            href="/listings/new"
            className="rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
          >
            Разместить
          </Link>
        </div>
        <ListingGrid
          listings={listings}
          emptyText="У вас пока нет объявлений."
        />
      </section>
    </div>
  );
}
