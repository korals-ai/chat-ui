import * as XLSX from "xlsx";

import type { TableModel } from "@/lib/chatTable";
import { product, runtimeConfig } from "@/lib/runtimeConfig";

type Brand = { name: string; url: string };

// The install's name and address go on everything a reader takes away (a
// sheet, an image), so the figures keep their source.
function brand(): Brand {
  const p = product();
  const url = p.appUrl || (p.domain ? `https://${p.domain}` : "");
  return { name: p.name, url };
}

export function brandLogoUrl(theme: "light" | "dark"): string | null {
  const mark = runtimeConfig()?.theme?.markUrl;
  return (mark ? mark[theme] : product().logoUrl) || null;
}

const MAX_COLUMN_CHARS = 60;

export function tableSheet(
  model: TableModel,
  stamp: Brand,
  dir: "rtl" | "ltr",
): XLSX.WorkSheet {
  const body = model.rows.map((row) =>
    model.header.map((_, i) => {
      const cell = row[i];
      return cell ? (cell.num ?? cell.text) : null;
    }),
  );
  const sheet = XLSX.utils.aoa_to_sheet([
    [stamp.name || null],
    [stamp.url || null],
    [],
    model.header,
    ...body,
  ]);
  if (stamp.url) {
    sheet.A2 = {
      t: "s",
      v: stamp.url,
      l: { Target: stamp.url, Tooltip: stamp.name },
    };
  }
  sheet["!cols"] = model.header.map((name, i) => ({
    wch: Math.min(
      MAX_COLUMN_CHARS,
      Math.max(name.length, ...model.rows.map((r) => r[i]?.text.length ?? 0)) +
        2,
    ),
  }));
  sheet["!views"] = [{ RTL: dir === "rtl" }];
  return sheet;
}

export function tableXlsxBlob(model: TableModel, dir: "rtl" | "ltr"): Blob {
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, tableSheet(model, brand(), dir), "Table");
  const bytes = XLSX.write(book, {
    bookType: "xlsx",
    type: "array",
  }) as ArrayBuffer;
  return new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

const fileStem = (): string =>
  brand()
    .name.replace(/[\\/:*?"<>|\s]+/g, "-")
    .replace(/^-+|-+$/g, "") || "chat";

export const excelFileName = (): string => `${fileStem()}-table.xlsx`;
export const imageFileName = (): string => `${fileStem()}-chart.png`;

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

type StampStyle = {
  background: string;
  ink: string;
  muted: string;
  fontFamily: string;
  dir: "rtl" | "ltr";
};

const FOOTER_HEIGHT = 64;
const FOOTER_PAD = 24;
const LOGO_HEIGHT = 32;
const GAP = 12;

// The chart image with a footer: logo, name and address of the install.
function stampImage(
  chart: HTMLImageElement,
  stamp: Brand,
  style: StampStyle,
  logo: HTMLImageElement | null,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = chart.width;
  canvas.height = chart.height + FOOTER_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas 2d context unavailable");
  ctx.fillStyle = style.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(chart, 0, 0);

  const top = chart.height;
  const mid = top + FOOTER_HEIGHT / 2;
  const rtl = style.dir === "rtl";
  const step = (w: number) => (rtl ? -(w + GAP) : w + GAP);
  let x = rtl ? canvas.width - FOOTER_PAD : FOOTER_PAD;

  ctx.fillStyle = style.muted;
  ctx.globalAlpha = 0.4;
  ctx.fillRect(FOOTER_PAD, top, canvas.width - 2 * FOOTER_PAD, 1);
  ctx.globalAlpha = 1;

  if (logo && logo.height > 0) {
    const w =
      Math.round((LOGO_HEIGHT * logo.width) / logo.height) || LOGO_HEIGHT;
    ctx.drawImage(logo, rtl ? x - w : x, mid - LOGO_HEIGHT / 2, w, LOGO_HEIGHT);
    x += step(w);
  }
  ctx.textBaseline = "middle";
  ctx.textAlign = rtl ? "right" : "left";
  ctx.direction = style.dir;
  if (stamp.name) {
    ctx.font = `600 16px ${style.fontFamily}`;
    ctx.fillStyle = style.ink;
    ctx.fillText(stamp.name, x, mid);
    x += step(ctx.measureText(stamp.name).width);
  }
  if (stamp.url) {
    ctx.font = `400 14px ${style.fontFamily}`;
    ctx.fillStyle = style.muted;
    ctx.direction = "ltr";
    ctx.fillText(stamp.url.replace(/^https?:\/\//, ""), x, mid);
  }
  return canvas;
}

export async function chartPngBlob(
  chartDataUrl: string,
  style: StampStyle,
  logoUrl: string | null,
): Promise<Blob> {
  const chart = await loadImage(chartDataUrl);
  if (!chart) throw new Error("chart image did not load");
  const logo = logoUrl ? await loadImage(logoUrl) : null;
  const canvas = stampImage(chart, brand(), style, logo);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("png encode failed"))),
      "image/png",
    ),
  );
}
