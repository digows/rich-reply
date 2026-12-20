/** A CSS style object as Satori reads it. */
export type Style = Readonly<Record<string, string | number>>;

/** One node of the tree Satori lays out: a `div`, an `img` or text. Satori takes this shape without React. */
export interface Element
{
  readonly type: "div" | "img";
  readonly props: {
    readonly style?: Style;
    readonly src?: string;
    readonly width?: number;
    readonly height?: number;
    readonly children?: readonly (Element | string)[] | string;
  };
}

/** A flex box: every box is `display: flex`, as Satori requires for a box with several children. */
export function box(style: Style, children: readonly (Element | string | null)[] = []): Element
{
  const kept = children.filter((child): child is Element | string => child !== null);
  return { type: "div", props: { style: { display: "flex", ...style }, children: kept } };
}

/** A run of text that wraps inside its box. */
export function text(value: string, style: Style): Element
{
  return { type: "div", props: { style: { display: "flex", flexShrink: 1, minWidth: 0, ...style }, children: value } };
}

/** An embedded image, such as a chart's SVG as a data URL. */
export function image(src: string, width: number, height: number): Element
{
  return { type: "img", props: { src, width, height, style: { width, height } } };
}
