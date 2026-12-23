import { z } from "zod";

const text = (max: number) => z.string().trim().min(1).max(max);

/**
 * An input as validated: a field sent as null means "not given", at any depth, so a model whose provider offers no
 * other way to leave an optional field out can send null. An empty string is still refused.
 */
export function withoutNulls(value: unknown): unknown
{
  if (Array.isArray(value)) return value.map(withoutNulls);
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(
    Object.entries(value).flatMap(([key, field]) => field === null ? [] : [[key, withoutNulls(field)]]),
  );
}

export const ToneSchema = z.enum(["info", "success", "warning", "danger", "neutral"])
  .describe("How it reads: info, success, warning, danger or neutral.");

const WidthSchema = z.int().min(320).max(1280).nullish()
  .describe("The image width in pixels; leave it out to use the theme's width.");

export const ListItemSchema = z.strictObject({
  text: text(300).describe("The item, such as \"Pay the electricity bill\"."),
  detail: text(300).nullish().describe("A short second line, such as a due date or a status."),
  checked: z.boolean().nullish().describe("Done or not, for a checklist. Leave it out on every item for a plain list."),
});

export const ListSchema = z.strictObject({
  template: z.literal("list"),
  title: text(200).nullish(),
  items: z.array(ListItemSchema).min(1).max(50),
  width: WidthSchema,
}).describe("A list or checklist: one item per line, with an optional detail line and check mark.");

const CurrencySchema = z.string().regex(/^[A-Z]{3}$/, "An ISO 4217 code in capitals, such as BRL")
  .describe("Marks the values as money: the ISO 4217 currency code, such as \"BRL\" or \"USD\". They show as currency "
    + "with the cents (\"R$ 1.515,40\", \"R$ 600,00\"). Leave it out for numbers that are not money.");

export const TableColumnSchema = z.strictObject({
  label: text(80),
  align: z.enum(["left", "center", "right"]).nullish().describe("Right-align numbers and amounts."),
  currency: CurrencySchema.nullish(),
});

const TableCellSchema = z.union([z.string().max(300), z.number()]);

const tableShape = {
  columns: z.array(TableColumnSchema).min(1).max(8),
  rows: z.array(z.array(TableCellSchema).min(1).max(8)).min(1).max(60)
    .describe("One array per row, with one cell per column, in the columns' order."),
};

const sameWidthRows = (table: { columns: readonly unknown[]; rows: readonly (readonly unknown[])[] }) =>
  table.rows.every((row) => row.length === table.columns.length);
const sameWidthRowsMessage = { message: "Every row has one cell per column", path: ["rows"] };

export const TableSchema = z.strictObject({
  template: z.literal("table"),
  title: text(200).nullish(),
  ...tableShape,
  footnote: text(300).nullish(),
  width: WidthSchema,
}).refine(sameWidthRows, sameWidthRowsMessage)
  .describe("A table with a header row; numbers are formatted in the theme's locale.");

export const StatusFieldSchema = z.strictObject({ label: text(80), value: text(200) });
export const StatusSectionSchema = z.strictObject({
  heading: text(120),
  items: z.array(text(300)).min(1).max(12),
});

export const StatusSchema = z.strictObject({
  template: z.literal("status"),
  title: text(200),
  status: z.strictObject({ label: text(120), tone: ToneSchema }),
  fields: z.array(StatusFieldSchema).max(12).nullish().describe("Label and value pairs, such as \"Next step\"."),
  sections: z.array(StatusSectionSchema).max(6).nullish(),
  footer: text(200).nullish(),
  width: WidthSchema,
}).describe("A status card: a title, a highlighted status, key fields and short sections.");

export const ChartDataSchema = z.strictObject({
  type: z.enum(["bar", "line", "pie"]),
  categories: z.array(text(60)).min(1).max(50).describe("The x-axis labels, or the slices of a pie."),
  series: z.array(z.strictObject({
    name: text(60),
    values: z.array(z.number()).min(1).max(50),
  })).min(1).max(8).describe("One value per category in each series. A pie takes exactly one series."),
  currency: CurrencySchema.nullish(),
  valuePrefix: z.string().max(8).nullish()
    .describe("Written before each value when it is not money, such as \"~\". Money takes currency instead."),
  valueSuffix: z.string().max(8).nullish().describe("Written after each value, such as \"%\" or \" kg\"."),
  horizontal: z.boolean().nullish().describe("Bars run left to right; for long category names."),
  stacked: z.boolean().nullish().describe("Series stack on each other instead of side by side."),
}).refine((chart) => chart.series.every((series) => series.values.length === chart.categories.length), {
  message: "Every series has one value per category",
  path: ["series"],
}).refine((chart) => chart.type !== "pie" || chart.series.length === 1, {
  message: "A pie chart has exactly one series",
  path: ["series"],
});

