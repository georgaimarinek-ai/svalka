import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ListingGrid } from "@/components/ListingGrid";
import { getOpenReportCount } from "@/lib/admin/queries";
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
  const openReports = user.isAdmin ? await getOpenReportCount() : 0;

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-wrap items-start gap-3 rounded-xl bg-surface shadow-card p-5">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold">{user.name}</h1>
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
            className="rounded-full bg-page px-5 py-2.5 text-sm font-semibold hover:bg-line"
          >
            Выйти
          </button>
        </form>
      </section>

      {user.isAdmin && (
        <Link
          href="/admin"
          className="flex items-center gap-3 rounded-xl bg-surface p-4 shadow-card hover:shadow-md"
        >
          <span className="mr-auto text-[15px] font-semibold">Модерация</span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              openReports > 0 ? "bg-brand text-white" : "bg-page text-muted"
            }`}
          >
            {openReports > 0 ? `Жалоб: ${openReports}` : "Жалоб нет"}
          </span>
        </Link>
      )}

      <section>
        <div className="mb-3 flex items-center gap-3">
          <h2 className="mr-auto text-[21px] font-bold">Мои объявления</h2>
          <Link
            href="/listings/new"
            className="rounded-full bg-brand px-3 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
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
