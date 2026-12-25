/**
 * RFC 4180 two-column CSV parser for Magento 2–style translation files (`"source","translation"`).
 * Handles quoted fields, escaped quotes (`""`), embedded commas/newlines, CRLF/LF, and UTF-8 BOM.
 */
export function parseTranslationCsv(raw: string): Map<string, string> {
  const map = new Map<string, string>();
  const text = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw;
  const len = text.length;
  let i = 0;

  const readField = (): string => {
    if (i >= len) return '';
    if (text[i] === '"') {
      i++; // skip opening quote
      let out = '';
      while (i < len) {
        const ch = text[i];
        if (ch === '"') {
          if (i + 1 < len && text[i + 1] === '"') {
            out += '"';
            i += 2;
          } else {
            i++; // skip closing quote
            break;
          }
        } else {
          out += ch;
          i++;
        }
      }
      return out;
    }
    let out = '';
    while (i < len && text[i] !== ',' && text[i] !== '\n' && text[i] !== '\r') {
      out += text[i];
      i++;
    }
    return out;
  };

  while (i < len) {
    // Skip empty lines
    while (i < len && (text[i] === '\r' || text[i] === '\n')) i++;
    if (i >= len) break;

    const source = readField();
    if (i < len && text[i] === ',') {
      i++;
      const target = readField();
      // Skip any remaining columns until end of line
      while (i < len && text[i] !== '\n' && text[i] !== '\r') i++;
      const key = source.trim();
      const val = target.trim();
      if (key && val) {
        map.set(key, val);
      }
    } else {
      // Malformed line without comma: skip to end of line
      while (i < len && text[i] !== '\n' && text[i] !== '\r') i++;
    }
  }

  return map;
}
