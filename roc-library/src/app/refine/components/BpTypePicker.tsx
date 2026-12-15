"use client";

/* The BP type chooser under the tabs (GLOSSARY: BP type): a dropdown of the types' pictures and names. A native
   <select> cannot show pictures, so it is a button with a listbox (arrow keys, Enter, Esc, a click outside closes). */

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { BP_SHOWN, bpType, itemPicture, type BpType } from "@/data/refineRates";

export default function BpTypePicker({ value, onChange, disabled }: { value: BpType; onChange: (next: BpType) => void; disabled: boolean }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(BP_SHOWN.indexOf(value));
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!open) return;
    list.current?.focus();
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const show = () => {
    setActive(BP_SHOWN.indexOf(value));
    setOpen(true);
  };
  const choose = (id: BpType) => {
    setOpen(false);
    button.current?.focus();
    if (id !== value) onChange(id);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((a) => (a + step + BP_SHOWN.length) % BP_SHOWN.length);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(BP_SHOWN[active]);
    } else if (e.key === "Escape" || e.key === "Tab") {
      setOpen(false);
      if (e.key === "Escape") button.current?.focus();
    }
  };

  const chosen = bpType(value);
  return (
    <div ref={box} className="relative w-full max-w-xs">
      <button
        ref={button}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`ชนิดอุปกรณ์ BP: ${chosen.name}`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            show();
          }
        }}
        className="flex w-full items-center gap-2 rounded-field border border-base-300 bg-base-100 py-1 pl-1.5 pr-3 text-left transition hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Picture id={chosen.picture} />
        <span className="flex-1 font-semibold">{chosen.name}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul
          ref={list}
          role="listbox"
          tabIndex={-1}
          aria-label="ชนิดอุปกรณ์ BP"
          aria-activedescendant={`bp-type-${BP_SHOWN[active]}`}
          onKeyDown={onKey}
          className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-box border border-base-300 bg-base-100 p-1 shadow-lg outline-none"
        >
          {BP_SHOWN.map((id, i) => {
            const k = bpType(id);
            return (
              <li
                key={id}
                id={`bp-type-${id}`}
                role="option"
                aria-selected={id === value}
                onPointerEnter={() => setActive(i)}
                onClick={() => choose(id)}
                className={`flex cursor-pointer items-center gap-2 rounded-field p-1 ${i === active ? "bg-primary/10" : ""} ${
                  id === value ? "font-semibold text-primary" : ""
                }`}
              >
                <Picture id={k.picture} />
                {k.name}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Picture({ id }: { id: number }) {
  return (
    <span className="grid h-10 w-8 shrink-0 place-items-center overflow-hidden rounded-md bg-white ring-1 ring-base-300">
      {/* eslint-disable-next-line @next/next/no-img-element -- a small local picture from the game */}
      <img src={itemPicture(id, true)} alt="" className="h-full w-full object-contain" />
    </span>
  );
}
