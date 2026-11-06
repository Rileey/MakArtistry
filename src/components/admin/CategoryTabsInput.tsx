"use client";

import { useId, useState } from "react";
import { X } from "lucide-react";
import { normalizeCategoryTabs } from "@/lib/category-tabs";

export function CategoryTabsInput({
  initialTabs = ["All"],
  labelClassName = "text-xs font-medium",
}: {
  initialTabs?: string[];
  labelClassName?: string;
}) {
  const inputId = useId();
  const helpId = `${inputId}-help`;
  const [tabs, setTabs] = useState(() => normalizeCategoryTabs(initialTabs));
  const [draft, setDraft] = useState("");

  function addTabs(values: string[]) {
    setTabs((current) => normalizeCategoryTabs([...current, ...values]));
  }

  function handleDraft(value: string) {
    if (!value.includes(",")) {
      setDraft(value);
      return;
    }

    const parts = value.split(",");
    const remainder = parts.pop() ?? "";
    addTabs(parts);
    setDraft(remainder.replace(/^\s+/, ""));
  }

  function commitDraft() {
    if (!draft.trim()) return;
    addTabs([draft]);
    setDraft("");
  }

  function removeTab(tab: string) {
    if (tab.toLocaleLowerCase() === "all") return;
    setTabs((current) => current.filter((item) => item !== tab));
  }

  return (
    <label className={labelClassName} htmlFor={inputId}>
      Tabs
      <input type="hidden" name="tabs" value={tabs.join(", ")} />
      <div className="mt-1 flex min-h-11 flex-wrap items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 focus-within:border-mauve focus-within:ring-2 focus-within:ring-mauve/15">
        {tabs.map((tab) => {
          const locked = tab.toLocaleLowerCase() === "all";
          return (
            <button
              key={tab}
              type="button"
              onClick={() => removeTab(tab)}
              disabled={locked}
              aria-label={locked ? `${tab} is required` : `Remove ${tab} tab`}
              title={locked ? "All is required" : `Remove ${tab}`}
              className="inline-flex max-w-full items-center gap-1 rounded-full border border-mauve/35 bg-mauve-pale px-3 py-1 text-xs font-medium text-mauve-deep transition hover:border-mauve hover:bg-mauve/15 disabled:cursor-default disabled:border-line disabled:bg-canvas-soft disabled:text-ink-soft"
            >
              <span className="truncate">{tab}</span>
              {!locked && <X className="size-3 shrink-0" aria-hidden="true" />}
            </button>
          );
        })}
        <input
          id={inputId}
          value={draft}
          onChange={(event) => handleDraft(event.target.value)}
          onBlur={commitDraft}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault();
              commitDraft();
            } else if (event.key === "Backspace" && !draft) {
              const last = tabs.at(-1);
              if (last && last.toLocaleLowerCase() !== "all") removeTab(last);
            }
          }}
          aria-describedby={helpId}
          placeholder="Type a tab, then comma"
          className="min-w-40 flex-1 border-0 bg-transparent px-1 py-1 text-sm font-normal outline-none placeholder:text-ink-muted"
        />
      </div>
      <span id={helpId} className="mt-1 block text-xs font-normal text-ink-soft">
        Type a name followed by a comma or Enter. Click a tag to remove it.
      </span>
    </label>
  );
}
