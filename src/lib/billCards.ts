import newYearArt from '../assets/bill-newyear.webp';
import riderArt from '../assets/rider-cut.webp';
import { address, calc, flatNo, getProducts, unitLabel, type DeliveryMode } from './billing';
import { groupByBuilding, sheetsOf } from './buildings';
import { festivalNow } from './festivals';
import { money, monthLabel, monthName, stepMonth } from './format';
import type { Customer, MonthlyRegister } from './types';

/** One bill is drawn on this grid; ten units are one millimetre on the A4 sheet. */
const W = 955, H = 930, HEAD = 290, PAY = 70;
/** Customers pay the bill to this number. */
export const PAY_NUMBER = '9603918990';
export const PER_PAGE = 6;
const FONT = "'Plus Jakarta Sans', Arial, sans-serif";
/** month: only when this customer's bill is for another month than the rest of the sheet. */
/** register: the month before the bill's month. */
export interface BillInput { customer: Customer; register?: MonthlyRegister; month?: string }

/** January bills wish the new year; other months use a festival of that day, or a thank you. */
export function billGreeting(month: string): { lines: string[]; wish: string; newYear: boolean } {
  const [y, m] = month.split('-').map(Number);
  if (m === 1) return { lines: ['Happy', `New Year ${y}`], wish: 'Wishing your family health and happiness', newYear: true };
  const fest = festivalNow()?.festival;
  if (fest) return { lines: [fest.hi], wish: fest.note, newYear: fest.scene === 'fireworks' };
  return { lines: ['Thank you!'], wish: 'Pure milk, happy homes', newYear: false };
}

const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Could not load the bill picture')); i.src = src; });
async function art() {
  await Promise.all(['600', '700', '800'].map(w => document.fonts?.load(`${w} 30px 'Plus Jakarta Sans'`).catch(() => [])));
  const [newYear, rider] = await Promise.all([load(newYearArt), load(riderArt)]);
  return { newYear, rider };
}

