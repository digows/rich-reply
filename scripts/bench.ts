// Measures render latency and memory: one cold render, then warm renders of every template.
import { createRenderer, type RichReplyInput } from "../src/index.ts";

const inputs: readonly RichReplyInput[] = [
  { template: "list", title: "Hoje ✅", items: Array.from({ length: 8 }, (_, index) => ({ text: `Tarefa ${index + 1} 🛒`, detail: "amanhã, 9:00", checked: index % 2 === 0 })) },
  { template: "table", columns: [{ label: "Prestador" }, { label: "Preço", align: "right" }, { label: "Prazo" }], rows: Array.from({ length: 10 }, (_, index) => [`Prestador ${index + 1}`, 100 + index * 37.5, `${index + 1} dias`]) },
  { template: "status", title: "Infiltração", status: { label: "Aguardando ⏳", tone: "warning" }, fields: [{ label: "Próximo passo", value: "Visita quinta às 14h" }], sections: [{ heading: "Prestadores", items: ["A — respondeu", "B — sem resposta"] }] },
  { template: "chart", chart: { type: "bar", categories: ["Ago", "Set", "Out", "Nov", "Dez"], series: [{ name: "Mercado", values: [320, 410, 280, 515, 390] }], valuePrefix: "R$ " } },
  { template: "chart", chart: { type: "line", categories: ["Ago", "Set", "Out", "Nov", "Dez"], series: [{ name: "Luz", values: [180, 210, 195, 240, 260] }, { name: "Água", values: [90, 85, 110, 95, 100] }] } },
  { template: "chart", chart: { type: "pie", categories: ["Mercado", "Contas", "Transporte"], series: [{ name: "Dez", values: [390, 360, 150] }] } },
];
const rounds = Number(process.argv[2] ?? 20);
const mb = (bytes: number) => `${Math.round(bytes / 1024 / 1024)} MB`;
console.log(`rss at start ${mb(process.memoryUsage().rss)}`);
const coldStart = performance.now();
const renderer = createRenderer();
await renderer.render(inputs[0]!);
console.log(`cold (fonts + first image) ${Math.round(performance.now() - coldStart)} ms`);
for (const input of inputs)
{
  const times: number[] = [];
  let size = 0;
  for (let round = 0; round < rounds; round += 1)
  {
    const start = performance.now();
    const image = await renderer.render(input);
    times.push(performance.now() - start);
    size = image.png.length;
  }
  times.sort((a, b) => a - b);
  const name = input.template === "chart" ? `chart ${input.chart.type}` : input.template;
  console.log(`${name.padEnd(10)} p50 ${times[Math.floor(rounds / 2)]!.toFixed(1)} ms  p95 ${times[Math.floor(rounds * 0.95)]!.toFixed(1)} ms  ${Math.round(size / 1024)} KB`);
}
console.log(`rss after ${rounds * inputs.length + 1} images ${mb(process.memoryUsage().rss)}`);
