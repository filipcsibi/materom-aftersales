import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import type { MeasureKey, PdiTypeKey, PdiValues } from "./pdi";

/**
 * Fills in the manufacturer's PDI sheet: the original PDF stays as it is and the values are
 * drawn on top, so the download looks exactly like the paper form, completed.
 *
 * All coordinates are in points measured from the top-left corner of the page, as reported by
 * `pdftotext -bbox` on assets/pdi/PDI_Checklist_RO.pdf. If the template changes, measure again.
 */
type Spot = { page: 0 | 1; x: number; y: number };

const PAGE_HEIGHT = 841.89;
const INK = rgb(0.05, 0.15, 0.5);

/** Top-left corner of the line box of each "□" (7.09 × 7.5 pt). */
const BOX_SIZE = 7.09;
const col = (x: number, page: 0 | 1 = 0) => (y: number): Spot => ({ page, x, y });
const c1 = col(35.68);
const c2 = col(227.54);
const c3 = col(414.63);
const ITEM_BOX: Record<number, Spot> = {
  1: c1(165.2),
  2: c1(195.8),
  3: c1(240.4),
  4: c1(289.4),
  5: c1(310.8),
  6: c1(378.2),
  7: c1(496.2),
  8: c1(526.8),
  9: c1(557.4),
  10: { page: 0, x: 40.38, y: 578.8 },
  11: c2(151.2),
  12: c2(214.2),
  13: c2(263.2),
  14: c2(349.0),
  15: c2(388.8),
  16: c2(486.8),
  17: c2(508.2),
  18: c2(548.0),
  19: c2(578.6),
  20: c2(632.4),
  21: { page: 1, x: 227.54, y: 100.4 },
  22: c3(151.2),
  23: c3(191.0),
  24: c3(230.8),
  25: c3(275.4),
  26: c3(364.2),
  27: c3(394.8),
  28: c3(425.4),
  29: c3(456.0),
  30: c3(477.4),
  31: c3(517.2),
};

const TYPE_BOX: Record<PdiTypeKey, Spot> = {
  port: { page: 0, x: 75.28, y: 125.8 },
  intrare: { page: 0, x: 117.16, y: 125.8 },
  iesire: { page: 0, x: 169.19, y: 125.8 },
  livrare: { page: 0, x: 216.46, y: 125.8 },
};

/** The "___" blanks (11.25 pt wide) for tyre pressure and wheel bolt torque. */
const BLANK_WIDTH = 11.25;
const MEASURE_BLANK: Record<MeasureKey, Spot> = {
  tire_fl: { page: 0, x: 143.74, y: 408.8 },
  tire_fr: { page: 0, x: 128.71, y: 418.0 },
  tire_rl: { page: 0, x: 148.97, y: 430.2 },
  tire_rr: { page: 0, x: 152.77, y: 439.4 },
  torque_fl: { page: 0, x: 283.03, y: 672.2 },
  torque_fr: { page: 1, x: 233.74, y: 66.8 },
  torque_rl: { page: 1, x: 288.26, y: 79.0 },
  torque_rr: { page: 1, x: 233.74, y: 88.2 },
};

/** Value cells of the table at the top: left edge, right edge, top of the text line. */
const HEADER = {
  dealer: { x0: 95.7, x1: 205.7, y: 92.94 },
  model: { x0: 280.0, x1: 391.3, y: 92.94 },
  vin: { x0: 464.4, x1: 572.4, y: 92.94 },
  production_date: { x0: 95.7, x1: 205.7, y: 108.94 },
  mileage: { x0: 280.0, x1: 391.3, y: 108.94 },
  inspection_date: { x0: 464.4, x1: 572.4, y: 108.94 },
};

