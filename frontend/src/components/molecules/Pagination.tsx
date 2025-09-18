import React from 'react'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, MoreHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'

// Pagination 관련 타입 정의
interface PaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  showFirstLast?: boolean
  siblingCount?: number
  className?: string
}

// 기본 버튼 컴포넌트
const PaginationButton = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { isActive?: boolean }
>(({ className, isActive, ...props }, ref) => (
  <button
    ref={ref}
    className={cn(
      // 사이즈 & 레이아웃
      'inline-flex h-8 w-8 items-center justify-center rounded-full text-sm',
      // 기본 색감: 텍스트 얇고 중립
      'font-medium text-neutral-700',
      // 배경/호버: 아주 은은하게
      'hover:bg-neutral-100 transition-colors',
      // 포커스 접근성
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand.primary/30',
      // 비활성
      'disabled:opacity-40 disabled:pointer-events-none',
      // 활성 페이지: 밝은 회색 캡슐
      isActive && 'bg-neutral-300 text-neutral-900 hover:bg-neutral-300',
      className
    )}
    {...props}
  />
))
PaginationButton.displayName = 'PaginationButton'

// 페이지 범위 생성 함수
const generatePageNumbers = (
  currentPage: number,
  totalPages: number,
  siblingCount: number = 1
): (number | 'ellipsis')[] => {
  const totalNumbers = siblingCount * 2 + 3 + 2 // 현재 페이지 + 양옆 siblings + 첫/마지막 + 2개 ellipsis

  if (totalNumbers >= totalPages) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  const leftSiblingIndex = Math.max(currentPage - siblingCount, 1)
  const rightSiblingIndex = Math.min(currentPage + siblingCount, totalPages)

  const shouldShowLeftEllipsis = leftSiblingIndex > 2
  const shouldShowRightEllipsis = rightSiblingIndex < totalPages - 2

  const firstPageIndex = 1
  const lastPageIndex = totalPages

  if (!shouldShowLeftEllipsis && shouldShowRightEllipsis) {
    const leftItemCount = 3 + 2 * siblingCount
    const leftRange = Array.from({ length: leftItemCount }, (_, i) => i + 1)
    return [...leftRange, 'ellipsis', totalPages]
  }

  if (shouldShowLeftEllipsis && !shouldShowRightEllipsis) {
    const rightItemCount = 3 + 2 * siblingCount
    const rightRange = Array.from(
      { length: rightItemCount },
      (_, i) => totalPages - rightItemCount + i + 1
    )
    return [firstPageIndex, 'ellipsis', ...rightRange]
  }

  if (shouldShowLeftEllipsis && shouldShowRightEllipsis) {
    const middleRange = Array.from(
      { length: rightSiblingIndex - leftSiblingIndex + 1 },
      (_, i) => leftSiblingIndex + i
    )
    return [firstPageIndex, 'ellipsis', ...middleRange, 'ellipsis', lastPageIndex]
  }

  return []
}

// 메인 Pagination 컴포넌트
const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
  showFirstLast = false,
  siblingCount = 1,
  className,
}) => {
  const pageNumbers = generatePageNumbers(currentPage, totalPages, siblingCount)

  const goToPage = (p: number) => {
    const page = Math.min(Math.max(1, p), totalPages)
    if (page !== currentPage) onPageChange(page)
  }

  const handlePrevious = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1)
    }
  }

  const handleNext = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1)
    }
  }

  if (totalPages <= 1) return null

  return (
    <nav
      role="navigation"
      aria-label="pagination"
      className={cn('mx-auto flex w-full justify-center', className)}
    >
      <div className="flex flex-row items-center gap-2">
        {/* 처음 */}
        {showFirstLast && (
          <PaginationButton
            onClick={() => goToPage(1)}
            disabled={currentPage === 1}
            aria-label="첫 페이지로 이동"
          >
            <ChevronsLeft className="h-4 w-4" />
          </PaginationButton>
        )}

        {/* 이전 */}
        <PaginationButton
          onClick={handlePrevious}
          disabled={currentPage === 1}
          aria-label="이전 페이지로 이동"
        >
          <ChevronLeft className="h-4 w-4" />
        </PaginationButton>

        {/* 페이지 번호 */}
        {pageNumbers.map((pageNumber, index) => {
          if (pageNumber === 'ellipsis') {
            return (
              <span
                key={`ellipsis-${index}`}
                className="flex h-8 w-8 items-center justify-center text-sm text-neutral-500"
                aria-hidden="true"
              >
                <MoreHorizontal className="h-4 w-4" />
              </span>
            )
          }
          return (
            <PaginationButton
              key={pageNumber}
              onClick={() => onPageChange(pageNumber)}
              isActive={pageNumber === currentPage}
              aria-label={`페이지 ${pageNumber}로 이동`}
              aria-current={pageNumber === currentPage ? 'page' : undefined}
            >
              {pageNumber}
            </PaginationButton>
          )
        })}

        {/* 다음 */}
        <PaginationButton
          onClick={handleNext}
          disabled={currentPage === totalPages}
          aria-label="다음 페이지로 이동"
        >
          <ChevronRight className="h-4 w-4" />
        </PaginationButton>

        {/* 마지막 */}
        {showFirstLast && (
          <PaginationButton
            onClick={() => goToPage(totalPages)}
            disabled={currentPage === totalPages}
            aria-label="마지막 페이지로 이동"
          >
            <ChevronsRight className="h-4 w-4" />
          </PaginationButton>
        )}
      </div>
    </nav>
  )
}

// 사용 예시를 위한 PaginationInfo 컴포넌트
const PaginationInfo: React.FC<{
  currentPage: number
  totalPages: number
  totalItems?: number
  itemsPerPage?: number
}> = ({ currentPage, totalPages, totalItems, itemsPerPage }) => {
  if (!totalItems || !itemsPerPage) {
    return (
      <div className="text-sm text-muted-foreground">
        페이지 {currentPage} / {totalPages}
      </div>
    )
  }

  const startItem = (currentPage - 1) * itemsPerPage + 1
  const endItem = Math.min(currentPage * itemsPerPage, totalItems)

  return (
    <div className="text-sm text-muted-foreground">
      전체 {totalItems}개 중 {startItem}-{endItem}개 표시
    </div>
  )
}

export { Pagination, PaginationInfo, PaginationButton }
export type { PaginationProps }
