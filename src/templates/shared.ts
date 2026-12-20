import { box, type Element, text } from "../element.ts";
import type { ListItem, TableColumn } from "../schema.ts";
import type { Theme } from "../theme.ts";

/** A cell as the table writes it: numbers in the theme's locale, text as given. */
export function cellText(value: string | number, theme: Theme): string
{
  return typeof value === "number" ? new Intl.NumberFormat(theme.locale).format(value) : value;
}

export function heading(value: string, theme: Theme): Element
{
  return text(value, { fontSize: theme.fontSize.xl, fontWeight: 700, color: theme.colors.text, lineHeight: 1.2 });
}

/** The items of a list: a check mark when any item says whether it is done, a bullet otherwise. */
export function listItems(items: readonly ListItem[], theme: Theme): Element
{
  const checklist = items.some((item) => item.checked !== undefined);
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
        ? [text("✓", { fontSize: theme.fontSize.sm, fontWeight: 700, color: theme.colors.background })]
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
        item.detail === undefined ? null : text(item.detail, { fontSize: theme.fontSize.sm, color: theme.colors.mutedText }),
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
    Math.min(30, Math.max(4, column.label.length, ...rows.map((row) => cellText(row[index] ?? "", theme).length)))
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
      }, row.map((value, index) => cell(cellText(value, theme), index, false)))
    ),
  ]);
}
