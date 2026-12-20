import { fileURLToPath } from "node:url";

/** How a status, badge or highlight reads: each tone has its own background and text color. */
export type Tone = "info" | "success" | "warning" | "danger" | "neutral";

export const tones: readonly Tone[] = ["info", "success", "warning", "danger", "neutral"];

/** A background and the text color that reads on it. */
export interface ToneColors
{
  readonly background: string;
  readonly text: string;
}

/** The font every image uses: one family, a regular and a bold TTF or OTF file. */
export interface ThemeFonts
{
  readonly family: string;
  readonly regular: string;
  readonly bold: string;
}

/** Every color an image uses. Charts take their series colors from `chart`, in order. */
export interface ThemeColors
{
  readonly background: string;
  readonly surface: string;
  readonly text: string;
  readonly mutedText: string;
  readonly border: string;
  readonly accent: string;
  readonly accentText: string;
  readonly tones: Readonly<Record<Tone, ToneColors>>;
  readonly chart: readonly string[];
}

/** Font sizes in pixels, from the smallest note to the title. */
export interface ThemeFontSizes
{
  readonly xs: number;
  readonly sm: number;
  readonly md: number;
  readonly lg: number;
  readonly xl: number;
}

/** Spacing in pixels: the image's outer padding and the gaps between blocks and rows. */
export interface ThemeSpacing
{
  readonly padding: number;
  readonly sm: number;
  readonly md: number;
  readonly lg: number;
}

/**
 * The look of every image a renderer draws: templates, charts and the defaults of a free layout. An application sets
 * it once, with `createRenderer(theme)`.
 */
export interface Theme
{
  /** The image width in CSS pixels; the height always fits the content. */
  readonly width: number;
  /** The pixel density of the PNG: 2 draws a 720-pixel-wide layout as 1440 pixels. */
  readonly scale: number;
  /** The locale numbers are formatted in, such as `pt-BR`. */
  readonly locale: string;
  readonly fonts: ThemeFonts;
  readonly colors: ThemeColors;
  readonly fontSize: ThemeFontSizes;
  readonly spacing: ThemeSpacing;
  /** The corner radius of cards, badges and highlighted blocks. */
  readonly radius: number;
}

/** A partial theme: any field left out keeps the base theme's value. */
export interface ThemeOverrides
{
  readonly width?: number;
  readonly scale?: number;
  readonly locale?: string;
  readonly fonts?: Partial<ThemeFonts>;
  readonly colors?: Partial<Omit<ThemeColors, "tones">> & { readonly tones?: Partial<Record<Tone, ToneColors>> };
  readonly fontSize?: Partial<ThemeFontSizes>;
  readonly spacing?: Partial<ThemeSpacing>;
  readonly radius?: number;
}

const bundledFont = (file: string): string => fileURLToPath(new URL(`../fonts/${file}`, import.meta.url));

/** The theme the library ships: light, Inter, sized to read on a phone screen. */
export const defaultTheme: Theme = {
  width: 720,
  scale: 1,
  locale: "en-US",
  fonts: { family: "Inter", regular: bundledFont("Inter-Regular.ttf"), bold: bundledFont("Inter-Bold.ttf") },
  colors: {
    background: "#ffffff",
    surface: "#f3f4f6",
    text: "#111827",
    mutedText: "#6b7280",
    border: "#e5e7eb",
    accent: "#2563eb",
    accentText: "#ffffff",
    tones: {
      info: { background: "#dbeafe", text: "#1e40af" },
      success: { background: "#dcfce7", text: "#166534" },
      warning: { background: "#fef3c7", text: "#92400e" },
      danger: { background: "#fee2e2", text: "#991b1b" },
      neutral: { background: "#f3f4f6", text: "#374151" },
    },
    chart: ["#2563eb", "#16a34a", "#f59e0b", "#dc2626", "#7c3aed", "#0891b2", "#db2777", "#65a30d"],
  },
  fontSize: { xs: 18, sm: 21, md: 25, lg: 30, xl: 36 },
  spacing: { padding: 32, sm: 8, md: 16, lg: 24 },
  radius: 12,
};

/** A theme built from a base theme with some fields replaced, such as a brand's colors and font. */
export function defineTheme(overrides: ThemeOverrides, base: Theme = defaultTheme): Theme
{
  const colors = overrides.colors ?? {};
  return {
    width: overrides.width ?? base.width,
    scale: overrides.scale ?? base.scale,
    locale: overrides.locale ?? base.locale,
    fonts: { ...base.fonts, ...overrides.fonts },
    colors: { ...base.colors, ...colors, tones: { ...base.colors.tones, ...colors.tones } },
    fontSize: { ...base.fontSize, ...overrides.fontSize },
    spacing: { ...base.spacing, ...overrides.spacing },
    radius: overrides.radius ?? base.radius,
  };
}
