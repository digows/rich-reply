# rich-reply: chart, table and list images for AI agents and chatbots on WhatsApp, Telegram, SMS, Signal, Slack and Discord

**Turn LLM and AI agent output into PNG images (tables, lists, charts, status cards) that a chatbot can send on
WhatsApp, Telegram, SMS/MMS, Signal, Slack or Discord.** Most chat channels can't show a chart from text, and on
WhatsApp, SMS, Signal and Telegram a Markdown table arrives as rows of pipes and dashes. rich-reply renders lists,
tables, status cards, charts (bar, line, pie) and free layouts as phone-sized PNG images, in-process in Node.js.

- **No browser, no Puppeteer, no Playwright, no headless Chrome.** Layout by [Satori](https://github.com/vercel/satori),
  charts by [Apache ECharts](https://echarts.apache.org) server-side rendering, rasterized by
  [resvg](https://github.com/linebender/resvg) in WebAssembly.
- **No network at runtime.** Fonts and the full color emoji set (Twemoji) ship with the package.
- **One theme for everything.** Set your brand's colors, font and spacing once. Every template, chart and free
  layout follows it.
- **Built for LLM tool calls.** Every input is a strict [Zod](https://zod.dev) schema with descriptions you can
  hand to a model as a tool's input schema. Invalid input fails with the field that is wrong.
- **Small output.** Most images render in 25–160 ms on a server and weigh under 45 KB at 720 px wide.

<table>
  <tr>
    <td><img src="examples/chat-whatsapp.png" width="400" alt="A checklist image with color emoji sent by an AI assistant in a WhatsApp-style chat, with a short caption"></td>
    <td><img src="examples/chat-telegram.png" width="400" alt="A bar chart image of monthly grocery spending in a Telegram-style chat, with a short caption"></td>
  </tr>
  <tr>
    <td><img src="examples/chat-sms.png" width="400" alt="A table image comparing three quotes in an SMS/MMS-style chat, with a short caption"></td>
    <td><img src="examples/chat-signal.png" width="400" alt="A status card image for a household repair in a Signal-style chat, with a short caption"></td>
  </tr>
</table>

<sub>Mockups with synthetic data, in generic chat styles. The examples are in Portuguese to show accented text.</sub>

## Install

```sh
npm install rich-reply
```

Node.js 20 or later. Pure JavaScript and WebAssembly: no native build step, no system fonts, no Chrome download.
Tested on Linux x64 (Debian and Alpine, in containers) and macOS on Apple silicon. Not yet tested on Windows.

## Quick start

```ts
import { writeFileSync } from "node:fs";
import { createRenderer } from "rich-reply";

const renderer = createRenderer();

const image = await renderer.table({
  title: "Quotes for the leak",
  columns: [{ label: "Provider" }, { label: "Price", align: "right" }, { label: "When" }],
  rows: [
    ["Example Plumbing", "$450", "in 2 days"],
    ["Sample Repairs", "$380", "in 5 days"],
  ],
});

writeFileSync("quotes.png", image.png); // image.png is a Uint8Array; image.mimeType is "image/png"
```

Send `image.png` through your channel's media upload, with a short text that carries the main point. The text can
be searched and quoted, and it still informs if the image doesn't load.

## Templates

You supply the data; the template decides the look.

| Template | Use it for | Example |
| --- | --- | --- |
| `list` | To-dos, checklists, shopping lists, steps. A check mark when items say `checked`, bullets otherwise. Optional detail line. | [list.png](examples/list.png) |
| `table` | Comparisons, quotes, schedules, statements. Columns size to their content; numbers follow the theme's locale. | [table.png](examples/table.png) |
| `status` | The state of a ticket, order, case or task: a highlighted status, key fields and short sections. | [status.png](examples/status.png) |
| `chart` | `bar` (vertical, horizontal, stacked), `line` and `pie` charts with value labels, prefixes and suffixes such as `$` or `%`. | [bar](examples/chart-bar.png) · [line](examples/chart-line.png) · [pie](examples/chart-pie.png) |

```ts
await renderer.list({
  title: "Groceries 🛒",
  items: [
    { text: "Coffee", checked: true },
    { text: "Bread", detail: "today", checked: false },
  ],
});

await renderer.status({
  title: "Kitchen leak",
  status: { label: "Waiting for 2 quotes ⏳", tone: "warning" },
  fields: [{ label: "Next step", value: "Technician visit Thursday 2 pm" }],
  sections: [{ heading: "Providers", items: ["Example Plumbing: replied", "Sample Repairs: no answer"] }],
});

await renderer.chart({
  title: "Grocery spending",
  chart: {
    type: "bar",
    categories: ["Aug", "Sep", "Oct", "Nov", "Dec"],
    series: [{ name: "Groceries", values: [320, 410, 280, 515, 390] }],
    valuePrefix: "$",
  },
});
```

## Free layout

For content no template fits, describe the image as a tree of components: `column`, `row`, `text`, `badge`,
`divider`, `spacer`, `list`, `table` and `chart`. Colors, sizes and spacing are the theme's names (`"muted"`,
`"danger"`, `"lg"`), never raw values, so a model-written layout still matches your brand.

```ts
await renderer.layout({
  root: {
    type: "column",
    gap: "lg",
    children: [
      {
        type: "row",
        justify: "between",
        align: "center",
        children: [
          { type: "text", text: "Today ☀️", size: "xl", weight: "bold" },
          { type: "badge", text: "3 open", tone: "info" },
        ],
      },
      {
        type: "row",
        children: [
          { type: "column", background: "surface", grow: true, children: [{ type: "text", text: "Due today", color: "muted", size: "sm" }, { type: "text", text: "2", size: "xl", weight: "bold" }] },
          { type: "column", background: "danger", grow: true, children: [{ type: "text", text: "Overdue", color: "danger", size: "sm" }, { type: "text", text: "1", size: "xl", weight: "bold", color: "danger" }] },
        ],
      },
      { type: "divider" },
      { type: "list", items: [{ text: "Pay the electricity bill", detail: "due today" }] },
    ],
  },
});
```

[layout.png](examples/layout.png) shows the result.

## Theme

A theme sets the width, pixel density, locale, font, colors, font sizes, spacing and corner radius of every image.
The library ships `defaultTheme`: light, Inter, 720 px wide, sized to read on a phone. Override only what you need:

```ts
import { createRenderer, defineTheme } from "rich-reply";

const renderer = createRenderer(
  defineTheme({
    locale: "pt-BR",
    scale: 2, // 1440 px wide PNGs for sharp text on high-density screens
    fonts: { family: "Brand Sans", regular: "/path/BrandSans-Regular.ttf", bold: "/path/BrandSans-Bold.ttf" },
    colors: { accent: "#7c3aed", chart: ["#7c3aed", "#0891b2", "#f59e0b"] },
  }),
);
```

Create one renderer per theme when your application starts, and reuse it: fonts load once. A request may set its
own `width` (320–1280); everything else comes from the theme.

## Using it from an AI agent (LLM tool calling)

Works with OpenAI, Claude, the Vercel AI SDK, Mastra, LangChain and MCP servers: the schemas are Zod schemas, and
`z.toJSONSchema` turns them into the JSON Schema every tool-calling API takes. Give the model one tool per template,
or one tool for all of them with `RichReplyInputSchema`. Some providers (OpenAI function calling, for one) require an
object at the root of a tool schema, so wrap the union in a property:

```ts
import { createRenderer, RichReplyInputSchema } from "rich-reply";
import { z } from "zod";

const renderer = createRenderer();
const name = "send_image_reply";
const description = "Send structured data as an image: a list, table, status card, chart or free layout. Always send a short text with it.";
const inputSchema = z.toJSONSchema(z.object({ image: RichReplyInputSchema }));

// Claude (Anthropic Messages API)
const claudeTool = { name, description, input_schema: inputSchema };
// OpenAI (Chat Completions)
const openAiTool = { type: "function", function: { name, description, parameters: inputSchema } };
// Vercel AI SDK, Mastra and LangChain take the Zod schema itself: z.object({ image: RichReplyInputSchema })

// When the model calls the tool:
async function run(input: { image: unknown }) {
  const image = await renderer.render(RichReplyInputSchema.parse(input.image));
  const mediaId = await uploadToYourChannel(image.png, image.mimeType); // your channel's media API
  return { mediaId, width: image.width, height: image.height }; // return a reference, not the bytes
}
```

Every optional field also accepts `null`, meaning "left out", because some providers' tool calling cannot leave a
field out; `render` drops nulls before validating, and an empty string is still refused.

Keep the PNG out of the model's context: store it, send it, and give the model a reference. The PNG is a plain
buffer, so any channel that accepts an image sends it: Baileys or the WhatsApp Cloud API, the Telegram Bot API, an
MMS gateway, Signal, Slack or Discord.

## API

| Export | What it is |
| --- | --- |
| `createRenderer(theme?)` | A `Renderer` for one theme, `defaultTheme` when omitted. |
| `renderer.render(input)` | Renders any `RichReplyInput` (`template`: `list`, `table`, `status`, `chart` or `layout`). Resolves to `{ png, mimeType, width, height }`. |
| `renderer.list / table / status / chart / layout(input)` | The same, one method per template. |
| `defaultTheme`, `defineTheme(overrides, base?)` | The shipped theme, and a theme built from it with some fields replaced. |
| `ListSchema`, `TableSchema`, `StatusSchema`, `ChartSchema`, `LayoutSchema`, `RichReplyInputSchema`, `LayoutNodeSchema`, `ChartDataSchema` | Zod schemas of every input. |
| `Theme`, `RichReplyInput`, `LayoutNode`, … | TypeScript types. |

Invalid input rejects with a `ZodError` naming the field. Rendering never fetches anything.

## Performance

Measured on a Linux x64 server (Debian), Node.js 24, default theme, median of 20 renders after the first image:

| Image | Median | Size |
| --- | --- | --- |
| Status card | 24 ms | 20 KB |
| Checklist with 8 items and emoji | 65 ms | 44 KB |
| Table with 10 rows | 157 ms | 39 KB |
| Bar, line or pie chart | 102–122 ms | 18–26 KB |

On Alpine (musl) the same renders took about 1.3–1.8× as long. The first image takes about 300 ms while fonts
and WebAssembly load. Each emoji is drawn once per process and cached. The process's memory levels off at about 400 MB over thousands of images. The production install is about
100 MB, most of it ECharts and the emoji set. `node scripts/bench.ts` reproduces these numbers.

## FAQ

**Why not Puppeteer or Playwright?** A headless browser is a 150+ MB download, a separate process and seconds of
startup. rich-reply runs inside your process and needs no system packages.

**Why not just send Markdown?** No chat channel renders a Markdown table or chart. The table arrives as pipes and
dashes, and wide tables wrap into noise on a phone. SMS shows no formatting at all.

**Which chat channels does it work with?** Any channel that accepts an image upload: the WhatsApp Business
Platform, Telegram bots, MMS through your SMS provider, Signal and others. rich-reply only makes the PNG. Your
channel's API sends it.

**Do I need an AI model to use it?** No. It's a plain function from data to PNG. The Zod schemas just make it easy
to expose as an LLM tool.

**Can I use emoji in chart labels?** Not yet. Emoji work everywhere else: titles, items, cells, badges and text.

**Which languages render?** Any text in the bundled Inter font (Latin, Greek, Cyrillic) with accents. For other
scripts, set a font that covers them in your theme.

## License

MIT. Bundled fonts and emoji keep their own licenses; see [NOTICE.md](NOTICE.md).
