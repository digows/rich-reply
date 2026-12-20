import { box, type Element, text } from "./element.ts";
import type { RasterFonts } from "./raster.ts";
import type { LayoutNode } from "./schema.ts";
import { chartImage } from "./templates/chart.ts";
import { listItems, tableRows } from "./templates/shared.ts";
import { badge } from "./templates/status.ts";
import type { Theme } from "./theme.ts";

const alignments = { start: "flex-start", center: "center", end: "flex-end", stretch: "stretch" } as const;
const justifications = { start: "flex-start", center: "center", end: "flex-end", between: "space-between" } as const;

function space(name: "none" | "sm" | "md" | "lg" | undefined, theme: Theme, fallback: number): number
{
  return name === undefined ? fallback : name === "none" ? 0 : theme.spacing[name];
}

function textColor(name: string | undefined, theme: Theme): string
{
  if (name === undefined || name === "text") return theme.colors.text;
  if (name === "muted") return theme.colors.mutedText;
  if (name === "accent") return theme.colors.accent;
  return theme.colors.tones[name as keyof Theme["colors"]["tones"]].text;
}

function surface(name: string, theme: Theme): string
{
  if (name === "background") return theme.colors.background;
  if (name === "surface") return theme.colors.surface;
  if (name === "accent") return theme.colors.accent;
  return theme.colors.tones[name as keyof Theme["colors"]["tones"]].background;
}

/** A free layout's node as Satori boxes, in the theme's colors, sizes and spacing. `width` is the space it has. */
export async function layoutElement(
  node: LayoutNode,
  theme: Theme,
  fonts: RasterFonts,
  width: number,
): Promise<Element>
{
  switch (node.type)
  {
    case "column":
    case "row":
    {
      const padding = space(node.padding, theme, node.background === undefined && node.border !== true ? 0 : theme.spacing.md);
      const gap = space(node.gap, theme, theme.spacing.md);
      const inner = width - padding * 2 - (node.border === true ? 2 : 0);
      const childWidth = node.type === "row"
        ? Math.floor((inner - gap * (node.children.length - 1)) / node.children.length)
        : inner;
      return box({
        flexDirection: node.type,
        gap,
        padding,
        ...(node.grow === true ? { flexGrow: 1, flexBasis: 0, minWidth: 0 } : {}),
        ...(node.align === undefined ? {} : { alignItems: alignments[node.align] }),
        ...(node.justify === undefined ? {} : { justifyContent: justifications[node.justify] }),
        ...(node.background === undefined ? {} : { backgroundColor: surface(node.background, theme) }),
        ...(node.background === undefined && node.border !== true ? {} : { borderRadius: theme.radius }),
        ...(node.border === true ? { border: `1px solid ${theme.colors.border}` } : {}),
      }, await Promise.all(node.children.map((child) => layoutElement(child, theme, fonts, childWidth))));
    }
    case "text":
      return text(node.text, {
        fontSize: theme.fontSize[node.size ?? "md"],
        fontWeight: node.weight === "bold" ? 700 : 400,
        color: textColor(node.color, theme),
        lineHeight: 1.3,
        ...(node.align === undefined ? {} : { textAlign: node.align, justifyContent: alignments[
          node.align === "left" ? "start" : node.align === "right" ? "end" : "center"
        ] }),
      });
    case "badge":
      return badge(node.text, node.tone, theme);
    case "divider":
      return box({ height: 1, backgroundColor: theme.colors.border, alignSelf: "stretch" });
    case "spacer":
      return box({ height: theme.spacing[node.size ?? "md"] });
    case "list":
      return listItems(node.items, theme);
    case "table":
      return tableRows(node.columns, node.rows, theme);
    case "chart":
      return chartImage(node.chart, theme, fonts, width, node.height ?? Math.round(width * 0.62));
  }
}
