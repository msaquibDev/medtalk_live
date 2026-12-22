"use client";

import Image from "next/image";
import Link from "next/link";
import { Conference, Speciality } from "@/components/admin/model";
import { RowActions } from "@/components/admin/RowActions";

export function ConferenceTable({
  rows,
  onEdit,
  onDelete,
  specialities = [],
  compact = false,
}: {
  rows: Conference[];
  onEdit?: (conference: Conference) => void;
  onDelete?: (id: string | number) => void;
  specialities?: Speciality[];
  compact?: boolean;
}) {
  const specialityName = (conference: Conference) =>
    conference.speciality ||
    specialities.find((item) => item.id === conference.specialityId)?.name ||
    "—";
  const dynamicStatus = (conference: Conference) => {
    if (conference.dynamicStatus) return conference.dynamicStatus;
    return conference.status === "Upcoming" || conference.status === "Live" || conference.status === "Past"
      ? conference.status
      : "—";
  };

  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>CONFERENCE NAME</th>
            <th>START DATE &amp; TIME</th>
            <th>END DATE &amp; TIME</th>
            <th>SPECIALITY</th>
            <th>VENUE</th>
            <th>AMOUNT</th>
            <th>CONFERENCE TYPE</th>
            <th>DYNAMIC STATUS</th>
            <th>STATUS</th>
            <th>ACTION</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>
                <div className="event-name">
                  <Image
                    src={row.banner || "/conference-placeholder.svg"}
                    alt={`${row.name} banner`}
                    width={56}
                    height={42}
                    unoptimized
                    className="conference-table-image"
                  />
                  <span>
                    <strong>{row.name}</strong>
                    {row.attendees > 0 && (
                      <small>{row.attendees.toLocaleString()} registered</small>
                    )}
                  </span>
                </div>
              </td>
              <td>{row.start}</td>
              <td>{row.end}</td>
              <td>{specialityName(row)}</td>
              <td>{row.venue}</td>
              <td>{row.amount}</td>
              <td>{row.type}</td>
              <td>
                <span
                  className={`status-pill ${dynamicStatus(row).toLowerCase()}-pill`}
                >
                  <i />
                  {dynamicStatus(row)}
                </span>
              </td>
              <td>
                <span className={'status-pill ' + row.status.toLowerCase() + '-pill'}>
                  <i />
                  {row.status}
                </span>
              </td>
              <td className="action-cell">
                {compact ? (
                  <Link
                    className="manage-button"
                    href={`/conferences/${row.slug || row.id}`}
                  >
                    Manage
                  </Link>
                ) : (
                  <RowActions
                    label={row.name}
                    manageHref={`/conferences/${row.slug || row.id}`}
                    registeredUsersHref={`/conferences/${row.slug || row.id}?tab=Registered%20users`}
                    onEdit={() => onEdit?.(row)}
                    onDelete={() => onDelete?.(row.id)}
                  />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && (
        <div className="empty-state">No conferences match your search.</div>
      )}
    </div>
  );
}
