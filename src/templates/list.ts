import { box, type Element } from "../element.ts";
import type { ListInput } from "../schema.ts";
import type { Theme } from "../theme.ts";
import { heading, listItems } from "./shared.ts";

export function listTemplate(input: ListInput, theme: Theme): Element
{
  return box({ flexDirection: "column", gap: theme.spacing.lg }, [
    input.title === undefined ? null : heading(input.title, theme),
    listItems(input.items, theme),
  ]);
}