function drawBill(g: CanvasRenderingContext2D, left: number, top: number, { customer: c, register, month: own }: BillInput, sheetMonth: string, mode: DeliveryMode, pics: Awaited<ReturnType<typeof art>>) {
  const month = own || sheetMonth, v = calc(c, month, register, mode), greet = billGreeting(month), name = monthName(month), before = monthName(stepMonth(month, -1));
  const text = (s: string, x: number, y: number, size: number, weight: number, color: string, align: CanvasTextAlign = 'left', max = W) => {
    g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic';
    let px = size; g.font = `${weight} ${px}px ${FONT}`;
    // Long names get smaller letters first and are cut only as a last step.
    while (px > size * .62 && g.measureText(s).width > max) g.font = `${weight} ${--px}px ${FONT}`;
    let t = s; while (t.length > 1 && g.measureText(t).width > max) t = t.slice(0, -2) + '…';
    g.fillText(t, x, y);
  };
  const box = (x: number, y: number, w: number, h: number, r: number, color: string) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  g.save(); g.translate(left, top);
  g.beginPath(); g.roundRect(0, 0, W, H, 34); g.clip();
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);

  // Greeting picture
  if (greet.newYear) g.drawImage(pics.newYear, 0, 0, W, HEAD);
  else {
    const grad = g.createLinearGradient(0, 0, W, HEAD); grad.addColorStop(0, '#1d3a12'); grad.addColorStop(1, '#6b9a2c');
    g.fillStyle = grad; g.fillRect(0, 0, W, HEAD);
    g.fillStyle = '#dcecb4'; g.beginPath(); g.ellipse(W - 170, HEAD + 40, 260, 190, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.fillRect(0, HEAD, W, H - HEAD); // the hill stays in the header
    g.drawImage(pics.rider, W - 268, 36, 222, 222 * pics.rider.height / pics.rider.width);
  }
  text('BALAJI MILK DELIVERY', 38, 58, 30, 800, '#fff', 'left', 440);
  text('Fresh Milk Delivered Daily', 38, 92, 23, 600, '#d6f08c', 'left', 440);
  greet.lines.forEach((line, i) => text(line, 36, (greet.lines.length > 1 ? 160 : 190) + i * 60, 62, 800, '#ffd98a', 'left', 480));
  text(greet.wish, 38, 260, 22, 600, '#f1f7d8', 'left', 470);

  // Customer
  const flat = flatNo(c);
  text(c.name, 38, HEAD + 58, 42, 800, '#1d2b16', 'left', 520);
  if (flat) { g.font = `800 34px ${FONT}`; const w = Math.min(330, g.measureText(flat).width + 44); box(W - 38 - w, HEAD + 18, w, 54, 27, '#e4efcf'); text(flat, W - 38 - w / 2, HEAD + 57, 34, 800, '#355e1d', 'center', w - 36); }
  text(`Milk bill · ${monthLabel(month)}`, 38, HEAD + 100, 27, 700, '#b8420f', 'left', 400);
  if (!flat) text(address(c), W - 38, HEAD + 56, 24, 600, '#5d6b55', 'right', 330);
  text(`${before}: ${v.deliveredDays} present · ${v.absentDays} absent ${v.absentDays === 1 ? 'day' : 'days'}`, W - 38, HEAD + 100, 25, 600, '#5d6b55', 'right', 460);

  // Lines: what does not apply to this customer is left out, so everything fits.
  const lines: [string, string, string?][] = getProducts(c).map(p => [`${p.brand} ${p.milkType}`, `${p.dailyQuantity} ${unitLabel(p.unit, p.dailyQuantity)} daily × ${money(p.unitPrice)}`, 'soft']);
  lines.push([`Regular milk, ${name}`, money(v.regular)]);
  if (v.absent) lines.push([`${before} absent, ${v.absentDays} ${v.absentDays === 1 ? 'day' : 'days'}`, `− ${money(v.absent)}`, 'less']);
  if (v.extra || v.plain) lines.push([`${before} extra milk (${v.extraQty})`, `+ ${money(v.extra)}`]);
  if (v.returned || v.plain) lines.push([`${before} returned (${v.returnedQty})`, `− ${money(v.returned)}`, 'less']);
  for (const i of v.items) lines.push([`${before} ${i.name} × ${i.qty}`, `+ ${money(i.amount)}`]);
  if (v.delivery) lines.push(['Delivery charge', `+ ${money(v.delivery)}`]);
  const y0 = HEAD + 124, room = H - 118 - PAY - 12 - y0, step = Math.min(52, room / lines.length), size = Math.min(29, step * .62);
  lines.forEach(([label, amount, kind], i) => {
    const y = y0 + i * step, base = y + step / 2 + size * .36;
    if (kind === 'soft') box(28, y + 1, W - 56, step - 2, 10, '#f1f7e2');
    else { g.fillStyle = '#e6eddb'; g.fillRect(38, y + step - 1, W - 76, 2); }
    text(label, 42, base, size, kind === 'soft' ? 700 : 600, '#2f3d28', 'left', 440); text(amount, W - 42, base, size, 700, kind === 'less' ? '#b83a32' : '#1d2b16', 'right', 440);
  });

  // Where to pay
  const py = H - 118 - PAY, mid = py + PAY / 2; g.fillStyle = '#fff3d6'; g.fillRect(0, py, W, PAY);
  box(40, mid - 25, 32, 50, 7, '#355e1d'); box(44, mid - 19, 24, 36, 3, '#fff'); box(52, mid + 19, 8, 3, 1.5, '#fff'); text('₹', 56, mid + 8, 25, 800, '#355e1d', 'center');
  text('Please pay to this PhonePe number', 88, mid + 9, 27, 700, '#1d2b16', 'left', 510);
  text(PAY_NUMBER, W - 42, mid + 14, 42, 800, '#b8420f', 'right', 320);

  // Total
  const ty = H - 118; g.fillStyle = '#355e1d'; g.fillRect(0, ty, W, 118);
  text('TOTAL DUE', 40, ty + 56, 32, 800, '#fff'); text('Thank you for choosing us', 40, ty + 90, 21, 600, '#d6f08c');
  text(money(v.total), W - 40, ty + 80, 58, 800, '#ffd98a', 'right', 480);
  g.restore();
  g.strokeStyle = '#a9c08d'; g.lineWidth = 3; g.beginPath(); g.roundRect(left + 1.5, top + 1.5, W - 3, H - 3, 33); g.stroke();
}

