import React, { useState, useEffect } from 'react';
import { X, Star, CheckCircle2, ShieldCheck, Image, Trash2, AlertCircle } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

const SAMPLE_PHOTO_PRESETS = [
  'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=600&q=80'
];

export function ReviewModal({ booking, onClose, onSubmitReview }) {
  const { tx } = useLocale();
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [photos, setPhotos] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleAddSamplePhoto = (url) => {
    if (!photos.includes(url)) {
      setPhotos([...photos, url]);
    }
  };

  const handleRemovePhoto = (idx) => {
    setPhotos(photos.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!comment.trim()) {
      setSubmitError(tx('Vui lòng chia sẻ cảm nghĩ của bạn về chuyến đi', 'Please share your experience about the trip'));
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmitReview({
        bookingId: booking.id || booking.bookingCode,
        tourId: booking.tourId || booking.tour_id,
        rating,
        comment: comment.trim(),
        authorName: booking.contactName || booking.contact_name || tx('Khách Du Lịch', 'Traveler'),
        photos
      });
      onClose();
    } catch (err) {
      setSubmitError(err.message || tx('Không thể gửi đánh giá', 'Unable to submit review'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog review-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="review-modal-header">
          <div>
            <h3>{tx('Đánh Giá Chuyến Đi', 'Rate & Review Your Trip')}</h3>
            <span className="review-sub-badge">
              <ShieldCheck size={14} className="text-cyan" />
              {tx('Chính sách minh bạch & xác thực 100%', '100% Verified Traveler Review Policy')}
            </span>
          </div>
          <button className="btn-close-modal" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Policy Notice */}
        <div className="review-policy-notice">
          <CheckCircle2 size={16} className="text-emerald" />
          <span>
            {tx('Đánh giá này được bảo đảm bởi đơn hàng hoàn thành:', 'Verified by completed booking:')} <strong>#{booking.bookingCode || booking.id}</strong>.
            {tx('Nhận xét của bạn giúp cộng đồng du khách có góc nhìn thực tế và khách quan nhất.', 'Your authentic feedback helps fellow travelers plan better journeys.')}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="review-form-body">
          <div className="review-tour-preview">
            <img src={booking.tourImage || booking.tour_image} alt="tour" className="review-thumb" />
            <div>
              <h4 className="review-tour-name">{booking.tourTitle || booking.tour_title}</h4>
              <p className="review-tour-date">{tx('Đã hoàn thành ngày', 'Completed on')} {booking.returnDate || booking.return_date}</p>
            </div>
          </div>

          {/* Star selector */}
          <div className="star-picker-box">
            <label className="picker-label">{tx('Mức độ hài lòng của bạn:', 'Your overall satisfaction:')}</label>
            <div className="stars-row">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  className="star-btn"
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                >
                  <Star
                    size={32}
                    className={(hoverRating || rating) >= star ? 'star-filled' : 'star-empty'}
                  />
                </button>
              ))}
            </div>
            <span className="star-label-text">
              {rating === 5 && tx('Tuyệt vời, vượt xa mong đợi! (5/5)', 'Outstanding, exceeded expectations! (5/5)')}
              {rating === 4 && tx('Rất tốt, dịch vụ chu đáo (4/5)', 'Very good, attentive service (4/5)')}
              {rating === 3 && tx('Hài lòng cơ bản (3/5)', 'Satisfactory experience (3/5)')}
              {rating === 2 && tx('Cần cải thiện (2/5)', 'Needs improvement (2/5)')}
              {rating === 1 && tx('Chưa hài lòng (1/5)', 'Unsatisfied (1/5)')}
            </span>
          </div>

          {/* Comment text */}
          <div className="form-field">
            <label>{tx('Chia sẻ cảm nhận chi tiết (khách sạn, hướng dẫn viên, đồ ăn...):', 'Share detailed feedback (hotel, guide, food...):')}</label>
            <textarea
              className="form-control"
              rows={4}
              placeholder={tx('Chuyến đi rất vui, hướng dẫn viên nhiệt tình, cảnh sắc Hạ Long tuyệt đẹp...', 'Memorable trip, attentive guide, breathtaking views...')}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              required
            ></textarea>
          </div>

          {/* Photos Upload & Selected Previews */}
          <div className="review-photos-section">
            <label className="picker-label">{tx('Hình ảnh chụp thực tế trong chuyến đi:', 'Real photos taken during your trip:')}</label>
            <div className="photo-presets-chips">
              <span className="preset-hint">{tx('Thêm ảnh mẫu thực tế:', 'Add sample photos:')}</span>
              {SAMPLE_PHOTO_PRESETS.map((pUrl, i) => (
                <button
                  type="button"
                  key={i}
                  className="btn-add-sample-photo"
                  onClick={() => handleAddSamplePhoto(pUrl)}
                >
                  <Image size={13} />
                  <span>{tx('Ảnh thực tế', 'Photo')} {i + 1}</span>
                </button>
              ))}
            </div>

            {photos.length > 0 && (
              <div className="selected-photos-preview">
                {photos.map((p, idx) => (
                  <div key={idx} className="preview-photo-wrap">
                    <img src={p} alt="review" />
                    <button
                      type="button"
                      className="btn-remove-photo"
                      onClick={() => handleRemovePhoto(idx)}
                      title={tx('Gỡ ảnh này', 'Remove photo')}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

            {submitError && (
              <div className="coupon-error-msg" style={{ marginBottom: '12px', padding: '10px 12px', background: '#fff1f2', borderRadius: '10px', border: '1px solid #fecdd3' }}>
                <AlertCircle size={15} />
                <span>{submitError}</span>
              </div>
            )}

          <div className="review-footer-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              {tx('Hủy bỏ', 'Cancel')}
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? tx('Đang gửi...', 'Submitting...') : tx('Gửi Đánh Giá Xác Thực', 'Submit Verified Review')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
