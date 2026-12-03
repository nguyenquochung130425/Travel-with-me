import React, { useState } from 'react';
import {
  ArrowRight,
  Compass,
  Users,
  Sparkles,
  Headphones,
  CheckCircle2,
  ChevronDown,
  Copy,
  Check,
  PhoneCall,
  Send,
  Calendar,
  MapPin,
  Tag
} from 'lucide-react';

const DESTINATION_CARDS = [
  {
    id: 'dest-halong',
    title: 'Vịnh Hạ Long & Cát Bà',
    subtitle: '12+ hành trình • Du thuyền 5 sao & Vịnh di sản',
    filterValue: 'Hạ Long',
    image:
      'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=900&q=80'
  },
  {
    id: 'dest-sapa',
    title: 'Tây Bắc Mùa Mây',
    subtitle: '15+ hành trình • Sa Pa, Fansipan, Hà Giang',
    filterValue: 'Sa Pa',
    image:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=900&q=80'
  },
  {
    id: 'dest-dalat',
    title: 'Đà Lạt & Tây Nguyên',
    subtitle: '9+ hành trình • Săn mây đại ngàn & Nghỉ dưỡng',
    filterValue: 'all',
    keyword: 'Sa Pa',
    image:
      'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=900&q=80'
  },
  {
    id: 'dest-danang',
    title: 'Đà Nẵng – Hội An – Huế',
    subtitle: '14+ hành trình • Con đường di sản miền Trung',
    filterValue: 'Đà Nẵng',
    image:
      'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=900&q=80'
  },
  {
    id: 'dest-hoian',
    title: 'Phố Cổ & Đêm Hội An',
    subtitle: '8+ hành trình • Ẩm thực & Đèn lồng phố hội',
    filterValue: 'Đà Nẵng',
    image:
      'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=900&q=80'
  },
  {
    id: 'dest-phuquoc',
    title: 'Đảo Ngọc Phú Quốc',
    subtitle: '11+ hành trình • Resort biển & Cáp treo Hòn Thơm',
    filterValue: 'Phú Quốc',
    image:
      'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=80'
  }
];

const PARTNER_BRANDS = [
  { name: 'Vietnam Airlines', sub: 'Đối tác Hàng không Quốc gia' },
  { name: 'Vinpearl Resort', sub: 'Hệ thống Nghỉ dưỡng 5 Sao' },
  { name: 'Sun World', sub: 'Tổ hợp Giải trí & Cáp treo' },
  { name: 'Heritage Cruises', sub: 'Du thuyền Di sản Hạ Long' },
  { name: 'VietQR • VNPay', sub: 'Thanh toán Ngân hàng Tức thì' },
  { name: 'Meliá Hotels', sub: 'Chuỗi Khách sạn Quốc tế' }
];

const DURATION_PLANS = [
  {
    id: 'dur-short',
    kicker: 'CUỐI TUẦN THẢNH THƠI',
    title: '2 Ngày 1 Đêm',
    desc: 'Lựa chọn hoàn hảo cho kỳ nghỉ cuối tuần ngắn ngày: Du thuyền Vịnh Hạ Long, Tràng An – Ninh Bình hoặc nghỉ dưỡng ven đô.',
    countText: 'Khám phá 18 hành trình',
    image:
      'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=900&q=80',
    filterFn: 'short'
  },
  {
    id: 'dur-medium',
    kicker: 'ĐƯỢC YÊU THÍCH NHẤT',
    title: '3N2Đ – 4N3Đ',
    desc: 'Thời lượng lý tưởng để khám phá trọn vẹn Đà Nẵng – Bà Nà – Hội An, Đảo Ngọc Phú Quốc hoặc chinh phục đỉnh Fansipan Sa Pa.',
    countText: 'Khám phá 32 hành trình',
    image:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80',
    filterFn: 'medium'
  },
  {
    id: 'dur-long',
    kicker: 'KỲ NGHỈ TRỌN VẸN',
    title: 'Từ 5 Ngày trở lên',
    desc: 'Hành trình liên tuyến Miền Trung – Tây Nguyên, vòng cung Đông – Tây Bắc hoặc kỳ nghỉ dưỡng chuyên sâu kết hợp khám phá văn hóa.',
    countText: 'Khám phá 14 hành trình',
    image:
      'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=900&q=80',
    filterFn: 'long'
  }
];

