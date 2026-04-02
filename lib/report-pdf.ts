import jsPDF from 'jspdf';
import { formatCurrency, formatCurrencyFull } from './currency';
import type { DashboardData, KeyProblem, MarketInsight, RiskItem, StrategicRecommendation } from './types';

const PAGE_WIDTH = 210;
const PAGE_HEIGHT = 297;

const COLORS = {
  background: [11, 18, 32] as const,
  backgroundGlow: [91, 93, 240] as const,
  backgroundPanel: [22, 32, 59] as const,
  panel: [241, 245, 249] as const,
  panelBorder: [214, 222, 235] as const,
  text: [15, 23, 42] as const,
  textMuted: [88, 112, 153] as const,
  white: [255, 255, 255] as const,
  primary: [91, 93, 240] as const,
  emerald: [16, 185, 129] as const,
  amber: [245, 158, 11] as const,
  rose: [244, 63, 94] as const,
  cyan: [6, 182, 212] as const,
  grid: [199, 210, 224] as const,
} as const;

function setFill(pdf: jsPDF, color: readonly number[]) {
  pdf.setFillColor(color[0], color[1], color[2]);
}

function setDraw(pdf: jsPDF, color: readonly number[]) {
  pdf.setDrawColor(color[0], color[1], color[2]);
}

function setText(pdf: jsPDF, color: readonly number[]) {
  pdf.setTextColor(color[0], color[1], color[2]);
}

function paintPageBackground(pdf: jsPDF) {
  setFill(pdf, COLORS.background);
  pdf.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT, 'F');

  setFill(pdf, COLORS.backgroundGlow);
  pdf.circle(176, 38, 30, 'F');

  setFill(pdf, COLORS.backgroundPanel);
  pdf.circle(160, 63, 18, 'F');

  setFill(pdf, COLORS.backgroundPanel);
  pdf.circle(24, 270, 22, 'F');
}

function addPage(pdf: jsPDF) {
  pdf.addPage();
  paintPageBackground(pdf);
  return 22;
}

function ensureSpace(pdf: jsPDF, y: number, needed = 24) {
  if (y + needed <= 270) return y;
  return addPage(pdf);
}

function drawFooter(pdf: jsPDF) {
  const pageCount = pdf.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    pdf.setPage(i);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    setText(pdf, [182, 194, 218]);
    pdf.text('BizIntel AI', 14, 288);
    pdf.text(`Page ${i}`, 196, 288, { align: 'right' });
  }
}

function drawPanel(pdf: jsPDF, x: number, y: number, width: number, height: number) {
  setFill(pdf, COLORS.panel);
  setDraw(pdf, COLORS.panelBorder);
  pdf.roundedRect(x, y, width, height, 5, 5, 'FD');
}

function addSectionHeader(pdf: jsPDF, title: string, subtitle: string, y: number) {
  y = ensureSpace(pdf, y, 22);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(17);
  setText(pdf, COLORS.white);
  pdf.text(title, 14, y);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10.5);
  setText(pdf, [196, 206, 227]);
  pdf.text(subtitle, 14, y + 6.5);

  setDraw(pdf, COLORS.primary);
  pdf.setLineWidth(1);
  pdf.line(14, y + 10.5, 58, y + 10.5);
  return y + 18;
}

function addWrappedText(
  pdf: jsPDF,
  text: string,
  x: number,
  y: number,
  width: number,
  lineHeight = 5
) {
  const lines = pdf.splitTextToSize(text || '-', width);
  pdf.text(lines, x, y);
  return y + lines.length * lineHeight;
}

function drawMetricCard(
  pdf: jsPDF,
  x: number,
  y: number,
  width: number,
  label: string,
  value: string,
  accent: readonly number[],
  detail?: string
) {
  drawPanel(pdf, x, y, width, 34);

  setFill(pdf, accent);
  pdf.roundedRect(x + 2, y + 2, 6, 30, 3, 3, 'F');

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10);
  setText(pdf, COLORS.textMuted);
  pdf.text(label, x + 14, y + 10);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(14);
  setText(pdf, COLORS.text);
  pdf.text(value, x + 14, y + 19);

  if (detail) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    setText(pdf, COLORS.textMuted);
    pdf.text(detail, x + 14, y + 28);
  }
}

function drawHighlightPanel(pdf: jsPDF, y: number, title: string, body: string, accent: readonly number[]) {
  y = ensureSpace(pdf, y, 42);

  const titleLines = pdf.splitTextToSize(title, 160);
  const bodyLines = pdf.splitTextToSize(body, 160);
  const contentHeight = 14 + titleLines.length * 4.6 + bodyLines.length * 4.8;
  const panelHeight = Math.max(30, contentHeight);

  drawPanel(pdf, 14, y, 182, panelHeight);

  setFill(pdf, accent);
  pdf.roundedRect(16, y + 2, 6, panelHeight - 4, 3, 3, 'F');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11.5);
  setText(pdf, COLORS.text);
  pdf.text(titleLines, 28, y + 10);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10);
  setText(pdf, COLORS.textMuted);
  const titleOffset = Math.max(1, titleLines.length);
  const nextY = addWrappedText(pdf, body, 28, y + 10 + titleOffset * 4.8 + 4, 160, 4.6);
  return Math.max(y + panelHeight + 8, nextY + 6);
}

