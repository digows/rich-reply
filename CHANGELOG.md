# Changelog

## 0.1.2

- **Money shows as currency.** A chart and a table column take an optional `currency`, an ISO 4217 code such as
  `"BRL"`. Values it marks show as currency in the theme's locale with the cents: "R$ 1.515,40", "R$ 600,00". A whole
  axis step drops the cents ("R$ 300"). Numbers without it keep their plain format. With `currency` set, a chart's
  `valuePrefix` is not written.

## 0.1.1

- **Optional fields accept `null`.** Every optional field of every schema also accepts `null`, meaning "left out", so a
  model whose provider's tool calling cannot leave a field out can send `null`. `render` drops nulls before validating,
  and an empty string is still refused. `withoutNulls` is exported for callers that validate on their own.
- **Horizontal bar charts:** the bars follow the given order from the top, and every value label stays inside the
  image: the value written after the longest bar gets room, the last axis label ends at the plot's edge, and axis
  labels that would overlap are skipped.

## 0.1.0

- First release: list, table, status card, bar, line and pie chart templates, a free layout, themes, bundled Inter
  and Twemoji, PNG output with no browser and no network.
