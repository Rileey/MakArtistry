"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

const inputCls =
  "peer mt-1 block w-full appearance-none rounded-sm border-0 border-b border-ink/60 bg-transparent px-0 py-2.5 text-sm text-ink autofill:shadow-[inset_0_0_0px_1000px_rgba(255,248,240)] focus:border-mauve focus:outline-none focus:ring-0";

const labelCls =
  "absolute top-3 z-10 origin-[0] -translate-y-6 scale-75 transform text-sm font-normal text-ink-soft duration-300 peer-placeholder-shown:translate-y-0 peer-placeholder-shown:scale-100 peer-focus:-translate-y-6 peer-focus:scale-75 peer-focus:font-medium peer-focus:text-mauve peer-autofill:-translate-y-6 peer-autofill:scale-75";

type FieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
  autoFocus?: boolean;
};

export function FloatingInput({
  id,
  label,
  value,
  onChange,
  type = "text",
  autoComplete,
  autoFocus,
}: FieldProps) {
  return (
    <div className="group relative z-0 mb-5 block w-full">
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        placeholder="  "
        required
        className={inputCls}
      />
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>
    </div>
  );
}

export function FloatingPasswordInput({
  id,
  label,
  value,
  onChange,
  autoComplete,
  minLength = 8,
}: Omit<FieldProps, "type"> & { minLength?: number }) {
  const [show, setShow] = useState(false);
  const Icon = show ? Eye : EyeOff;
  return (
    <div className="group relative z-0 mb-5 block w-full">
      <input
        id={id}
        name={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        placeholder="  "
        required
        minLength={minLength}
        className={inputCls}
      />
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>
      <button
        type="button"
        aria-label={show ? "Hide password" : "Show password"}
        onClick={() => setShow((s) => !s)}
        className="absolute right-0 top-0 py-4 text-ink"
      >
        <Icon className="size-4" strokeWidth={1.75} />
      </button>
    </div>
  );
}

export function FloatingTextarea({
  id,
  label,
  value,
  onChange,
  rows = 5,
  required = true,
}: Omit<FieldProps, "type" | "autoComplete" | "autoFocus"> & { rows?: number; required?: boolean }) {
  return (
    <div className="group relative z-0 mb-5 w-full">
      <textarea
        id={id}
        name={id}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder=" "
        required={required}
        className={`${inputCls} resize-none`}
      />
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>
    </div>
  );
}

export function FloatingSelect({
  id,
  label,
  value,
  onChange,
  options,
}: Omit<FieldProps, "type" | "autoComplete" | "autoFocus"> & { options: string[] }) {
  const [focused, setFocused] = useState(false);
  const floated = focused || value !== "";
  return (
    <div className="group relative z-0 mb-5 w-full">
      <select
        id={id}
        name={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        required
        className="peer mt-0 block w-full appearance-none rounded-sm border-0 border-b border-ink/60 bg-canvas px-0.5 py-2.5 text-sm text-ink-soft focus:border-mauve focus:outline-none focus:ring-0"
      >
        <option value="" />
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <label
        htmlFor={id}
        className={`absolute top-3 z-10 origin-[0] transform text-sm duration-300 ${
          floated
            ? `-translate-y-6 scale-75 font-medium ${focused ? "text-mauve" : "text-ink-soft"}`
            : "translate-y-0 scale-100 text-ink-soft"
        }`}
      >
        {label}
      </label>
    </div>
  );
}

export function SubmitButton({ children }: { children: React.ReactNode }) {
  return (
    <button
      type="submit"
      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded border-0 bg-gradient-to-br from-mauve via-mauve-hover to-mauve-deep px-3.5 py-4 text-sm font-medium uppercase tracking-wider text-canvas transition duration-500 ease-in-out hover:bg-gradient-to-tl sm:px-7 sm:py-3"
    >
      {children}
    </button>
  );
}

