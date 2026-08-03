import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

import { scoreDimensions } from "@/lib/analysis/scorecard";
import type { AnalysisRecord } from "@/lib/dto";


const INK = rgb(0.11, 0.14, 0.17);
const MUTED = rgb(0.42, 0.46, 0.5);
const BRAND = rgb(0.05, 0.45, 0.5);
const LINE = rgb(0.86, 0.88, 0.9);

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 56;
const CONTENT_W = PAGE_W - MARGIN * 2;

export async function buildAnalysisReportPdf(analysis: AnalysisRecord): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`ResumeRank AI report — ${analysis.jobTitle}`);
  pdf.setCreator("ResumeRank AI");

  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  let page = pdf.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - MARGIN;

  const ensureSpace = (needed: number) => {
    if (y - needed < MARGIN) {
      page = pdf.addPage([PAGE_W, PAGE_H]);
      y = PAGE_H - MARGIN;
    }
  };

  const wrap = (text: string, size: number, font: typeof regular, maxWidth: number) => {
    const lines: string[] = [];
    for (const paragraph of text.split("\n")) {
      let line = "";
      for (const word of paragraph.split(/\s+/).filter(Boolean)) {
        const candidate = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(candidate, size) > maxWidth) {
          if (line) lines.push(line);
          line = word;
        } else {
          line = candidate;
        }
      }
      lines.push(line);
    }
    return lines;
  };

  const drawText = (
    text: string,
    opts: { size?: number; font?: typeof regular; color?: typeof INK; gap?: number; indent?: number },
  ) => {
    const size = opts.size ?? 10.5;
    const font = opts.font ?? regular;
    const indent = opts.indent ?? 0;
    const lines = wrap(text, size, font, CONTENT_W - indent);
    const lineHeight = size * 1.45;
    ensureSpace(lines.length * lineHeight);
    for (const line of lines) {
      page.drawText(line, {
        x: MARGIN + indent,
        y: y - size,
        size,
        font,
        color: opts.color ?? INK,
      });
      y -= lineHeight;
    }
    y -= opts.gap ?? 0;
  };

  const sectionHeading = (title: string) => {
    ensureSpace(46);
    y -= 12;
    page.drawText(title.toUpperCase(), {
      x: MARGIN,
      y: y - 10,
      size: 9.5,
      font: bold,
      color: BRAND,
    });
    y -= 20;
    page.drawLine({
      start: { x: MARGIN, y },
      end: { x: PAGE_W - MARGIN, y },
      thickness: 0.75,
      color: LINE,
    });
    y -= 14;
  };

  // Header
  page.drawText("ResumeRank AI", { x: MARGIN, y: y - 16, size: 17, font: bold, color: BRAND });
  page.drawText("Resume match report", {
    x: MARGIN,
    y: y - 34,
    size: 10,
    font: regular,
    color: MUTED,
  });
  const dateLabel = new Date(analysis.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  page.drawText(dateLabel, {
    x: PAGE_W - MARGIN - regular.widthOfTextAtSize(dateLabel, 10),
    y: y - 34,
    size: 10,
    font: regular,
    color: MUTED,
  });
  y -= 56;

  // Score band
  const bandH = 92;
  ensureSpace(bandH + 10);
  page.drawRectangle({
    x: MARGIN,
    y: y - bandH,
    width: CONTENT_W,
    height: bandH,
    color: rgb(0.96, 0.98, 0.98),
    borderColor: LINE,
    borderWidth: 0.75,
  });
  page.drawText(`${analysis.atsScore}`, {
    x: MARGIN + 22,
    y: y - 62,
    size: 44,
    font: bold,
    color: BRAND,
  });
  page.drawText("/100 overall match", {
    x: MARGIN + 22 + bold.widthOfTextAtSize(`${analysis.atsScore}`, 44) + 8,
    y: y - 46,
    size: 10,
    font: regular,
    color: MUTED,
  });
  page.drawText(analysis.jobTitle.slice(0, 60), {
    x: MARGIN + 22,
    y: y - 80,
    size: 10.5,
    font: bold,
    color: INK,
  });

  const headlineBreakdown = scoreDimensions(analysis, "match").slice(0, 4);
  let bx = MARGIN + CONTENT_W - 200;
  let by = y - 24;
  for (const dimension of headlineBreakdown) {
    page.drawText(dimension.label, { x: bx, y: by, size: 9, font: regular, color: MUTED });
    const valueLabel = `${dimension.score}`;
    page.drawText(valueLabel, {
      x: bx + 170 - bold.widthOfTextAtSize(valueLabel, 9),
      y: by,
      size: 9,
      font: bold,
      color: INK,
    });
    by -= 16;
  }
  y -= bandH + 8;

  drawText(`Resume: ${analysis.resumeName}`, { size: 9.5, color: MUTED, gap: 4 });

  sectionHeading("Summary");
  drawText(analysis.summary, { gap: 4 });

  sectionHeading("Full scorecard");
  for (const dimension of scoreDimensions(analysis)) {
    ensureSpace(18);
    page.drawText(dimension.label, { x: MARGIN, y: y - 10, size: 10, font: regular, color: INK });
    const valueLabel = `${dimension.score}/100`;
    page.drawText(valueLabel, {
      x: PAGE_W - MARGIN - bold.widthOfTextAtSize(valueLabel, 10),
      y: y - 10,
      size: 10,
      font: bold,
      color: INK,
    });
    y -= 18;
  }
  y -= 4;

  if (analysis.strengths.length) {
    sectionHeading("Strengths");
    for (const item of analysis.strengths) drawText(`• ${item}`, { size: 10, gap: 2 });
  }

  if (analysis.weaknesses.length) {
    sectionHeading("Weaknesses");
    for (const item of analysis.weaknesses) drawText(`• ${item}`, { size: 10, gap: 2 });
  }

  if (analysis.priorityImprovements.length) {
    sectionHeading("Priority improvements");
    analysis.priorityImprovements.forEach((suggestion, index) => {
      ensureSpace(40);
      drawText(`${index + 1}. [${suggestion.priority.toUpperCase()}]  ${suggestion.title}`, {
        font: bold,
        size: 10.5,
      });
      drawText(suggestion.detail, { size: 10, color: MUTED, indent: 14, gap: 6 });
    });
  }

  if (analysis.missingSkills.length) {
    sectionHeading("Missing skills");
    drawText(analysis.missingSkills.join(" · "), { gap: 4 });
  }

  if (analysis.missingKeywords.length) {
    sectionHeading("Missing keywords");
    drawText(analysis.missingKeywords.join(" · "), { gap: 4 });
  }

  if (analysis.matchedKeywords.length) {
    sectionHeading("Matched keywords");
    drawText(analysis.matchedKeywords.join(" · "), { color: MUTED, gap: 4 });
  }

  if (analysis.weakSections.length) {
    sectionHeading("Weak sections");
    for (const section of analysis.weakSections) {
      ensureSpace(34);
      drawText(`[${section.severity.toUpperCase()}]  ${section.section}`, { font: bold, size: 10.5 });
      drawText(section.issue, { size: 10, color: MUTED, indent: 12, gap: 6 });
    }
  }

  if (analysis.suggestions.length) {
    sectionHeading("All recommendations");
    for (const suggestion of analysis.suggestions) {
      ensureSpace(40);
      drawText(`[${suggestion.priority.toUpperCase()}]  ${suggestion.title}`, {
        font: bold,
        size: 10.5,
      });
      drawText(suggestion.detail, { size: 10, color: MUTED, indent: 12, gap: 8 });
    }
  }


  ensureSpace(30);
  y -= 6;
  page.drawLine({
    start: { x: MARGIN, y },
    end: { x: PAGE_W - MARGIN, y },
    thickness: 0.75,
    color: LINE,
  });
  y -= 14;
  page.drawText(`Generated by ResumeRank AI · model ${analysis.model}`, {
    x: MARGIN,
    y: y - 8,
    size: 8.5,
    font: regular,
    color: MUTED,
  });

  return pdf.save();
}
