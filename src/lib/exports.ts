import { address, calc, dayQty, getProducts, isBilled, unitLabel, type DeliveryMode } from './billing';
import { money, monthLabel } from './format';
import type { Customer, MonthlyRegister } from './types';

const SHOP = 'BALAJI MILK DELIVERY';
/** The hosted preview cannot save files; say so instead of doing nothing. */
function checkDownloads() {
  if (import.meta.env.VITE_PREVIEW) throw new Error('Downloads and sharing are off in this preview. They work in the real app.');
}
const fileName = (s: string) => s.replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

const billRows = (v: ReturnType<typeof calc>, fmt: (n: number) => string): [string, string][] => [
  ['Regular milk', fmt(v.regular)],
  ['Absent credit', '- ' + fmt(v.absent)],
  [`Extra milk (${v.extraQty})`, fmt(v.extra)],
  [`Returned (${v.returnedQty})`, '- ' + fmt(v.returned)],
  ['Delivery charge', fmt(v.delivery)],
  ...v.items.map(i => [`${i.name} × ${i.qty}`, fmt(i.amount)] as [string, string]),
];

export function customersCsv(customers: Customer[]) {
  checkDownloads();
  // Quote every cell and neutralise leading =+-@ so spreadsheets don't run them as formulas.
  const cell = (v: unknown) => `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const rows = [['Name', 'Apartment / flat', 'Floor', 'Address', 'Products', 'Daily qty', 'Rate'],
    ...customers.map(c => [c.name, c.apartment, c.floor, c.address,
      getProducts(c).map(p => `${p.brand} ${p.milkType}`).join('; '),
      getProducts(c).map(p => `${p.dailyQuantity} ${p.unit}`).join('; '),
      getProducts(c).map(p => p.unitPrice).join('; ')])];
  save(new Blob(['﻿' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }), 'milk-customers.csv');
}

export async function billPdf(c: Customer, month: string, register: MonthlyRegister | undefined, mode: DeliveryMode) {
  checkDownloads();
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  // The built-in PDF font has no rupee sign, so print "Rs."
  const rs = (n: number) => money(n).replace('₹', 'Rs. ');
  const v = calc(c, month, register, mode), pdf = new jsPDF();
  pdf.setFontSize(18); pdf.text(SHOP, 14, 18);
  pdf.setFontSize(10); pdf.text(monthLabel(month), 14, 26); pdf.text(c.name, 14, 34); pdf.text(address(c), 14, 40);
  autoTable(pdf, { startY: 46, head: [['Description', 'Amount']], body: [...billRows(v, rs), ['Total due', rs(v.total)]], headStyles: { fillColor: [53, 94, 29] } });
  pdf.save(`${fileName(c.name)}-${month}.pdf`);
}

/** Draws the bill as an image and opens the phone's share sheet (WhatsApp). */
export async function shareBill(c: Customer, month: string, register: MonthlyRegister | undefined, mode: DeliveryMode) {
  checkDownloads();
  const v = calc(c, month, register, mode), products = getProducts(c), rows = billRows(v, money);
  const canvas = document.createElement('canvas');
  canvas.width = 900; canvas.height = 560 + products.length * 40 + rows.length * 64 + 130;
  const x = canvas.getContext('2d')!;
  const text = (s: string, px: number, py: number, font: string, color: string, align: CanvasTextAlign = 'left', max = 790) => {
    x.font = `${font} Arial`; x.fillStyle = color; x.textAlign = align; x.fillText(s, px, py, max);
  };
  const box = (px: number, py: number, w: number, h: number, color: string) => { x.fillStyle = color; x.fillRect(px, py, w, h); };
  box(0, 0, canvas.width, canvas.height, '#f1f5ea'); box(0, 0, 900, 180, '#355e1d');
  text(SHOP, 55, 85, 'bold 46px', '#fff'); text(`Milk bill · ${monthLabel(month)}`, 55, 135, '28px', '#d9ee9f');
  text(c.name, 55, 250, 'bold 36px', '#1d2b16'); text(address(c), 55, 295, '24px', '#5d6b55');
  let y = 350;
  for (const p of products) { text(`${p.brand} ${p.milkType} · ${p.dailyQuantity} ${unitLabel(p.unit, p.dailyQuantity)} daily · ${money(p.unitPrice)}`, 55, y, '24px', '#2f4a20'); y += 40; }
  box(55, y, 790, 110, '#dfedbf');
  text('PRESENT DAYS', 85, y + 40, 'bold 22px', '#355e1d'); text('ABSENT DAYS', 500, y + 40, 'bold 22px', '#355e1d');
  text(String(v.deliveredDays), 85, y + 88, 'bold 36px', '#1d2b16'); text(String(v.absentDays), 500, y + 88, 'bold 36px', '#1d2b16');
  y += 175;
  for (const [label, amount] of rows) {
    box(55, y - 38, 790, 56, '#fff'); text(label, 80, y, '26px', '#2f3d28'); text(amount, 820, y, '26px', '#2f3d28', 'right'); y += 64;
  }
  box(55, y - 30, 790, 84, '#355e1d');
  text('TOTAL DUE', 80, y + 24, 'bold 32px', '#fff'); text(money(v.total), 820, y + 24, 'bold 36px', '#fff', 'right');

  const blob = await new Promise<Blob>((ok, no) => canvas.toBlob(b => (b ? ok(b) : no(new Error('Could not create bill image'))), 'image/png'));
  const file = new File([blob], `${fileName(c.name)}-${month}-bill.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: `Milk bill - ${c.name}` }); }
    catch (e) { if ((e as Error).name !== 'AbortError') throw e; }
    return '';
  }
  save(blob, file.name);
  window.open('https://wa.me/?text=' + encodeURIComponent(`Milk bill for ${c.name} - ${monthLabel(month)}: ${money(v.total)}`), '_blank', 'noopener,noreferrer');
  return 'Bill image downloaded. Attach it in the WhatsApp chat.';
}

