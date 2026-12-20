// Renders the README's example images from synthetic data into examples/.
import { mkdirSync, writeFileSync } from "node:fs";
import { createRenderer, defineTheme, type RichReplyInput } from "../src/index.ts";

const renderer = createRenderer(defineTheme({ locale: "pt-BR", scale: 2 }));
const examples: Readonly<Record<string, RichReplyInput>> = {
  list: {
    template: "list",
    title: "Compras da semana 🛒",
    items: [
      { text: "Café", detail: "comprado ontem", checked: true },
      { text: "Pão francês", detail: "hoje", checked: false },
      { text: "Remédio da vovó 💊", detail: "amanhã, 9:00", checked: false },
      { text: "Ração do Thor 🐶", checked: false },
    ],
  },
  table: {
    template: "table",
    title: "Orçamentos — infiltração",
    columns: [{ label: "Prestador" }, { label: "Preço", align: "right" }, { label: "Prazo" }],
    rows: [["Hidráulica Exemplo", "R$ 450,00", "2 dias"], ["Reformas Modelo", "R$ 380,00", "5 dias"],
      ["Encanador Fictício", "R$ 520,00", "amanhã"]],
    footnote: "Valores sem material.",
  },
  status: {
    template: "status",
    title: "Vazamento na cozinha",
    status: { label: "Aguardando 2 orçamentos ⏳", tone: "warning" },
    fields: [{ label: "Próximo passo", value: "Visita técnica quinta às 14h" }, { label: "Melhor oferta", value: "R$ 380,00" }],
    sections: [{ heading: "Prestadores", items: ["Hidráulica Exemplo — respondeu", "Reformas Modelo — sem resposta"] }],
    footer: "Atualizado hoje às 10:42",
  },
  "chart-bar": {
    template: "chart",
    title: "Gastos com mercado",
    chart: { type: "bar", categories: ["Ago", "Set", "Out", "Nov", "Dez"], series: [{ name: "Mercado", values: [320, 410, 280, 515, 390] }], valuePrefix: "R$ " },
  },
  "chart-line": {
    template: "chart",
    title: "Contas da casa",
    chart: { type: "line", categories: ["Ago", "Set", "Out", "Nov", "Dez"], series: [{ name: "Luz", values: [180, 210, 195, 240, 260] }, { name: "Água", values: [90, 85, 110, 95, 100] }], valuePrefix: "R$ " },
  },
  "chart-pie": {
    template: "chart",
    title: "Para onde foi o dinheiro",
    chart: { type: "pie", categories: ["Mercado", "Contas", "Transporte", "Lazer"], series: [{ name: "Dezembro", values: [390, 360, 150, 120] }], valuePrefix: "R$ " },
  },
  layout: {
    template: "layout",
    root: { type: "column", gap: "lg", children: [
      { type: "row", align: "center", justify: "between", children: [
        { type: "text", text: "Resumo do dia ☀️", size: "xl", weight: "bold" },
        { type: "badge", text: "3 pendências", tone: "info" },
      ] },
      { type: "row", gap: "md", children: [
        { type: "column", background: "surface", grow: true, children: [{ type: "text", text: "Hoje", color: "muted", size: "sm" }, { type: "text", text: "2", size: "xl", weight: "bold" }] },
        { type: "column", background: "danger", grow: true, children: [{ type: "text", text: "Atrasadas", color: "danger", size: "sm" }, { type: "text", text: "1", size: "xl", weight: "bold", color: "danger" }] },
      ] },
      { type: "divider" },
      { type: "list", items: [{ text: "Pagar a conta de luz", detail: "vence hoje" }, { text: "Ligar para o encanador", detail: "atrasada desde ontem" }] },
    ] },
  },
};

mkdirSync(new URL("../examples/", import.meta.url), { recursive: true });
for (const [name, input] of Object.entries(examples))
{
  const image = await renderer.render(input);
  writeFileSync(new URL(`../examples/${name}.png`, import.meta.url), image.png);
  console.log(`${name}.png ${image.width}x${image.height} ${image.png.length} bytes`);
}