function canvasOf(w: number, h: number) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  return { canvas, g };
}
const toBlob = (canvas: HTMLCanvasElement, type: string, q?: number) => new Promise<Blob>((ok, no) => canvas.toBlob(b => (b ? ok(b) : no(new Error('Could not create the bill image'))), type, q));

/** One bill as a picture for WhatsApp. */
export async function billImage(bill: BillInput, month: string, mode: DeliveryMode) {
  const { canvas, g } = canvasOf(W + 40, H + 40);
  drawBill(g, 20, 20, bill, month, mode, await art());
  return toBlob(canvas, 'image/png');
}

/** One bill on its own small page. */
export async function billPagePdf(bill: BillInput, month: string, mode: DeliveryMode) {
  const { jsPDF } = await import('jspdf');
  const { canvas, g } = canvasOf(W + 40, H + 40); drawBill(g, 20, 20, bill, month, mode, await art());
  const w = 148, h = w * canvas.height / canvas.width, pdf = new jsPDF({ unit: 'mm', format: [w, h] });
  pdf.addImage(canvas.toDataURL('image/jpeg', .93), 'JPEG', 0, 0, w, h);
  return pdf.output('blob');
}

/** One line of the customer list; `note` says why there is no bill. */
export interface ListRow { customer: Customer; amount: number; note?: string }

/** All customers, building by building, on A4 pages that go before the bills. */
function listPages(rows: ListRow[], month: string) {
  const groups = groupByBuilding(rows), ROW = 58, TOP = 300, BOTTOM = 2850, L = 90, R = 2010, out: HTMLCanvasElement[] = [];
  let g!: CanvasRenderingContext2D, y = BOTTOM, count = 0;
  const put = (s: string, x: number, size: number, weight: number, color: string, max: number, align: CanvasTextAlign = 'left') => {
    g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic';
    let t = s; while (t.length > 1 && g.measureText(t).width > max) t = t.slice(0, -2) + '…';
    g.fillText(t, x, y + 40);
  };
  const page = () => {
    const made = canvasOf(2100, 2970); g = made.g; out.push(made.canvas);
    g.fillStyle = '#355e1d'; g.fillRect(0, 0, 2100, 200);
    y = 50; put('BALAJI MILK DELIVERY', L, 46, 800, '#fff', 1100); put(monthLabel(month), R, 46, 800, '#ffd98a', 700, 'right');
    y = 112; put('All customers, apartment wise', L, 32, 600, '#d6f08c', 1100); put(`${rows.length} customers · page ${out.length}`, R, 32, 600, '#d6f08c', 700, 'right');
    y = 214; put('No.', L, 27, 700, '#5d6b55', 100); put('Flat', L + 110, 27, 700, '#5d6b55', 250); put('Customer', L + 400, 27, 700, '#5d6b55', 500); put('Daily milk', L + 950, 27, 700, '#5d6b55', 600); put('Bill', R, 27, 700, '#5d6b55', 200, 'right');
    y = TOP - 20;
  };
  const head = (title: string, n: number, more: boolean) => { g.fillStyle = '#e4efcf'; g.fillRect(L - 20, y, R - L + 40, ROW); put(`${title}${more ? ' (continued)' : ''}`, L, 34, 800, '#1d2b16', 1200); put(`${n} ${n === 1 ? 'customer' : 'customers'}`, R, 29, 700, '#355e1d', 500, 'right'); y += ROW + 4; };
  for (const { title, bills: list } of groups) {
    if (y + ROW * 3 > BOTTOM) page();
    head(title, list.length, false);
    for (const { customer: c, amount, note } of list) {
      if (y + ROW > BOTTOM) { page(); head(title, list.length, true); }
      put(String(++count), L, 29, 600, '#5d6b55', 100); put(c.floor?.trim() || c.apartment?.trim() || '-', L + 110, 31, 800, '#355e1d', 270); put(c.name, L + 400, 31, 700, '#1d2b16', 530);
      put(getProducts(c).map(p => `${p.brand} ${p.milkType} ${p.dailyQuantity} ${unitLabel(p.unit, p.dailyQuantity)}`).join(' + '), L + 950, 27, 600, '#2f3d28', 690);
      put(note || money(amount), R, note ? 27 : 31, note ? 600 : 800, note ? '#b83a32' : '#1d2b16', 260, 'right');
      g.fillStyle = '#e6eddb'; g.fillRect(L, y + ROW - 2, R - L, 2); y += ROW;
    }
    if (list.length === 1) { y += 18; continue; }
    const due = list.reduce((s, r) => s + (r.note ? 0 : r.amount), 0); if (y + ROW > BOTTOM) page();
    put(`${title} total`, L + 400, 30, 800, '#355e1d', 900); put(money(due), R, 32, 800, '#b8420f', 400, 'right'); y += ROW + 22;
  }
  if (y + 90 > BOTTOM) page();
  g.fillStyle = '#355e1d'; g.fillRect(L - 20, y, R - L + 40, 84); y += 14;
  put('TOTAL OF ALL BILLS', L, 36, 800, '#fff', 900); put(money(rows.reduce((s, r) => s + (r.note ? 0 : r.amount), 0)), R, 42, 800, '#ffd98a', 600, 'right');
  return out;
}