export async function registerDocx(customers: Customer[], registers: MonthlyRegister[], month: string, mode: DeliveryMode) {
  checkDownloads();
  const { Document, Packer, Paragraph, Table, TableRow, TableCell, TextRun, AlignmentType, WidthType, PageOrientation } = await import('docx');
  const widths = [600, 2300, 1900, 3300, 1100, 1100, 1000, 1000, 1700];
  const header = ['S.No', 'Customer name', 'Apartment - Flat', 'Milk type / Quantity', 'Present', 'Absent', 'Extra', 'Return', 'Amount (₹)'];
  const rows = customers.map((c, n) => {
    const r = registers.find(x => x.customerId === c.id), v = calc(c, month, r, mode);
    let extra = 0, returned = 0;
    Object.values(r?.days || {}).forEach(d => getProducts(c).forEach((p, i) => { const q = dayQty(d, p, i); extra += q.extra; returned += q.returned; }));
    return [n + 1, c.name, [c.apartment, c.floor].map(x => (x || '').trim()).filter(Boolean).join('-'), getProducts(c).map(p => `${p.brand} ${p.milkType} - ${p.dailyQuantity} ${unitLabel(p.unit, p.dailyQuantity)}`).join('; '), v.deliveredDays, v.absentDays, extra, returned, isBilled(c) ? v.total.toFixed(2) : 'No bill'].map(String);
  });
  const row = (cells: string[], head = false) => new TableRow({
    tableHeader: head, cantSplit: true,
    children: cells.map((t, i) => new TableCell({
      width: { size: widths[i], type: WidthType.DXA }, shading: head ? { fill: '355E1D' } : undefined,
      margins: { top: 60, bottom: 60, left: 80, right: 80 },
      children: [new Paragraph({ alignment: i === 0 || i > 3 ? AlignmentType.CENTER : AlignmentType.LEFT, children: [new TextRun({ text: t, bold: head, color: head ? 'FFFFFF' : '1D2B16', size: 19 })] })],
    })),
  });
  const title = (t: string, size: number) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 140 }, children: [new TextRun({ text: t, bold: true, size, color: '355E1D' })] });
  const document_ = new Document({ sections: [{
    properties: { page: { size: { width: 11906, height: 16838, orientation: PageOrientation.LANDSCAPE }, margin: { top: 500, right: 550, bottom: 500, left: 550 } } },
    children: [title(SHOP, 30), title(`Monthly Customer Register - ${monthLabel(month)}`, 23),
      new Table({ width: { size: widths.reduce((a, b) => a + b), type: WidthType.DXA }, columnWidths: widths, rows: [row(header, true), ...rows.map(r => row(r))] }),
      new Paragraph({ children: [new TextRun({ text: 'Amount includes delivery charge and bill adjustments.', italics: true, size: 16 })] })],
  }] });
  save(await Packer.toBlob(document_), `Balaji-Milk-Delivery-Register-${month}.docx`);
}