function drawRevenueExpenseChart(
  pdf: jsPDF,
  x: number,
  y: number,
  width: number,
  revenue: number,
  expenses: number,
  currencySymbol: string
) {
  drawPanel(pdf, x, y, width, 62);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  setText(pdf, COLORS.text);
  pdf.text('Revenue vs Expenses', x + 8, y + 10);

  const chartX = x + 10;
  const chartY = y + 18;
  const chartWidth = width - 20;
  const maxValue = Math.max(revenue, expenses, 1);

  setDraw(pdf, COLORS.grid);
  pdf.setLineWidth(0.25);
  pdf.line(chartX, chartY + 12, chartX + chartWidth, chartY + 12);
  pdf.line(chartX, chartY + 26, chartX + chartWidth, chartY + 26);

  const revenueWidth = (revenue / maxValue) * (chartWidth - 28);
  const expenseWidth = (expenses / maxValue) * (chartWidth - 28);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  setText(pdf, COLORS.textMuted);
  pdf.text('Revenue', chartX, chartY + 8);
  pdf.text('Expenses', chartX, chartY + 22);

  setFill(pdf, COLORS.emerald);
  pdf.roundedRect(chartX + 20, chartY + 3, revenueWidth, 7, 2, 2, 'F');
  setFill(pdf, COLORS.rose);
  pdf.roundedRect(chartX + 20, chartY + 17, expenseWidth, 7, 2, 2, 'F');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  setText(pdf, COLORS.text);
  pdf.text(formatCurrencyFull(revenue, currencySymbol), x + width - 8, chartY + 8, { align: 'right' });
  pdf.text(formatCurrencyFull(expenses, currencySymbol), x + width - 8, chartY + 22, { align: 'right' });

  const profit = revenue - expenses;
  const profitLabel = profit >= 0 ? 'Positive spread' : 'Negative spread';
  setText(pdf, COLORS.textMuted);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.text(`Profit: ${formatCurrencyFull(profit, currencySymbol)} (${profitLabel})`, chartX, y + 55);
}

function drawChannelMixChart(pdf: jsPDF, x: number, y: number, width: number, channels: string[]) {
  drawPanel(pdf, x, y, width, 62);

  const palette = [COLORS.primary, COLORS.emerald, COLORS.amber, COLORS.cyan];
  const safeChannels = channels.length ? channels.slice(0, 4) : ['Primary Channel'];
  const share = 100 / safeChannels.length;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  setText(pdf, COLORS.text);
  pdf.text('Sales Channel Mix', x + 8, y + 10);

  let barX = x + 10;
  safeChannels.forEach((channel, index) => {
    const segmentWidth = (width - 20) / safeChannels.length;
    setFill(pdf, palette[index % palette.length]);
    pdf.roundedRect(barX, y + 18, segmentWidth - 2, 10, 2, 2, 'F');
    barX += segmentWidth;
  });

  safeChannels.forEach((channel, index) => {
    const tone = palette[index % palette.length];
    const itemY = y + 37 + index * 6;
    setFill(pdf, tone);
    pdf.circle(x + 12, itemY - 1.5, 1.4, 'F');

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    setText(pdf, COLORS.textMuted);
    pdf.text(channel.length > 24 ? `${channel.slice(0, 21)}...` : channel, x + 17, itemY);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.5);
    setText(pdf, COLORS.text);
    pdf.text(`${share.toFixed(0)}%`, x + width - 8, itemY, { align: 'right' });
  });
}

function drawHealthGauge(pdf: jsPDF, x: number, y: number, width: number, score: number, riskLevel: string) {
  drawPanel(pdf, x, y, width, 38);

  const normalized = Math.max(0, Math.min(100, score));
  const barWidth = width - 20;
  const fillWidth = (normalized / 100) * barWidth;
  const tone = normalized >= 75 ? COLORS.emerald : normalized >= 50 ? COLORS.amber : COLORS.rose;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  setText(pdf, COLORS.text);
  pdf.text('Health Score', x + 8, y + 10);

  setFill(pdf, COLORS.panelBorder);
  pdf.roundedRect(x + 8, y + 16, barWidth, 8, 3, 3, 'F');
  setFill(pdf, tone);
  pdf.roundedRect(x + 8, y + 16, fillWidth, 8, 3, 3, 'F');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(14);
  setText(pdf, COLORS.text);
  pdf.text(`${score}/100`, x + 8, y + 33);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  setText(pdf, COLORS.textMuted);
  pdf.text(`Risk: ${riskLevel}`, x + width - 8, y + 33, { align: 'right' });
}