/** Page 2: the single defect line and the two confirmation boxes. */
const DEFECT_LINE = { y: 164.6, description: { x0: 119.46, x1: 254.46 }, result: { x0: 333.45, x1: 468.45 } };
const SIGN = {
  receipt: { name: { x0: 244.97, x1: 296, y: 221.6 }, date: { x0: 49.5, x1: 140, y: 230.8 } },
  delivery: { name: { x0: 513.08, x1: 570, y: 221.6 }, date: { x0: 324.46, x1: 420, y: 230.8 } },
};
/** Empty part of page 2, used when the defects do not fit on their line. */
const EXTRA = { x0: 22.68, x1: 572.4, top: 300, bottom: 770 };

/** A text line box is 7.5 pt tall; the baseline sits this far below its top. */
const BASELINE = 6.0;

export type PdiPdfInput = { dealerName: string; values: PdiValues };

export async function buildPdiPdf(template: Uint8Array, fontBytes: Uint8Array, input: PdiPdfInput) {
  const pdf = await PDFDocument.load(template);
  pdf.registerFontkit(fontkit);
  // Ligatures come out with a gap after them, so they stay off.
  const font = await pdf.embedFont(fontBytes, { features: { liga: false } });
  const pages = pdf.getPages();
  const { values: v } = input;

  const text = (page: PDFPage, s: string, x: number, top: number, size: number) =>
    page.drawText(s, { x, y: PAGE_HEIGHT - top - BASELINE, size, font, color: INK });

  /** One line between x0 and x1, shrunk (down to `min`) and then cut to fit. */
  const fit = (
    page: PDFPage,
    s: string,
    box: { x0: number; x1: number },
    top: number,
    { size = 8, min = 5, align = "left" as "left" | "center", pad = 3 } = {},
  ) => {
    if (!s) return;
    const width = box.x1 - box.x0 - pad * 2;
    let fs = size;
    while (fs > min && font.widthOfTextAtSize(s, fs) > width) fs -= 0.25;
    let shown = s;
    while (shown.length > 1 && font.widthOfTextAtSize(shown, fs) > width) shown = shown.slice(0, -2) + "…";
    const w = font.widthOfTextAtSize(shown, fs);
    const x = align === "center" ? box.x0 + (box.x1 - box.x0 - w) / 2 : box.x0 + pad;
    text(page, shown, x, top, fs);
  };

  const mark = (spot: Spot, kind: "pass" | "fail") => {
    const page = pages[spot.page];
    // The printed square: its glyph sits a little inside the line box.
    const left = spot.x + 0.55;
    const bottom = PAGE_HEIGHT - spot.y - 6.95;
    const s = BOX_SIZE - 1.1;
    const p = (fx: number, fy: number) => ({ x: left + fx * s, y: bottom + fy * s });
    const stroke = (a: { x: number; y: number }, b: { x: number; y: number }) =>
      page.drawLine({ start: a, end: b, thickness: 1.1, color: INK });
    if (kind === "pass") {
      stroke(p(0.12, 0.5), p(0.4, 0.15));
      stroke(p(0.4, 0.15), p(0.95, 1.05));
    } else {
      stroke(p(0.12, 0.12), p(0.88, 0.88));
      stroke(p(0.12, 0.88), p(0.88, 0.12));
    }
  };

  // Header table
  const day = (d: string) => (d ? d.split("-").reverse().join(".") : "");
  fit(pages[0], input.dealerName, HEADER.dealer, HEADER.dealer.y, { size: 8.5 });
  fit(pages[0], v.model, HEADER.model, HEADER.model.y, { size: 8.5 });
  fit(pages[0], v.vin, HEADER.vin, HEADER.vin.y, { size: 8.5 });
  fit(pages[0], day(v.production_date), HEADER.production_date, HEADER.production_date.y, { size: 8.5 });
  fit(pages[0], v.mileage ? `${v.mileage} km` : "", HEADER.mileage, HEADER.mileage.y, { size: 8.5 });
  fit(pages[0], day(v.inspection_date), HEADER.inspection_date, HEADER.inspection_date.y, { size: 8.5 });

  for (const type of v.inspection_types) mark(TYPE_BOX[type], "pass");
  for (const [no, spot] of Object.entries(ITEM_BOX)) {
    const result = v.results[no];
    if (result) mark(spot, result);
  }

  for (const [key, spot] of Object.entries(MEASURE_BLANK) as [MeasureKey, Spot][]) {
    const value = v.measurements[key];
    if (!value) continue;
    // Sits just above the printed underline, centred on it.
    fit(pages[spot.page], value, { x0: spot.x - 4, x1: spot.x + BLANK_WIDTH + 4 }, spot.y - 1.2, {
      size: 7,
      min: 5,
      align: "center",
      pad: 0,
    });
  }

  // Quality problems: the first one goes on the printed line when it fits there.
  const page2 = pages[1];
  const fitsLine = (s: string, box: { x0: number; x1: number }) =>
    font.widthOfTextAtSize(s, 6) <= box.x1 - box.x0 - 2;
  const [first, ...others] = v.defects;
  let listed = others;
  let firstNo = 2;
  if (first) {
    if (fitsLine(first.description, DEFECT_LINE.description) && fitsLine(first.result, DEFECT_LINE.result)) {
      fit(page2, first.description, DEFECT_LINE.description, DEFECT_LINE.y - 1.2, { size: 7.5, min: 6, pad: 1 });
      fit(page2, first.result, DEFECT_LINE.result, DEFECT_LINE.y - 1.2, { size: 7.5, min: 6, pad: 1 });
    } else {
      fit(page2, "vezi mai jos", DEFECT_LINE.description, DEFECT_LINE.y - 1.2, { size: 7.5, pad: 1 });
      fit(page2, "vezi mai jos", DEFECT_LINE.result, DEFECT_LINE.y - 1.2, { size: 7.5, pad: 1 });
      listed = v.defects;
      firstNo = 1;
    }
  }

  if (listed.length > 0) {
    const size = 7.5;
    const lead = 10;
    const width = EXTRA.x1 - EXTRA.x0;
    let page = page2;
    let top = EXTRA.top;
    const put = (s: string) => {
      if (top > EXTRA.bottom) {
        page = pdf.addPage([595.276, PAGE_HEIGHT]);
        top = 40;
      }
      text(page, s, EXTRA.x0, top, size);
      top += lead;
    };
    put("Statistica problemelor de calitate (continuare)");
    top += 3;
    listed.forEach((d, i) => {
      for (const l of wrap(`${firstNo + i}. Descrierea defecțiunii: ${d.description || "—"}`, font, size, width)) put(l);
      for (const l of wrap(`Proces și rezultat: ${d.result || "—"}`, font, size, width - 10)) put(`    ${l}`);
      top += 4;
    });
  }

  // Confirmations: the specialist's name on the signature line, then the date. A name too
  // long for the short line goes next to the date, where the box has room.
  for (const [spot, name, date] of [
    [SIGN.receipt, v.receipt_inspector, v.receipt_date],
    [SIGN.delivery, v.delivery_inspector, v.delivery_date],
  ] as const) {
    fit(page2, day(date), spot.date, spot.date.y - 1.2, { size: 7.5, pad: 0 });
    if (font.widthOfTextAtSize(name, 6.5) <= spot.name.x1 - spot.name.x0) {
      fit(page2, name, spot.name, spot.name.y - 1.2, { size: 7.5, min: 6.5, pad: 0 });
    } else {
      fit(page2, `Specialist PDI: ${name}`, { x0: spot.date.x0 + 50, x1: spot.name.x1 }, spot.date.y - 1.2, {
        size: 7.5,
        pad: 0,
      });
    }
  }

  pdf.setTitle(`Fișă PDI ${v.vin}`);
  return pdf.save();
}

function wrap(s: string, font: PDFFont, size: number, width: number) {
  const lines: string[] = [];
  let current = "";
  for (const word of s.split(" ")) {
    const next = current ? `${current} ${word}` : word;
    if (current && font.widthOfTextAtSize(next, size) > width) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}
