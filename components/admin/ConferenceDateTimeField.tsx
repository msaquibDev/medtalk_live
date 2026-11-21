"use client";

import { format } from "date-fns";

type Props = {
  dateName: string;
  timeName: string;
  initialValue?: string;
  datePlaceholder: string;
  timeLabel: string;
  defaultTime: string;
};

function initialDate(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : format(date, "yyyy-MM-dd");
}

function initialTime(value: string | undefined, defaultTime: string) {
  if (!value) return defaultTime;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? defaultTime : format(date, "HH:mm");
}

export function ConferenceDateTimeField({
  dateName,
  timeName,
  initialValue,
  datePlaceholder,
  timeLabel,
  defaultTime,
}: Props) {
  return (
    <div className="date-time-picker conference-date-time-inputs">
      <input
        type="date"
        name={dateName}
        defaultValue={initialDate(initialValue)}
        aria-label={datePlaceholder}
        required
      />
      <input
        type="time"
        name={timeName}
        defaultValue={initialTime(initialValue, defaultTime)}
        aria-label={timeLabel}
        required
      />
    </div>
  );
}