const FAQ_ITEMS = [
  {
    q: 'Làm thế nào để đặt tour và nhận vé điện tử QR trên hệ thống?',
    a: 'Bạn chỉ cần chọn hành trình yêu thích, chọn ngày khởi hành, nhập số lượng hành khách và xác nhận thanh toán qua VietQR hoặc VNPay. Hệ thống sẽ phát hành ngay Vé điện tử kèm mã QR bảo mật trong mục "Chuyến Đi Của Tôi".'
  },
  {
    q: 'Chính sách đổi lịch khởi hành và hoàn hủy tour như thế nào?',
    a: 'Travel With Me áp dụng chính sách hoàn tiền minh bạch tự động: Hoàn 100% trước ngày khởi hành từ 15 ngày, hoàn 70% từ 7–14 ngày và hoàn 50% từ 3–6 ngày trước giờ khởi hành.'
  },
  {
    q: 'Giá tour hiển thị trên website đã bao gồm những chi phí gì?',
    a: 'Giá tour trọn gói đã bao gồm phương tiện di chuyển (Máy bay/Xe Limousine), khách sạn/du thuyền tiêu chuẩn theo chương trình, các bữa ăn đặc sản, vé tham quan cửa đầu tiên, hướng dẫn viên và bảo hiểm du lịch.'
  },
  {
    q: 'Trẻ em đi cùng gia đình được tính giá vé như thế nào?',
    a: 'Trẻ sơ sinh dưới 2 tuổi được miễn phí hoặc tính phí bảo hiểm nhỏ; trẻ em từ 5–11 tuổi áp dụng mức giá ưu đãi (khoảng 70% giá người lớn) và được bố trí suất ăn, ghế ngồi riêng đầy đủ.'
  },
  {
    q: 'Tôi có thể sử dụng mã giảm giá (Coupon) bằng cách nào?',
    a: 'Ở bước đặt tour hoặc thanh toán, bạn nhập mã ưu đãi (ví dụ: WELCOME2026 hoặc SUMMER500K) vào ô Mã giảm giá. Hệ thống sẽ tự động khấu trừ trực tiếp vào tổng số tiền thanh toán.'
  },
  {
    q: 'Vì sao tôi chỉ có thể gửi đánh giá sau khi chuyến đi hoàn thành?',
    a: 'Nhằm đảm bảo tính minh bạch 100% và chống đánh giá ảo, hệ thống chỉ mở quyền chấm sao & đăng ảnh thực tế đối với các đơn hàng đã kết thúc hành trình (trạng thái COMPLETED).'
  }
];

const JOURNAL_FEATURED = {
  id: 'journal-1',
  tag: 'DI SẢN MIỀN TRUNG',
  date: '18 Tháng 11, 2026 • 6 phút đọc',
  title: 'Kinh nghiệm khám phá Cố đô Huế – Đà Nẵng – Hội An 4 ngày 3 đêm trọn vẹn nhất',
  excerpt:
    'Từ vẻ đẹp trầm mặc của Đại Nội Huế, cung đường đèo Hải Vân hùng vĩ cho tới phố cổ Hội An lung linh ánh đèn lồng – cẩm nang chi tiết giúp bạn tận hưởng trọn vẹn miền di sản.',
  image:
    'https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=1000&q=80'
};

const JOURNAL_LIST = [
  {
    id: 'journal-2',
    tag: 'CẨM NANG VỊNH DI SẢN',
    date: '15 Tháng 11, 2026',
    title: 'Bỏ túi lịch trình du thuyền Vịnh Hạ Long 2 ngày 1 đêm cho người đi lần đầu',
    excerpt: 'Kinh nghiệm chọn hạng phòng có ban công riêng, lịch trình chèo kayak hang Luồn và ngắm hoàng hôn trên vịnh.',
    image:
      'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'journal-3',
    tag: 'SĂN MÂY TÂY BẮC',
    date: '10 Tháng 11, 2026',
    title: 'Top 5 thời điểm đẹp nhất trong năm để chinh phục đỉnh Fansipan và bản Cát Cát',
    excerpt: 'Gợi ý trang phục, kinh nghiệm đi tàu hỏa leo núi Mường Hoa và thưởng thức lẩu cá tầm Sa Pa giữa tiết trời se lạnh.',
    image:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'journal-4',
    tag: 'THIÊN ĐƯỜNG BIỂN ĐẢO',
    date: '05 Tháng 11, 2026',
    title: 'Review chi tiết Nam đảo Phú Quốc: Cáp treo Hòn Thơm & Thị trấn Hoàng Hôn Sunset Town',
    excerpt: 'Trải nghiệm tuyến cáp treo 3 dây vượt biển dài nhất thế giới và góc chụp ảnh Cầu Hôn đẹp tựa Địa Trung Hải.',
    image:
      'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=600&q=80'
  }
];

