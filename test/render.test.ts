import assert from "node:assert/strict";
import { test } from "node:test";
import { z, ZodError } from "zod";
import { createRenderer, defaultTheme, defineTheme, type RenderedImage, type RichReplyInput, RichReplyInputSchema } from "../src/index.ts";
import { emojiImage } from "../src/emoji.ts";
import { cellText, listItems } from "../src/templates/shared.ts";
import { chartSvg } from "../src/chart.ts";

const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const renderer = createRenderer();

const inputs: Readonly<Record<string, RichReplyInput>> = {
  checklist: { template: "list", title: "Hoje ✅", items: [{ text: "Pão francês", checked: true }, { text: "Remédio", detail: "9:00", checked: false }] },
  list: { template: "list", items: [{ text: "Ação" }, { text: "Atenção" }] },
  table: { template: "table", columns: [{ label: "Item" }, { label: "Valor", align: "right" }], rows: [["Água", 90.5], ["Luz", 180]] },
  status: { template: "status", title: "Infiltração", status: { label: "Em andamento", tone: "info" }, fields: [{ label: "Próximo passo", value: "Visita" }] },
  bar: { template: "chart", chart: { type: "bar", categories: ["A", "B"], series: [{ name: "S", values: [1, 2] }] } },
  line: { template: "chart", chart: { type: "line", categories: ["A", "B"], series: [{ name: "S", values: [1, 2] }, { name: "T", values: [2, 1] }] } },
  pie: { template: "chart", chart: { type: "pie", categories: ["A", "B"], series: [{ name: "S", values: [1, 2] }] } },
  layout: { template: "layout", root: { type: "column", children: [
    { type: "row", justify: "between", children: [{ type: "text", text: "Resumo ☀️", weight: "bold" }, { type: "badge", text: "2", tone: "warning" }] },
    { type: "divider" },
    { type: "table", columns: [{ label: "A" }], rows: [["1"]] },
    { type: "chart", chart: { type: "bar", categories: ["A"], series: [{ name: "S", values: [1] }] }, height: 200 },
  ] } },
};

function assertPng(image: RenderedImage): void
{
  assert.deepEqual([...image.png.subarray(0, 8)], pngSignature);
  assert.equal(image.mimeType, "image/png");
  assert.equal(Buffer.from(image.png).readUInt32BE(16), image.width);
  assert.equal(Buffer.from(image.png).readUInt32BE(20), image.height);
}

test("every template and a free layout render a PNG at the theme's width", async () =>
{
  for (const [name, input] of Object.entries(inputs))
  {
    const image = await renderer.render(input);
    assertPng(image);
    assert.equal(image.width, defaultTheme.width, name);
    assert.ok(image.height > 100 && image.height < 2000, `${name} height ${image.height}`);
  }
});

test("the height fits the content", async () =>
{
  const item = { text: "Item" };
  const short = await renderer.list({ items: [item] });
  const long = await renderer.list({ items: Array.from({ length: 10 }, () => item) });
  assert.ok(long.height > short.height * 3, `${short.height} -> ${long.height}`);
});

test("rendering makes no network request", async () =>
{
  const original = globalThis.fetch;
  globalThis.fetch = () => Promise.reject(new Error("network access"));
  try
  {
    for (const input of Object.values(inputs)) await createRenderer().render(input);
  }
  finally
  {
    globalThis.fetch = original;
  }
});

test("the theme sets width, scale and colors once for every image", async () =>
{
  const themed = createRenderer(defineTheme({ width: 480, scale: 2, colors: { background: "#000000" } }));
  assert.equal(themed.theme.colors.text, defaultTheme.colors.text);
  const image = await themed.render(inputs["status"]!);
  assert.equal(image.width, 960);
  const plain = await createRenderer().render(inputs["status"]!);
  assert.notDeepEqual(image.png, plain.png);
});

test("a request may narrow the width; the theme stays", async () =>
{
  const image = await renderer.render({ ...inputs["table"]!, width: 400 } as RichReplyInput);
  assert.equal(image.width, 400);
});

