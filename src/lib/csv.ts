// Helper xuất CSV (UTF-8 BOM để Excel đọc đúng tiếng Việt).

/** Thoát giá trị cho CSV (bọc ngoặc kép nếu có dấu phẩy/ngoặc/xuống dòng). */
export function csvCell(v: string | number | null | undefined): string {
  const s = v === null || v === undefined ? "" : String(v);
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/** Dựng nội dung CSV từ header + rows (đã kèm BOM). */
export function buildCsv(
  header: (string | number)[],
  rows: (string | number | null | undefined)[][],
): string {
  const lines = [header.map(csvCell).join(",")];
  for (const row of rows) {
    lines.push(row.map(csvCell).join(","));
  }
  return "﻿" + lines.join("\r\n");
}

/** Trả Response tải file CSV. */
export function csvResponse(csv: string, filename: string): Response {
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
