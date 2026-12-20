import { chartSvg } from "../chart.ts";
import { box, type Element, image } from "../element.ts";
import { type RasterFonts, rasterize } from "../raster.ts";
import type { ChartData, ChartInput } from "../schema.ts";
import type { Theme } from "../theme.ts";
import { heading } from "./shared.ts";

/**
 * A chart sized to the space it has. ECharts draws an SVG with text; resvg rasterizes it here with the theme's fonts,
 * because an SVG nested in the final image would be drawn without them.
 */
export async function chartImage(
  chart: ChartData,
  theme: Theme,
  fonts: RasterFonts,
  width: number,
  height: number,
): Promise<Element>
{
  const raster = await rasterize(chartSvg(chart, theme, width, height), fonts, theme.scale);
  return image("data:image/png;base64," + Buffer.from(raster.png).toString("base64"), width, height);
}

export async function chartTemplate(
  input: ChartInput,
  theme: Theme,
  fonts: RasterFonts,
  contentWidth: number,
): Promise<Element>
{
  const height = Math.round(contentWidth * (input.chart.type === "pie" ? 0.8 : 0.62));
  return box({ flexDirection: "column", gap: theme.spacing.md }, [
    input.title === undefined ? null : heading(input.title, theme),
    await chartImage(input.chart, theme, fonts, contentWidth, height),
  ]);
}
