import { box, type Element, text } from "../element.ts";
import type { StatusInput } from "../schema.ts";
import type { Theme, Tone } from "../theme.ts";
import { heading } from "./shared.ts";

export function badge(label: string, tone: Tone, theme: Theme): Element
{
  const colors = theme.colors.tones[tone];
  return box({
    alignSelf: "flex-start",
    padding: `${theme.spacing.sm}px ${theme.spacing.md}px`,
    borderRadius: theme.radius,
    backgroundColor: colors.background,
  }, [text(label, { fontSize: theme.fontSize.sm, fontWeight: 700, color: colors.text })]);
}

export function statusTemplate(input: StatusInput, theme: Theme): Element
{
  const muted = { fontSize: theme.fontSize.sm, color: theme.colors.mutedText };
  return box({ flexDirection: "column", gap: theme.spacing.lg }, [
    heading(input.title, theme),
    badge(input.status.label, input.status.tone, theme),
    input.fields === undefined || input.fields.length === 0 ? null : box({
      flexDirection: "column",
      gap: theme.spacing.md,
      padding: theme.spacing.lg,
      borderRadius: theme.radius,
      backgroundColor: theme.colors.surface,
    }, input.fields.map((field) =>
      box({ flexDirection: "column", gap: 2 }, [
        text(field.label, muted),
        text(field.value, { fontSize: theme.fontSize.md, fontWeight: 700, color: theme.colors.text }),
      ])
    )),
    ...(input.sections ?? []).map((section) =>
      box({ flexDirection: "column", gap: theme.spacing.sm }, [
        text(section.heading, { fontSize: theme.fontSize.md, fontWeight: 700, color: theme.colors.text }),
        ...section.items.map((item) =>
          box({ gap: theme.spacing.sm, alignItems: "flex-start" }, [
            text("•", { fontSize: theme.fontSize.md, color: theme.colors.accent }),
            text(item, { fontSize: theme.fontSize.md, color: theme.colors.text, flexGrow: 1 }),
          ])
        ),
      ])
    ),
    input.footer === undefined ? null : text(input.footer, { fontSize: theme.fontSize.xs, color: theme.colors.mutedText }),
  ]);
}
