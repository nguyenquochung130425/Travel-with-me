import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiRequest } from '../config/api';
import { useMobileLocale } from '../context/MobileLocaleContext';
import { HORIZON } from '../theme/horizonTheme';

export function CustomTourMobileModal({ visible, presetNote = '', currentUser, onClose }) {
  const { tx } = useMobileLocale();
  const [contactName, setContactName] = useState(currentUser?.fullName || '');
  const [contactPhone, setContactPhone] = useState(currentUser?.phone || '');
  const [destination, setDestination] = useState('');
  const [guestCount, setGuestCount] = useState('15-30 khách');
  const [departureDate, setDepartureDate] = useState('');
  const [estimatedBudget, setEstimatedBudget] = useState('');
  const [specialRequirements, setSpecialRequirements] = useState(presetNote || '');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setContactName(currentUser?.fullName || '');
      setContactPhone(currentUser?.phone || '');
      if (presetNote) setSpecialRequirements(presetNote);
    }
  }, [visible, currentUser, presetNote]);

  const handleSubmit = async () => {
    if (!contactName.trim() || !contactPhone.trim()) {
      Alert.alert(
        tx('Thiếu thông tin', 'Missing Details'),
        tx('Vui lòng nhập Họ tên / Đơn vị và Số điện thoại liên hệ.', 'Please enter contact name and phone number.')
      );
      return;
    }

    setSubmitting(true);
    const res = await apiRequest('/api/custom-tours', {
      method: 'POST',
      body: JSON.stringify({
        contactName: contactName.trim(),
        contactPhone: contactPhone.trim(),
        destination: destination.trim(),
        guestCount,
        departureDate,
        estimatedBudget,
        specialRequirements: specialRequirements.trim(),
        userId: currentUser?.userId || currentUser?.id || null
      })
    });
    setSubmitting(false);

    if (res.ok && res.data?.success) {
      Alert.alert(
        tx('Đã gửi yêu cầu Tour riêng ✅', 'Custom Tour Submitted ✅'),
        tx(
          `Mã hồ sơ: #${res.data?.data?.requestCode || 'REQ'}. Chuyên viên sẽ liên hệ tư vấn trong 30 phút.`,
          `Reference: #${res.data?.data?.requestCode || 'REQ'}. Our specialist will call within 30 minutes.`
        )
      );
      onClose?.();
    } else {
      Alert.alert(
        tx('Chưa thể gửi yêu cầu', 'Unable to Submit'),
        res.data?.message || tx('Vui lòng kiểm tra kết nối máy chủ.', 'Please check your server connection.')
      );
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.titleGroup}>
              <View style={[styles.iconBadge, { backgroundColor: HORIZON.tealSoft }]}>
                <Ionicons name="sparkles" size={18} color={HORIZON.teal} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.headerTitle}>
                  {tx('Thiết Kế Tour Riêng & MICE', 'Custom Group & MICE Tour')}
                </Text>
                <Text style={styles.headerSub}>
                  {tx('Đồng bộ trực tiếp bộ phận điều hành SQL Server', 'Synced with Operations Desk (SQL Server)')}
                </Text>
              </View>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={20} color={HORIZON.slateInk} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollBody} showsVerticalScrollIndicator={false}>
            <Text style={styles.label}>{tx('Họ tên / Tên Công ty *', 'Full Name / Company *')}</Text>
            <TextInput
              style={styles.input}
              value={contactName}
              onChangeText={setContactName}
              placeholder={tx('VD: Nguyễn Minh Anh', 'e.g. Alex Nguyen')}
            />

            <Text style={styles.label}>{tx('Số điện thoại / Zalo *', 'Phone / Zalo *')}</Text>
            <TextInput
              style={styles.input}
              value={contactPhone}
              onChangeText={setContactPhone}
              keyboardType="phone-pad"
              placeholder="0912 345 678"
            />

            <Text style={styles.label}>{tx('Điểm đến mong muốn', 'Preferred Destination')}</Text>
            <TextInput
              style={styles.input}
              value={destination}
              onChangeText={setDestination}
              placeholder={tx('VD: Phú Quốc, Vịnh Hạ Long, Đà Nẵng...', 'e.g. Phu Quoc, Ha Long, Da Nang...')}
            />

            <Text style={styles.label}>{tx('Quy mô đoàn & Ngân sách dự kiến', 'Group Size & Budget')}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={guestCount}
                onChangeText={setGuestCount}
                placeholder="15-30 khách"
              />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={estimatedBudget}
                onChangeText={setEstimatedBudget}
                placeholder={tx('VD: 5 - 10 triệu/người', 'Budget per guest')}
              />
            </View>

            <Text style={styles.label}>{tx('Ngày khởi hành dự kiến', 'Expected Departure Date')}</Text>
            <TextInput
              style={styles.input}
              value={departureDate}
              onChangeText={setDepartureDate}
              placeholder="YYYY-MM-DD"
            />

            <Text style={styles.label}>{tx('Yêu cầu đặc biệt', 'Special Requirements')}</Text>
            <TextInput
              style={[styles.input, { height: 76, textAlignVertical: 'top', paddingTop: 10 }]}
              value={specialRequirements}
              onChangeText={setSpecialRequirements}
              multiline
              placeholder={tx('Teambuilding, Gala Dinner, xe đưa đón riêng, lưu trú 5 sao...', 'Team-building, Gala Dinner, private transfers...')}
            />

            <TouchableOpacity
              style={[styles.primaryBtn, submitting && { opacity: 0.65 }]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              <Ionicons name="paper-plane" size={16} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>
                {submitting
                  ? tx('Đang gửi...', 'Sending...')
                  : tx('Gửi Yêu Cầu Thiết Kế Tour', 'Submit Custom Tour Request')}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function BookingLookupMobileModal({
  visible,
  currentUser,
  onClose,
  onOpenMyTrips,
  onGoLogin
}) {
  const { tx, formatPrice } = useMobileLocale();
  const [codeInput, setCodeInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState(null);

  const handleLookup = async () => {
    const code = codeInput.trim().toUpperCase();
    if (!code) return;
    if (!currentUser) {
      setErrorMsg(tx('Vui lòng đăng nhập tài khoản chủ đơn để tra cứu vé bảo mật.', 'Please sign in as the booking owner to look up ticket details.'));
      return;
    }

    setErrorMsg('');
    setResult(null);
    setLoading(true);
    const res = await apiRequest(`/api/payments/qr/${encodeURIComponent(code)}`);
    setLoading(false);

    if (res.ok && res.data?.success && res.data?.data) {
      setResult(res.data.data);
    } else {
      setErrorMsg(res.data?.message || tx(`Không tìm thấy đơn ${code}`, `Booking ${code} not found`));
    }
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.titleGroup}>
              <View style={[styles.iconBadge, { backgroundColor: '#EFF4F8' }]}>
                <Ionicons name="ticket" size={18} color={HORIZON.ocean} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.headerTitle}>
                  {tx('Tra Cứu Booking & Vé QR', 'Lookup Booking & QR Ticket')}
                </Text>
                <Text style={styles.headerSub}>
                  {tx('Đối chiếu trạng thái thanh toán VietQR thời gian thực', 'Live VietQR payment status verification')}
                </Text>
              </View>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Ionicons name="close" size={20} color={HORIZON.slateInk} />
            </TouchableOpacity>
          </View>

          <View style={{ padding: 18 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                style={[styles.input, { flex: 1, marginBottom: 0 }]}
                value={codeInput}
                onChangeText={setCodeInput}
                autoCapitalize="characters"
                placeholder={tx('Nhập mã đơn (VD: TWM-...)', 'Booking code (e.g. TWM-...)')}
              />
              <TouchableOpacity
                style={styles.lookupBtn}
                onPress={handleLookup}
                disabled={loading || !codeInput.trim()}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>
                  {loading ? '...' : tx('Tìm', 'Search')}
                </Text>
              </TouchableOpacity>
            </View>

            {errorMsg ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMsg}</Text>
                {!currentUser && (
                  <TouchableOpacity
                    onPress={() => {
                      onClose?.();
                      onGoLogin?.();
                    }}
                  >
                    <Text style={{ color: HORIZON.ocean, fontWeight: '800', marginTop: 6 }}>
                      {tx('Đăng nhập ngay →', 'Sign in now →')}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : null}

            {result?.booking ? (
              <View style={styles.resultCard}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <Text style={{ fontWeight: '900', color: HORIZON.ocean, fontSize: 14 }}>
                    {result.booking.bookingCode}
                  </Text>
                  <View
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 999,
                      backgroundColor: result.isPaid ? HORIZON.emeraldSoft : '#FEF3C7'
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '800',
                        color: result.isPaid ? HORIZON.emerald : '#B45309'
                      }}
                    >
                      {result.bookingStatus}
                    </Text>
                  </View>
                </View>
                <Text style={{ fontSize: 13.5, fontWeight: '700', color: HORIZON.slateInk, marginBottom: 4 }}>
                  {result.booking.tourTitle}
                </Text>
                <Text style={{ fontSize: 13, color: HORIZON.slateMuted, marginBottom: 12 }}>
                  {tx('Số tiền:', 'Amount:')} <Text style={{ fontWeight: '900', color: HORIZON.ocean }}>{formatPrice(result.booking.finalAmount)}</Text>
                </Text>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => {
                    onClose?.();
                    onOpenMyTrips?.();
                  }}
                >
                  <Text style={styles.primaryBtnText}>
                    {result.isPaid ? tx('Mở Vé Điện Tử QR', 'Open QR E-Ticket') : tx('Thanh toán tại Chuyến đi', 'Open My Trips Payment')}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {currentUser && (
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => {
                  onClose?.();
                  onOpenMyTrips?.();
                }}
              >
                <Text style={styles.secondaryBtnText}>
                  {tx('Xem toàn bộ Chuyến Đi Của Tôi', 'View All My Trips')}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 19, 59, 0.65)',
    justifyContent: 'flex-end'
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '88%',
    overflow: 'hidden'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: HORIZON.mist
  },
  titleGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: HORIZON.slateInk
  },
  headerSub: {
    fontSize: 11.5,
    color: HORIZON.slateMuted,
    marginTop: 1
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: HORIZON.mist,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8
  },
  scrollBody: {
    padding: 18
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: HORIZON.slateInk,
    marginBottom: 5,
    marginTop: 6
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 11,
    backgroundColor: HORIZON.sand,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 13.5,
    color: HORIZON.slateInk,
    marginBottom: 6
  },
  primaryBtn: {
    marginTop: 12,
    marginBottom: 20,
    backgroundColor: HORIZON.ocean,
    borderRadius: 12,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800'
  },
  lookupBtn: {
    backgroundColor: HORIZON.ocean,
    borderRadius: 11,
    paddingHorizontal: 18,
    justifyContent: 'center',
    alignItems: 'center'
  },
  errorBox: {
    marginTop: 12,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 11,
    padding: 12
  },
  errorText: {
    fontSize: 12.5,
    color: '#B91C1C',
    fontWeight: '600'
  },
  resultCard: {
    marginTop: 14,
    backgroundColor: HORIZON.sand,
    borderWidth: 1,
    borderColor: HORIZON.border,
    borderRadius: 14,
    padding: 14
  },
  secondaryBtn: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: HORIZON.border,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
    backgroundColor: HORIZON.sand
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: HORIZON.ocean
  }
});