function drawRecommendation(pdf: jsPDF, recommendation: StrategicRecommendation, index: number, y: number) {
  y = ensureSpace(pdf, y, 34);

  const bodyText = `${recommendation.description} Category: ${recommendation.category}.`;
  const bodyLines = pdf.splitTextToSize(bodyText, 152);
  const panelHeight = Math.max(24, 16 + bodyLines.length * 4.4);
  drawPanel(pdf, 14, y, 182, panelHeight);

  setFill(pdf, COLORS.primary);
  pdf.circle(23, y + 8, 4, 'F');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);
  setText(pdf, COLORS.white);
  pdf.text(String(index + 1), 23, y + 9, { align: 'center' });

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  setText(pdf, COLORS.text);
  pdf.text(recommendation.title, 31, y + 9);

  const impactColor =
    recommendation.impact === 'High'
      ? COLORS.emerald
      : recommendation.impact === 'Medium'
        ? COLORS.amber
        : COLORS.textMuted;

  setFill(pdf, impactColor);
  pdf.roundedRect(156, y + 4, 28, 7, 2, 2, 'F');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.5);
  setText(pdf, COLORS.white);
  pdf.text(`${recommendation.impact} IMPACT`, 170, y + 8.5, { align: 'center' });

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  setText(pdf, COLORS.textMuted);
  const nextY = addWrappedText(
    pdf,
    bodyText,
    31,
    y + 16,
    152,
    4.4
  );

  return Math.max(y + panelHeight + 6, nextY + 6);
}

function drawInsightList(pdf: jsPDF, title: string, subtitle: string, items: MarketInsight[], y: number) {
  y = addSectionHeader(pdf, title, subtitle, y);
  items.forEach((item) => {
    const tone = item.type === 'opportunity' ? COLORS.emerald : COLORS.rose;
    y = drawHighlightPanel(pdf, y, `${item.type === 'opportunity' ? 'Opportunity' : 'Threat'}: ${item.title}`, item.description, tone);
  });
  return y;
}

function drawRiskList(pdf: jsPDF, title: string, subtitle: string, items: RiskItem[], y: number) {
  y = addSectionHeader(pdf, title, subtitle, y);
  items.forEach((item) => {
    const tone = item.level === 'High' ? COLORS.rose : item.level === 'Medium' ? COLORS.amber : COLORS.emerald;
    y = drawHighlightPanel(pdf, y, `${item.title} (${item.level})`, `${item.description} Mitigation: ${item.mitigation}`, tone);
  });
  return y;
}

function drawProblemList(pdf: jsPDF, title: string, subtitle: string, items: KeyProblem[], y: number) {
  y = addSectionHeader(pdf, title, subtitle, y);
  items.forEach((item) => {
    const tone =
      item.severity === 'High' ? COLORS.rose : item.severity === 'Medium' ? COLORS.amber : COLORS.emerald;
    y = drawHighlightPanel(pdf, y, `${item.title} (${item.severity})`, item.description, tone);
  });
  return y;
}