/** Everybody's bills on A4 paper: two across, three down, one building after another, with dotted lines to cut along. */
export async function billSheetsPdf(bills: BillInput[], month: string, mode: DeliveryMode, people: ListRow[], onPage?: (page: number, pages: number) => void) {
  const [{ jsPDF }, pics] = await Promise.all([import('jspdf'), art()]);
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: false }), sheets = sheetsOf(groupByBuilding(bills), PER_PAGE), pages = sheets.length;
  const PW = 2100, PH = 2970, gapX = 60, gapY = 30, mx = (PW - 2 * W - gapX) / 2, my = 82;
  const lists = people.length ? listPages(people, month) : [];
  lists.forEach((canvas, i) => { if (i) pdf.addPage('a4'); pdf.addImage(canvas.toDataURL('image/jpeg', .9), 'JPEG', 0, 0, 210, 297); canvas.width = canvas.height = 0; });
  for (let p = 0; p < pages; p++) {
    onPage?.(p + 1, pages);
    await new Promise(done => setTimeout(done)); // lets the button show its progress
    const { canvas, g } = canvasOf(PW, PH);
    g.strokeStyle = '#9aa58d'; g.lineWidth = 2; g.setLineDash([12, 12]); g.beginPath();
    g.moveTo(PW / 2, 0); g.lineTo(PW / 2, PH);
    for (const row of [1, 2]) { const y = my + row * (H + gapY) - gapY / 2; g.moveTo(0, y); g.lineTo(PW, y); }
    g.stroke(); g.setLineDash([]);
    // Building name on top of the sheet, on a white patch over the cutting line
    g.font = `800 36px ${FONT}`; let title = sheets[p].title; while (title.length > 3 && g.measureText(title).width > PW - 200) title = title.slice(0, -2) + '…';
    const tw = g.measureText(title).width; g.fillStyle = '#fff'; g.fillRect(PW / 2 - tw / 2 - 24, 0, tw + 48, my);
    g.fillStyle = '#1d2b16'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(title, PW / 2, 62);
    sheets[p].bills.forEach((b, i) => drawBill(g, mx + (i % 2) * (W + gapX), my + Math.floor(i / 2) * (H + gapY), b, month, mode, pics));
    if (p || lists.length) pdf.addPage('a4');
    pdf.addImage(canvas.toDataURL('image/jpeg', .9), 'JPEG', 0, 0, 210, 297);
    canvas.width = canvas.height = 0; // frees the phone's memory before the next page
  }
  return pdf.output('blob');
}
