"use client";

import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { cn } from "@/lib/utils";

interface FormFieldProps<TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>> {
  control: Control<TFieldValues>;
  name: TName;
  label: string;
  placeholder?: string;
  required?: boolean;
  className?: string;
  type?: "text" | "number";
  disabled?: boolean;
}

export function FormField<TFieldValues extends FieldValues, TName extends FieldPath<TFieldValues>>({
  control,
  name,
  label,
  placeholder,
  required,
  className,
  type = "text",
  disabled,
}: FormFieldProps<TFieldValues, TName>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState: { error } }) => (
        <div className={cn("space-y-2", className)}>
          <label htmlFor={String(name)} className="text-sm font-medium text-zinc-300">
            {label}
            {required && <span className="ml-0.5 text-rose-400">*</span>}
          </label>
          <input
            id={String(name)}
            type={type}
            placeholder={placeholder}
            disabled={disabled}
            value={(field.value as string | number) ?? ""}
            onChange={(e) => {
              if (type === "number") {
                const parsed = e.target.valueAsNumber;
                field.onChange(Number.isNaN(parsed) ? undefined : parsed);
              } else {
                field.onChange(e.target.value);
              }
            }}
            onBlur={field.onBlur}
            className={cn(
              "h-10 w-full rounded-xl border bg-zinc-900/50 px-3.5 text-sm text-white placeholder-zinc-500 outline-none transition-colors duration-150 focus:border-cyan-500/50 disabled:cursor-not-allowed disabled:opacity-50",
              error ? "border-rose-500/60" : "border-zinc-800"
            )}
          />
          {error && <p className="text-xs text-rose-400">{error.message}</p>}
        </div>
      )}
    />
  );
}
