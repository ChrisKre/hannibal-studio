/** Hand-written PDFs for the library tests: invented words only, no package needed to make them. */

/** A piece of text set where and as large as given (points from the bottom left), as a plan's label is. */
export interface Placed {
  text: string;
  x: number;
  y: number;
  size: number;
}

/**
 * A minimal PDF: one page per entry, each line of text set in Helvetica at 10 points, 14 apart from the top, or
 * where a `Placed` says. An empty entry is a page without text.
 */
export function makePdf(pages: (string | Placed)[][]): Buffer {
  const objects: string[] = [];
  const add = (body: string): number => objects.push(body);
  add("<< /Type /Catalog /Pages 2 0 R >>");
  add(""); // pages, filled in below
  const font = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const kids: number[] = [];
  for (const lines of pages) {
    const ops = lines
      .map((l, i) => {
        const { text, x, y, size } = typeof l === "string" ? { text: l, x: 40, y: 780 - i * 14, size: 10 } : l;
        return `BT /F1 ${size} Tf ${x} ${y} Td (${text.replace(/[()\\]/g, "\\$&")}) Tj ET`;
      })
      .join("\n");
    const content = add(`<< /Length ${Buffer.byteLength(ops)} >>\nstream\n${ops}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${content} 0 R >>`));
  }
  objects[1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${kids.length} >>`;
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(out));
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out);
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}


/**
 * A scanned book: one JPEG per page and no text layer, as a scanner or a web reader's print makes it. Each entry's
 * lines are drawn in black on white with @napi-rs/canvas; an empty entry is a blank page.
 */
export async function makeScanPdf(pages: string[][]): Promise<Buffer> {
  const { createCanvas } = await import("@napi-rs/canvas");
  const [w, h] = [1240, 1754]; // A4 at 150 dots per inch
  const parts: (string | Buffer)[] = [];
  const objects: (string | Buffer)[] = [];
  const add = (body: string | Buffer): number => objects.push(body);
  add("<< /Type /Catalog /Pages 2 0 R >>");
  add("");
  const kids: number[] = [];
  for (const lines of pages) {
    const canvas = createCanvas(w, h);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#000";
    ctx.font = "30px serif";
    lines.forEach((l, i) => ctx.fillText(l, 110, 150 + i * 46));
    const jpeg = canvas.toBuffer("image/jpeg");
    const image = add(Buffer.concat([Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, "latin1"), jpeg, Buffer.from("\nendstream", "latin1")]));
    const ops = "q 595 0 0 842 0 0 cm /Im0 Do Q";
    const content = add(`<< /Length ${ops.length} >>\nstream\n${ops}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 ${image} 0 R >> >> /Contents ${content} 0 R >>`));
  }
  objects[1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${kids.length} >>`;
  let size = 0;
  const push = (b: string | Buffer): void => {
    const buf = typeof b === "string" ? Buffer.from(b, "latin1") : b;
    parts.push(buf);
    size += buf.length;
  };
  push("%PDF-1.4\n");
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(size);
    push(`${i + 1} 0 obj\n`);
    push(body);
    push("\nendobj\n");
  });
  const xref = size;
  push(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`);
  push(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return Buffer.concat(parts as Buffer[]);
}
