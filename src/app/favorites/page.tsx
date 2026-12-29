import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ListingGrid, ListingGridSkeleton } from "@/components/ListingGrid";
import { getCurrentUser } from "@/lib/auth/session";
import { getFavorites } from "@/lib/favorites/queries";

export const metadata: Metadata = { title: "Избранное" };

export default function FavoritesPage() {
  return (
    <div>
      <h1 className="mb-3 text-2xl font-bold">Избранное</h1>
      <Suspense fallback={<ListingGridSkeleton />}>
        <Favorites />
      </Suspense>
    </div>
  );
}

async function Favorites() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const listings = await getFavorites(user.id);
  return (
    <ListingGrid
      listings={listings}
      favoriteIds={new Set(listings.map((listing) => listing.id))}
      emptyText="Здесь будут объявления, которые вы отметили сердечком."
    />
  );
}
