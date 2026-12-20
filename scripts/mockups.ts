// Renders the README's chat mockups: example images inside generic chat bubbles of plain-text messaging apps.
// Synthetic data only. The bubbles imitate no app's branding; they show how a PNG reply reads on a phone.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import satori, { type Font } from "satori";
import type { ReactNode } from "react";
import { box, type Element, image, text } from "../src/element.ts";
import { rasterize } from "../src/raster.ts";
import { defaultTheme } from "../src/theme.ts";

interface ChatStyle
{
  readonly file: string;
  readonly app: string;
  readonly background: string;
  readonly header: string;
  readonly headerText: string;
  readonly bubble: string;
  readonly bubbleText: string;
  readonly meta: string;
  readonly radius: number;
}

interface Bubble
{
  readonly image: string;
  readonly caption: string;
  readonly question: string;
}

const styles: readonly ChatStyle[] = [
  { file: "chat-whatsapp", app: "WhatsApp", background: "#efeae2", header: "#075e54", headerText: "#ffffff", bubble: "#ffffff", bubbleText: "#111b21", meta: "#667781", radius: 10 },
  { file: "chat-telegram", app: "Telegram", background: "#d7e3c7", header: "#517da2", headerText: "#ffffff", bubble: "#ffffff", bubbleText: "#000000", meta: "#8a9aa9", radius: 14 },
  { file: "chat-sms", app: "SMS / MMS", background: "#ffffff", header: "#f6f6f6", headerText: "#111111", bubble: "#e9e9eb", bubbleText: "#111111", meta: "#8e8e93", radius: 18 },
  { file: "chat-signal", app: "Signal", background: "#ffffff", header: "#ffffff", headerText: "#1b1b1b", bubble: "#e9e9e9", bubbleText: "#1b1b1b", meta: "#6b6b6b", radius: 18 },
];

const bubbles: Readonly<Record<string, Bubble>> = {
  "chat-whatsapp": { image: "list", caption: "3 pendências hoje; a mais urgente é o remédio da vovó às 9:00.", question: "me mostra minhas pendências" },
  "chat-telegram": { image: "chart-bar", caption: "Novembro foi o mês mais caro: R$ 515.", question: "quanto gastei de mercado?" },
  "chat-sms": { image: "table", caption: "Reformas Modelo tem o melhor preço: R$ 380.", question: "compare os orçamentos" },
  "chat-signal": { image: "status", caption: "Visita técnica quinta às 14h; faltam 2 orçamentos.", question: "como está o vazamento?" },
};

const phoneWidth = 440;
const imageWidth = 320;
const png = (name: string): { url: string; height: number } =>
{
  const bytes = readFileSync(new URL(`../examples/${name}.png`, import.meta.url));
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  return { url: "data:image/png;base64," + bytes.toString("base64"), height: Math.round((height / width) * imageWidth) };
};

function phone(style: ChatStyle, bubble: Bubble): Element
{
  const picture = png(bubble.image);
  const meta = { fontSize: 13, color: style.meta };
  return box({ flexDirection: "column", width: phoneWidth, backgroundColor: style.background, fontFamily: "Inter" }, [
    box({ alignItems: "center", gap: 12, padding: "14px 16px", backgroundColor: style.header,
      borderBottom: style.header === "#ffffff" || style.header === "#f6f6f6" ? "1px solid #e5e5e5" : "none" }, [
      box({ width: 36, height: 36, borderRadius: 18, backgroundColor: "#9ca3af", alignItems: "center", justifyContent: "center" },
        [text("A", { fontSize: 18, fontWeight: 700, color: "#ffffff" })]),
      box({ flexDirection: "column" }, [
        text("Assistant", { fontSize: 17, fontWeight: 700, color: style.headerText }),
        text(`${style.app} · example`, { fontSize: 12, color: style.headerText, opacity: 0.75 }),
      ]),
    ]),
    box({ flexDirection: "column", gap: 8, padding: 14 }, [
      box({ alignSelf: "flex-end", maxWidth: 300, padding: "8px 12px", borderRadius: style.radius,
        backgroundColor: style.app === "WhatsApp" ? "#d9fdd3" : style.app === "Telegram" ? "#effdde" : "#1f7aff" }, [
        text(bubble.question, { fontSize: 15, color: style.app === "WhatsApp" || style.app === "Telegram" ? style.bubbleText : "#ffffff" }),
      ]),
      box({ alignSelf: "flex-start", flexDirection: "column", gap: 6, padding: 4, borderRadius: style.radius,
        backgroundColor: style.bubble, boxShadow: "0 1px 1px rgba(0,0,0,0.12)" }, [
        box({ borderRadius: style.radius - 3, overflow: "hidden" }, [image(picture.url, imageWidth, picture.height)]),
        box({ flexDirection: "column", maxWidth: imageWidth, padding: "0 8px 6px 8px" }, [
          text(bubble.caption, { fontSize: 15, color: style.bubbleText }),
          text("09:41", { ...meta, alignSelf: "flex-end" }),
        ]),
      ]),
    ]),
  ]);
}

const fonts: Font[] = [
  { name: "Inter", data: readFileSync(defaultTheme.fonts.regular), weight: 400, style: "normal" },
  { name: "Inter", data: readFileSync(defaultTheme.fonts.bold), weight: 700, style: "normal" },
];
mkdirSync(new URL("../examples/", import.meta.url), { recursive: true });
for (const style of styles)
{
  const svg = await satori(phone(style, bubbles[style.file]!) as unknown as ReactNode, { width: phoneWidth, fonts });
  const out = await rasterize(svg, { buffers: [], family: "" }, 2);
  writeFileSync(new URL(`../examples/${style.file}.png`, import.meta.url), out.png);
  console.log(`${style.file}.png ${out.width}x${out.height} ${Math.round(out.png.length / 1024)} KB`);
}
