import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Compass,
  ShieldCheck,
  Sparkles,
  Headphones,
  MapPin
} from 'lucide-react';

const HERO_SLIDES = [
  {
    id: 'slide-1',
    tag: 'KHÁM PHÁ VIỆT NAM KỲ VĨ',
    title: 'Đi để chạm – Sống trọn từng khoảnh khắc.',
    subtitle:
      'Hành trình du lịch bản địa chọn lọc, dịch vụ tận tâm, lịch trình linh hoạt và trải nghiệm văn hóa chân thực nhất khắp ba miền.',
    image:
      'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1800&q=85',
    destinationFilter: 'all'
  },
  {
    id: 'slide-2',
    tag: 'TUYỆT TÁC DI SẢN THIÊN NHIÊN',
    title: 'Du thuyền Vịnh Hạ Long – Đêm giữa kỳ quan.',
    subtitle:
      'Thức giấc giữa làn nước ngọc bích, chèo kayak xuyên hang sáng tối và thưởng thức tiệc hải sản 5 sao trên boong tàu.',
    image:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1800&q=85',
    destinationFilter: 'Hạ Long'
  },
  {
    id: 'slide-3',
    tag: 'CON ĐƯỜNG DI SẢN MIỀN TRUNG',
    title: 'Đà Nẵng – Hội An – Cố đô Huế mộng mơ.',
    subtitle:
      'Dạo bước dưới ánh đèn lồng phố Hội, chạm tay vào Cầu Vàng Bà Nà Hills và lắng nghe nhịp thở trầm mặc nơi Hoàng thành Huế.',
    image:
      'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1800&q=85',
    destinationFilter: 'Đà Nẵng'
  }
];

const MARQUEE_ITEMS = [
  'CAM KẾT GIÁ TỐT NHẤT',
  'ĐỔI LỊCH KHỞI HÀNH LINH HOẠT',
  'TƯ VẤN & ĐỒNG HÀNH 24/7',
  'THANH TOÁN BẢO MẬT VIETQR & VNPAY',
  'HƯỚNG DẪN VIÊN BẢN ĐỊA TẬN TÂM',
  'VÉ ĐIỆN TỬ QR TỨC THÌ'
];

const TRUST_FEATURES = [
  {
    icon: Compass,
    title: 'Lịch trình chọn lọc',
    desc: 'Điểm đến độc đáo, trải nghiệm sâu sắc'
  },
  {
    icon: Sparkles,
    title: 'Chi phí minh bạch',
    desc: 'Báo giá trọn gói, không phụ thu ẩn'
  },
  {
    icon: ShieldCheck,
    title: 'Bảo hiểm toàn diện',
    desc: 'An tâm tuyệt đối trên mọi cung đường'
  },
  {
    icon: Headphones,
    title: 'Hỗ trợ tận tâm 24/7',
    desc: 'Đồng hành xuyên suốt chuyến đi'
  }
];

export function HeroSection({ onSearch, onScrollToCustomTour }) {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const current = HERO_SLIDES[activeSlide];

  const handlePrev = () => {
    setActiveSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleNext = () => {
    setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  return (
    <section className="home-hero-wrapper">
      {/* 1. Main Scenic Hero Slider */}
      <div className="home-hero-banner">
        <img
          src={current.image}
          alt={current.title}
          className="home-hero-bg-image"
        />
        <div className="home-hero-overlay" />

        {/* Left / Right Slide Arrows */}
        <button
          type="button"
          className="home-hero-nav-arrow prev"
          onClick={handlePrev}
          aria-label="Slide trước"
        >
          <ChevronLeft size={20} />
        </button>
        <button
          type="button"
          className="home-hero-nav-arrow next"
          onClick={handleNext}
          aria-label="Slide tiếp theo"
        >
          <ChevronRight size={20} />
        </button>

        <div className="container home-hero-inner">
          <div className="home-hero-text-box">
            <span className="home-hero-kicker-pill">
              <MapPin size={13} />
              <span>{current.tag}</span>
            </span>

            <h1 className="home-hero-heading">{current.title}</h1>

            <p className="home-hero-desc">{current.subtitle}</p>

            <div className="home-hero-actions">
              <button
                type="button"
                className="home-btn-primary"
                onClick={() => onSearch && onSearch()}
              >
                <span>Khám phá tour ngay</span>
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                className="home-btn-glass"
                onClick={() => {
                  if (onScrollToCustomTour) {
                    onScrollToCustomTour();
                  } else {
                    const el = document.getElementById('custom-tour-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
              >
                <span>Thiết kế tour riêng</span>
              </button>
            </div>

            {/* Slide Indicators */}
            <div className="home-hero-dots">
              {HERO_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  className={`home-hero-dot ${idx === activeSlide ? 'active' : ''}`}
                  onClick={() => setActiveSlide(idx)}
                  aria-label={`Chuyển tới slide ${idx + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Blue Marquee Highlights Bar */}
      <div className="home-marquee-bar">
        <div className="container home-marquee-inner">
          {MARQUEE_ITEMS.map((item, idx) => (
            <span key={idx} className="home-marquee-item">
              <span className="home-marquee-star">✦</span>
              <span>{item}</span>
            </span>
          ))}
        </div>
      </div>

      {/* 3. 4-Column Trust & Service Strip */}
      <div className="home-trust-strip">
        <div className="container home-trust-grid">
          {TRUST_FEATURES.map((feat, idx) => {
            const IconComp = feat.icon;
            return (
              <div key={idx} className="home-trust-item">
                <div className="home-trust-icon">
                  <IconComp size={18} />
                </div>
                <div className="home-trust-text">
                  <strong>{feat.title}</strong>
                  <span>{feat.desc}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
