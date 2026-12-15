"use client";

import Link from "next/link";
import { sendReport, type ReportFormState } from "@/lib/reports/actions";
import {
  MAX_REPORT_COMMENT,
  reasonHints,
  reasonLabels,
  reportReasons,
} from "@/lib/reports/types";
import { useFormAction } from "@/lib/useFormAction";

export function ReportForm({
  target,
  backHref,
}: {
  target: { listingId: string } | { userId: string };
  backHref: string;
}) {
  const { state, formProps, pending } = useFormAction<ReportFormState>(
    sendReport,
    {},
  );

  if (state.sent) {
    return (
      <div role="status">
        <p className="text-[15px] font-semibold">Спасибо, жалоба отправлена.</p>
        <p className="mt-1 text-sm text-muted">
          Модератор посмотрит её и примет меры, если правила нарушены.
        </p>
        <Link
          href={backHref}
          className="mt-4 inline-block rounded-full bg-page px-5 py-3 text-sm font-semibold hover:bg-line"
        >
          Вернуться
        </Link>
      </div>
    );
  }

  return (
    <form {...formProps} className="flex flex-col gap-4">
      {"listingId" in target ? (
        <input type="hidden" name="listingId" value={target.listingId} />
      ) : (
        <input type="hidden" name="userId" value={target.userId} />
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Что не так?</legend>
        {reportReasons.map((reason) => (
          <label
            key={reason}
            className="flex cursor-pointer items-start gap-3 rounded-lg bg-page px-3.5 py-3 has-checked:bg-brand-soft"
          >
            <input
              type="radio"
              name="reason"
              value={reason}
              required
              defaultChecked={state.values?.reason === reason}
              className="mt-0.5 size-4 shrink-0 accent-brand"
            />
            <span>
              <span className="block text-sm font-semibold">
                {reasonLabels[reason]}
              </span>
              <span className="block text-xs text-muted">
                {reasonHints[reason]}
              </span>
            </span>
          </label>
        ))}
      </fieldset>

      <label className="block text-sm font-medium">
        Комментарий
        <textarea
          name="comment"
          rows={3}
          maxLength={MAX_REPORT_COMMENT}
          defaultValue={state.values?.comment}
          placeholder="Необязательно. Что именно нарушено?"
          className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
      </label>

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <div className="flex gap-2.5">
        <Link
          href={backHref}
          className="flex-1 rounded-full bg-page px-5 py-3.5 text-center text-base font-semibold hover:bg-line"
        >
          Отмена
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="flex-1 rounded-full bg-brand px-5 py-3.5 text-base font-bold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {pending ? "Подождите…" : "Отправить"}
        </button>
      </div>
    </form>
  );
}
