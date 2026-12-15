import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { UserModeration } from "@/components/AdminControls";
import { Icon } from "@/components/Icon";
import { ListingGrid } from "@/components/ListingGrid";
import { getCurrentUser } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { getPublicUser, getUserListings } from "@/lib/listings/queries";

export async function generateMetadata({
  params,
}: PageProps<"/users/[id]">): Promise<Metadata> {
  const { id } = await params;
  const user = await getPublicUser(id);
  return { title: user?.name ?? "Пользователь не найден" };
}

export default function UserPage({ params }: PageProps<"/users/[id]">) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Загрузка…</p>}>
      <UserProfile params={params} />
    </Suspense>
  );
}

async function UserProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getPublicUser(id);
  if (!user) notFound();
  const viewer = await getCurrentUser();
  const isSelf = viewer?.id === user.id;
  const listings = user.blocked
    ? []
    : await getUserListings(user.id, { onlyActive: true });

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-xl bg-surface shadow-card p-5">
        <h1 className="text-2xl font-bold">{user.name}</h1>
        <p className="mt-1 text-sm text-muted">
          На Свалке с {formatDate(user.createdAt)}
        </p>
        {user.blocked && (
          <p
            role="status"
            className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800"
          >
            Пользователь заблокирован за нарушение правил площадки.
            {viewer?.isAdmin &&
              user.blockedReason &&
              ` Причина: ${user.blockedReason}.`}
          </p>
        )}
        {viewer?.isAdmin && !isSelf && (
          <div className="mt-4 border-t border-line pt-4">
            <h2 className="mb-2 font-sans text-sm font-semibold">Модерация</h2>
            <UserModeration userId={user.id} blocked={user.blocked} />
          </div>
        )}
      </section>
      <section>
        <h2 className="mb-3 text-[21px] font-bold">Объявления</h2>
        <ListingGrid
          listings={listings}
          emptyText="У пользователя пока нет активных объявлений."
        />
      </section>
      {!isSelf && !user.blocked && (
        <p className="text-center">
          <Link
            href={viewer ? `/report?user=${user.id}` : "/login"}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] text-muted hover:text-ink"
          >
            <Icon name="flag" size={15} />
            Пожаловаться на пользователя
          </Link>
        </p>
      )}
    </div>
  );
}
