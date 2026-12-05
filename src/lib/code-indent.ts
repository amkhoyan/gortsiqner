/**
 * Re-indent C-style code ({ } [ ] ( ) blocks) — JavaScript, TypeScript, Java,
 * C++, Go, Rust, PHP. It fixes indentation only; it does not reflow lines.
 * Brackets inside strings, template literals and comments are ignored.
 */
export function reindentBraces(code: string, indent = "  "): string {
  const lines = code.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  let depth = 0;
  let inBlockComment = false;
  let inTemplate = false;

  for (const raw of lines) {
    const line = raw.trim();
    if (inTemplate) {
      // Inside a multi-line template literal: keep the line exactly as written.
      out.push(raw);
    }
    // Count leading closers so "}" / "})" lines dedent themselves.
    let leadingClose = 0;
    if (!inBlockComment && !inTemplate) {
      for (const ch of line) {
        if (ch === "}" || ch === "]" || ch === ")") leadingClose++;
        else break;
      }
    }
    const lineDepth = Math.max(0, depth - leadingClose);
    const wasTemplate = inTemplate;

    let quote: string | null = inTemplate ? "`" : null;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      const next = line[i + 1];
      if (inBlockComment) {
        if (ch === "*" && next === "/") {
          inBlockComment = false;
          i++;
        }
        continue;
      }
      if (quote) {
        if (ch === "\\") i++;
        else if (ch === quote) quote = null;
        continue;
      }
      if (ch === "/" && next === "/") break;
      if (ch === "#" && i === 0) break; // preprocessor / PHP comment line
      if (ch === "/" && next === "*") {
        inBlockComment = true;
        i++;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === "`") {
        quote = ch;
        continue;
      }
      if (ch === "{" || ch === "[" || ch === "(") depth++;
      else if (ch === "}" || ch === "]" || ch === ")") depth = Math.max(0, depth - 1);
    }
    inTemplate = quote === "`";

    if (wasTemplate) continue;
    out.push(line === "" ? "" : indent.repeat(lineDepth) + line);
  }
  // Collapse runs of more than one blank line.
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}
