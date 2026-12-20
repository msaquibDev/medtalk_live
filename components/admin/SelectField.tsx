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
  searchable?: boolean;
  searchPlaceholder?: string;
  noResultsText?: string;
};

/** Popover-based select matching the User Side dropdown pattern. */
export function SelectField({ name, options, placeholder = "Select an option", defaultValue, value, onValueChange, required, disabled = false, className, contentClassName, ariaLabel, searchable = false, searchPlaceholder = "Search options", noResultsText = "No matching options." }: SelectFieldProps) {
  const [internalValue, setInternalValue] = useState(defaultValue ?? "");
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selectedValue = value ?? internalValue;
  const selectedOption = options.find((option) => option.value === selectedValue);
  const filteredOptions = searchable
    ? options.filter((option) => `${option.label} ${option.value}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
    : options;

  function changeValue(nextValue: string) {
    if (value === undefined) setInternalValue(nextValue);
    onValueChange?.(nextValue);
    setOpen(false);
    setQuery("");
  }

  return (
    <>
      <Popover open={open} onOpenChange={(next) => { setOpen(next); if (!next) setQuery(""); }} modal={false}>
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
          {searchable && (
            <input
              className="select-field-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => event.stopPropagation()}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
            />
          )}
          <div role="listbox" aria-label={ariaLabel || name}>
            {filteredOptions.map((option) => (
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
            {searchable && filteredOptions.length === 0 && <p className="select-field-no-results">{noResultsText}</p>}
          </div>
        </PopoverContent>
      </Popover>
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
    </>
  );
}
