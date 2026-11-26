"use client";

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

export function TablePagination({
  totalItems,
  page,
  pageSize,
  onPageChange,
  itemLabel = "items",
}: {
  totalItems: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}) {
  const pageCount = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(page, pageCount);
  const start = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalItems);
  const pages: (number | "ellipsis")[] = pageCount <= 7
    ? Array.from({ length: pageCount }, (_, index) => index + 1)
    : currentPage <= 4
      ? [1, 2, 3, 4, 5, "ellipsis", pageCount]
      : currentPage >= pageCount - 3
        ? [1, "ellipsis", pageCount - 4, pageCount - 3, pageCount - 2, pageCount - 1, pageCount]
        : [1, "ellipsis", currentPage - 1, currentPage, currentPage + 1, "ellipsis", pageCount];

  return (
    <div className="table-footer">
      <span>
        Showing {start}-{end} of {totalItems} {itemLabel}
      </span>
      <Pagination className="pagination" aria-label="Table pagination">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious
              type="button"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1}
            />
          </PaginationItem>
          {pages.map((pageNumber, index) => pageNumber === "ellipsis" ? (
            <PaginationItem className="pagination-item-ellipsis" key={`ellipsis-${index}`}>
              <PaginationEllipsis />
            </PaginationItem>
          ) : (
            <PaginationItem
              className={[
                pageNumber !== 1 && pageNumber !== pageCount ? "pagination-item-near" : "",
                pageNumber === currentPage ? "pagination-page-current" : "",
              ].filter(Boolean).join(" ") || undefined}
              key={pageNumber}
            >
              <PaginationLink
                isActive={pageNumber === currentPage}
                aria-label={`Go to page ${pageNumber}`}
                onClick={() => onPageChange(pageNumber)}
              >
                {pageNumber}
              </PaginationLink>
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext
              type="button"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage === pageCount}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}