export async function customerListDocx(customers: Customer[]) {
  checkDownloads();
  const { Document, Packer, Paragraph, Table, TableRow, TableCell, TextRun, AlignmentType, WidthType, PageOrientation } = await import('docx');
  const widths = [650, 2700, 2000, 4000, 4000];
  const header = ['S.No', 'Customer name', 'Apartment - Flat', 'Home name / Address / Location', 'Milk type / Quantity'];
  const rows = customers.map((c, n) => [String(n + 1), c.name + (c.active === false ? ' (Paused)' : ''),
    [c.apartment, c.floor].map(x => (x || '').trim()).filter(Boolean).join('-'), (c.address || '').trim(),
    getProducts(c).map(p => `${p.brand} ${p.milkType} - ${p.dailyQuantity} ${unitLabel(p.unit, p.dailyQuantity)}`).join('; ')]);
  const row = (cells: string[], head = false) => new TableRow({
    tableHeader: head, cantSplit: true,
    children: cells.map((t, i) => new TableCell({
      width: { size: widths[i], type: WidthType.DXA }, shading: head ? { fill: '355E1D' } : undefined,
      margins: { top: 60, bottom: 60, left: 80, right: 80 },
      children: [new Paragraph({ alignment: i === 0 ? AlignmentType.CENTER : AlignmentType.LEFT, children: [new TextRun({ text: t, bold: head, color: head ? 'FFFFFF' : '1D2B16', size: 20 })] })],
    })),
  });
  const title = (t: string, size: number) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 140 }, children: [new TextRun({ text: t, bold: true, size, color: '355E1D' })] });
  const document_ = new Document({ sections: [{
    properties: { page: { size: { width: 11906, height: 16838, orientation: PageOrientation.LANDSCAPE }, margin: { top: 500, right: 550, bottom: 500, left: 550 } } },
    children: [title(SHOP, 30), title(`Customer List - ${customers.length} customers`, 23),
      new Table({ width: { size: widths.reduce((a, b) => a + b), type: WidthType.DXA }, columnWidths: widths, rows: [row(header, true), ...rows.map(r => row(r))] })],
  }] });
  save(await Packer.toBlob(document_), 'Balaji-Milk-Delivery-Customer-List.docx');
}

export interface SalesImageData {
  dateLabel: string; litres: string;
  brands: { name: string; litres: string; amount: string; types: { name: string; litres: string; amount: string }[] }[];
  items: { name: string; qty: string; amount: string }[]; itemsAmount: string;
  totalAmount: string; commissionLabel: string; commission: string; net: string;
}

