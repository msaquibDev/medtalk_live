"use client";

import { format } from "date-fns";
import { DatePickerField } from "@/components/admin/DatePickerField";
import { SelectField } from "@/components/admin/SelectField";
import { useMemo, useState } from "react";

type DateTimePickerFieldProps = {
  dateName: string;
  timeName: string;
  datePlaceholder: string;
  initialDate?: string;
  initialTime: string;
  timeLabel: string;
  compact?: boolean;
};

function formatTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return format(new Date(2000, 0, 1, hours || 0, minutes || 0), "hh:mm a");
}

/** Shared shadcn calendar and time dropdown, with named fields for FormData. */
export function DateTimePickerField({
  dateName,
  timeName,
  datePlaceholder,
  initialDate,
  initialTime,
  timeLabel,
  compact = false,
}: DateTimePickerFieldProps) {
  const [time, setTime] = useState(initialTime);
  const timeOptions = useMemo(() => {
    const values = Array.from({ length: 288 }, (_, index) => {
      const minutes = index * 5;
      return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
    });
    if (!values.includes(initialTime)) values.push(initialTime);
    return values.sort();
  }, [initialTime]);

  return (
    <div className="date-time-picker">
      <DatePickerField
        name={dateName}
        placeholder={datePlaceholder}
        initialValue={initialDate}
        compact={compact}
      />
      <SelectField
        name={timeName}
        value={time}
        onValueChange={setTime}
        ariaLabel={timeLabel}
        className="time-select-trigger"
        options={timeOptions.map((option) => ({ value: option, label: formatTime(option) }))}
      />
    </div>
  );
}
