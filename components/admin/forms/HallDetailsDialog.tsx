import { X } from "lucide-react";
import type { Hall } from "@/components/admin/forms/HallForm";

export function HallDetailsDialog({
  hall,
  loading,
  error,
  onClose,
}: {
  hall?: Hall;
  loading: boolean;
  error: string;
  onClose: () => void;
}) {
  return (
    <div
      className="overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="hall-details-title"
      >
        <div className="drawer-head">
          <h2 id="hall-details-title">Hall details</h2>
          <button
            type="button"
            className="close-button"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={17} />
          </button>
        </div>
        {loading ? (
          <p className="empty-state" role="status">
            Loading hall details…
          </p>
        ) : error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : hall ? (
          <dl className="hall-detail-list">
            <div>
              <dt>Hall name</dt>
              <dd>
                {hall.videoThumbnail && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={hall.videoThumbnail}
                    alt={`${hall.name} thumbnail`}
                    className="hall-thumbnail-preview"
                  />
                )}
                <span>{hall.name}</span>
              </dd>
            </div>
            <div>
              <dt>Streaming link</dt>
              <dd>
                <a
                  className="table-link"
                  href={hall.link}
                  target="_blank"
                  rel="noreferrer"
                >
                  {hall.link}
                </a>
              </dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>
                <span
                  className={`status-pill ${hall.status.toLowerCase()}-pill`}
                >
                  <i />
                  {hall.status}
                </span>
              </dd>
            </div>
          </dl>
        ) : null}
      </section>
    </div>
  );
}
