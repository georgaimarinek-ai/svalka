import {
  blockUser,
  deleteListing,
  hideListing,
  restoreListing,
  unblockUser,
} from "@/lib/admin/actions";

const buttonClass =
  "rounded-full bg-page px-4 py-2.5 text-sm font-semibold hover:bg-line";
const dangerClass =
  "rounded-full bg-red-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-800";
const reasonClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-brand";

/** Действие с полем «причина»: раскрывается по нажатию, работает без скриптов. */
function ReasonAction({
  label,
  submitLabel,
  action,
  hiddenName,
  hiddenValue,
  placeholder,
}: {
  label: string;
  submitLabel: string;
  action: (formData: FormData) => Promise<void>;
  hiddenName: string;
  hiddenValue: string;
  placeholder: string;
}) {
  return (
    <details className="group">
      <summary className={`${buttonClass} inline-block cursor-pointer list-none`}>
        {label}
      </summary>
      <form action={action} className="mt-2 flex flex-col gap-2">
        <input type="hidden" name={hiddenName} value={hiddenValue} />
        <input
          name="reason"
          maxLength={300}
          placeholder={placeholder}
          aria-label="Причина"
          className={reasonClass}
        />
        <button type="submit" className={`${dangerClass} self-start`}>
          {submitLabel}
        </button>
      </form>
    </details>
  );
}

/** Кнопки модератора для объявления. */
export function ListingModeration({
  listingId,
  hidden,
}: {
  listingId: string;
  hidden: boolean;
}) {
  return (
    <div className="flex flex-wrap items-start gap-2">
      {hidden ? (
        <form action={restoreListing}>
          <input type="hidden" name="listingId" value={listingId} />
          <button type="submit" className={buttonClass}>
            Вернуть в ленту
          </button>
        </form>
      ) : (
        <ReasonAction
          label="Скрыть объявление"
          submitLabel="Скрыть"
          action={hideListing}
          hiddenName="listingId"
          hiddenValue={listingId}
          placeholder="Причина, её увидит автор"
        />
      )}
      <details>
        <summary className={`${buttonClass} inline-block cursor-pointer list-none`}>
          Удалить
        </summary>
        <form action={deleteListing} className="mt-2">
          <input type="hidden" name="listingId" value={listingId} />
          <p className="mb-2 text-xs text-muted">
            Объявление, фото и переписка по нему удалятся навсегда.
          </p>
          <button type="submit" className={dangerClass}>
            Да, удалить навсегда
          </button>
        </form>
      </details>
    </div>
  );
}

/** Кнопки модератора для пользователя. */
export function UserModeration({
  userId,
  blocked,
}: {
  userId: string;
  blocked: boolean;
}) {
  if (blocked) {
    return (
      <form action={unblockUser}>
        <input type="hidden" name="userId" value={userId} />
        <button type="submit" className={buttonClass}>
          Разблокировать
        </button>
      </form>
    );
  }
  return (
    <ReasonAction
      label="Заблокировать пользователя"
      submitLabel="Заблокировать"
      action={blockUser}
      hiddenName="userId"
      hiddenValue={userId}
      placeholder="Причина блокировки"
    />
  );
}
