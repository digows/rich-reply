import { BarChart, LineChart, PieChart } from "echarts/charts";
import { GridComponent, LegendComponent } from "echarts/components";
import { LegacyGridContainLabel } from "echarts/features";
import * as echarts from "echarts/core";
import { SVGRenderer } from "echarts/renderers";
import { numberFormat, stepFormat } from "./number.ts";
import type { ChartData } from "./schema.ts";
import type { Theme } from "./theme.ts";

echarts.use([BarChart, LineChart, PieChart, GridComponent, LegendComponent, LegacyGridContainLabel, SVGRenderer]);

/** A value as the chart writes it: the theme's locale, as currency when marked as money, plus the prefix and suffix. */
function formatter(chart: ChartData, theme: Theme): (value: number) => string
{
  const number = numberFormat(theme.locale, chart.currency, { maximumFractionDigits: 2 });
  const prefix = chart.currency == null ? chart.valuePrefix ?? "" : "";
  return (value) => `${prefix}${number.format(value)}${chart.valueSuffix ?? ""}`;
}

/** An axis step as the chart writes it: like a value, but a whole money step drops the cents. */
function stepFormatter(chart: ChartData, theme: Theme): (value: number) => string
{
  const prefix = chart.currency == null ? chart.valuePrefix ?? "" : "";
  return (value) =>
    `${prefix}${stepFormat(theme.locale, chart.currency, value).format(value)}${chart.valueSuffix ?? ""}`;
}

/** The chart drawn as an SVG document by ECharts' server-side renderer, in the theme's font and colors. */
export function chartSvg(chart: ChartData, theme: Theme, width: number, height: number): string
{
  const format = formatter(chart, theme);
  const text = { fontFamily: theme.fonts.family, fontSize: theme.fontSize.xs, color: theme.colors.mutedText };
  const label = { show: chart.series.length === 1, fontFamily: theme.fonts.family, fontSize: theme.fontSize.xs,
    color: theme.colors.text, formatter: (params: { value: unknown }) => format(Number(params.value)) };
  const legend = chart.series.length > 1 || chart.type === "pie"
    ? { bottom: 0, textStyle: text, itemGap: theme.spacing.md }
    : undefined;
  const horizontal = chart.type === "bar" && chart.horizontal === true;
  // Horizontal bars read top to bottom in the given order.
  const categoryAxis = { type: "category" as const, data: chart.categories, axisLabel: { ...text, interval: 0 },
    axisLine: { lineStyle: { color: theme.colors.border } }, axisTick: { show: false },
    ...(horizontal ? { inverse: true } : {}) };
  // The last value label ends at the plot's edge instead of past it, and labels that would overlap are skipped.
  const valueAxis = { type: "value" as const,
    axisLabel: { ...text, formatter: stepFormatter(chart, theme), hideOverlap: true, alignMinLabel: "left" as const,
      alignMaxLabel: "right" as const },
    splitLine: { lineStyle: { color: theme.colors.border } } };
  // A value written after the end of a horizontal bar needs room right of the plot: the widest one, estimated.
  const valueLabelRoom = horizontal && label.show
    ? Math.ceil(Math.max(...chart.series[0]!.values.map((value) => format(value).length)) * theme.fontSize.xs * 0.62)
      + theme.spacing.sm
    : 0;
  const series = chart.type === "pie"
    ? [{
      type: "pie" as const,
      radius: ["38%", "68%"],
      center: ["50%", "45%"],
      data: chart.categories.map((name, index) => ({ name, value: chart.series[0]!.values[index] })),
      label: { ...label, show: true, formatter: (params: { name: string; value: unknown }) =>
        `${params.name}\n${format(Number(params.value))}` },
    }]
    : chart.series.map((entry) => ({
      type: chart.type,
      name: entry.name,
      data: entry.values,
      ...(chart.stacked === true ? { stack: "total" } : {}),
      ...(chart.type === "line" ? { smooth: false, symbolSize: 8, lineStyle: { width: 3 } } : { barMaxWidth: 64 }),
      label: { ...label, position: horizontal ? "right" : "top" },
    }));
  const instance = echarts.init(null, null, { renderer: "svg", ssr: true, width, height });
  try
  {
    instance.setOption({
      animation: false,
      color: [...theme.colors.chart],
      textStyle: text,
      ...(legend === undefined ? {} : { legend }),
      ...(chart.type === "pie" ? {} : {
        grid: { left: 8, right: theme.spacing.lg + valueLabelRoom, top: theme.spacing.lg, bottom: legend === undefined ? 8 : 40,
          containLabel: true },
        xAxis: horizontal ? valueAxis : categoryAxis,
        yAxis: horizontal ? categoryAxis : valueAxis,
      }),
      series,
    });
    return instance.renderToSVGString();
  }
  finally
  {
    instance.dispose();
  }
}
