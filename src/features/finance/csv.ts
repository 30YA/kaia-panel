export function encodeFinancialCsv(
  headers: readonly string[],
  rows: readonly (readonly (number | string | null)[])[],
) {
  function cell(value: number | string | null) {
    if (value === null) return "";
    const raw = String(value);
    const safe =
      typeof value === "string" &&
      /^(?:[\s\u200b-\u200f\ufeff]*[=+\-@＝＋－＠]|[\t\r\n])/.test(raw)
        ? `'${raw}`
        : raw;
    return `"${safe.replaceAll('"', '""')}"`;
  }
  return `\uFEFF${[headers, ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}`;
}
