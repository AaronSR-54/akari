const CURRENCY_LOCALE: Record<string, string> = {
  EUR: 'es-ES',
  USD: 'en-US',
  GBP: 'en-GB',
  JPY: 'ja-JP',
};

export type CurrencyPresentation = {
  symbol: string;
  prefix: boolean;
};

/** Símbolo y lado del símbolo según el formato de la divisa. */
export function currencyPresentation(currency: string): CurrencyPresentation {
  const code = currency.toUpperCase();
  const locale = CURRENCY_LOCALE[code] ?? 'es-ES';
  const parts = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: code,
  }).formatToParts(0);
  const currencyIndex = parts.findIndex((part) => part.type === 'currency');
  const numberIndex = parts.findIndex((part) => part.type === 'integer');
  return {
    symbol: currencyIndex >= 0 ? (parts[currencyIndex]?.value ?? code) : code,
    prefix: currencyIndex >= 0 && numberIndex >= 0 ? currencyIndex < numberIndex : true,
  };
}
