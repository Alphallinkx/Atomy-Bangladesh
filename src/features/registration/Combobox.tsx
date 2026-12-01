"use client";

import { Check, ChevronDown, type LucideIcon } from "lucide-react";
import { type KeyboardEvent, useId, useRef, useState } from "react";

import type { LocationOption } from "@/config/locations";

type Props = {
  id: string;
  value: string;
  options: LocationOption[];
  icon: LucideIcon;
  placeholder: string;
  empty: string;
  invalid: boolean;
  valid: boolean;
  errorId?: string;
  inputRef: (element: HTMLInputElement | null) => void;
  onChange: (value: string) => void;
  onBlur: () => void;
};

function searchable(value: string) {
  return value.normalize("NFC").toLocaleLowerCase().replace(/[’']/g, "");
}

export function Combobox({
  id,
  value,
  options,
  icon: Icon,
  placeholder,
  empty,
  invalid,
  valid,
  errorId,
  inputRef,
  onChange,
  onBlur,
}: Props) {
  const listId = useId();
  const container = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const selected = options.find((option) => option.value === value);
  const q = searchable(query.trim());
  const visible = q
    ? options.filter((option) =>
        searchable(
          `${option.label} ${option.search ?? ""} ${option.value}`,
        ).includes(q),
      )
    : options;
  const optionId = (index: number) => `${listId}-${index}`;

  function close() {
    setOpen(false);
    setQuery("");
    setActive(-1);
  }

  function select(option: LocationOption) {
    onChange(option.value);
    close();
    onBlur();
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      close();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      if (!visible.length) return;
      const direction = event.key === "ArrowDown" ? 1 : -1;
      const next =
        active < 0
          ? direction === 1
            ? 0
            : visible.length - 1
          : (active + direction + visible.length) % visible.length;
      setActive(next);
      requestAnimationFrame(() =>
        document
          .getElementById(optionId(next))
          ?.scrollIntoView({ block: "nearest", behavior: "instant" }),
      );
    } else if (open && event.key === "Enter") {
      event.preventDefault();
      const current =
        visible[active] ?? (q && visible.length === 1 ? visible[0] : undefined);
      if (current) select(current);
    }
  }

  return (
    <div
      className="combobox"
      ref={container}
      onBlur={(event) => {
        if (!container.current?.contains(event.relatedTarget)) {
          close();
          onBlur();
        }
      }}
    >
      <div className="input-shell" data-invalid={invalid || undefined}>
        <span className="input-icon">
          {selected?.flag ? (
            <span className="country-flag" aria-hidden="true">
              {selected.flag}
            </span>
          ) : (
            <Icon size={17} aria-hidden="true" />
          )}
        </span>
        <input
          id={id}
          ref={(element) => {
            input.current = element;
            inputRef(element);
          }}
          type="text"
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={
            open && active >= 0 ? optionId(active) : undefined
          }
          aria-describedby={errorId}
          aria-invalid={invalid}
          aria-required="true"
          placeholder={open && selected ? selected.label : placeholder}
          value={open ? query : (selected?.label ?? "")}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onKeyDown={handleKey}
          onChange={(event) => {
            setOpen(true);
            setQuery(event.target.value);
            setActive(-1);
          }}
        />
        {valid && <Check className="valid-icon" size={15} aria-hidden="true" />}
        <span
          className="combo-toggle"
          aria-hidden="true"
          onPointerDown={(event) => {
            if (!open) {
              event.preventDefault();
              input.current?.focus();
              setOpen(true);
            } else {
              event.preventDefault();
              close();
            }
          }}
        >
          <ChevronDown size={16} />
        </span>
      </div>
      <div hidden={!open} className="combo-popup">
        <ul id={listId} role="listbox" aria-labelledby={`${id}-label`}>
          {open &&
            visible.map((option, index) => (
              <li
                id={optionId(index)}
                key={option.value}
                role="option"
                aria-selected={option.value === value}
                data-active={active === index || undefined}
                onPointerMove={() => setActive(index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => select(option)}
              >
                {option.flag && <span aria-hidden="true">{option.flag}</span>}
                {option.label}
                {option.value === value && (
                  <Check
                    className="option-check"
                    size={15}
                    aria-hidden="true"
                  />
                )}
              </li>
            ))}
        </ul>
        {open && !visible.length && <p role="status">{empty}</p>}
      </div>
    </div>
  );
}
