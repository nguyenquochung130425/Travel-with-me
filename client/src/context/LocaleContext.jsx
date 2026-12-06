import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { translations } from './translations';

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
      t
    }),
    [language, changeLanguage, currency, changeCurrency, rates, formatPrice, t]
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
