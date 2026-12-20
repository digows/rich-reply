// Renders 1,000 images and prints memory every 250, to show it stays flat.
import { createRenderer, type RichReplyInput } from "../src/index.ts";

const renderer = createRenderer();
const inputs: readonly RichReplyInput[] = [
  { template: "list", items: Array.from({ length: 8 }, (_, index) => ({ text: `Task ${index} 🛒`, checked: index % 2 === 0 })) },
  { template: "chart", chart: { type: "bar", categories: ["A", "B", "C"], series: [{ name: "S", values: [1, 2, 3] }] } },
];
for (let count = 1; count <= 1000; count += 1)
{
  await renderer.render(inputs[count % inputs.length]!);
  if (count % 250 === 0) console.log(`${count} images rss ${Math.round(process.memoryUsage().rss / 1024 / 1024)} MB`);
}
