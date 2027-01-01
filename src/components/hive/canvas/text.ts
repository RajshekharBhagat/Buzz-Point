type Wrapped = { size: number; lines: string[] };

/** Fits titles into cells and remembers how, because measuring text is slow. */
export class TextFitter {
  private known = new Map<string, Wrapped>();
  constructor(private family: string) {}

  /** Call when the web font has arrived: its letters have other widths. */
  forget() {
    this.known.clear();
  }

  font(size: number) {
    return `700 ${size}px ${this.family}`;
  }

  /** `size` is a share of the cell's radius. */
  fit(g: CanvasRenderingContext2D, text: string): Wrapped {
    const known = this.known.get(text);
    if (known) return known;
    if (this.known.size > 800) this.known.clear();
    g.font = this.font(100);
    const parts = text.split(/(?<=-)| /);
    for (let size = 0.21; ; size -= 0.01) {
      const width = 136 / size;
      const lines: string[] = [];
      let line = "";
      for (const part of parts) {
        const longer = line ? line + (line.endsWith("-") ? "" : " ") + part : part;
        if (line && g.measureText(longer).width > width) {
          lines.push(line);
          line = part;
        } else line = longer;
      }
      lines.push(line);
      const smallest = size < 0.125;
      const fits = lines.length * size * 1.15 < 1.08 && lines.every((l) => g.measureText(l).width <= width);
      if (!fits && !smallest) continue;
      // a very long title is cut, the full one is in the list
      const room = Math.floor(1.2 / (size * 1.15));
      if (lines.length > room) {
        lines.length = room;
        lines[room - 1] = lines[room - 1].replace(/[\s.,:;]+$/, "") + "…";
      }
      const wrapped = { size, lines };
      this.known.set(text, wrapped);
      return wrapped;
    }
  }

  /** A small flag with text. It stays inside `left` and `right`. */
  flag(g: CanvasRenderingContext2D, x: number, y: number, text: string, colour: string, left: number, right: number, size = 13) {
    g.font = this.font(size);
    const most = right - left - 8;
    while (g.measureText(text).width + size * 0.77 > most && text.length > 4) text = text.replace(/…$/, "").slice(0, -1).trimEnd() + "…";
    const w = g.measureText(text).width + size * 0.77;
    const middle = Math.max(left + w / 2 + 4, Math.min(right - w / 2 - 4, x));
    g.fillStyle = colour;
    g.fillRect(middle - w / 2, y, w, size * 1.46);
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, middle, y + size * 0.77);
  }
}