export const ChartSchema = z.strictObject({
  template: z.literal("chart"),
  title: text(200).nullish(),
  chart: ChartDataSchema,
  width: WidthSchema,
}).describe("A bar, line or pie chart.");

const SpaceSchema = z.enum(["none", "sm", "md", "lg"]);
const SurfaceSchema = z.enum(["background", "surface", "accent", "info", "success", "warning", "danger", "neutral"]);
const TextColorSchema = z.enum(["text", "muted", "accent", "info", "success", "warning", "danger", "neutral"]);
const SizeSchema = z.enum(["xs", "sm", "md", "lg", "xl"]);

/** One element of a free layout. Colors, sizes and spacing are the theme's names, never raw values. */
export type LayoutNode =
  | {
    type: "column" | "row";
    children: LayoutNode[];
    gap?: "none" | "sm" | "md" | "lg" | null | undefined;
    padding?: "none" | "sm" | "md" | "lg" | null | undefined;
    align?: "start" | "center" | "end" | "stretch" | null | undefined;
    justify?: "start" | "center" | "end" | "between" | null | undefined;
    background?: z.infer<typeof SurfaceSchema> | null | undefined;
    border?: boolean | null | undefined;
    grow?: boolean | null | undefined;
  }
  | {
    type: "text";
    text: string;
    size?: z.infer<typeof SizeSchema> | null | undefined;
    weight?: "normal" | "bold" | null | undefined;
    color?: z.infer<typeof TextColorSchema> | null | undefined;
    align?: "left" | "center" | "right" | null | undefined;
  }
  | { type: "badge"; text: string; tone: z.infer<typeof ToneSchema> }
  | { type: "divider" }
  | { type: "spacer"; size?: "sm" | "md" | "lg" | null | undefined }
  | { type: "list"; items: z.infer<typeof ListItemSchema>[] }
  | { type: "table"; columns: z.infer<typeof TableColumnSchema>[]; rows: (string | number)[][] }
  | { type: "chart"; chart: z.infer<typeof ChartDataSchema>; height?: number | null | undefined };

export const LayoutNodeSchema: z.ZodType<LayoutNode> = z.lazy(() =>
  z.discriminatedUnion("type", [
    z.strictObject({
      type: z.enum(["column", "row"]),
      children: z.array(LayoutNodeSchema).min(1).max(40),
      gap: SpaceSchema.nullish(),
      padding: SpaceSchema.nullish(),
      align: z.enum(["start", "center", "end", "stretch"]).nullish(),
      justify: z.enum(["start", "center", "end", "between"]).nullish(),
      background: SurfaceSchema.nullish(),
      border: z.boolean().nullish(),
      grow: z.boolean().nullish().describe("Takes the free space of its row."),
    }),
    z.strictObject({
      type: z.literal("text"),
      text: text(1000),
      size: SizeSchema.nullish(),
      weight: z.enum(["normal", "bold"]).nullish(),
      color: TextColorSchema.nullish(),
      align: z.enum(["left", "center", "right"]).nullish(),
    }),
    z.strictObject({ type: z.literal("badge"), text: text(60), tone: ToneSchema }),
    z.strictObject({ type: z.literal("divider") }),
    z.strictObject({ type: z.literal("spacer"), size: z.enum(["sm", "md", "lg"]).nullish() }),
    z.strictObject({ type: z.literal("list"), items: z.array(ListItemSchema).min(1).max(50) }),
    z.strictObject({ type: z.literal("table"), ...tableShape }).refine(sameWidthRows, sameWidthRowsMessage),
    z.strictObject({
      type: z.literal("chart"),
      chart: ChartDataSchema,
      height: z.int().min(160).max(600).nullish(),
    }),
  ])
);

export const LayoutSchema = z.strictObject({
  template: z.literal("layout"),
  root: LayoutNodeSchema,
  width: WidthSchema,
}).describe(
  "A free layout for content no template fits: rows and columns of text, badges, dividers, lists, tables and charts. Colors, sizes and spacing are theme names.",
);

export const RichReplyInputSchema = z.union([ListSchema, TableSchema, StatusSchema, ChartSchema, LayoutSchema]);

export type ListInput = z.infer<typeof ListSchema>;
export type ListItem = z.infer<typeof ListItemSchema>;
export type TableInput = z.infer<typeof TableSchema>;
export type TableColumn = z.infer<typeof TableColumnSchema>;
export type StatusInput = z.infer<typeof StatusSchema>;
export type ChartData = z.infer<typeof ChartDataSchema>;
export type ChartInput = z.infer<typeof ChartSchema>;
export type LayoutInput = z.infer<typeof LayoutSchema>;
export type RichReplyInput = z.infer<typeof RichReplyInputSchema>;
