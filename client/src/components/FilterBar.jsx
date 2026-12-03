import React from 'react';
import { Search, ArrowUpDown, X } from 'lucide-react';

export function FilterBar({
  categories,
  selectedCategory,
  setSelectedCategory,
  keyword,
  setKeyword,
  sortBy,
  setSortBy,
  totalResults
}) {
  return (
    <div className="home-catalog-filter-header">
      <div className="home-catalog-title-row">
        <div>
          <span className="home-kicker">ƯU ĐÃI NỔI BẬT</span>
          <h2 className="home-heading">Tour & Combo hot tuần này</h2>
        </div>

        {/* Search & Sort compact controls */}
        <div className="home-catalog-controls">
          <div className="home-catalog-search">
            <Search size={15} className="home-catalog-search-icon" />
            <input
              type="text"
              placeholder="Tìm tên tour, điểm đến..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
            {keyword && (
              <button
                type="button"
                className="home-catalog-clear"
                onClick={() => setKeyword('')}
                title="Xóa tìm kiếm"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="home-catalog-sort">
            <ArrowUpDown size={14} />
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="popular">Phổ biến nhất ({totalResults})</option>
              <option value="rating">Đánh giá cao nhất</option>
              <option value="price_asc">Giá thấp đến cao</option>
              <option value="price_desc">Giá cao xuống thấp</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Pill Tabs */}
      <div className="home-catalog-tabs">
        <button
          type="button"
          className={`home-cat-tab ${selectedCategory === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedCategory('all')}
        >
          Tất cả
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`home-cat-tab ${selectedCategory === cat.id ? 'active' : ''}`}
            onClick={() => setSelectedCategory(cat.id)}
          >
            {cat.name}
          </button>
        ))}
      </div>
    </div>
  );
}
