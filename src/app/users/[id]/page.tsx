import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ListingGrid } from "@/components/ListingGrid";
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
  const listings = await getUserListings(user.id, { onlyActive: true });

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-xl border border-line bg-surface p-5">
        <h1 className="text-xl font-bold">{user.name}</h1>
        <p className="mt-1 text-sm text-muted">
          На Свалке с {formatDate(user.createdAt)}
        </p>
      </section>
      <section>
        <h2 className="mb-3 text-lg font-bold">Объявления</h2>
        <ListingGrid
          listings={listings}
          emptyText="У пользователя пока нет активных объявлений."
        />
      </section>
    </div>
  );
}
