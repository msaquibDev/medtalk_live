"use client";

import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

type SelectOption = { label: string; value: string };
type SelectFieldProps = {
  name: string;
  options: SelectOption[];
  placeholder?: string;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  contentClassName?: string;
  ariaLabel?: string;
};

/** Popover-based select matching the User Side dropdown pattern. */
export function SelectField({ name, options, placeholder = "Select an option", defaultValue, value, onValueChange, required, disabled = false, className, contentClassName, ariaLabel }: SelectFieldProps) {
  const [internalValue, setInternalValue] = useState(defaultValue ?? "");
  const [open, setOpen] = useState(false);
  const selectedValue = value ?? internalValue;
  const selectedOption = options.find((option) => option.value === selectedValue);

  function changeValue(nextValue: string) {
    if (value === undefined) setInternalValue(nextValue);
    onValueChange?.(nextValue);
    setOpen(false);
  }

  return (
    <>
      <select
        className="select-field-validation-proxy"
        name={name}
        value={selectedValue}
        required={required}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        onChange={() => undefined}
      >
        <option value="" />
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <Popover open={open} onOpenChange={setOpen} modal={false}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={`form-select-trigger ${className || ""}`}
            disabled={disabled}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-label={ariaLabel}
          >
            <span className={selectedOption ? "" : "select-field-placeholder"}>
              {selectedOption?.label || placeholder}
            </span>
            <ChevronDown className="select-field-chevron" size={17} aria-hidden="true" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          sideOffset={4}
          className={`select-field-menu ${contentClassName || ""}`}
        >
          <div role="listbox" aria-label={ariaLabel || name}>
            {options.map((option) => (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={selectedValue === option.value}
                className="select-field-option"
                onClick={() => changeValue(option.value)}
              >
                {option.label}
                {selectedValue === option.value && <Check size={16} aria-hidden="true" />}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </>
  );
}
