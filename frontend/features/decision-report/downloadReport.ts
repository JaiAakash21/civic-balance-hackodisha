import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

function cleanMarkdown(text: string): string {
  return text
    .replace(/₹/g, "INR ")
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\*\*/g, "")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/^\s*>\s?/, "");
}

function parseTableRow(line: string): string[] {
  const cells: string[] = [];
  let cell = "";
  const value = line.trim().replace(/^\|/, "").replace(/\|$/, "");

  for (let i = 0; i < value.length; i += 1) {
    if (value[i] === "\\" && value[i + 1] === "|") {
      cell += "|";
      i += 1;
    } else if (value[i] === "|") {
      cells.push(cleanMarkdown(cell.trim()));
      cell = "";
    } else {
      cell += value[i];
    }
  }
  cells.push(cleanMarkdown(cell.trim()));
  return cells;
}

export function downloadReportPdf(filename: string, markdown: string): void {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const margin = 44;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - margin * 2;
  const bottom = pageHeight - margin;
  let y = margin;
  const lines = markdown.split(/\r?\n/);

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();

    if (!line) {
      y += 5;
      continue;
    }

    if (line.startsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        tableLines.push(lines[i].trim());
        i += 1;
      }
      i -= 1;

      const rows = tableLines
        .map(parseTableRow)
        .filter((row) => !row.every((cell) => /^:?-{3,}:?$/.test(cell)));
      const [head, ...body] = rows;
      if (!head) continue;

      let tableEndY = y;
      autoTable(doc, {
        head: [head],
        body,
        startY: y,
        rowPageBreak: "avoid",
        margin: { top: margin, right: margin, bottom: margin, left: margin },
        theme: "grid",
        styles: {
          font: "helvetica",
          fontSize: 8,
          cellPadding: 4,
          overflow: "linebreak",
          lineColor: [215, 222, 228],
          textColor: [40, 48, 56],
        },
        headStyles: {
          fillColor: [30, 75, 96],
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
        alternateRowStyles: { fillColor: [245, 248, 250] },
        didDrawPage: ({ cursor }) => {
          if (cursor) tableEndY = cursor.y;
        },
      });
      y = tableEndY + 14;
      continue;
    }

    if (/^---+$/.test(line)) {
      y += 4;
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    const fontSize = heading ? (heading[1].length === 1 ? 18 : heading[1].length === 2 ? 13 : 11) : 10;
    const fontStyle = heading ? "bold" : "normal";
    const text = cleanMarkdown(heading ? heading[2] : line.replace(/^-\s+/, "- "));
    const lineHeight = fontSize * 1.35;

    doc.setFont("helvetica", fontStyle);
    doc.setFontSize(fontSize);

    const wrapped = doc.splitTextToSize(text, contentWidth) as string[];
    // Reserve room for the policy summary and both demo tables.
    const sectionHeight = line === "## Need-based plan" ? 330 : 0;
    if (y + Math.max(sectionHeight, wrapped.length * lineHeight) > bottom) {
      doc.addPage();
      y = margin;
    }
    doc.text(wrapped, margin, y);
    y += wrapped.length * lineHeight + (heading ? 5 : 2);
  }

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(110, 120, 128);
    doc.text(
      `CIVIC-BALANCE Decision Report  |  Page ${page} of ${pageCount}`,
      margin,
      pageHeight - 22,
    );
  }

  doc.save(filename);
}