/** Draws the milk sales calculation as a small PNG picture: one square box per brand, the calculation at the end. */
export async function salesPng(d: SalesImageData): Promise<Blob> {
  const W = 520, S = 3, pad = 16, gap = 10, cols = 3, box = (W - pad * 2 - gap * (cols - 1)) / cols, font = '"Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  try { await document.fonts?.load('800 20px "Plus Jakarta Sans"'); } catch { /* fall back to system font */ }
  type Tile = { title: string; amount: string; sub: string; rows: { a: string; b: string; c: string }[] };
  const tiles: Tile[] = d.brands.map(b => ({ title: b.name, amount: b.amount, sub: b.litres, rows: b.types.map(t => ({ a: t.name, b: t.litres, c: t.amount })) }));
  if (d.items.length) tiles.push({ title: 'Other items', amount: d.itemsAmount, sub: 'not in milk totals', rows: d.items.map(i => ({ a: i.name, b: `× ${i.qty}`, c: i.amount })) });
  const tileRows = Math.ceil(tiles.length / cols), headH = 78, calcH = 3 * 34 + 14, netH = 50;
  const h = headH + pad + tileRows * (box + gap) + calcH + gap + netH + pad;
  const canvas = document.createElement('canvas');
  canvas.width = W * S; canvas.height = h * S;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('This browser cannot make the image.');
  g.scale(S, S);
  const rr = (x: number, y: number, w: number, hh: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, hh, r); };
  const text = (t: string, x: number, y: number, size: number, weight: number, color: string, align: CanvasTextAlign = 'left') => {
    g.font = `${weight} ${size}px ${font}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, x, y);
  };
  const card = (x: number, y: number, w: number, hh: number) => { g.fillStyle = '#ffffff'; rr(x, y, w, hh, 14); g.fill(); g.strokeStyle = '#dfe8d0'; g.lineWidth = 1; rr(x, y, w, hh, 14); g.stroke(); };
  g.fillStyle = '#f1f4ea'; g.fillRect(0, 0, W, h);
  const hg = g.createLinearGradient(0, 0, W, headH); hg.addColorStop(0, '#2c4f17'); hg.addColorStop(1, '#6fa532');
  g.fillStyle = hg; g.fillRect(0, 0, W, headH);
  text('Balaji Milk Delivery', pad, 28, 21, 800, '#ffffff');
  text(d.dateLabel, pad, 54, 13, 600, '#e4efcf');
  text(d.litres, W - pad, 41, 22, 800, '#ffffff', 'right');
  tiles.forEach((t, i) => {
    const x = pad + (i % cols) * (box + gap), y = headH + pad + Math.floor(i / cols) * (box + gap);
    card(x, y, box, box);
    text(t.title, x + 11, y + 18, 14, 800, '#355e1d');
    text(t.amount.replace('.00', ''), x + 11, y + 42, 19, 800, '#1d2b16');
    text(t.sub, x + 11, y + 62, 11, 600, '#6b7a5f');
    const step = Math.min(21, (box - 92) / Math.max(1, t.rows.length)), size = step < 17 ? 10 : 11;
    g.strokeStyle = '#eef2e6'; g.beginPath(); g.moveTo(x + 11, y + 75); g.lineTo(x + box - 11, y + 75); g.stroke();
    t.rows.forEach((r, k) => {
      const ry = y + 90 + k * step;
      text(r.a, x + 11, ry, size, 700, '#1d2b16'); text(r.b, x + box - 56, ry, size - 1, 600, '#6b7a5f', 'right'); text(r.c.replace('.00', ''), x + box - 11, ry, size, 700, '#1d2b16', 'right');
    });
  });
  let y = headH + pad + tileRows * (box + gap);
  card(pad, y, W - pad * 2, calcH);
  const rows: [string, string, string][] = [['Total litres', d.litres, '#1d2b16'], ['Total amount', d.totalAmount, '#1d2b16'], [d.commissionLabel, `− ${d.commission}`, '#b83a32']];
  rows.forEach(([a, b, c], i) => { text(a, pad + 16, y + 24 + i * 34, 14, 600, c); text(b, W - pad - 16, y + 24 + i * 34, 16, 800, c, 'right'); });
  y += calcH + gap;
  const ng = g.createLinearGradient(pad, y, W - pad, y); ng.addColorStop(0, '#355e1d'); ng.addColorStop(1, '#6fa532');
  g.fillStyle = ng; rr(pad, y, W - pad * 2, netH, 14); g.fill();
  text('Amount after commission', pad + 16, y + 25, 15, 700, '#ffffff'); text(d.net, W - pad - 16, y + 25, 21, 800, '#ffffff', 'right');
  return await new Promise<Blob>((ok, no) => canvas.toBlob(b => b ? ok(b) : no(new Error('Could not make the image.')), 'image/png'));
}

export async function saveSalesPng(blob: Blob, day: string) { checkDownloads(); save(blob, `Balaji-Milk-Sales-${day}.png`); }
export async function shareSalesPng(blob: Blob, day: string) {
  const file = new File([blob], `Balaji-Milk-Sales-${day}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Milk sales' }); } catch (e) { if ((e as Error).name !== 'AbortError') throw e; } return true; }
  return false;
}

export interface TakenImageData {
  dateLabel: string;
  brands: { name: string; net: string; litres: string; amount: string; types: { type: string; taken: string; extra: string; returned: string; net: string; litres: string; rate: string; amount: string }[] }[];
  totals: { litres: string; amount: string; commissionLabel: string; commission: string; net: string };
}

