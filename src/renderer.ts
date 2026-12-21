import { readFileSync } from "node:fs";
import satori, { type Font } from "satori";
import type { ReactNode } from "react";
import { box, type Element } from "./element.ts";
import { emojiImage } from "./emoji.ts";
import { layoutElement } from "./layout.ts";
import { type RasterFonts, rasterize } from "./raster.ts";
import {
  type ChartInput,
  type LayoutInput,
  type ListInput,
  type RichReplyInput,
  RichReplyInputSchema,
  withoutNulls,
  type StatusInput,
  type TableInput,
} from "./schema.ts";
import { chartTemplate } from "./templates/chart.ts";
import { listTemplate } from "./templates/list.ts";
import { statusTemplate } from "./templates/status.ts";
import { tableTemplate } from "./templates/table.ts";
import { defaultTheme, type Theme } from "./theme.ts";

/** A rendered image: PNG bytes and their size in pixels. */
export interface RenderedImage
{
  readonly png: Uint8Array;
  readonly mimeType: "image/png";
  readonly width: number;
  readonly height: number;
}

/** Draws images in one theme. Inputs are validated; an invalid one throws a ZodError naming the field. */
export interface Renderer
{
  readonly theme: Theme;
  render(input: RichReplyInput): Promise<RenderedImage>;
  list(input: Omit<ListInput, "template">): Promise<RenderedImage>;
  table(input: Omit<TableInput, "template">): Promise<RenderedImage>;
  status(input: Omit<StatusInput, "template">): Promise<RenderedImage>;
  chart(input: Omit<ChartInput, "template">): Promise<RenderedImage>;
  layout(input: Omit<LayoutInput, "template">): Promise<RenderedImage>;
}

const noFonts: RasterFonts = { buffers: [], family: "" };

/** Satori asks for an image of each emoji it meets; every other request (another script's font) gets nothing. */
async function loadAdditionalAsset(code: string, segment: string): Promise<string | Font[]>
{
  return code === "emoji" ? await emojiImage(segment) : [];
}

function content(input: RichReplyInput, theme: Theme, fonts: RasterFonts, contentWidth: number): Element | Promise<Element>
{
  switch (input.template)
  {
    case "list":
      return listTemplate(input, theme);
    case "table":
      return tableTemplate(input, theme);
    case "status":
      return statusTemplate(input, theme);
    case "chart":
      return chartTemplate(input, theme, fonts, contentWidth);
    case "layout":
      return layoutElement(input.root, theme, fonts, contentWidth);
  }
}

/**
 * A renderer for one theme. Fonts are read once here; every image after that is laid out by Satori and rasterized by
 * resvg in-process, with no browser and no network access.
 */
export function createRenderer(theme: Theme = defaultTheme): Renderer
{
  const regular = readFileSync(theme.fonts.regular);
  const bold = readFileSync(theme.fonts.bold);
  const fonts: Font[] = [
    { name: theme.fonts.family, data: regular, weight: 400, style: "normal" },
    { name: theme.fonts.family, data: bold, weight: 700, style: "normal" },
  ];
  const rasterFonts: RasterFonts = { buffers: [regular, bold], family: theme.fonts.family };

  async function render(value: RichReplyInput): Promise<RenderedImage>
  {
    const input = RichReplyInputSchema.parse(withoutNulls(value));
    const width = input.width ?? theme.width;
    const tree = box({
      flexDirection: "column",
      width,
      padding: theme.spacing.padding,
      backgroundColor: theme.colors.background,
      fontFamily: theme.fonts.family,
      color: theme.colors.text,
    }, [await content(input, theme, rasterFonts, width - theme.spacing.padding * 2)]);
    const svg = await satori(tree as unknown as ReactNode, { width, fonts, loadAdditionalAsset });
    // Satori already draws text as paths, so the final image needs no fonts; only chart SVGs carry text.
    const raster = await rasterize(svg, noFonts, theme.scale);
    return { ...raster, mimeType: "image/png" };
  }

  return {
    theme,
    render,
    list: (input) => render({ ...input, template: "list" }),
    table: (input) => render({ ...input, template: "table" }),
    status: (input) => render({ ...input, template: "status" }),
    chart: (input) => render({ ...input, template: "chart" }),
    layout: (input) => render({ ...input, template: "layout" }),
  };
}

