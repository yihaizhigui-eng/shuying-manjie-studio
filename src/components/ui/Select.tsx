"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

export type SelectOption<T extends string = string> = {
  value: T;
  label: string;
};

export function Select<T extends string>({
  value,
  onChange,
  options,
  placeholder = "选择",
  className,
  size = "md",
  onOpen,
  disabled,
}: {
  value: T | "";
  onChange: (value: T) => void;
  options: Array<SelectOption<T>>;
  placeholder?: string;
  className?: string;
  size?: "md" | "sm";
  onOpen?: () => void;
  disabled?: boolean;
}) {
  const items = Object.fromEntries(options.map((option) => [option.value, option.label]));
  if (!options.length) {
    return (
      <button type="button" disabled className={cn("mj-select-trigger", size === "sm" && "mj-select-sm", className)}>
        <span className="mj-select-value text-white/40">{placeholder}</span>
      </button>
    );
  }
  return (
    <BaseSelect.Root
      value={value || null}
      onValueChange={(next) => {
        if (next) onChange(next as T);
      }}
      items={items}
      onOpenChange={(open) => {
        if (open) onOpen?.();
      }}
      modal={false}
      disabled={disabled}
    >
      <BaseSelect.Trigger className={cn("mj-select-trigger", size === "sm" && "mj-select-sm", className)}>
        <BaseSelect.Value className="mj-select-value" placeholder={placeholder} />
        <BaseSelect.Icon>
          <ChevronDown size={size === "sm" ? 12 : 14} />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner className="z-[80] outline-none" sideOffset={6} align="start" collisionPadding={8}>
          <BaseSelect.Popup className="mj-select-popup">
            <BaseSelect.List>
              {options.map((option) => (
                <BaseSelect.Item key={option.value} value={option.value} className="mj-select-item">
                  <BaseSelect.ItemText>{option.label}</BaseSelect.ItemText>
                  <BaseSelect.ItemIndicator className="mj-select-check" />
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
