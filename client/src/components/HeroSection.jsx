import React, { useState } from 'react';
import {
  Sparkles, Compass, Layers, Ship, ShieldCheck,
  MapPin, Search
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

export function HeroSection({
  filters,
  setFilters,
  keyword = '',
  setKeyword,
  onSelectCategoryName,
  onOpenCustomTour,
  onSearch
}) {
  const { tx, language } = useLocale();
  const [activeSearchTab, setActiveSearchTab] = useState('all');

  const handleTabSwitch = (tabKey, catHint, kwHint) => {
    setActiveSearchTab(tabKey);
    if (tabKey === 'custom' && onOpenCustomTour) {
      onOpenCustomTour();
      return;
    }
    if (onSelectCategoryName && catHint) {
      onSelectCategoryName(catHint);
    }
    if (setKeyword && kwHint !== undefined) {
      setKeyword(kwHint);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSearch) onSearch();
  };

  return (
    <section className="horizon-hero-section">
      {/* Full-bleed Coastal Hero Stage */}
      <div className="horizon-hero-stage">
        <img
          src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1920&q=85"
          alt={tx('Biển đảo Việt Nam & Kỳ nghỉ đẳng cấp', 'Vietnam Beaches & Luxury Getaways')}
          className="horizon-hero-img"
        />
        <div className="horizon-hero-scrim" />

        <div className="horizon-container horizon-hero-copy">
          <div className="horizon-hero-badge animate-fade-in">
            <Sparkles size={14} />
            <span>{tx('Hành Trình Độc Bản • Mùa Lễ Hội 2026', 'Signature Journeys • Festive Season 2026')}</span>
          </div>

          <h1 className="horizon-hero-h1 animate-fade-in">
            {tx('Chạm Tới Những Chân Trời Mới Cùng', 'Discover Extraordinary Horizons With')}{' '}
            <span>Travel With Me</span>
          </h1>

          <p className="horizon-hero-sub animate-fade-in">
            {tx(
              'Khám phá hơn 40+ hành trình trong nước được thiết kế tỉ mỉ, giữ chỗ tức thì chống overbooking và thanh toán VietQR nhận vé điện tử trong 3 giây.',
              'Explore 40+ curated domestic journeys with real-time slot locks, instant VietQR checkout, and encrypted QR boarding passes.'
            )}
          </p>
        </div>
      </div>

      {/* Overlapping Multi-Tab Search Box */}
      <div className="horizon-container horizon-search-overlap-wrap">
        <div className="horizon-search-card animate-fade-in">
          <div className="horizon-search-tabs" role="tablist">
            <button
              type="button"
              className={`horizon-search-tab ${activeSearchTab === 'all' ? 'active' : ''}`}
              onClick={() => handleTabSwitch('all', 'all', '')}
            >
              <Compass size={16} style={{ color: '#0d9488' }} />
              <span>{tx('Tour Trọn Gói', 'Package Tours')}</span>
            </button>

            <button
              type="button"
              className={`horizon-search-tab ${activeSearchTab === 'resort' ? 'active' : ''}`}
              onClick={() => handleTabSwitch('resort', 'Du lịch Nghỉ Dưỡng', '')}
            >
              <Layers size={16} style={{ color: '#0d9488' }} />
              <span>{tx('Combo Vé + Khách Sạn', 'Flight + Hotel Combo')}</span>
            </button>

            <button
              type="button"
              className={`horizon-search-tab ${activeSearchTab === 'cruise' ? 'active' : ''}`}
              onClick={() => handleTabSwitch('cruise', 'all', 'Hạ Long')}
            >
              <Ship size={16} style={{ color: '#0d9488' }} />
              <span>{tx('Du Thuyền Hạ Long', 'Ha Long Cruises')}</span>
            </button>

            <button
              type="button"
              className={`horizon-search-tab ${activeSearchTab === 'custom' ? 'active' : ''}`}
              onClick={() => handleTabSwitch('custom')}
            >
              <ShieldCheck size={16} style={{ color: '#0d9488' }} />
              <span>{tx('Thiết Kế Tour Riêng', 'Custom B2B / Group')}</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="horizon-search-form">
            <div className="h-col-3">
              <label className="horizon-field-label" htmlFor="hero-dep-select">
                {tx('Điểm khởi hành', 'Departure City')}
              </label>
              <div className="horizon-input-box">
                <MapPin size={16} className="horizon-input-icon" />
                <select
                  id="hero-dep-select"
                  className="horizon-control"
                  value={filters.departureCity}
                  onChange={(e) => setFilters((prev) => ({ ...prev, departureCity: e.target.value }))}
                >
                  <option value="all">{tx('Tất cả điểm khởi hành', 'All Departures')}</option>
                  <option value="TP.HCM">{tx('TP. Hồ Chí Minh', 'Ho Chi Minh City')}</option>
                  <option value="Hà Nội">{tx('Hà Nội', 'Hanoi')}</option>
                  <option value="Đà Nẵng">{tx('Đà Nẵng', 'Da Nang')}</option>
                </select>
              </div>
            </div>

            <div className="h-col-4">
              <label className="horizon-field-label" htmlFor="hero-dest-input">
                {tx('Bạn muốn đi đâu?', 'Where do you want to go?')}
              </label>
              <div className="horizon-input-box">
                <Search size={16} className="horizon-input-icon" />
                <input
                  id="hero-dest-input"
                  type="text"
                  className="horizon-control"
                  value={keyword}
                  onChange={(e) => setKeyword && setKeyword(e.target.value)}
                  placeholder={
                    language === 'en'
                      ? 'Enter destination (e.g. Phu Quoc, Ha Long, Sapa...)'
                      : 'Nhập điểm đến (VD: Phú Quốc, Hạ Long, Đà Nẵng...)'
                  }
                />
              </div>
            </div>

            <div className="h-col-2">
              <label className="horizon-field-label" htmlFor="hero-date-input">
                {tx('Ngày đi dự kiến', 'Expected Date')}
              </label>
              <div className="horizon-input-box">
                <input
                  id="hero-date-input"
                  type="date"
                  className="horizon-control no-icon"
                  value={filters.departureDate || ''}
                  onChange={(e) => setFilters((prev) => ({ ...prev, departureDate: e.target.value }))}
                />
              </div>
            </div>

            <div className="h-col-3">
              <button type="submit" className="horizon-search-submit">
                <Search size={17} />
                <span>{tx('Tìm Kiếm Hành Trình', 'Search Journeys')}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
