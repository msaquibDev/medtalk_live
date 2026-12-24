"use client";

import Link from "next/link";
import { Eye, Mail, MoreHorizontal } from "lucide-react";
import { useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";

export function RowActions({
  label,
  manageHref,
  manageLabel = "Manage",
  registeredUsersHref,
  onView,
  onEdit,
  onSendEmail,
  onDelete,
  deleteDescription,
}: {
  label: string;
  manageHref?: string;
  manageLabel?: string;
  registeredUsersHref?: string;
  onView?: () => void;
  onEdit?: () => void;
  onSendEmail?: () => void;
  onDelete?: () => void;
  deleteDescription?: string;
}) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            className="dots-button"
            type="button"
            aria-label={`Actions for ${label}`}
          >
            <MoreHorizontal size={19} />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="action-menu-popover">
          {onView && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onView();
              }}
            >
              <Eye size={14} />
              View
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onEdit();
              }}
            >
              Edit
            </button>
          )}
          {onSendEmail && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onSendEmail();
              }}
            >
              <Mail size={14} />
              Send Email
            </button>
          )}
          {manageHref && (
            <Link href={manageHref} onClick={() => setOpen(false)}>
              {manageLabel}
            </Link>
          )}
          {registeredUsersHref && (
            <Link href={registeredUsersHref} onClick={() => setOpen(false)}>
              Registered users
            </Link>
          )}
          {onDelete && (
            <button
              className="danger"
              type="button"
              onClick={() => {
                setOpen(false);
                setConfirming(true);
              }}
            >
              Delete
            </button>
          )}
        </PopoverContent>
      </Popover>
      {confirming && (
        <ConfirmDialog
          title={`Delete ${label}?`}
          description={
            deleteDescription ||
            "This item will be removed from the admin list."
          }
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            setConfirming(false);
            onDelete?.();
          }}
        />
      )}
    </>
  );
}
