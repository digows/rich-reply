import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { rasterize } from "./raster.ts";

const twemojiDirectory = dirname(createRequire(import.meta.url).resolve("@twemoji/svg/package.json"));
/** The size each emoji is drawn at once, sharp at the largest theme font size on a 2x screen. */
const emojiPixels = 128;
const cache = new Map<string, Promise<string>>();

/** Twemoji's file name for an emoji: its code points in hex, without the variation selector unless joined by ZWJ. */
function fileName(emoji: string): string
{
  const points = [...emoji].map((character) => character.codePointAt(0)!.toString(16));
  return (points.includes("200d") ? points : points.filter((point) => point !== "fe0f")).join("-");
}

async function draw(name: string): Promise<string>
{
  let svg: string;
  try
  {
    svg = readFileSync(join(twemojiDirectory, `${name}.svg`), "utf8");
  }
  catch
  {
    return "";
  }
  const scale = emojiPixels / 36;
  const image = await rasterize(svg, { buffers: [], family: "" }, scale);
  return "data:image/png;base64," + Buffer.from(image.png).toString("base64");
}

/**
 * The bundled color image of an emoji as a PNG data URL, or an empty string when Twemoji has none. Each emoji is drawn
 * once per process and never fetched.
 */
export function emojiImage(emoji: string): Promise<string>
{
  const name = fileName(emoji);
  let image = cache.get(name);
  if (image === undefined)
  {
    image = draw(name);
    cache.set(name, image);
  }
  return image;
}