test("invalid inputs are rejected with the field that is wrong", async () =>
{
  const invalid: unknown[] = [
    { template: "table", columns: [{ label: "A" }, { label: "B" }], rows: [["only one"]] },
    { template: "chart", chart: { type: "pie", categories: ["A"], series: [{ name: "S", values: [1] }, { name: "T", values: [2] }] } },
    { template: "chart", chart: { type: "bar", categories: ["A", "B"], series: [{ name: "S", values: [1] }] } },
    { template: "list", items: [] },
    { template: "list", items: [{ text: "x" }], color: "#fff" },
    { template: "layout", root: { type: "text", text: "x", color: "#ff0000" } },
  ];
  for (const input of invalid)
  {
    await assert.rejects(renderer.render(input as RichReplyInput), ZodError, JSON.stringify(input));
  }
});

test("emoji come from the bundled Twemoji set", async () =>
{
  assert.match(await emojiImage("🛒"), /^data:image\/png;base64,/);
  assert.notEqual(await emojiImage("❤️"), "");
  assert.notEqual(await emojiImage("👨‍👩‍👧"), "");
  assert.equal(await emojiImage("\u{10FFFF}"), "");
});

test("a done item's check mark is drawn, not a font glyph, so any theme font shows it", () =>
{
  const marker = JSON.stringify(listItems([{ text: "Café", checked: true }], defaultTheme));
  assert.ok(marker.includes("data:image/svg+xml;base64,"));
  assert.ok(!marker.includes("✓"));
});

/** Each text of a chart SVG with its horizontal extent, estimated from its anchor, length and font size. */
function chartTexts(svg: string): { text: string; left: number; right: number; y: number }[]
{
  return [...svg.matchAll(/<text[^>]*text-anchor="(start|middle|end)"[^>]*font-size:(\d+)px[^>]*translate\(([\d.]+) ([\d.]+)\)[^>]*>([^<]*)<\/text>/g)]
    .map(([, anchor, size, x, y, text]) =>
    {
      const width = text!.length * Number(size) * 0.55;
      const start = Number(x) - (anchor === "end" ? width : anchor === "middle" ? width / 2 : 0);
      return { text: text!, left: start, right: start + width, y: Number(y) };
    });
}

const spending = {
  type: "bar" as const,
  horizontal: true,
  categories: ["Supermercado Bom Preço", "Feira", "Padaria", "Açougue"],
  series: [{ name: "Dezembro", values: [600, 180, 95, 240] }],
  valuePrefix: "R$ ",
};

test("every label of a horizontal bar chart is inside the image (C-064)", () =>
{
  const width = 640;
  const texts = chartTexts(chartSvg(spending, defaultTheme, width, 360));
  assert.ok(texts.some((entry) => entry.text === "R$ 600"), "the largest value is labeled");
  for (const entry of texts) assert.ok(entry.left >= 0 && entry.right <= width, `${entry.text}: ${entry.left}..${entry.right}`);
});

test("horizontal bars follow the given order from the top (C-065)", () =>
{
  const texts = chartTexts(chartSvg(spending, defaultTheme, 640, 360));
  const rows = spending.categories.map((category) => texts.find((entry) => entry.text === category)!.y);
  assert.deepEqual(rows, [...rows].sort((a, b) => a - b));
});

/** Every property a JSON Schema object leaves optional, with whether it also accepts null. */
function optionalFields(schema: unknown, path = "$"): { path: string; nullable: boolean }[]
{
  if (Array.isArray(schema)) return schema.flatMap((entry, index) => optionalFields(entry, `${path}[${index}]`));
  if (typeof schema !== "object" || schema === null) return [];
  const node = schema as { properties?: Record<string, unknown>; required?: string[] };
  const own = Object.entries(node.properties ?? {})
    .filter(([key]) => !(node.required ?? []).includes(key))
    .map(([key, field]) => ({ path: `${path}.${key}`, nullable: JSON.stringify(field).includes("\"type\":\"null\"") }));
  return [...own, ...Object.entries(schema).flatMap(([key, value]) => optionalFields(value, `${path}.${key}`))];
}

