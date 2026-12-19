import React, { useState, useEffect } from "react";
import Pagination from "react-bootstrap/Pagination";

const DOTS = "...";

const range = (start, end) => {
  let length = end - start + 1;
  return Array.from({ length }, (_, idx) => idx + start);
};

// Pagination logic adapted from https://www.freecodecamp.org/news/build-a-custom-pagination-component-in-react/
const getPaginationRange = (currentPage, totalPageCount, siblingCount, totalPageNumbers) => {
    if (totalPageNumbers >= totalPageCount) {
        return range(1, totalPageCount);
    }

    const leftSiblingIndex = Math.max(currentPage - siblingCount, 1);
    const rightSiblingIndex = Math.min(
        currentPage + siblingCount,
        totalPageCount
    );

    const shouldShowLeftDots = leftSiblingIndex > 2;
    const shouldShowRightDots = rightSiblingIndex < totalPageCount - 2;

    const firstPageIndex = 1;
    const lastPageIndex = totalPageCount;

    if (!shouldShowLeftDots && shouldShowRightDots) {
        let leftRange = range(1, totalPageNumbers);
        return [...leftRange, DOTS, totalPageCount];
    }

    if (shouldShowLeftDots && !shouldShowRightDots) {
        let rightRange = range(
        totalPageCount - totalPageNumbers + 1,
        totalPageCount
        );
        return [firstPageIndex, DOTS, ...rightRange];
    }

    if (shouldShowLeftDots && shouldShowRightDots) {
        let middleRange = range(leftSiblingIndex, rightSiblingIndex);
        return [firstPageIndex, DOTS, ...middleRange, DOTS, lastPageIndex];
    }
}

export default function PaginationComponent(props) {
    useEffect(() => {
        console.log("Change in child detected, rendering new data");
    }, [props]);

    const handlePageChange = (e, p) => {
        e.preventDefault();
        props.onPageChange(p);
    };

    if (props.totalPages) {
        const siblingCount = 3;
        const totalPageNumbers = 3 + 2 * siblingCount;
        const paginationRange = getPaginationRange(props.currentPage, props.totalPages, siblingCount, totalPageNumbers);

        let dotCount = 0;
        const shownItems = paginationRange.map(p => {
            if (p === DOTS) {
                dotCount++;
                return <Pagination.Ellipsis key={`dot-${dotCount}`} />
            }

            const isCurrent = (p === props.currentPage);
            const itemProps = {
                active: isCurrent,
                onClick: e => handlePageChange(e, p)
            };
            return <Pagination.Item key={`${p}-page`} {...itemProps}>{p}</Pagination.Item>
        });

        const numberProps = (p, totalPages) => {
          const isValid = (p > 0 && p <= totalPages);
          return { 
            disabled: !isValid,
            onClick: e => handlePageChange(e, p)
          }
        };

        return (
            <nav aria-label="Page labels">
              <div className="text-center">
                <Pagination className="justify-content-center">
                  <Pagination.Prev {...numberProps(props.currentPage - 1, props.totalPages)} />
                  {shownItems}
                  <Pagination.Next {...numberProps(props.currentPage + 1, props.totalPages)} />
                </Pagination>
              </div>
            </nav>
        )
    } else {
        return (
            <p>Loading Pagination</p>
        )
    }
}