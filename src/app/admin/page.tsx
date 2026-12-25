import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ListingModeration, UserModeration } from "@/components/AdminControls";
import { LocalTime } from "@/components/LocalTime";
import { dismissReport } from "@/lib/admin/actions";
import {
  getBlockedUsers,
  getHiddenListings,
  getOpenReports,
} from "@/lib/admin/queries";
import { getCurrentUser } from "@/lib/auth/session";
import { reasonLabels } from "@/lib/reports/types";

export const metadata: Metadata = { title: "Модерация" };

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Загрузка…</p>}>
      <Admin />
    </Suspense>
  );
}

const cardClass = "rounded-xl bg-surface p-4 shadow-card";
const emptyClass =
  "rounded-xl border border-dashed border-line bg-surface p-6 text-center text-sm text-muted";

async function Admin() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  // Посторонним раздел не существует.
  if (!user.isAdmin) notFound();

  const [reports, hidden, blocked] = await Promise.all([
    getOpenReports(),
    getHiddenListings(),
    getBlockedUsers(),
  ]);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-7">
      <h1 className="text-2xl font-bold">Модерация</h1>

      <section>
        <h2 className="mb-3 text-[21px] font-bold">
          Новые жалобы{reports.length > 0 && ` · ${reports.length}`}
        </h2>
        {reports.length === 0 ? (
          <p className={emptyClass}>Новых жалоб нет.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {reports.map((report) => (
              <li key={report.id} className={cardClass}>
                <p className="text-xs text-muted">
                  <LocalTime iso={report.createdAt.toISOString()} /> ·{" "}
                  жалуется{" "}
                  <Link
                    href={`/users/${report.reporterId}`}
                    className="font-medium text-brand"
                  >
                    {report.reporterName}
                  </Link>
                </p>
                <p className="mt-1.5 text-[15px] font-semibold">
                  {reasonLabels[report.reason]}
                </p>
                {report.comment && (
                  <p className="mt-1 text-sm break-words whitespace-pre-line">
                    {report.comment}
                  </p>
                )}
                <p className="mt-2 text-sm">
                  {report.listingId ? (
                    <>
                      Объявление:{" "}
                      <Link
                        href={`/listings/${report.listingId}`}
                        className="font-medium text-brand"
                      >
                        {report.listingTitle}
                      </Link>
                      , автор{" "}
                    </>
                  ) : (
                    "Пользователь: "
                  )}
                  <Link
                    href={`/users/${report.userId}`}
                    className="font-medium text-brand"
                  >
                    {report.userName}
                  </Link>
                </p>
                <div className="mt-3 flex flex-col gap-2">
                  {report.listingId && (
                    <ListingModeration
                      listingId={report.listingId}
                      hidden={report.listingHidden}
                    />
                  )}
                  <UserModeration
                    userId={report.userId}
                    blocked={report.userBlocked}
                  />
                  <form action={dismissReport}>
                    <input type="hidden" name="reportId" value={report.id} />
                    <button
                      type="submit"
                      className="rounded-full bg-page px-4 py-2.5 text-sm font-semibold hover:bg-line"
                    >
                      Нарушения нет, закрыть жалобу
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-[21px] font-bold">Скрытые объявления</h2>
        {hidden.length === 0 ? (
          <p className={emptyClass}>Скрытых объявлений нет.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {hidden.map((listing) => (
              <li key={listing.id} className={cardClass}>
                <Link
                  href={`/listings/${listing.id}`}
                  className="text-[15px] font-semibold text-brand"
                >
                  {listing.title}
                </Link>
                <p className="mt-0.5 text-xs text-muted">
                  Автор:{" "}
                  <Link href={`/users/${listing.ownerId}`}>
                    {listing.ownerName}
                  </Link>
                  {listing.reason && ` · причина: ${listing.reason}`}
                </p>
                <div className="mt-3">
                  <ListingModeration listingId={listing.id} hidden />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-[21px] font-bold">
          Заблокированные пользователи
        </h2>
        {blocked.length === 0 ? (
          <p className={emptyClass}>Заблокированных нет.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {blocked.map((item) => (
              <li key={item.id} className={cardClass}>
                <Link
                  href={`/users/${item.id}`}
                  className="text-[15px] font-semibold text-brand"
                >
                  {item.name}
                </Link>
                <p className="mt-0.5 text-xs break-all text-muted">
                  {item.email}
                  {item.reason && ` · причина: ${item.reason}`}
                </p>
                <div className="mt-3">
                  <UserModeration userId={item.id} blocked />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
