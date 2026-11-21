"use client";

import { format } from "date-fns";
import { useMemo } from "react";
import { DatePickerField } from "@/components/admin/DatePickerField";
import { SelectField } from "@/components/admin/SelectField";

type Props = {
  dateName: string;
  timeName: string;
  initialValue?: string;
  datePlaceholder: string;
  timeLabel: string;
  defaultTime: string;
};

function initialDate(value?: string) {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : format(date, "yyyy-MM-dd");
}

function initialTime(value: string | undefined, defaultTime: string) {
  if (!value) return defaultTime;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? defaultTime : format(date, "HH:mm");
}

function displayTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return format(new Date(2000, 0, 1, hours, minutes), "hh:mm a");
}

export function ConferenceDateTimeField({
  dateName,
  timeName,
  initialValue,
  datePlaceholder,
  timeLabel,
  defaultTime,
}: Props) {
  const timeOptions = useMemo(
    () =>
      Array.from({ length: 288 }, (_, index) => {
        const minutes = index * 5;
        const value = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
        return { value, label: displayTime(value) };
      }),
    [],
  );
  const currentTime = initialTime(initialValue, defaultTime);
  const options = timeOptions.some((option) => option.value === currentTime)
    ? timeOptions
    : [...timeOptions, { value: currentTime, label: displayTime(currentTime) }];

  return (
    <div className="date-time-picker conference-date-time-inputs">
      <DatePickerField
        name={dateName}
        placeholder={datePlaceholder}
        initialValue={initialDate(initialValue)}
        compact
      />
      <SelectField
        name={timeName}
        defaultValue={currentTime}
        required
        ariaLabel={timeLabel}
        placeholder="Select time"
        options={options}
      />
    </div>
  );
}