/** Milk taken, extra and returned per brand in square boxes, then the calculation after commission. */
export async function takenPng(d: TakenImageData): Promise<Blob> {
  const W = 520, S = 3, pad = 16, gap = 10, cols = 3, box = (W - pad * 2 - gap * (cols - 1)) / cols, font = '"Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  try { await document.fonts?.load('800 20px "Plus Jakarta Sans"'); } catch { /* fall back to system font */ }
  const headH = 78, calcH = 3 * 34 + 14, netH = 50, topH = 74, typeH = 44;
  const boxH = (b: TakenImageData['brands'][number]) => topH + b.types.length * typeH + 8;
  const rowsOf: TakenImageData['brands'][] = []; d.brands.forEach((b, i) => { if (i % cols === 0) rowsOf.push([]); rowsOf[rowsOf.length - 1].push(b); });
  const rowH = rowsOf.map(r => Math.max(...r.map(boxH)));
  const tilesH = rowH.reduce((a, x) => a + x + gap, 0);
  const h = headH + pad + tilesH + calcH + gap + netH + pad;
  const canvas = document.createElement('canvas');
  canvas.width = W * S; canvas.height = h * S;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('This browser cannot make the image.');
  g.scale(S, S);
  const rr = (x: number, y: number, w: number, hh: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, hh, r); };
  const text = (t: string, x: number, y: number, size: number, weight: number, color: string, align: CanvasTextAlign = 'left') => {
    g.font = `${weight} ${size}px ${font}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, x, y);
  };
  const card = (x: number, y: number, w: number, hh: number) => { g.fillStyle = '#ffffff'; rr(x, y, w, hh, 14); g.fill(); g.strokeStyle = '#dfe8d0'; g.lineWidth = 1; rr(x, y, w, hh, 14); g.stroke(); };
  g.fillStyle = '#f1f4ea'; g.fillRect(0, 0, W, h);
  const hg = g.createLinearGradient(0, 0, W, headH); hg.addColorStop(0, '#2c4f17'); hg.addColorStop(1, '#6fa532');
  g.fillStyle = hg; g.fillRect(0, 0, W, headH);
  text('Balaji Milk Delivery', pad, 28, 21, 800, '#ffffff');
  text(d.dateLabel, pad, 54, 13, 600, '#e4efcf');
  text(d.totals.litres, W - pad, 41, 22, 800, '#ffffff', 'right');
  let top = headH + pad;
  rowsOf.forEach((r, ri) => {
    r.forEach((b, i) => {
      const x = pad + i * (box + gap), y = top;
      card(x, y, box, rowH[ri]);
      text(b.name, x + 11, y + 18, 14, 800, '#355e1d');
      text(b.amount.replace('.00', ''), x + 11, y + 42, 19, 800, '#1d2b16');
      text(`${b.net} pkt · ${b.litres}`, x + 11, y + 62, 11, 600, '#6b7a5f');
      b.types.forEach((t, k) => {
        const ty = y + topH + k * typeH;
        g.strokeStyle = '#eef2e6'; g.beginPath(); g.moveTo(x + 11, ty - 4); g.lineTo(x + box - 11, ty - 4); g.stroke();
        text(t.type, x + 11, ty + 8, 11, 800, '#355e1d'); text(t.amount.replace('.00', ''), x + box - 11, ty + 8, 11, 800, '#1d2b16', 'right');
        text(`${t.taken} +${t.extra} `, x + 11, ty + 24, 10, 600, '#4a5a3f');
        text(`−${t.returned}`, x + box - 11, ty + 24, 10, 700, '#b83a32', 'right');
        text(`${t.litres} × ₹${t.rate}`, x + 11, ty + 37, 9, 600, '#6b7a5f');
      });
    });
    top += rowH[ri] + gap;
  });
  let y = top;
  card(pad, y, W - pad * 2, calcH);
  const rows: [string, string, string][] = [['Total litres', d.totals.litres, '#1d2b16'], ['Total amount', d.totals.amount, '#1d2b16'], [d.totals.commissionLabel, `− ${d.totals.commission}`, '#b83a32']];
  rows.forEach(([a, b, c], i) => { text(a, pad + 16, y + 24 + i * 34, 14, 600, c); text(b, W - pad - 16, y + 24 + i * 34, 16, 800, c, 'right'); });
  y += calcH + gap;
  const ng = g.createLinearGradient(pad, y, W - pad, y); ng.addColorStop(0, '#355e1d'); ng.addColorStop(1, '#6fa532');
  g.fillStyle = ng; rr(pad, y, W - pad * 2, netH, 14); g.fill();
  text('Amount after commission', pad + 16, y + 25, 15, 700, '#ffffff'); text(d.totals.net, W - pad - 16, y + 25, 21, 800, '#ffffff', 'right');
  return await new Promise<Blob>((ok, no) => canvas.toBlob(b => b ? ok(b) : no(new Error('Could not make the image.')), 'image/png'));
}
export async function saveTakenPng(blob: Blob, day: string) { checkDownloads(); save(blob, `Balaji-Milk-Taken-Returned-${day}.png`); }
export async function shareTakenPng(blob: Blob, day: string) {
  const file = new File([blob], `Balaji-Milk-Taken-Returned-${day}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Milk taken and returned' }); } catch (e) { if ((e as Error).name !== 'AbortError') throw e; } return true; }
  return false;
}