export function DestinationGridSection({ onSelectDestination }) {
  return (
    <section className="home-section container">
      <div className="home-section-header-row">
        <div>
          <span className="home-kicker">ĐIỂM ĐẾN YÊU THÍCH</span>
          <h2 className="home-heading">Hôm nay bạn muốn đi đâu?</h2>
        </div>
        <button
          type="button"
          className="home-link-btn"
          onClick={() => onSelectDestination('all')}
        >
          <span>Xem tất cả điểm đến</span>
          <ArrowRight size={15} />
        </button>
      </div>

      <div className="home-dest-grid">
        {DESTINATION_CARDS.map((card) => (
          <div
            key={card.id}
            className="home-dest-card"
            onClick={() => onSelectDestination(card.filterValue)}
          >
            <img src={card.image} alt={card.title} className="home-dest-img" loading="lazy" />
            <div className="home-dest-overlay" />
            <div className="home-dest-content">
              <div className="home-dest-text">
                <h3>{card.title}</h3>
                <p>{card.subtitle}</p>
              </div>
              <span className="home-dest-arrow">
                <ArrowRight size={15} />
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function LowerHomepageSections({
  onExploreCatalog,
  onSelectDuration,
  onOpenCommunity,
  onQuoteSubmitted,
  authUser,
  showToast
}) {
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [copiedCode, setCopiedCode] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);
  const [quoteReceipt, setQuoteReceipt] = useState(null);
  const [quoteForm, setQuoteForm] = useState({
    fullName: '',
    phone: '',
    destination: '',
    guests: '',
    departureDate: '',
    budget: '',
    notes: ''
  });

  const handleCopyCoupon = () => {
    try {
      navigator.clipboard.writeText('WELCOME2026');
    } catch {}
    setCopiedCode(true);
    if (showToast) {
      showToast('Đã sao chép mã ưu đãi WELCOME2026 (Giảm 10% khi đặt tour)!');
    }
    setTimeout(() => setCopiedCode(false), 3000);
  };

  const handleQuoteSubmit = async (e) => {
    e.preventDefault();
    if (!quoteForm.fullName.trim() || !quoteForm.phone.trim()) {
      if (showToast) showToast('Vui lòng nhập Họ tên và Số điện thoại để nhận báo giá đoàn!');
      return;
    }

    setQuoteSubmitting(true);
    try {
      const token = localStorage.getItem('twm_token') || '';
      const res = await fetch('/api/custom-tours', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          userId: authUser?.userId || authUser?.id || null,
          contactName: quoteForm.fullName.trim(),
          contactPhone: quoteForm.phone.trim(),
          destination: quoteForm.destination.trim(),
          guestCount: quoteForm.guests.trim(),
          departureDate: quoteForm.departureDate,
          estimatedBudget: quoteForm.budget.trim(),
          specialRequirements: quoteForm.notes.trim()
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setQuoteReceipt(json.data);
        if (showToast) {
          showToast(json.message || `Đã lưu yêu cầu Tour Đoàn #${json.data?.requestCode}!`);
        }
        if (onQuoteSubmitted) onQuoteSubmitted(json.data);
        setQuoteForm({
          fullName: '',
          phone: '',
          destination: '',
          guests: '',
          departureDate: '',
          budget: '',
          notes: ''
        });
      } else {
        if (showToast) showToast(json.message || 'Không thể gửi yêu cầu lúc này.');
      }
    } catch {
      if (showToast) showToast('Lỗi kết nối máy chủ khi gửi yêu cầu báo giá đoàn.');
    } finally {
      setQuoteSubmitting(false);
    }
  };

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) {
      if (showToast) showToast('Vui lòng nhập địa chỉ Email để đăng ký nhận bản tin!');
      return;
    }
    if (showToast) {
      showToast(`Đăng ký thành công! Bản tin ưu đãi hàng tuần sẽ được gửi tới ${newsletterEmail}.`);
    }
    setNewsletterEmail('');
  };

  return (
    <>
      {/* 1. BRAND STORY SECTION ("Khơi nguồn cảm hứng xê dịch từ những hành trình chân thật") */}
      <section className="home-section container">
        <div className="home-story-grid">
          <div className="home-story-visual">
            <div className="home-story-main-photo">
              <img
                src="https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1000&q=80"
                alt="Hành trình Travel With Me"
              />
              <div className="home-story-stamp">
                <strong>10+ NĂM</strong>
                <span>Kinh Nghiệm</span>
              </div>
            </div>
            <div className="home-story-inset-photo">
              <img
                src="https://images.unsplash.com/photo-1583417319070-4a69db38a482?auto=format&fit=crop&w=600&q=80"
                alt="Di sản Việt Nam"
              />
            </div>
          </div>

          <div className="home-story-body">
            <span className="home-kicker">VỀ TRAVEL WITH ME</span>
            <h2 className="home-heading">
              Khơi nguồn cảm hứng xê dịch từ những hành trình chân thật.
            </h2>
            <p className="home-story-paragraph">
              Chúng tôi tin rằng mỗi chuyến đi không chỉ là việc di chuyển qua những vùng đất mới,
              mà là cơ hội để lắng nghe, chạm vào văn hóa bản địa và lưu giữ những ký ức vô giá bên
              những người thân yêu.
            </p>
            <p className="home-story-paragraph">
              Mỗi lịch trình tại <strong>Travel With Me</strong> đều được khảo sát thực tế, chọn lọc
              kỹ lưỡng từ điểm lưu trú, ẩm thực đặc sản vùng miền cho tới đội ngũ hướng dẫn viên tận
              tâm đồng hành 24/7.
            </p>

            <div className="home-story-stats-row">
              <div className="home-story-stat-box">
                <strong>50.000+</strong>
                <span>Khách hàng hài lòng</span>
              </div>
              <div className="home-story-stat-box">
                <strong>120+</strong>
                <span>Cung đường chọn lọc</span>
              </div>
              <div className="home-story-stat-box">
                <strong>98.5%</strong>
                <span>Đánh giá 5 sao thực tế</span>
              </div>
              <div className="home-story-stat-box">
                <strong>24/7</strong>
                <span>Hỗ trợ suốt hành trình</span>
              </div>
            </div>

            <button
              type="button"
              className="home-btn-primary"
              onClick={onExploreCatalog}
            >
              <span>Khám phá câu chuyện & hành trình</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </section>

      {/* 2. PARTNER LOGOS ("Đối tác & thương hiệu liên kết") */}
      <section className="home-partners-band">
        <div className="container">
          <div className="home-partners-header">
            <div>
              <span className="home-kicker">HỆ SINH THÁI ĐỐI TÁC</span>
              <h2 className="home-heading">Đối tác & thương hiệu liên kết</h2>
            </div>
            <p className="home-partners-desc">
              Hợp tác chiến lược cùng các hãng hàng không, chuỗi resort 5 sao và nền tảng thanh toán
              hàng đầu nhằm đảm bảo chất lượng dịch vụ cao nhất.
            </p>
          </div>

          <div className="home-partners-grid">
            {PARTNER_BRANDS.map((p, idx) => (
              <div key={idx} className="home-partner-card">
                <strong>{p.name}</strong>
                <span>{p.sub}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. DURATION SUGGESTION CARDS ("Đi mấy ngày, chọn hành trình nào?") */}
      <section className="home-section container">
        <div className="home-section-header-stack">
          <span className="home-kicker">GỢI Ý THEO QUỸ THỜI GIAN</span>
          <h2 className="home-heading">Đi mấy ngày, chọn hành trình nào?</h2>
          <p className="home-subtext">
            Dễ dàng lựa chọn lịch trình phù hợp với kỳ nghỉ cuối tuần thảnh thơi hay chuyến khám phá
            dài ngày của bạn.
          </p>
        </div>

        <div className="home-duration-grid">
          {DURATION_PLANS.map((plan) => (
            <div
              key={plan.id}
              className="home-duration-card"
              onClick={() =>
                onSelectDuration ? onSelectDuration(plan.filterFn) : onExploreCatalog()
              }
            >
              <div className="home-duration-media">
                <img src={plan.image} alt={plan.title} loading="lazy" />
              </div>
              <div className="home-duration-body">
                <span className="home-duration-kicker">{plan.kicker}</span>
                <div className="home-duration-title-row">
                  <h3>{plan.title}</h3>
                  <span className="home-duration-circle-icon">
                    <ArrowRight size={15} />
                  </span>
                </div>
                <p>{plan.desc}</p>
                <span className="home-duration-link">
                  {plan.countText} <ArrowRight size={13} />
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. CUSTOM GROUP TOUR & TEAMBUILDING FORM ("Thiết kế Tour đoàn, Teambuilding & Gala Dinner theo yêu cầu") */}
      <section id="custom-tour-section" className="home-section container">
        <div className="home-custom-tour-box">
          {/* Left Dark Navy Info Column */}
          <div className="home-custom-left">
            <span className="home-custom-badge">GIẢI PHÁP DOANH NGHIỆP & GIA ĐÌNH</span>
            <h2>Thiết kế Tour đoàn, Teambuilding & Gala Dinner theo yêu cầu.</h2>
            <p className="home-custom-lead">
              Bạn đang lên kế hoạch cho chuyến du lịch công ty, họp lớp hay kỳ nghỉ gia đình riêng
              tư? Đội ngũ điều hành của Travel With Me sẽ thiết kế lịch trình độc quyền theo đúng
              ngân sách và mong muốn của bạn.
            </p>

            <div className="home-custom-features-grid">
              <div className="home-custom-feat">
                <div className="home-custom-feat-icon">
                  <Compass size={17} />
                </div>
                <div>
                  <strong>Lịch trình cá nhân hóa</strong>
                  <span>Tùy chỉnh điểm đến, resort & thực đơn</span>
                </div>
              </div>

              <div className="home-custom-feat">
                <div className="home-custom-feat-icon">
                  <Users size={17} />
                </div>
                <div>
                  <strong>Chiết khấu đoàn hấp dẫn</strong>
                  <span>Ưu đãi tới 25% cho đoàn từ 15 khách</span>
                </div>
              </div>

              <div className="home-custom-feat">
                <div className="home-custom-feat-icon">
                  <Sparkles size={17} />
                </div>
                <div>
                  <strong>Kịch bản Gala & Media</strong>
                  <span>MC, âm thanh ánh sáng & quay Flycam</span>
                </div>
              </div>

              <div className="home-custom-feat">
                <div className="home-custom-feat-icon">
                  <Headphones size={17} />
                </div>
                <div>
                  <strong>Điều hành riêng 24/7</strong>
                  <span>Chuyên viên theo sát đoàn suốt chuyến đi</span>
                </div>
              </div>
            </div>

            <ul className="home-custom-checklist">
              <li>
                <CheckCircle2 size={15} />
                <span>Báo giá & lên khung lịch trình chi tiết chỉ trong 30 phút</span>
              </li>
              <li>
                <CheckCircle2 size={15} />
                <span>Hợp đồng pháp lý minh bạch & xuất hóa đơn VAT đầy đủ</span>
              </li>
              <li>
                <CheckCircle2 size={15} />
                <span>Tặng gói bảo hiểm du lịch cao cấp cho toàn bộ thành viên</span>
              </li>
            </ul>
          </div>

          {/* Right Light Form Column */}
          <div className="home-custom-right">
            <h3>Nhận lịch trình & báo giá đoàn</h3>
            <p>
              Để lại thông tin yêu cầu, chuyên viên tư vấn Tour Đoàn sẽ liên hệ gửi phương án tối ưu
              nhất cho bạn.
            </p>

            <form className="home-quote-form" onSubmit={handleQuoteSubmit}>
              {quoteReceipt && (
                <div
                  style={{
                    background: '#ecfdf5',
                    border: '1px solid #6ee7b7',
                    borderRadius: '12px',
                    padding: '10px 14px',
                    color: '#065f46',
                    fontSize: '0.84rem',
                    fontWeight: 600,
                    marginBottom: '12px'
                  }}
                >
                  ✅ Đã lưu yêu cầu vào SQL Server! Mã hồ sơ: <strong>{quoteReceipt.requestCode}</strong>. Nhân viên điều hành sẽ liên hệ SĐT {quoteReceipt.contactPhone} trong 30 phút.
                </div>
              )}
              <div className="home-quote-row">
                <div className="home-quote-field">
                  <label>Họ và tên / Đơn vị *</label>
                  <input
                    type="text"
                    placeholder="VD: Nguyễn Văn A - Công ty ABC"
                    value={quoteForm.fullName}
                    onChange={(e) => setQuoteForm({ ...quoteForm, fullName: e.target.value })}
                  />
                </div>
                <div className="home-quote-field">
                  <label>Số điện thoại liên hệ *</label>
                  <input
                    type="tel"
                    placeholder="VD: 0912 345 678"
                    value={quoteForm.phone}
                    onChange={(e) => setQuoteForm({ ...quoteForm, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="home-quote-row">
                <div className="home-quote-field">
                  <label>Điểm đến mong muốn</label>
                  <input
                    type="text"
                    placeholder="VD: Hạ Long, Đà Nẵng, Phú Quốc..."
                    value={quoteForm.destination}
                    onChange={(e) => setQuoteForm({ ...quoteForm, destination: e.target.value })}
                  />
                </div>
                <div className="home-quote-field">
                  <label>Số lượng khách dự kiến</label>
                  <input
                    type="text"
                    placeholder="VD: 25 khách"
                    value={quoteForm.guests}
                    onChange={(e) => setQuoteForm({ ...quoteForm, guests: e.target.value })}
                  />
                </div>
              </div>

              <div className="home-quote-row">
                <div className="home-quote-field">
                  <label>Ngày khởi hành dự kiến</label>
                  <input
                    type="date"
                    value={quoteForm.departureDate}
                    onChange={(e) => setQuoteForm({ ...quoteForm, departureDate: e.target.value })}
                  />
                </div>
                <div className="home-quote-field">
                  <label>Ngân sách dự kiến / khách</label>
                  <input
                    type="text"
                    placeholder="VD: 4.500.000đ / khách"
                    value={quoteForm.budget}
                    onChange={(e) => setQuoteForm({ ...quoteForm, budget: e.target.value })}
                  />
                </div>
              </div>

              <div className="home-quote-field">
                <label>Yêu cầu đặc biệt (Teambuilding bãi biển, Gala Dinner, Resort 5 sao...)</label>
                <textarea
                  rows={3}
                  placeholder="Mô tả thêm mong muốn của đoàn để chúng tôi thiết kế kịch bản phù hợp nhất..."
                  value={quoteForm.notes}
                  onChange={(e) => setQuoteForm({ ...quoteForm, notes: e.target.value })}
                />
              </div>

              <button type="submit" className="home-quote-submit-btn" disabled={quoteSubmitting}>
                <Send size={16} />
                <span>{quoteSubmitting ? 'Đang gửi tới SQL Server...' : 'Gửi yêu cầu thiết kế tour ngay'}</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* 5. ELECTRIC BLUE GROUP PROMO BANNER ("Thanh xuân có mấy lần – rủ hội bạn thân nhận ngay ưu đãi") */}
      <section className="home-group-promo-band">
        <div className="container home-group-promo-grid">
          <div className="home-group-promo-left">
            <span className="home-group-kicker">ƯU ĐÃI NHÓM BẠN & GIA ĐÌNH</span>
            <h2>Thanh xuân có mấy lần – rủ hội bạn thân nhận ngay ưu đãi.</h2>
            <p>
              Đặt tour trực tuyến cùng hội bạn thân hoặc gia đình để nhận ngay mã giảm giá trực tiếp
              cùng gói quà tặng trải nghiệm độc quyền từ Travel With Me.
            </p>

            <div className="home-group-perks">
              <span className="home-group-perk-pill">
                <Tag size={13} /> Nhóm 4+ khách giảm 5%
              </span>
              <span className="home-group-perk-pill">
                <Sparkles size={13} /> Nhóm 8+ khách giảm 10%
              </span>
              <span className="home-group-perk-pill">
                <Calendar size={13} /> Đổi lịch linh hoạt miễn phí
              </span>
            </div>

            <button
              type="button"
              className="home-group-cta-btn"
              onClick={onExploreCatalog}
            >
              <span>Săn ưu đãi nhóm ngay</span>
              <ArrowRight size={15} />
            </button>
          </div>

          <div className="home-group-promo-right">
            <div className="home-group-photo-frame">
              <img
                src="https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1000&q=80"
                alt="Ưu đãi nhóm bạn Travel With Me"
              />
            </div>

            <div className="home-floating-coupon-card">
              <span className="coupon-card-kicker">MÃ ƯU ĐÃI ĐỘC QUYỀN</span>
              <div className="coupon-card-discount">-10%</div>
              <p>Áp dụng ngay ở bước thanh toán cho mọi đơn đặt tour trực tuyến:</p>
              <div className="coupon-card-action-row">
                <code className="coupon-code-box">WELCOME2026</code>
                <button
                  type="button"
                  className="coupon-copy-btn"
                  onClick={handleCopyCoupon}
                >
                  {copiedCode ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedCode ? 'Đã chép' : 'Sao chép'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. FAQ ACCORDION SECTION ("Câu hỏi thường gặp") */}
      <section className="home-section container">
        <div className="home-faq-grid">
          <div className="home-faq-left">
            <span className="home-kicker">HỖ TRỢ KHÁCH HÀNG</span>
            <h2 className="home-heading">Câu hỏi thường gặp</h2>
            <p className="home-faq-desc">
              Giải đáp nhanh những thắc mắc phổ biến nhất về quy trình đặt tour, thanh toán VietQR,
              vé điện tử QR và chính sách hoàn hủy linh hoạt.
            </p>
            <div className="home-faq-cta-row">
              <button
                type="button"
                className="home-btn-primary"
                onClick={() => {
                  const el = document.getElementById('custom-tour-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                <span>Liên hệ tư vấn</span>
              </button>
              <a href="tel:19006868" className="home-btn-outline-light">
                <PhoneCall size={15} />
                <span>1900 6868</span>
              </a>
            </div>
          </div>

          <div className="home-faq-right">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={idx}
                  className={`home-faq-item ${isOpen ? 'open' : ''}`}
                >
                  <button
                    type="button"
                    className="home-faq-question"
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={18}
                      className={`home-faq-chevron ${isOpen ? 'rotated' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div className="home-faq-answer">
                      <p>{item.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. TRAVEL JOURNAL & BLOG ("Nhật ký hành trình và những cung đường đẹp") */}
      <section className="home-section container">
        <div className="home-section-header-row">
          <div>
            <span className="home-kicker">CẢM HỨNG XÊ DỊCH</span>
            <h2 className="home-heading">Nhật ký hành trình và những cung đường đẹp</h2>
          </div>
          <button
            type="button"
            className="home-link-btn"
            onClick={onOpenCommunity}
          >
            <span>Xem tất cả bài viết cộng đồng</span>
            <ArrowRight size={15} />
          </button>
        </div>

        <div className="home-journal-grid">
          {/* Left Featured Big Article */}
          <article className="home-journal-featured" onClick={onOpenCommunity}>
            <div className="home-journal-feat-media">
              <img src={JOURNAL_FEATURED.image} alt={JOURNAL_FEATURED.title} loading="lazy" />
              <span className="home-journal-tag">{JOURNAL_FEATURED.tag}</span>
            </div>
            <div className="home-journal-feat-body">
              <span className="home-journal-date">{JOURNAL_FEATURED.date}</span>
              <h3>{JOURNAL_FEATURED.title}</h3>
              <p>{JOURNAL_FEATURED.excerpt}</p>
              <span className="home-journal-readmore">
                Đọc bài viết <ArrowRight size={14} />
              </span>
            </div>
          </article>

          {/* Right 3 Stacked Articles */}
          <div className="home-journal-list">
            {JOURNAL_LIST.map((post) => (
              <article
                key={post.id}
                className="home-journal-row-card"
                onClick={onOpenCommunity}
              >
                <div className="home-journal-row-media">
                  <img src={post.image} alt={post.title} loading="lazy" />
                  <span className="home-journal-tag-sm">{post.tag}</span>
                </div>
                <div className="home-journal-row-body">
                  <span className="home-journal-date">{post.date}</span>
                  <h4>{post.title}</h4>
                  <p>{post.excerpt}</p>
                  <span className="home-journal-readmore">
                    Xem chi tiết <ArrowRight size={13} />
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 8. NEWSLETTER SUBSCRIPTION STRIP */}
      <section className="home-newsletter-band">
        <div className="container home-newsletter-inner">
          <div className="home-newsletter-text">
            <h3>Nhận bản tin Deal Tour, Combo & Cẩm nang điểm đến mới trong tuần qua Email.</h3>
            <p>Cam kết thông tin hữu ích, không spam. Bạn có thể hủy đăng ký bất cứ lúc nào.</p>
          </div>

          <form className="home-newsletter-form" onSubmit={handleNewsletterSubmit}>
            <input
              type="email"
              placeholder="Nhập địa chỉ email của bạn..."
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
            />
            <button type="submit" className="home-btn-primary">
              <span>Đăng ký</span>
            </button>
          </form>
        </div>
      </section>
    </>
  );
}

