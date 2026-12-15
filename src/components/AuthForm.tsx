"use client";

import Link from "next/link";
import { login, register, type AuthFormState } from "@/lib/auth/actions";
import { useFormAction } from "@/lib/useFormAction";

const inputClass =
  "mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={id} className="mt-1 text-sm text-red-700">
      {errors[0]}
    </p>
  );
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const { state, formProps, pending } = useFormAction<AuthFormState>(
    isRegister ? register : login,
    {},
  );
  const errors = state.fieldErrors ?? {};

  return (
    <section className="mx-auto max-w-md rounded-xl border border-line bg-surface p-5">
      <h1 className="text-xl font-bold">
        {isRegister ? "Регистрация" : "Вход"}
      </h1>

      <form {...formProps} className="mt-4 flex flex-col gap-4" noValidate>
        {isRegister && (
          <label className="block text-sm font-medium">
            Имя
            <input
              name="name"
              type="text"
              autoComplete="name"
              required
              defaultValue={state.values?.name}
              aria-describedby="name-error"
              className={inputClass}
            />
            <FieldError id="name-error" errors={errors.name} />
          </label>
        )}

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
          <FieldError id="email-error" errors={errors.email} />
        </label>

        <label className="block text-sm font-medium">
          Пароль
          <input
            name="password"
            type="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            required
            aria-describedby="password-error"
            className={inputClass}
          />
          {isRegister && !errors.password && (
            <span className="mt-1 block text-xs font-normal text-muted">
              Не короче 8 символов
            </span>
          )}
          <FieldError id="password-error" errors={errors.password} />
        </label>

        {!isRegister && (
          <Link
            href="/forgot"
            className="-mt-2 self-start text-sm font-medium text-brand"
          >
            Забыли пароль?
          </Link>
        )}

        {isRegister && (
          <div>
            <label className="flex items-start gap-2 text-sm">
              <input
                name="consent"
                type="checkbox"
                required
                className="mt-0.5 size-4 accent-brand"
              />
              <span>Согласен на обработку персональных данных</span>
            </label>
            <FieldError id="consent-error" errors={errors.consent} />
          </div>
        )}

        {state.message && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {state.message}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-brand px-4 py-3 text-base font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {pending
            ? "Подождите…"
            : isRegister
              ? "Зарегистрироваться"
              : "Войти"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-muted">
        {isRegister ? "Уже есть аккаунт? " : "Нет аккаунта? "}
        <Link
          href={isRegister ? "/login" : "/register"}
          className="font-medium text-brand"
        >
          {isRegister ? "Войти" : "Зарегистрироваться"}
        </Link>
      </p>
    </section>
  );
}
