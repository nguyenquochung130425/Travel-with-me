import React, { useState, useRef, useEffect } from 'react';
import { X, Send, Bot, Sparkles, MapPin, Clock, ArrowRight } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

function getMinPrice(tour) {
  if (Array.isArray(tour?.schedules) && tour.schedules.length > 0) {
    const prices = tour.schedules.map((s) => Number(s.adultPrice || 0)).filter((p) => p > 0);
    if (prices.length > 0) return Math.min(...prices);
  }
  return Number(tour?.adultPrice || 0);
}

function getAvailableSeats(tour) {
  if (!Array.isArray(tour?.schedules) || tour.schedules.length === 0) return 0;
  return tour.schedules.reduce((max, s) => {
    const avail = Math.max(0, Number(s.maxCapacity || 0) - Number(s.bookedSlots || 0));
    return Math.max(max, avail);
  }, 0);
}

function normalizeText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .trim();
}

export function ChatbotWidget({ tours = [], bookings = [], onSelectTour }) {
  const { tx, formatPrice, formatDuration, translateCity } = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      isWelcome: true,
      text: ''
    }
  ]);
  const [inputVal, setInputVal] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const msgCounterRef = useRef(2);

  const nextMsgId = () => {
    msgCounterRef.current += 1;
    return msgCounterRef.current;
  };

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const quickQuestions = [
    tx('Gợi ý tour 2N1Đ cuối tuần', 'Weekend 2D1N tours'),
    tx('Tour dưới 3 triệu', `Tours under ${formatPrice(3000000)}`),
    tx('Tour 3N2Đ – 4N3Đ gia đình', 'Family 3D2N–4D3N tours'),
    tx('Tour cao cấp 5 sao', 'Luxury 5-star tours'),
    tx('Chính sách hoàn tiền & mã giảm giá', 'Refund policy & promo codes')
  ];

  const matchToursFromQuery = (rawText) => {
    const norm = normalizeText(rawText);
    let pool = [...tours];
    const reasons = [];

    // 1. Lọc theo quỹ thời gian
    if (norm.includes('2n1d') || norm.includes('2d1n') || norm.includes('2 ngay') || norm.includes('2 day') || norm.includes('cuoi tuan') || norm.includes('weekend') || norm.includes('ngan ngay')) {
      pool = pool.filter((t) => Number(t.durationDays) <= 2);
      reasons.push(tx('thời lượng 2 Ngày 1 Đêm', '2D1N duration'));
    } else if (norm.includes('3n2d') || norm.includes('4n3d') || norm.includes('3d2n') || norm.includes('4d3n') || norm.includes('3 ngay') || norm.includes('4 ngay') || norm.includes('family')) {
      pool = pool.filter((t) => Number(t.durationDays) >= 3 && Number(t.durationDays) <= 4);
      reasons.push(tx('thời lượng 3N2Đ – 4N3Đ', '3D2N–4D3N duration'));
    } else if (norm.includes('5 ngay') || norm.includes('6 ngay') || norm.includes('5 day') || norm.includes('lien tuyen') || norm.includes('dai ngay') || norm.includes('xuyen viet')) {
      pool = pool.filter((t) => Number(t.durationDays) >= 5);
      reasons.push(tx('hành trình 5–6+ ngày', '5–6+ day expedition'));
    }

    // 2. Lọc theo ngân sách
    if (norm.includes('duoi 3') || norm.includes('under 3') || norm.includes('under $') || norm.includes('tiet kiem') || norm.includes('gia re') || norm.includes('budget')) {
      pool = pool.filter((t) => getMinPrice(t) < 3000000);
      reasons.push(tx('ngân sách dưới 3 triệu', `budget under ${formatPrice(3000000)}`));
    } else if (norm.includes('3-6') || norm.includes('3 - 6') || norm.includes('tam trung') || norm.includes('duoi 6')) {
      pool = pool.filter((t) => {
        const p = getMinPrice(t);
        return p >= 3000000 && p <= 6000000;
      });
      reasons.push(tx('ngân sách 3 – 6 triệu', `budget ${formatPrice(3000000)}–${formatPrice(6000000)}`));
    } else if (norm.includes('cao cap') || norm.includes('5 sao') || norm.includes('5-star') || norm.includes('sang trong') || norm.includes('tren 6') || norm.includes('luxury')) {
      pool = pool.filter((t) => getMinPrice(t) > 6000000 || normalizeText(t.title).includes('5 sao'));
      reasons.push(tx('nghỉ dưỡng cao cấp / 5 sao', 'luxury 5-star stays'));
    }

    // 3. Lọc theo địa danh / chủ đề
    const destKeywords = [
      'ha long', 'lan ha', 'ninh binh', 'moc chau', 'ta xua', 'pu luong', 'mai chau',
      'tam dao', 'yen tu', 'cu lao cham', 'ta dung', 'can tho', 'chau doc', 'tay ninh',
      'ho tram', 'da nang', 'hoi an', 'phu quoc', 'sa pa', 'sapa', 'fansipan', 'ha giang',
      'ban gioc', 'mu cang chai', 'co to', 'hue', 'quang binh', 'phong nha', 'quy nhon',
      'phu yen', 'nha trang', 'da lat', 'mang den', 'con dao', 'nam du', 'mien tay',
      'bien', 'du thuyen', 'trekking', 'gia dinh', 'resort', 'van hoa'
    ];
    const matchedKws = destKeywords.filter((kw) => norm.includes(kw));
    if (matchedKws.length > 0) {
      const kwFiltered = pool.filter((t) => {
        const hay = normalizeText(
          `${t.title} ${t.destinationCity} ${t.departureCity} ${t.categoryName} ${t.tourType}`
        );
        return matchedKws.some((kw) => {
          if (kw === 'bien') return hay.includes('bien') || hay.includes('dao') || hay.includes('phu quoc') || hay.includes('nha trang') || hay.includes('con dao');
          if (kw === 'gia dinh') return t.tourType === 'FAMILY' || t.tourType === 'RESORT' || hay.includes('gia dinh');
          if (kw === 'trekking') return t.tourType === 'TREKKING' || hay.includes('trekking') || hay.includes('fansipan');
          return hay.includes(kw);
        });
      });
      if (kwFiltered.length > 0) {
        pool = kwFiltered;
        reasons.push(`chủ đề "${matchedKws.join(', ')}"`);
      }
    }

    if (reasons.length === 0) {
      const words = norm.split(/\s+/).filter((w) => w.length >= 3 && !['tour', 'cho', 'toi', 'muon', 'di', 'gia', 'bao', 'nhieu', 'goi'].includes(w));
      if (words.length > 0) {
        const directMatches = pool.filter((t) => {
          const hay = normalizeText(`${t.title} ${t.destinationCity} ${t.categoryName}`);
          return words.some((w) => hay.includes(w));
        });
        if (directMatches.length > 0) {
          pool = directMatches;
          reasons.push('từ khóa bạn tìm kiếm');
        } else {
          return { matchedTours: [], reasons: [] };
        }
      } else if (norm.includes('tour') || norm.includes('goi y') || norm.includes('lich trinh')) {
        reasons.push('các hành trình nổi bật nhất');
      } else {
        return { matchedTours: [], reasons: [] };
      }
    }

    // Ưu tiên tour còn chỗ trống, sau đó mới tới rating & số đánh giá
    pool.sort((a, b) => {
      const availA = getAvailableSeats(a) > 0 ? 1 : 0;
      const availB = getAvailableSeats(b) > 0 ? 1 : 0;
      if (availB !== availA) return availB - availA;
      return (b.ratingAverage || 5) - (a.ratingAverage || 5) || (b.reviewCount || 0) - (a.reviewCount || 0);
    });
    return { matchedTours: pool.slice(0, 3), reasons };
  };

  const handleSend = async (userText) => {
    const textToSend = userText || inputVal;
    if (!textToSend.trim()) return;

    const userMsg = {
      id: nextMsgId(),
      sender: 'user',
      text: textToSend
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!userText) setInputVal('');
    setIsTyping(true);

    const trimmed = textToSend.trim();
    const norm = normalizeText(trimmed);

    // 1. Tra cứu mã đơn TWM-YYYYMMDD-XXXX
    const bookingCodeMatch = trimmed.match(/TWM-\d{8}-\d{3,6}/i);
    if (bookingCodeMatch) {
      const code = bookingCodeMatch[0].toUpperCase();
      try {
        const token = localStorage.getItem('twm_token') || '';
        const res = await fetch(`/api/payments/qr/${encodeURIComponent(code)}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        const json = await res.json();
        if (res.ok && json.success && json.data) {
          const d = json.data;
          const isPaid = Boolean(d.isPaid);
          const bankDisplay = d.vietqrPayment?.bankName || 'Vietcombank';
          const accountNoDisplay = d.vietqrPayment?.accountNo || '1027250930';
          const reply = isPaid
            ? tx(
                `✅ Đơn hàng **${code}** (${d.booking?.tourTitle || 'Tour Travel With Me'}) đã thanh toán ĐỦ ${formatPrice(d.booking?.finalAmount || 0)}!\n• Trạng thái: ${d.bookingStatus}\n• Mã vé điện tử QR: ${d.qrCodeToken}`,
                `✅ Booking **${code}** (${d.booking?.tourTitle || 'Travel With Me Tour'}) is PAID in full (${formatPrice(d.booking?.finalAmount || 0)})!\n• Status: ${d.bookingStatus}\n• QR E-Ticket Token: ${d.qrCodeToken}`
              )
            : tx(
                `⏳ Đơn hàng **${code}** (${d.booking?.tourTitle || 'Tour Travel With Me'})\n• Trạng thái đơn: ${d.bookingStatus} | Thanh toán: ${d.paymentStatus}\n• Số tiền cần chuyển: ${formatPrice(d.vietqrPayment?.expectedAmount || 0)}\n• Ngân hàng: ${bankDisplay} - STK: ${accountNoDisplay}\n• Nội dung CK bắt buộc: TWMPAY ${code}`,
                `⏳ Booking **${code}** (${d.booking?.tourTitle || 'Travel With Me Tour'})\n• Status: ${d.bookingStatus} | Payment: ${d.paymentStatus}\n• Amount Due: ${formatPrice(d.vietqrPayment?.expectedAmount || 0)}\n• Bank: ${bankDisplay} - Acc: ${accountNoDisplay}\n• Required Transfer Memo: TWMPAY ${code}`
              );
          setMessages((prev) => [...prev, { id: nextMsgId(), sender: 'bot', text: reply }]);
        } else {
          setMessages((prev) => [
            ...prev,
            {
              id: nextMsgId(),
              sender: 'bot',
              text:
                json.message ||
                tx(
                  `Không tìm thấy thông tin cho mã đơn ${code} hoặc bạn cần đăng nhập đúng tài khoản chủ đơn.`,
                  `Booking ${code} not found, or please sign in as the booking owner.`
                )
            }
          ]);
        }
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: nextMsgId(),
            sender: 'bot',
            text: tx(
              `Không thể tra cứu mã đơn ${code} lúc này. Vui lòng thử lại sau!`,
              `Unable to look up booking ${code} right now. Please try again later!`
            )
          }
        ]);
      } finally {
        setIsTyping(false);
      }
      return;
    }

    // 2. Tra cứu nhanh đơn cá nhân hoặc tư vấn
    setTimeout(() => {
      let botReply = '';
      let recommendedTours = [];

      if (((norm.includes('don') || norm.includes('ve') || norm.includes('chuyen di')) && norm.includes('cua toi')) || norm.includes('my trip') || norm.includes('my booking')) {
        if (bookings.length === 0) {
          botReply = tx(
            'Bạn hiện chưa có đơn đặt tour nào trong tài khoản đang đăng nhập (hoặc bạn cần đăng nhập trước để xem danh sách chuyến đi).',
            'You currently have no tour bookings on this account (or please sign in first to check your trips).'
          );
        } else {
          const lines = bookings.slice(0, 3).map(
            (b) => `• ${b.bookingCode}: ${b.tourTitle} (${b.status} • ${b.paymentStatus})`
          );
          botReply = tx(
            `Bạn đang có ${bookings.length} đơn đặt tour:\n${lines.join('\n')}\nHãy nhập mã đơn TWM-... nếu muốn xem chi tiết VietQR hoặc mở "Chuyến Đi Của Tôi" trên thanh menu nhé!`,
            `You have ${bookings.length} tour booking(s):\n${lines.join('\n')}\nType any TWM-... code to inspect VietQR details or open "My Trips" from the top menu!`
          );
        }
      } else if (norm.includes('huy') || norm.includes('hoan tien') || norm.includes('chinh sach') || norm.includes('refund') || norm.includes('cancel') || norm.includes('policy')) {
        botReply = tx(
          'Chính sách hoàn tiền minh bạch của Travel With Me:\n• Hủy trước 15 ngày: Hoàn 100% tiền vé.\n• Hủy 7 – 14 ngày: Hoàn 70% tiền vé.\n• Hủy 3 – 6 ngày: Hoàn 50% tiền vé.\n• Dưới 3 ngày: Không hoàn phí theo quy định dịch vụ.',
          'Transparent Travel With Me Refund Policy:\n• >= 15 days prior: 100% refund.\n• 7 – 14 days prior: 70% refund.\n• 3 – 6 days prior: 50% refund.\n• Under 3 days: Non-refundable.'
        );
      } else if (
        (norm.includes('ma') && (norm.includes('giam') || norm.includes('coupon') || norm.includes('uu dai') || norm.includes('voucher'))) ||
        norm.includes('promo') ||
        norm.includes('discount') ||
        norm.includes('coupon')
      ) {
        botReply = tx(
          'Bạn hãy nhập mã ưu đãi sau ở bước đặt tour nhé:\n1. WELCOME2026: Giảm 10% cho đơn đặt tour trực tuyến.\n2. TRAVEL2026: Giảm 10% (Tối đa 1.000.000 đ).\n3. SUMMER500K: Giảm ngay 500.000 đ cho đơn từ 5 triệu!',
          'Apply these promo codes at checkout:\n1. WELCOME2026: 10% off online bookings.\n2. TRAVEL2026: 10% off (max 1,000,000 VND).\n3. SUMMER500K: 500,000 VND off orders from 5M VND!'
        );
      } else if (norm.includes('vietqr') || norm.includes('chuyen khoan') || norm.includes('thanh toan') || norm.includes('payment')) {
        botReply = tx(
          'Hướng dẫn thanh toán VietQR chuẩn xác:\n• Quét mã QR hiển thị trên cổng thanh toán với đúng số tiền & nội dung `TWMPAY <Mã_đơn>`.\n• Hệ thống đối soát Webhook tự động mở khóa Vé Điện Tử QR ngay lập tức.\n• Bạn có thể nhập mã đơn `TWM-...` vào khung chat này để tôi kiểm tra trạng thái thanh toán cho bạn!',
          'VietQR Payment Instructions:\n• Scan the payment QR code with exact amount and memo `TWMPAY <BookingCode>`.\n• Our webhook verifier unlocks your QR E-Ticket automatically.\n• Send any `TWM-...` booking code here to check live payment status!'
        );
      } else {
        const { matchedTours, reasons } = matchToursFromQuery(trimmed);
        if (matchedTours.length > 0) {
          recommendedTours = matchedTours;
          botReply = tx(
            `Dựa trên ${reasons.join(', ')}, tôi đề xuất cho bạn ${matchedTours.length} hành trình phù hợp nhất từ bộ ${tours.length || 40} tour của hệ thống (ưu tiên lịch còn chỗ):`,
            `Based on ${reasons.join(', ')}, here are ${matchedTours.length} curated tour recommendations out of ${tours.length || 40} available packages:`
          );
        } else {
          botReply = tx(
            `Travel With Me hiện có ${tours.length || 40} tour khắp Bắc – Trung – Nam! Bạn hãy thử hỏi:\n• "Tour 2N1Đ cuối tuần" / "Tour 3N2Đ – 4N3Đ" / "Tour 5 ngày"\n• "Tour dưới 3 triệu" / "Tour cao cấp 5 sao"\n• Hoặc nhập tên điểm đến (Hạ Long, Sa Pa, Phú Quốc, Đà Nẵng, Hà Giang, Côn Đảo...) hoặc mã đơn TWM-...`,
            `Travel With Me offers ${tours.length || 40} tours across Vietnam! Try asking:\n• "Weekend 2D1N tours" / "3D2N–4D3N family tours" / "5-day tours"\n• "Tours under 3M" / "Luxury 5-star tours"\n• Or type a destination (Ha Long, Sapa, Phu Quoc, Da Nang) or booking code TWM-...`
          );
        }
      }

      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId(),
          sender: 'bot',
          text: botReply,
          tours: recommendedTours
        }
      ]);
      setIsTyping(false);
    }, 300);
  };

  const welcomeText = tx(
    `Xin chào quý khách! Tôi là Trợ lý Du Lịch AI (Dữ liệu ${tours.length || 40} tour toàn quốc).\nBạn có thể hỏi tôi theo quỹ thời gian (2N1Đ, 3N2Đ–4N3Đ, 5+ ngày), ngân sách (dưới 3 triệu, 3–6 triệu, 5 sao), điểm đến hoặc nhập mã đơn TWM-... để kiểm tra thanh toán VietQR!`,
    `Hello! I am your AI Travel Advisor (${tours.length || 40} nationwide tours).\nAsk me by duration (2D1N, 3D2N–4D3N, 5+ days), budget, destinations (Ha Long, Sapa, Phu Quoc, Da Nang), refund policy, or enter a TWM-... code to check VietQR payment status!`
  );

  return (
    <div className="chatbot-widget-container">
      {!isOpen && (
        <button
          type="button"
          className="chatbot-fab-btn animate-glow"
          onClick={() => setIsOpen(true)}
          title={tx('Trò chuyện với AI tư vấn 40+ tour & tra cứu VietQR', 'Chat with AI Advisor (40+ tours & VietQR lookup)')}
          aria-label={tx('Mở trợ lý AI tư vấn tour', 'Open AI tour advisor')}
        >
          <Bot size={26} />
          <span className="fab-online-dot"></span>
        </button>
      )}

      {isOpen && (
        <div className="chatbot-window glass-panel animate-fade-in">
          <div className="chatbot-header">
            <div className="bot-info-row">
              <div className="bot-avatar">
                <Bot size={20} />
              </div>
              <div>
                <h4 className="bot-name">{tx(`Trợ Lý Du Lịch AI • ${tours.length || 40} Tour`, `AI Travel Advisor • ${tours.length || 40} Tours`)}</h4>
                <span className="bot-status">🟢 {tx('Tư vấn lịch trình & Tra cứu VietQR 24/7', '24/7 Itinerary & VietQR Lookup')}</span>
              </div>
            </div>

            <button type="button" className="btn-close-chat" onClick={() => setIsOpen(false)} aria-label={tx('Đóng chat', 'Close chat')}>
              <X size={18} />
            </button>
          </div>

          <div className="chatbot-messages-box">
            {messages.map((m) => {
              const displayText = m.isWelcome ? welcomeText : m.text;
              return (
                <div key={m.id} className={`chat-message-row ${m.sender === 'user' ? 'user-row' : 'bot-row'}`}>
                  {m.sender === 'bot' && (
                    <div className="chat-avatar-small">
                      <Bot size={14} />
                    </div>
                  )}
                  <div style={{ maxWidth: '84%', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div className={`chat-bubble ${m.sender === 'user' ? 'user-bubble' : 'bot-bubble'}`}>
                      {displayText.split('\n').map((line, i) => (
                        <p key={i}>{line}</p>
                      ))}
                    </div>

                    {Array.isArray(m.tours) && m.tours.length > 0 && (
                      <div className="chatbot-tour-recs">
                        {m.tours.map((t) => {
                          const price = getMinPrice(t);
                          const seatsLeft = getAvailableSeats(t);
                          return (
                            <div key={t.id} className="chatbot-tour-card">
                              <div className="chatbot-tour-card-title">{t.title}</div>
                              <div className="chatbot-tour-card-meta">
                                <span><MapPin size={11} /> {translateCity(t.destinationCity)}</span>
                                <span><Clock size={11} /> {formatDuration(t.durationDays, t.durationNights)}</span>
                                <span>{seatsLeft > 0 ? tx(`Còn ${seatsLeft} chỗ`, `${seatsLeft} slots left`) : tx('Liên hệ', 'Contact us')}</span>
                                <strong>{formatPrice(price)}</strong>
                              </div>
                              {onSelectTour && (
                                <button
                                  type="button"
                                  className="chatbot-tour-open-btn"
                                  onClick={() => {
                                    setIsOpen(false);
                                    onSelectTour(t);
                                  }}
                                >
                                  <Sparkles size={12} />
                                  <span>{tx('Xem chi tiết & Đặt ngay', 'View Details & Book')}</span>
                                  <ArrowRight size={12} />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {isTyping && (
              <div className="chat-message-row bot-row">
                <div className="chat-avatar-small"><Bot size={14} /></div>
                <div className="chat-bubble bot-bubble"><p>{tx(`Đang phân tích ${tours.length || 40} tour & dữ liệu SQL...`, `Analyzing ${tours.length || 40} tours & live SQL inventory...`)}</p></div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="quick-suggestions-row">
            {quickQuestions.map((q, idx) => (
              <button
                type="button"
                key={idx}
                className="suggestion-chip"
                onClick={() => handleSend(q)}
              >
                {q}
              </button>
            ))}
          </div>

          <form
            className="chatbot-input-bar"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
          >
            <input
              type="text"
              placeholder={tx('Hỏi điểm đến, số ngày, ngân sách hoặc nhập mã TWM-...', 'Ask about destinations, days, budget, or enter TWM-...')}
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
            />
            <button type="submit" className="btn-send-chat" disabled={!inputVal.trim() || isTyping} aria-label={tx('Gửi tin nhắn', 'Send message')}>
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
