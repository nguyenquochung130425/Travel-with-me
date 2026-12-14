import React, { useState } from 'react';
import { Plus, Trash2, X, AlertTriangle } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

function getInitialSchedule(tour) {
  if (tour?.schedules?.length) {
    return tour.schedules.map((schedule) => ({
      ...schedule,
      departureDate: schedule.departureDate.slice(0, 10),
      returnDate: schedule.returnDate.slice(0, 10)
    }));
  }
  const departure = new Date();
  departure.setDate(departure.getDate() + 7);
  const returning = new Date(departure);
  returning.setDate(returning.getDate() + 1);
  return [{
    departureDate: departure.toISOString().slice(0, 10),
    returnDate: returning.toISOString().slice(0, 10),
    adultPrice: 0,
    childPrice: 0,
    infantPrice: 0,
    maxCapacity: 20,
    minCapacity: 5
  }];
}

export function AdminTourForm({ tour, onSave, onClose }) {
  const { tx } = useLocale();
  const [form, setForm] = useState({
    title: tour?.title || '',
    categoryName: tour?.categoryName || '',
    destinationCity: tour?.destinationCity || '',
    departureCity: tour?.departureCity || '',
    durationDays: tour?.durationDays || 1,
    durationNights: tour?.durationNights || 0,
    transportType: tour?.transportType || 'BUS',
    tourType: tour?.tourType || 'RESORT',
    overviewDescription: tour?.overviewDescription || '',
    inclusions: tour?.inclusions || '',
    exclusions: tour?.exclusions || '',
    cancellationPolicy: tour?.cancellationPolicy || '',
    thumbnailUrl: tour?.thumbnailUrl || '',
    albumImagesText: tour?.albumImages?.join('\n') || '',
    isFeatured: Boolean(tour?.isFeatured),
    schedules: getInitialSchedule(tour),
    itineraries: (tour?.itineraries || []).map((itinerary) => ({
      ...itinerary,
      title: itinerary.title || itinerary.dayTitle || '',
      description: itinerary.description || '',
      activitiesText: Array.isArray(itinerary.activities)
        ? itinerary.activities.join(', ')
        : (itinerary.activitiesText || '')
    }))
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const setSchedule = (index, name, value) => {
    setForm((current) => ({
      ...current,
      schedules: current.schedules.map((schedule, scheduleIndex) =>
        scheduleIndex === index ? { ...schedule, [name]: value } : schedule
      )
    }));
  };
  const setItinerary = (index, name, value) => {
    setForm((current) => ({
      ...current,
      itineraries: current.itineraries.map((itinerary, itineraryIndex) =>
        itineraryIndex === index ? { ...itinerary, [name]: value } : itinerary
      )
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSave({
        ...form,
        durationDays: Number(form.durationDays),
        durationNights: Number(form.durationNights),
        albumImages: (form.albumImagesText || '').split(/\r?\n/).map((image) => image.trim()).filter(Boolean),
        schedules: form.schedules.map((schedule) => ({
          ...schedule,
          adultPrice: Number(schedule.adultPrice),
          childPrice: Number(schedule.childPrice),
          infantPrice: Number(schedule.infantPrice),
          maxCapacity: Number(schedule.maxCapacity),
          minCapacity: Number(schedule.minCapacity)
        })),
        itineraries: form.itineraries.map((itinerary) => ({
          ...itinerary,
          dayNumber: Number(itinerary.dayNumber),
          title: (itinerary.title || '').trim(),
          description: (itinerary.description || '').trim(),
          activities: typeof itinerary.activitiesText === 'string'
            ? itinerary.activitiesText.split(',').map((activity) => activity.trim()).filter(Boolean)
            : (Array.isArray(itinerary.activities) ? itinerary.activities : [])
        }))
      });
    } catch (saveError) {
      setError(saveError.message || tx('Không thể lưu tour. Vui lòng kiểm tra lại thông tin.', 'Unable to save tour. Please check the fields and try again.'));
    } finally {
      setSaving(false);
    }
  };

  const input = (name, label, type = 'text', options = {}) => (
    <label className="admin-tour-field">
      <span>{label}</span>
      <input
        type={type}
        value={form[name]}
        onChange={(event) => setField(name, event.target.value)}
        required={options.required !== false}
        min={options.min}
        step={options.step}
      />
    </label>
  );

  return (
    <div className="admin-tour-overlay" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <form className="admin-tour-modal" onSubmit={handleSubmit}>
        <div className="admin-tour-modal-header">
          <div>
            <h3>{tour ? tx('Chỉnh sửa tour', 'Edit Tour') : tx('Thêm tour mới', 'Add New Tour')}</h3>
            <p>{tx('Thông tin tour và lịch khởi hành được lưu vào SQL Server.', 'Tour details and departure schedules are persisted to SQL Server.')}</p>
          </div>
          <button type="button" className="admin-tour-icon-button" onClick={onClose} aria-label={tx('Đóng', 'Close')}>
            <X size={20} />
          </button>
        </div>

        <div className="admin-tour-form-grid">
          {input('title', tx('Tên tour', 'Tour Title'))}
          {input('categoryName', tx('Danh mục', 'Category'))}
          {input('destinationCity', tx('Điểm đến', 'Destination City'))}
          {input('departureCity', tx('Điểm khởi hành', 'Departure City'))}
          {input('durationDays', tx('Số ngày', 'Days'), 'number', { min: 1 })}
          {input('durationNights', tx('Số đêm', 'Nights'), 'number', { min: 0 })}
          <label className="admin-tour-field">
            <span>{tx('Phương tiện', 'Transport')}</span>
            <select value={form.transportType} onChange={(event) => setField('transportType', event.target.value)}>
              <option value="BUS">{tx('Xe du lịch', 'Coach / Bus')}</option>
              <option value="PLANE">{tx('Máy bay', 'Flight')}</option>
              <option value="TRAIN">{tx('Tàu hỏa', 'Train')}</option>
              <option value="MIXED">{tx('Kết hợp', 'Mixed')}</option>
            </select>
          </label>
          <label className="admin-tour-field">
            <span>{tx('Loại hình tour', 'Tour Type')}</span>
            <select value={form.tourType} onChange={(event) => setField('tourType', event.target.value)}>
              <option value="RESORT">{tx('Nghỉ dưỡng', 'Resort & Relaxation')}</option>
              <option value="TREKKING">Trekking</option>
              <option value="CULTURAL">{tx('Văn hóa', 'Cultural')}</option>
              <option value="FOOD">{tx('Ẩm thực', 'Culinary')}</option>
              <option value="FAMILY">{tx('Gia đình', 'Family')}</option>
            </select>
          </label>
          {input('thumbnailUrl', tx('URL ảnh đại diện', 'Thumbnail Image URL'), 'url')}
          <label className="admin-tour-featured">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(event) => setField('isFeatured', event.target.checked)}
            />
            <span>{tx('Đánh dấu tour nổi bật', 'Mark as featured tour')}</span>
          </label>
        </div>

        <label className="admin-tour-field">
          <span>{tx('Mô tả tour', 'Tour Description')}</span>
          <textarea
            rows="3"
            required
            value={form.overviewDescription}
            onChange={(event) => setField('overviewDescription', event.target.value)}
          />
        </label>
        <div className="admin-tour-form-grid">
          <label className="admin-tour-field">
            <span>{tx('Dịch vụ bao gồm', 'Inclusions')}</span>
            <textarea rows="2" value={form.inclusions} onChange={(event) => setField('inclusions', event.target.value)} />
          </label>
          <label className="admin-tour-field">
            <span>{tx('Dịch vụ không bao gồm', 'Exclusions')}</span>
            <textarea rows="2" value={form.exclusions} onChange={(event) => setField('exclusions', event.target.value)} />
          </label>
        </div>
        <label className="admin-tour-field">
          <span>{tx('Chính sách hủy', 'Cancellation Policy')}</span>
          <textarea rows="2" value={form.cancellationPolicy} onChange={(event) => setField('cancellationPolicy', event.target.value)} />
        </label>
        <label className="admin-tour-field">
          <span>{tx('Ảnh album (mỗi URL một dòng)', 'Gallery Images (one URL per line)')}</span>
          <textarea
            rows="3"
            value={form.albumImagesText}
            onChange={(event) => setField('albumImagesText', event.target.value)}
          />
        </label>

        <div className="admin-tour-schedule-heading">
          <h4>{tx('Lịch khởi hành và giá', 'Departure Schedules & Pricing')}</h4>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setForm((current) => ({
              ...current,
              schedules: [...current.schedules, { ...current.schedules[0], id: undefined }]
            }))}
          >
            <Plus size={15} /> {tx('Thêm lịch', 'Add Schedule')}
          </button>
        </div>
        {form.schedules.map((schedule, index) => (
          <div className="admin-tour-schedule" key={schedule.id || `new-${index}`}>
            <div className="admin-tour-form-grid">
              <label className="admin-tour-field">
                <span>{tx('Ngày khởi hành', 'Departure Date')}</span>
                <input type="date" required value={schedule.departureDate} onChange={(event) => setSchedule(index, 'departureDate', event.target.value)} />
              </label>
              <label className="admin-tour-field">
                <span>{tx('Ngày về', 'Return Date')}</span>
                <input type="date" required value={schedule.returnDate} onChange={(event) => setSchedule(index, 'returnDate', event.target.value)} />
              </label>
              <label className="admin-tour-field">
                <span>{tx('Giá người lớn', 'Adult Price')}</span>
                <input type="number" required min="0" step="1000" value={schedule.adultPrice} onChange={(event) => setSchedule(index, 'adultPrice', event.target.value)} />
              </label>
              <label className="admin-tour-field">
                <span>{tx('Giá trẻ em', 'Child Price')}</span>
                <input type="number" required min="0" step="1000" value={schedule.childPrice} onChange={(event) => setSchedule(index, 'childPrice', event.target.value)} />
              </label>
              <label className="admin-tour-field">
                <span>{tx('Giá trẻ sơ sinh', 'Infant Price')}</span>
                <input type="number" required min="0" step="1000" value={schedule.infantPrice} onChange={(event) => setSchedule(index, 'infantPrice', event.target.value)} />
              </label>
              <label className="admin-tour-field">
                <span>{tx('Sức chứa tối đa', 'Max Capacity')}</span>
                <input type="number" required min="1" value={schedule.maxCapacity} onChange={(event) => setSchedule(index, 'maxCapacity', event.target.value)} />
              </label>
              <label className="admin-tour-field">
                <span>{tx('Số khách tối thiểu', 'Min Guests')}</span>
                <input type="number" required min="0" value={schedule.minCapacity} onChange={(event) => setSchedule(index, 'minCapacity', event.target.value)} />
              </label>
            </div>
            {form.schedules.length > 1 && (
              <button
                type="button"
                className="admin-tour-remove-schedule"
                onClick={() => setForm((current) => ({
                  ...current,
                  schedules: current.schedules.filter((_, scheduleIndex) => scheduleIndex !== index)
                }))}
                aria-label={tx('Xóa lịch khởi hành', 'Remove schedule')}
              >
                <Trash2 size={16} /> {tx('Xóa lịch này', 'Remove Schedule')}
              </button>
            )}
          </div>
        ))}

        <div className="admin-tour-schedule-heading">
          <h4>{tx('Lịch trình chi tiết', 'Detailed Itinerary')}</h4>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setForm((current) => ({
              ...current,
              itineraries: [...current.itineraries, {
                dayNumber: current.itineraries.length + 1,
                title: '',
                description: '',
                activitiesText: '',
                meals: '',
                hotel: ''
              }]
            }))}
          >
            <Plus size={15} /> {tx('Thêm ngày', 'Add Day')}
          </button>
        </div>
        {form.itineraries.map((itinerary, index) => (
          <div className="admin-tour-schedule" key={`itinerary-${index}`}>
            <div className="admin-tour-form-grid">
              <label className="admin-tour-field">
                <span>{tx('Ngày số', 'Day #')}</span>
                <input type="number" min="1" required value={itinerary.dayNumber} onChange={(event) => setItinerary(index, 'dayNumber', event.target.value)} />
              </label>
              <label className="admin-tour-field">
                <span>{tx('Tiêu đề ngày', 'Day Title')}</span>
                <input required value={itinerary.title} onChange={(event) => setItinerary(index, 'title', event.target.value)} />
              </label>
            </div>
            <label className="admin-tour-field">
              <span>{tx('Mô tả lịch trình', 'Day Description')}</span>
              <textarea required rows="3" value={itinerary.description} onChange={(event) => setItinerary(index, 'description', event.target.value)} />
            </label>
            <div className="admin-tour-form-grid">
              <label className="admin-tour-field">
                <span>{tx('Hoạt động (phân cách bằng dấu phẩy)', 'Activities (comma-separated)')}</span>
                <input value={itinerary.activitiesText} onChange={(event) => setItinerary(index, 'activitiesText', event.target.value)} />
              </label>
              <label className="admin-tour-field">
                <span>{tx('Bữa ăn', 'Meals')}</span>
                <input value={itinerary.meals || ''} onChange={(event) => setItinerary(index, 'meals', event.target.value)} />
              </label>
              <label className="admin-tour-field">
                <span>{tx('Khách sạn / lưu trú', 'Hotel / Accommodation')}</span>
                <input value={itinerary.hotel || ''} onChange={(event) => setItinerary(index, 'hotel', event.target.value)} />
              </label>
            </div>
            <button
              type="button"
              className="admin-tour-remove-schedule"
              onClick={() => setForm((current) => ({
                ...current,
                itineraries: current.itineraries.filter((_, dayIndex) => dayIndex !== index)
              }))}
            >
              <Trash2 size={16} /> {tx('Xóa ngày này', 'Remove Day')}
            </button>
          </div>
        ))}

        {error && (
          <div className="admin-tour-error" role="alert">
            <AlertTriangle size={18} className="admin-tour-error-icon" />
            <span>{error}</span>
          </div>
        )}
        <div className="admin-tour-form-actions">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>{tx('Hủy', 'Cancel')}</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? tx('Đang lưu...', 'Saving...') : tx('Lưu tour', 'Save Tour')}
          </button>
        </div>
      </form>
    </div>
  );
}
