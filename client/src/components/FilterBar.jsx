import React from 'react';
import { SlidersHorizontal, ArrowUpDown, Search, X } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

export function FilterBar({
  categories,
  selectedCategory,
  setSelectedCategory,
  priceRange = 'all',
  setPriceRange,
  keyword,
  setKeyword,
  sortBy,
  setSortBy,
  totalResults,
  displayedCount,
  onResetAll
}) {
  const { tx, translateCategory, formatPrice } = useLocale();
  const visibleCount = typeof displayedCount === 'number' ? displayedCount : totalResults;

  const hasActiveFilter =
    selectedCategory !== 'all' ||
    priceRange !== 'all' ||
    Boolean(keyword && keyword.trim());

  return (
    <div>
      {/* Section Header matching Horizon prototype */}
      <div className="horizon-section-header">
        <div>
          <span className="horizon-kicker">{tx('Khám Phá Hành Trình', 'Discover Routes')}</span>
          <h2 className="horizon-section-title">
            {tx('Danh Sách Tour & Trải Nghiệm Chọn Lọc', 'Curated Tours & Experiences')}
          </h2>
        </div>
        <div style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 600 }}>
          {visibleCount < totalResults ? (
            <>
              {tx('Hiển thị', 'Showing')}{' '}
              <strong style={{ color: '#0a1f5c', fontWeight: 800 }}>{visibleCount}</strong>
              {' / '}
              <strong style={{ color: '#0d9488', fontWeight: 800 }}>{totalResults}</strong>{' '}
              {tx('tour được đi & đánh giá cao nhất', 'most booked & reviewed tours')}
            </>
          ) : (
            <>
              {tx('Hiển thị', 'Showing')}{' '}
              <strong style={{ color: '#0a1f5c', fontWeight: 800 }}>{totalResults}</strong>{' '}
              {tx('hành trình phù hợp nhất', 'matching journeys')}
            </>
          )}
        </div>
      </div>

      {/* Filter & Sort Bar */}
      <div className="horizon-filter-bar">
        <div className="filter-controls-left">
          <button
            type="button"
            className="filter-dark-pill"
            onClick={() => onResetAll?.()}
            title={tx('Đặt lại toàn bộ bộ lọc', 'Reset all filters')}
          >
            <SlidersHorizontal size={15} />
            <span>{tx('Bộ lọc', 'Filters')}</span>
          </button>

          <select
            className="filter-select-clean"
            aria-label={tx('Lọc theo loại hình tour', 'Filter by category')}
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="all">{tx('Loại hình tour: Tất cả', 'Tour Type: All')}</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {translateCategory(cat.name)}
              </option>
            ))}
          </select>

          {setPriceRange && (
            <select
              className="filter-select-clean"
              aria-label={tx('Lọc theo mức giá', 'Filter by price')}
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value)}
            >
              <option value="all">{tx('Mức giá: Tất cả', 'Price Range: All')}</option>
              <option value="under_4m">{tx('Dưới', 'Under')} {formatPrice(4000000)}</option>
              <option value="4m_6m">{formatPrice(4000000)} — {formatPrice(6000000)}</option>
              <option value="above_6m">{tx('Trên', 'Over')} {formatPrice(6000000)}</option>
            </select>
          )}

          {/* Compact inline keyword box inside bar */}
          <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
            <Search size={14} style={{ position: 'absolute', left: '10px', color: '#64748b', pointerEvents: 'none' }} />
            <input
              type="text"
              className="filter-select-clean"
              style={{ paddingLeft: '30px', paddingRight: keyword ? '28px' : '12px', minWidth: '200px' }}
              placeholder={tx('Tìm tour, điểm đến...', 'Search tour or city...')}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword('')}
                aria-label={tx('Xóa từ khóa', 'Clear keyword')}
                style={{
                  position: 'absolute',
                  right: '8px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#64748b',
                  display: 'flex'
                }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => onResetAll?.()}
              style={{
                background: 'none',
                border: 'none',
                color: '#e11d48',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                padding: '6px 8px'
              }}
            >
              {tx('Xóa bộ lọc ✕', 'Clear Filters ✕')}
            </button>
          )}
        </div>

        {/* Right Sort Tabs */}
        <div className="filter-sort-tabs">
          <span style={{ color: '#64748b', display: 'inline-flex', marginRight: '4px' }}>
            <ArrowUpDown size={14} />
          </span>
          {[
            { key: 'popular', vi: 'Bán chạy', en: 'Popular' },
            { key: 'rating', vi: 'Nổi bật (5★)', en: 'Top Rated' },
            { key: 'price_asc', vi: 'Giá thấp', en: 'Price: Low' },
            { key: 'price_desc', vi: 'Giá cao', en: 'Price: High' }
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`filter-sort-tab ${sortBy === tab.key ? 'active' : ''}`}
              onClick={() => setSortBy(tab.key)}
            >
              {tx(tab.vi, tab.en)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
