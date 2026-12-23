/** The ISO 4217 code that marks values as money, such as "BRL". */
export type CurrencyCode = string;

/**
 * How numbers are written: as currency in the theme's locale when a currency marks them as money, so the cents always
 * show ("R$ 1.515,40", "R$ 600,00"); in the locale's plain format otherwise.
 */
export function numberFormat(locale: string, currency: CurrencyCode | null | undefined,
  plain: Intl.NumberFormatOptions = {}): Intl.NumberFormat
{
  return currency == null
    ? new Intl.NumberFormat(locale, plain)
    : new Intl.NumberFormat(locale, { style: "currency", currency });
}

/** An axis step: a round mark on the scale, so a whole step drops the cents ("R$ 300"). */
export function stepFormat(locale: string, currency: CurrencyCode | null | undefined, value: number): Intl.NumberFormat
{
  return currency != null && Number.isInteger(value)
    ? new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: 0, maximumFractionDigits: 0 })
    : numberFormat(locale, currency, { maximumFractionDigits: 2 });
}