function createReportPdf(data: DashboardData, currencySymbol: string) {
  const pdf = new jsPDF('p', 'mm', 'a4');
  const { inputs, snapshot, healthScore, diagnosis, recommendations, actionPlan, marketInsights, risks, keyProblems } = data;

  paintPageBackground(pdf);

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(24);
  setText(pdf, COLORS.white);
  pdf.text('BizIntel AI', 18, 34);

  pdf.setFontSize(18);
  pdf.text('Detailed Business Report', 18, 46);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(11);
  pdf.text(`Prepared for ${inputs.company_name || 'Your Business'}`, 18, 58);
  pdf.text(`${inputs.business_type || 'Business'}  |  ${inputs.location || 'Location not provided'}`, 18, 67);

  drawPanel(pdf, 18, 84, 168, 56);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(12);
  setText(pdf, COLORS.primary);
  pdf.text('Executive Summary', 24, 96);

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10.5);
  setText(pdf, COLORS.text);
  addWrappedText(pdf, diagnosis, 24, 107, 156, 5.2);

  drawMetricCard(
    pdf,
    18,
    156,
    72,
    'Profit Margin',
    `${snapshot.profitMargin.toFixed(1)}%`,
    snapshot.profitMargin >= 0 ? COLORS.emerald : COLORS.rose,
    `Profit: ${formatCurrency(snapshot.profit, currencySymbol)}`
  );
  drawMetricCard(
    pdf,
    96,
    156,
    90,
    'Health Score',
    `${healthScore.score}/100`,
    COLORS.primary,
    `Risk Level: ${healthScore.riskLevel}`
  );

  let y = addPage(pdf);

  y = addSectionHeader(pdf, 'Performance Snapshot', 'Core metrics aligned in a clear format', y);
  drawMetricCard(
    pdf,
    14,
    y,
    88,
    'Revenue',
    formatCurrency(snapshot.revenue, currencySymbol),
    COLORS.emerald,
    formatCurrencyFull(snapshot.revenue, currencySymbol)
  );
  drawMetricCard(
    pdf,
    108,
    y,
    88,
    'Expenses',
    formatCurrency(snapshot.expenses, currencySymbol),
    COLORS.rose,
    formatCurrencyFull(snapshot.expenses, currencySymbol)
  );
  y += 40;
  drawMetricCard(
    pdf,
    14,
    y,
    88,
    'Profit',
    formatCurrency(snapshot.profit, currencySymbol),
    snapshot.profit >= 0 ? COLORS.emerald : COLORS.rose,
    snapshot.profit >= 0
      ? `Positive operating outcome | ${formatCurrencyFull(snapshot.profit, currencySymbol)}`
      : `Loss-making position | ${formatCurrencyFull(snapshot.profit, currencySymbol)}`
  );
  drawMetricCard(
    pdf,
    108,
    y,
    88,
    'Health Score',
    `${healthScore.score}/100`,
    COLORS.primary,
    `${healthScore.riskLevel} risk profile`
  );
  y += 42;

  y = drawHighlightPanel(
    pdf,
    y,
    'What this means',
    `The business is currently operating at a ${snapshot.profitMargin.toFixed(1)}% profit margin with a ${healthScore.riskLevel.toLowerCase()} to medium-term risk posture depending on operational follow-through.`,
    COLORS.primary
  );

  y = addSectionHeader(pdf, 'Visual Snapshot', 'Built-in data visualizations for quick understanding', y);
  drawRevenueExpenseChart(pdf, 14, y, 88, snapshot.revenue, snapshot.expenses, currencySymbol);
  drawChannelMixChart(pdf, 108, y, 88, inputs.sales_channel || []);
  y += 68;
  drawHealthGauge(pdf, 14, y, 182, healthScore.score, healthScore.riskLevel);

  y = addPage(pdf);
  y = drawProblemList(
    pdf,
    'Key Problems',
    'Main barriers identified in the current business state',
    keyProblems.slice(0, 4),
    y
  );
  y = addSectionHeader(pdf, 'Priority Recommendations', 'Highest-leverage actions to improve outcomes', y);
  recommendations.slice(0, 5).forEach((item, index) => {
    y = drawRecommendation(pdf, item, index, y);
  });

  y = addSectionHeader(pdf, '30-Day Action Plan', 'Suggested execution sequence for the coming month', y);
  actionPlan.slice(0, 4).forEach((week) => {
    y = ensureSpace(pdf, y, 26);
    drawPanel(pdf, 14, y, 182, 22);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11.5);
    setText(pdf, COLORS.text);
    pdf.text(`Week ${week.week}: ${week.title}`, 20, y + 9);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9.5);
    setText(pdf, COLORS.textMuted);
    pdf.text(`Focus: ${week.focus}`, 20, y + 15);

    y += 28;
    week.tasks.slice(0, 4).forEach((task) => {
      y = ensureSpace(pdf, y, 8);
      setFill(pdf, COLORS.primary);
      pdf.circle(19, y - 1.5, 1.1, 'F');
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9.5);
      setText(pdf, COLORS.white);
      y = addWrappedText(pdf, task, 23, y, 166, 4.6) + 1.5;
    });
    y += 2;
  });

  y = addPage(pdf);
  y = drawInsightList(pdf, 'Market Insights', 'Opportunities and threats from the current analysis', marketInsights.slice(0, 4), y);
  y = drawRiskList(pdf, 'Risk Watchlist', 'Issues to monitor and mitigate early', risks.slice(0, 4), y);

  drawFooter(pdf);

  return pdf;
}

function getReportFileName(data: DashboardData) {
  const businessType = data.inputs.business_type?.trim() || 'Business';
  return `BI-Report-${businessType.replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.pdf`;
}

export function generateReportPdf(data: DashboardData, currencySymbol: string) {
  const pdf = createReportPdf(data, currencySymbol);
  const fileName = getReportFileName(data);
  pdf.save(fileName);
}

export function getReportPdfBase64(data: DashboardData, currencySymbol: string) {
  const pdf = createReportPdf(data, currencySymbol);
  const fileName = getReportFileName(data);
  const arrayBuffer = pdf.output('arraybuffer');

  return {
    fileName,
    base64: Buffer.from(arrayBuffer).toString('base64'),
  };
}
