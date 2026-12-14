import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import {
  translations,
  CATEGORY_EN_MAP,
  CITY_EN_MAP,
  STATUS_LABELS,
  translateValue
} from './translations';

const LocaleContext = createContext(null);

const defaultRates = {
  VND: 1,
  USD: 0.0000393,
  EUR: 0.0000368,
  JPY: 0.00595
};

const currencySymbols = {
  VND: '₫',
  USD: '$',
  EUR: '€',
  JPY: '¥'
};

export function LocaleProvider({ children }) {
  const [language, setLanguage] = useState(() => localStorage.getItem('twm_lang') || 'vi');
  const [currency, setCurrency] = useState(() => localStorage.getItem('twm_curr') || 'VND');
  const [rates, setRates] = useState(defaultRates);

  useEffect(() => {
    fetch('/api/exchange-rates')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data?.rates) {
          setRates(data.data.rates);
        }
      })
      .catch(() => {});
  }, []);

  const changeLanguage = useCallback((lang) => {
    setLanguage(lang);
    localStorage.setItem('twm_lang', lang);
  }, []);

  const changeCurrency = useCallback((curr) => {
    setCurrency(curr);
    localStorage.setItem('twm_curr', curr);
  }, []);

  const t = useCallback(
    (key) => {
      const langDict = translations[language] || translations.vi;
      return langDict[key] || translations.vi[key] || key;
    },
    [language]
  );

  const tx = useCallback(
    (viText, enText) => (language === 'en' ? enText : viText),
    [language]
  );

  const translateCategory = useCallback(
    (val) => translateValue(language, CATEGORY_EN_MAP, val),
    [language]
  );

  const translateCity = useCallback(
    (val) => translateValue(language, CITY_EN_MAP, val),
    [language]
  );

  const translateStatus = useCallback(
    (status) => {
      const code = String(status || '').toUpperCase();
      const dict = STATUS_LABELS[language] || STATUS_LABELS.vi;
      return dict[code] || status || '';
    },
    [language]
  );

  const formatDuration = useCallback(
    (days, nights) => {
      const d = Number(days) || 0;
      const n = Number(nights) || 0;
      if (language === 'en') {
        return n > 0 ? `${d}D${n}N` : `${d} Day${d > 1 ? 's' : ''}`;
      }
      return n > 0 ? `${d}N${n}Đ` : `${d} Ngày`;
    },
    [language]
  );

  const formatPrice = useCallback(
    (amountInVnd) => {
      const num = Number(amountInVnd) || 0;
      const rate = rates[currency] || 1;
      const converted = num * rate;

      switch (currency) {
        case 'USD':
          return `$${Math.round(converted).toLocaleString('en-US')}`;
        case 'EUR':
          return `€${Math.round(converted).toLocaleString('de-DE')}`;
        case 'JPY':
          return `¥${Math.round(converted).toLocaleString('ja-JP')}`;
        case 'VND':
        default:
          return `${Math.round(num).toLocaleString('vi-VN')} ₫`;
      }
    },
    [currency, rates]
  );

  const value = useMemo(
    () => ({
      language,
      setLanguage: changeLanguage,
      currency,
      setCurrency: changeCurrency,
      rates,
      formatPrice,
      currencySymbols,
      t,
      tx,
      translateCategory,
      translateCity,
      translateStatus,
      formatDuration
    }),
    [language, changeLanguage, currency, changeCurrency, rates, formatPrice, t, tx, translateCategory, translateCity, translateStatus, formatDuration]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error('useLocale must be used within a LocaleProvider');
  }
  return context;
}
