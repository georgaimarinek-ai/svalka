"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  requestPasswordReset,
  resendVerifyCode,
  resetPassword,
  verifyEmail,
  type AuthFormState,
} from "@/lib/auth/actions";
import { useFormAction } from "@/lib/useFormAction";

const inputClass =
  "mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";
const buttonClass =
  "rounded-lg bg-brand px-4 py-3 text-base font-semibold text-white hover:bg-brand-dark disabled:opacity-60";

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={id} className="mt-1 text-sm text-red-700">
      {errors[0]}
    </p>
  );
}

function Messages({ state }: { state: AuthFormState }) {
  return (
    <>
      {state.message && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {state.message}
        </p>
      )}
      {state.notice && (
        <p role="status" className="rounded-lg bg-brand-soft p-3 text-sm">
          {state.notice}
        </p>
      )}
    </>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mx-auto max-w-md rounded-xl border border-line bg-surface p-5">
      <h1 className="text-xl font-bold">{title}</h1>
      {children}
    </section>
  );
}

function CodeField({ errors }: { errors?: string[] }) {
  return (
    <label className="block text-sm font-medium">
      Код из письма
      <input
        name="code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={6}
        required
        autoFocus
        aria-describedby="code-error"
        className={`${inputClass} text-center text-2xl font-semibold tracking-[0.4em]`}
      />
      <FieldError id="code-error" errors={errors} />
    </label>
  );
}

/** Ввод кода после регистрации. */
export function VerifyForm({ email }: { email: string }) {
  const verify = useFormAction<AuthFormState>(verifyEmail, {});
  const resend = useFormAction<AuthFormState>(resendVerifyCode, {});

  return (
    <Card title="Подтвердите почту">
      <p className="mt-2 text-sm text-muted">
        Мы отправили письмо с кодом из 6 цифр на{" "}
        <span className="font-medium text-ink">{email}</span>. Если письма нет,
        загляните в папку «Спам».
      </p>

      <form {...verify.formProps} className="mt-4 flex flex-col gap-4" noValidate>
        <input type="hidden" name="email" value={email} />
        <CodeField errors={verify.state.fieldErrors?.code} />
        <Messages state={verify.state} />
        <button type="submit" disabled={verify.pending} className={buttonClass}>
          {verify.pending ? "Подождите…" : "Подтвердить"}
        </button>
      </form>

      <form {...resend.formProps} className="mt-4 flex flex-col gap-3">
        <input type="hidden" name="email" value={email} />
        <Messages state={resend.state} />
        <button
          type="submit"
          disabled={resend.pending}
          className="text-sm font-medium text-brand disabled:opacity-60"
        >
          {resend.pending ? "Отправляем…" : "Отправить код ещё раз"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        Ошиблись в адресе?{" "}
        <Link href="/register" className="font-medium text-brand">
          Зарегистрироваться заново
        </Link>
      </p>
    </Card>
  );
}

/** Шаг 1 восстановления: адрес почты. */
export function ForgotForm() {
  const { state, formProps, pending } = useFormAction<AuthFormState>(
    requestPasswordReset,
    {},
  );

  return (
    <Card title="Восстановление пароля">
      <p className="mt-2 text-sm text-muted">
        Укажите почту, с которой регистрировались. Мы пришлём код для смены
        пароля.
      </p>
      <form {...formProps} className="mt-4 flex flex-col gap-4" noValidate>
        <label className="block text-sm font-medium">
          Email
          <input
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            defaultValue={state.values?.email}
            aria-describedby="email-error"
            className={inputClass}
          />
          <FieldError id="email-error" errors={state.fieldErrors?.email} />
        </label>
        <Messages state={state} />
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Отправляем…" : "Получить код"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        Вспомнили пароль?{" "}
        <Link href="/login" className="font-medium text-brand">
          Войти
        </Link>
      </p>
    </Card>
  );
}

/** Шаг 2 восстановления: код и новый пароль. */
export function ResetForm({ email }: { email: string }) {
  const { state, formProps, pending } = useFormAction<AuthFormState>(
    resetPassword,
    {},
  );
  const errors = state.fieldErrors ?? {};

  return (
    <Card title="Новый пароль">
      <p className="mt-2 text-sm text-muted">
        Если адрес <span className="font-medium text-ink">{email}</span>{" "}
        зарегистрирован, на него пришло письмо с кодом из 6 цифр. Если письма
        нет, загляните в папку «Спам».
      </p>
      <form {...formProps} className="mt-4 flex flex-col gap-4" noValidate>
        <input type="hidden" name="email" value={email} />
        <CodeField errors={errors.code} />
        <label className="block text-sm font-medium">
          Новый пароль
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            required
            aria-describedby="password-error"
            className={inputClass}
          />
          {!errors.password && (
            <span className="mt-1 block text-xs font-normal text-muted">
              Не короче 8 символов
            </span>
          )}
          <FieldError id="password-error" errors={errors.password} />
        </label>
        <Messages state={state} />
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Подождите…" : "Сохранить пароль и войти"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-muted">
        Код не пришёл?{" "}
        <Link href="/forgot" className="font-medium text-brand">
          Запросить ещё раз
        </Link>
      </p>
    </Card>
  );
}
