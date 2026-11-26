"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

const baseFieldClass =
  "glass-input w-full rounded-xl px-3.5 py-2.5 text-xs text-[var(--color-ink)] placeholder:text-slate-400 transition-colors focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm";

export interface FormFieldProps {
  label: string;
  htmlFor: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  required = false,
  hint,
  error,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={htmlFor}
        className="text-xs font-semibold text-[var(--color-ink)] sm:text-sm"
      >
        {label}
        {required && (
          <span className="ml-1 text-rose-600" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p className="text-[11px] leading-relaxed text-[var(--color-ink-muted)] sm:text-xs">{hint}</p>
      )}
      {error && (
        <p role="alert" className="text-[11px] font-medium text-rose-600 sm:text-xs">
          {error}
        </p>
      )}
    </div>
  );
}

export interface ExtendedInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  label?: string;
  hint?: string;
  error?: string;
  rightIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, ExtendedInputProps>(
  (
    { className, hasError, label, hint, error, rightIcon, id, required, ...props },
    ref
  ) => {
    const generatedId = React.useId();
    const fieldId = id ?? generatedId;
    const isError = Boolean(hasError || error);

    const inputEl = (
      <div className={cn("relative", !label && !hint && !error && className ? "" : "w-full")}>
        <input
          id={fieldId}
          ref={ref}
          required={required}
          suppressHydrationWarning
          className={cn(
            baseFieldClass,
            "min-h-11",
            rightIcon && "pr-10",
            isError && "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20",
            className
          )}
          {...props}
        />
        {rightIcon && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
            {rightIcon}
          </span>
        )}
      </div>
    );

    if (label || hint || error) {
      return (
        <FormField
          label={label ?? ""}
          htmlFor={fieldId}
          required={required}
          hint={hint}
          error={error}
        >
          {inputEl}
        </FormField>
      );
    }

    return rightIcon ? inputEl : (
      <input
        id={id}
        ref={ref}
        required={required}
        suppressHydrationWarning
        className={cn(
          baseFieldClass,
          "min-h-11",
          isError && "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export const PasswordInput = React.forwardRef<
  HTMLInputElement,
  Omit<ExtendedInputProps, "type">
>(({ className, hasError, error, ...props }, ref) => {
  const [visible, setVisible] = React.useState(false);
  const isError = Boolean(hasError || error);

  return (
    <div className="relative w-full">
      <Input
        ref={ref}
        type={visible ? "text" : "password"}
        hasError={isError}
        error={error}
        className={cn("pr-11", className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        suppressHydrationWarning
        aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        title={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        className="absolute top-0 right-1.5 flex h-11 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:text-[var(--color-primary)] focus-visible:outline-2"
      >
        {visible ? (
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Eye className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
});
PasswordInput.displayName = "PasswordInput";

export interface ExtendedTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
  label?: string;
  hint?: string;
  error?: string;
}

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  ExtendedTextareaProps
>(({ className, hasError, label, hint, error, id, required, ...props }, ref) => {
  const generatedId = React.useId();
  const fieldId = id ?? generatedId;
  const isError = Boolean(hasError || error);

  const textareaEl = (
    <textarea
      id={fieldId}
      ref={ref}
      required={required}
      suppressHydrationWarning
      className={cn(
        baseFieldClass,
        "min-h-24 resize-y",
        isError && "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20",
        className
      )}
      {...props}
    />
  );

  if (label || hint || error) {
    return (
      <FormField
        label={label ?? ""}
        htmlFor={fieldId}
        required={required}
        hint={hint}
        error={error}
      >
        {textareaEl}
      </FormField>
    );
  }

  return textareaEl;
});
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & { hasError?: boolean }
>(({ className, hasError, children, ...props }, ref) => (
  <select
    ref={ref}
    suppressHydrationWarning
    className={cn(
      baseFieldClass,
      "min-h-11 cursor-pointer",
      hasError && "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";
