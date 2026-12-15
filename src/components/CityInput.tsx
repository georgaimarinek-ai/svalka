"use client";

import { useId, useRef, useState } from "react";

const MAX_SUGGESTIONS = 8;

function normalize(value: string) {
  return value.trim().toLowerCase().replaceAll("ё", "е");
}

/** Сначала города, которые начинаются с запроса, затем совпадения по словам. */
function findCities(cities: readonly string[], query: string): string[] {
  const q = normalize(query);
  if (!q) return [];
  const starts: string[] = [];
  const inside: string[] = [];
  for (const city of cities) {
    const name = normalize(city);
    if (name.startsWith(q)) {
      starts.push(city);
      if (starts.length === MAX_SUGGESTIONS) break;
    } else if (
      inside.length < MAX_SUGGESTIONS &&
      name.split(/[\s-]+/).some((word) => word.startsWith(q))
    ) {
      inside.push(city);
    }
  }
  return [...starts, ...inside].slice(0, MAX_SUGGESTIONS);
}

/**
 * Поле города с выпадающими подсказками из локального справочника.
 * Справочник подгружается при первом фокусе. Можно ввести и свой вариант
 * (посёлок, село). Без JavaScript остаётся обычным текстовым полем.
 */
export function CityInput({
  name,
  defaultValue = "",
  placeholder,
  className,
}: {
  name: string;
  defaultValue?: string;
  placeholder?: string;
  className?: string;
}) {
  const listId = useId();
  const [value, setValue] = useState(defaultValue);
  const [cities, setCities] = useState<readonly string[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const loading = useRef(false);

  const suggestions = open ? findCities(cities, value) : [];
  // Не показываем список, если в поле уже ровно выбранный город.
  const visible =
    suggestions.length > 0 &&
    !(suggestions.length === 1 && suggestions[0] === value.trim());

  function loadCities() {
    if (loading.current) return;
    loading.current = true;
    import("@/lib/cities")
      .then((module) => setCities(module.cities))
      .catch(() => {
        loading.current = false;
      });
  }

  function choose(city: string) {
    setValue(city);
    setOpen(false);
    setActive(-1);
  }

  return (
    <span className="relative block">
      <input
        type="text"
        name={name}
        value={value}
        maxLength={60}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={visible}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          visible && active >= 0 ? `${listId}-${active}` : undefined
        }
        className={className}
        onFocus={loadCities}
        onChange={(event) => {
          setValue(event.target.value);
          setOpen(true);
          setActive(-1);
          loadCities();
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            if (!visible) {
              setOpen(true);
              return;
            }
            event.preventDefault();
            const step = event.key === "ArrowDown" ? 1 : -1;
            const count = suggestions.length;
            setActive((current) =>
              current < 0 && step < 0
                ? count - 1
                : (current + step + count) % count,
            );
          } else if (event.key === "Enter" && visible && active >= 0) {
            event.preventDefault();
            choose(suggestions[active]);
          } else if (event.key === "Escape" && visible) {
            event.preventDefault();
            setOpen(false);
          }
        }}
      />
      <ul
        id={listId}
        role="listbox"
        aria-label="Подходящие города"
        hidden={!visible}
        className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-lg border border-line bg-surface py-1 text-base font-normal shadow-lg"
      >
        {suggestions.map((city, index) => (
          <li
            key={city}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === active}
            className={`cursor-pointer px-3 py-2.5 ${
              index === active ? "bg-brand-soft text-brand-dark" : ""
            }`}
            // preventDefault не даёт полю потерять фокус до выбора.
            onPointerDown={(event) => event.preventDefault()}
            onMouseEnter={() => setActive(index)}
            onClick={(event) => {
              event.preventDefault();
              choose(city);
            }}
          >
            {city}
          </li>
        ))}
      </ul>
    </span>
  );
}