test("every optional field also accepts null, for models whose provider cannot leave a field out", () =>
{
  const fields = optionalFields(z.toJSONSchema(RichReplyInputSchema));
  assert.ok(fields.length > 20, `${fields.length} optional fields`);
  assert.deepEqual(fields.filter((field) => !field.nullable).map((field) => field.path), []);
});

test("a null field renders as if it were left out; an empty string is still refused", async () =>
{
  const sent = {
    template: "list", title: null, width: null,
    items: [{ text: "Trocar o óleo", detail: null, checked: null }, { text: "Ligar", detail: null, checked: null }],
  } as unknown as RichReplyInput;
  const withNulls = await renderer.render(sent);
  const without = await renderer.render({ template: "list", items: [{ text: "Trocar o óleo" }, { text: "Ligar" }] });
  assert.deepEqual([...withNulls.png], [...without.png]);
  await renderer.render({ template: "chart", title: null, width: null, chart: { type: "bar", categories: ["A"],
    series: [{ name: "S", values: [1] }], valuePrefix: null, valueSuffix: null, horizontal: null, stacked: null } } as unknown as RichReplyInput);
  await assert.rejects(renderer.render({ template: "list", title: "", items: [{ text: "A" }] }), ZodError);
  await assert.rejects(renderer.render({ template: "list", items: [{ text: null }] } as unknown as RichReplyInput), ZodError);
});

const brazil = defineTheme({ locale: "pt-BR" });
const spaced = (texts: string[]) => texts.map((entry) => entry.replace(/\u00a0/g, " "));

test("a chart marked as money shows currency with the cents; a whole axis step drops them (C-070)", () =>
{
  const money = { type: "bar" as const, categories: ["Mercado", "Luz"], currency: "BRL",
    series: [{ name: "Gastos", values: [1515.4, 600] }] };
  const texts = spaced(chartTexts(chartSvg(money, brazil, 640, 360)).map((entry) => entry.text));
  assert.ok(texts.includes("R$ 1.515,40"), texts.join(" | "));
  assert.ok(texts.includes("R$ 600,00"), texts.join(" | "));
  assert.ok(texts.includes("R$ 300"), "a whole axis step: " + texts.join(" | "));
  const whole = spaced(chartTexts(chartSvg({ ...money, series: [{ name: "Gastos", values: [1500, 600] }] }, brazil, 640, 360))
    .map((entry) => entry.text));
  assert.ok(whole.includes("R$ 1.500,00") && whole.includes("R$ 600,00"), whole.join(" | "));
});

test("a chart that is not money keeps its plain numbers (C-070)", () =>
{
  const visits = { type: "bar" as const, categories: ["Jan", "Fev"], valueSuffix: " visitas",
    series: [{ name: "Visitas", values: [3, 4.5] }] };
  const texts = spaced(chartTexts(chartSvg(visits, brazil, 640, 360)).map((entry) => entry.text));
  assert.ok(texts.includes("3 visitas") && texts.includes("4,5 visitas"), texts.join(" | "));
});

test("a table money column shows currency with the cents; other columns keep plain numbers (C-070)", () =>
{
  const price = { label: "Valor", currency: "BRL" };
  const count = { label: "Visitas" };
  assert.deepEqual(spaced([cellText(1515.4, price, brazil), cellText(600, price, brazil), cellText(3, count, brazil),
    cellText("Água", price, brazil)]), ["R$ 1.515,40", "R$ 600,00", "3", "Água"]);
});

test("currency takes an ISO 4217 code; anything else is refused", () =>
{
  assert.throws(() => RichReplyInputSchema.parse({ template: "chart", chart: { type: "bar", categories: ["A"],
    currency: "R$", series: [{ name: "S", values: [1] }] } }), ZodError);
});
