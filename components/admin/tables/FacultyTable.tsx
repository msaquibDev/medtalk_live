"use client";

import type { Faculty } from "@/components/admin/model";
import { RowActions } from "@/components/admin/RowActions";
import { Badge } from "@/components/ui/badge";
import { splitPhoneNumber } from "@/components/admin/countryCallingCodes";

export function FacultyTable({
  rows,
  onEdit,
  onDelete,
}: {
  rows: Faculty[];
  onEdit: (faculty: Faculty) => void;
  onDelete: (id: string | number) => void;
}) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>FACULTY NAME</th>
            <th>EMAIL</th>
            <th>MOBILE</th>
            <th>HOSPITAL / INSTITUTE</th>
            <th>SPECIALITY</th>
            <th>ACTION</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id}>
              <td>
                <span className="person">
                  <span className={`mini-avatar c${index % 4}`}>
                    {row.name
                      .split(" ")
                      .slice(1)
                      .map((part) => part[0])
                      .join("")
                      .slice(0, 2)}
                  </span>
                  <strong>{row.name}</strong>
                </span>
              </td>
              <td>{row.email}</td>
              <td>{splitPhoneNumber(row.phone).mobile}</td>
              <td>{row.institute}</td>
              <td>
                <Badge variant="outline">{row.speciality}</Badge>
              </td>
              <td className="action-cell">
                <RowActions
                  label={row.name}
                  manageHref={`/faculty/${row.slug || row.id}`}
                  manageLabel="Manage"
                  onEdit={() => onEdit(row)}
                  onDelete={() => onDelete(row.id)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && (
        <div className="empty-state">No faculty members match your search.</div>
      )}
    </div>
  );
}
