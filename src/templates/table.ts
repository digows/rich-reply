import { box, type Element, text } from "../element.ts";
import type { TableInput } from "../schema.ts";
import type { Theme } from "../theme.ts";
import { heading, tableRows } from "./shared.ts";

export function tableTemplate(input: TableInput, theme: Theme): Element
{
  return box({ flexDirection: "column", gap: theme.spacing.md }, [
    input.title === undefined ? null : heading(input.title, theme),
    tableRows(input.columns, input.rows, theme),
    input.footnote === undefined ? null : text(input.footnote, { fontSize: theme.fontSize.xs, color: theme.colors.mutedText }),
  ]);
}
