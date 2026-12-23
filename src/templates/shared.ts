import { box, type Element, image, text } from "../element.ts";
import type { ListItem, TableColumn } from "../schema.ts";
import { numberFormat } from "../number.ts";
import type { Theme } from "../theme.ts";

/** A cell as the table writes it: numbers in the theme's locale, as currency in a money column; text as given. */
export function cellText(value: string | number, column: TableColumn | undefined, theme: Theme): string
{
  return typeof value === "number" ? numberFormat(theme.locale, column?.currency).format(value) : value;
}

export function heading(value: string, theme: Theme): Element
{
  return text(value, { fontSize: theme.fontSize.xl, fontWeight: 700, color: theme.colors.text, lineHeight: 1.2 });
}

/** A check mark drawn as SVG, so it shows whatever font the theme uses. */
function checkMark(size: number, color: string): Element
{
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}">`
    + `<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="round" `
    + `stroke-linejoin="round"/></svg>`;
  return image(`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`, size, size);
}

/** The items of a list: a check mark when any item says whether it is done, a bullet otherwise. */
export function listItems(items: readonly ListItem[], theme: Theme): Element
{
  const checklist = items.some((item) => item.checked != null);
  const size = Math.round(theme.fontSize.md * 1.1);
  const marker = (item: ListItem): Element =>
    checklist
      ? box({
        width: size,
        height: size,
        flexShrink: 0,
        marginTop: 3,
        borderRadius: Math.round(size / 4),
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: item.checked === true ? theme.colors.tones.success.text : theme.colors.background,
        border: `2px solid ${item.checked === true ? theme.colors.tones.success.text : theme.colors.border}`,
      }, item.checked === true
        ? [checkMark(Math.round(size * 0.7), theme.colors.background)]
        : [])
      : box({ width: 10, height: 10, flexShrink: 0, marginTop: 12, borderRadius: 5,
        backgroundColor: theme.colors.accent });
  return box({ flexDirection: "column", gap: theme.spacing.md }, items.map((item) =>
    box({ gap: theme.spacing.md, alignItems: "flex-start" }, [
      marker(item),
      box({ flexDirection: "column", flexGrow: 1, flexShrink: 1, minWidth: 0, gap: 2 }, [
        text(item.text, {
          fontSize: theme.fontSize.md,
          fontWeight: 700,
          color: item.checked === true ? theme.colors.mutedText : theme.colors.text,
          ...(item.checked === true ? { textDecoration: "line-through" } : {}),
        }),
        item.detail == null ? null : text(item.detail, { fontSize: theme.fontSize.sm, color: theme.colors.mutedText }),
      ]),
    ])
  ));
}

/** A table: each column's share of the width follows its longest text, so every row lines up. */
export function tableRows(
  columns: readonly TableColumn[],
  rows: readonly (readonly (string | number)[])[],
  theme: Theme,
): Element
{
  const weights = columns.map((column, index) =>
    Math.min(30, Math.max(4, column.label.length, ...rows.map((row) => cellText(row[index] ?? "", columns[index], theme).length)))
  );
  const justify = { left: "flex-start", center: "center", right: "flex-end" } as const;
  const cell = (value: string, index: number, header: boolean): Element =>
    box({
      flexGrow: weights[index] ?? 1,
      flexShrink: 1,
      flexBasis: 0,
      minWidth: 0,
      padding: `${theme.spacing.sm + 2}px ${theme.spacing.md - 4}px`,
      justifyContent: justify[columns[index]?.align ?? "left"],
    }, [text(value, {
      fontSize: theme.fontSize.sm,
      fontWeight: header ? 700 : 400,
      color: header ? theme.colors.text : theme.colors.text,
      textAlign: columns[index]?.align ?? "left",
    })]);
  return box({
    flexDirection: "column",
    border: `1px solid ${theme.colors.border}`,
    borderRadius: theme.radius,
    overflow: "hidden",
  }, [
    box({ backgroundColor: theme.colors.surface }, columns.map((column, index) => cell(column.label, index, true))),
    ...rows.map((row, rowIndex) =>
      box({
        borderTop: `1px solid ${theme.colors.border}`,
        backgroundColor: rowIndex % 2 === 1 ? theme.colors.surface : theme.colors.background,
      }, row.map((value, index) => cell(cellText(value, columns[index], theme), index, false)))
    ),
  ]);
}
