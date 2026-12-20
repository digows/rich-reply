import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { initWasm, Resvg } from "@resvg/resvg-wasm";

/**
 * resvg compiled to WebAssembly, loaded once from the installed package. The WebAssembly build frees each image as soon
 * as it is drawn; the native build only frees on a JavaScript garbage collection, which its memory never triggers.
 */
const ready: Promise<void> = initWasm(
  readFileSync(createRequire(import.meta.url).resolve("@resvg/resvg-wasm/index_bg.wasm")),
).catch((error: unknown) =>
{
  // Another library in the same process may have loaded resvg already; that instance serves us too.
  if (!(error instanceof Error) || !error.message.includes("Already initialized")) throw error;
});

/** The fonts resvg draws text with, and the family it uses when an element names none. */
export interface RasterFonts
{
  readonly buffers: readonly Uint8Array[];
  readonly family: string;
}

/** An SVG drawn as PNG bytes at `scale` times its size. */
export async function rasterize(svg: string, fonts: RasterFonts, scale: number): Promise<RasterImage>
{
  await ready;
  const resvg = new Resvg(svg, {
    fitTo: { mode: "zoom", value: scale },
    font: { loadSystemFonts: false, fontBuffers: [...fonts.buffers], defaultFontFamily: fonts.family },
  });
  try
  {
    const image = resvg.render();
    try
    {
      return { png: image.asPng(), width: image.width, height: image.height };
    }
    finally
    {
      image.free();
    }
  }
  finally
  {
    resvg.free();
  }
}

/** PNG bytes and their size in pixels. */
export interface RasterImage
{
  readonly png: Uint8Array;
  readonly width: number;
  readonly height: number;
}
