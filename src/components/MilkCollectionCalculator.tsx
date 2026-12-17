import { useEffect, useMemo, useState } from 'react';
import type { Customer, MilkProduct } from '../lib/types';
import { getProducts } from '../lib/billing';
import { money } from '../lib/format';

type Props = { customers: Customer[]; date: string; notify: (message: string) => void };
type Qty = { taken: string; returned: string };
type Row = MilkProduct & { key: string; rate: number; packetFixedPrice: boolean };
const normalize = (value: string) => value.trim().toLowerCase().replace(/[\s_-]+/g, '');
const isFixedPacket = (brand: string, type: string) => { const b = normalize(brand); const t = normalize(type); return (b === 'heritage' && t.includes('curd')) || (b.includes('motherdairy') && /(?:tm|2m).*200ml|200ml.*(?:tm|2m)/.test(t)); };

const dateLabel = (value: string) => new Date(value + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

export default function MilkCollectionCalculator({ customers, date, notify }: Props) {
  const [quantities, setQuantities] = useState<Record<string, Qty>>({});
  useEffect(() => setQuantities({}), [date]);
  const rows = useMemo(() => {
    const grouped = new Map<string, { product: MilkProduct; prices: number[] }>();
    customers.forEach(customer => getProducts(customer).forEach(product => {
      const brand = product.brand || 'Other';
      const milkType = product.milkType || 'Milk';
      const packetFixedPrice = isFixedPacket(brand, milkType);
      const key = [brand, milkType].join('||');
      const pricePerLitre = packetFixedPrice ? 9 : product.unit === 'packet' ? (Number(product.unitPrice) || 0) / (brand.trim().toLowerCase() === 'mother dairy' ? 0.2 : 0.5) : (Number(product.unitPrice) || 0);
      const found = grouped.get(key);
      if (found) found.prices.push(pricePerLitre);
      else grouped.set(key, { product: { ...product, unit: packetFixedPrice ? 'packet' : 'litre' }, prices: [pricePerLitre] });
    }));
    const result: Row[] = [...grouped.entries()].map(([key, item]) => ({
      ...item.product,
      brand: item.product.brand || 'Other',
      key,
      rate: item.prices.reduce((sum, price) => sum + price, 0) / item.prices.length,
      packetFixedPrice: isFixedPacket(item.product.brand || 'Other', item.product.milkType || 'Milk'),
    }));
    const standardBrands = ['Heritage', 'Vijaya', 'Amul', 'Nandini', 'Mother Dairy'];
    const standardTypes = ['TM', 'CM', 'SM', 'WM', 'Small Curd'];
    for (const brand of standardBrands) {
      for (const milkType of standardTypes) {
        const existing = result.some(row => normalize(row.brand || '') === normalize(brand) && normalize(row.milkType || '') === normalize(milkType));
        if (!existing) {
          const key = [brand, milkType].join('||');
          result.push({
            id: key, brand, milkType, dailyQuantity: 0,
            unit: milkType === 'Small Curd' || brand === 'Mother Dairy' && milkType === 'TM' ? 'packet' : 'litre',
            unitPrice: 0, key, rate: 0,
            packetFixedPrice: isFixedPacket(brand, milkType),
          });
        }
      }
    }
    return result;
  }, [customers]);

  const brandOrder = ['heritage', 'vijaya', 'amul', 'nandini', 'motherdairy'];
  const typeOrder = ['tm', 'cm', 'sm', 'wm', 'smallcurd'];
  const brands = [...new Set(rows.map(row => row.brand || 'Other'))].sort((a, b) => {
    const ai = brandOrder.indexOf(normalize(a)), bi = brandOrder.indexOf(normalize(b));
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi) || a.localeCompare(b);
  });
  const calculations = rows.map(row => {
    const input = quantities[row.key] || { taken: '', returned: '' };
    const taken = Math.max(0, Number(input.taken) || 0);
    const returned = Math.max(0, Number(input.returned) || 0);
    const net = Math.max(0, taken - returned);
    return { row, taken, returned, net, amount: net * row.rate };
  });
  const totalTaken = calculations.filter(item => !item.row.packetFixedPrice).reduce((sum, item) => sum + item.taken, 0);
  const totalReturned = calculations.filter(item => !item.row.packetFixedPrice).reduce((sum, item) => sum + item.returned, 0);
  const totalQuantity = calculations.filter(item => !item.row.packetFixedPrice).reduce((sum, item) => sum + item.net, 0);
  const totalPackets = calculations.filter(item => item.row.packetFixedPrice).reduce((sum, item) => sum + item.net, 0);
  const totalAmount = calculations.reduce((sum, item) => sum + item.amount, 0);
  const commission = totalQuantity * 5;
  const finalAmount = totalAmount - commission;

  async function shareBill() {
    const activeBrands = brands.filter(brand => calculations.some(item => item.row.brand === brand));
    if (!activeBrands.length) { notify('No milk products to include in the bill.'); return; }

    const canvasWidth = 900;
    const padding = 36;
    const cardWidth = canvasWidth - padding * 2;
    const cardHeader = 68;
    const rowHeight = 64;
    const cardFooter = 58;
    const cardGap = 20;
    const cardHeights = activeBrands.map(brand =>
      cardHeader + 40 + calculations.filter(item => item.row.brand === brand).length * rowHeight + cardFooter
    );
    const totalsHeight = 330;
    const canvasHeight = padding * 2 + 150 + cardHeights.reduce((sum, height) => sum + height, 0)
      + cardGap * (activeBrands.length - 1) + 24 + totalsHeight;

    const canvas = document.createElement('canvas');
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) { notify('Could not create collection image.'); return; }

    ctx.fillStyle = '#f3f6ee';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#20351b';
    ctx.font = 'bold 38px Arial';
    ctx.fillText('BALAJI MILK POINT', padding, padding + 42);
    ctx.font = 'bold 27px Arial';
    ctx.fillText('TODAY MILK COLLECTION', padding, padding + 88);
    ctx.fillStyle = '#63715b';
    ctx.font = '20px Arial';
    ctx.fillText(dateLabel(date), padding, padding + 124);

    let y = padding + 158;
    activeBrands.forEach(brand => {
      const items = calculations.filter(item => item.row.brand === brand);
      const height = cardHeights[activeBrands.indexOf(brand)];
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(padding, y, cardWidth, height);
      ctx.strokeStyle = '#d5dfca';
      ctx.lineWidth = 2;
      ctx.strokeRect(padding, y, cardWidth, height);

      ctx.fillStyle = '#e7f0d8';
      ctx.fillRect(padding, y, cardWidth, cardHeader);
      ctx.fillStyle = '#29451e';
      ctx.font = 'bold 27px Arial';
      ctx.fillText(brand, padding + 22, y + 43);
      ctx.textAlign = 'right';
      ctx.font = 'bold 25px Arial';
      ctx.fillText(money(items.reduce((sum, item) => sum + item.amount, 0)), canvasWidth - padding - 22, y + 43);
      ctx.textAlign = 'left';

      const left = padding + 22;
      const cols = { type: left, taken: 310, returned: 440, net: 570, amount: canvasWidth - padding - 22 };
      let rowY = y + cardHeader;
      ctx.fillStyle = '#f7f9f4';
      ctx.fillRect(padding, rowY, cardWidth, 40);
      ctx.fillStyle = '#66735f';
      ctx.font = 'bold 16px Arial';
      ctx.fillText('TYPE', cols.type, rowY + 26);
      ctx.fillText('TAKEN', cols.taken, rowY + 26);
      ctx.fillText('RETURN', cols.returned, rowY + 26);
      ctx.fillText('NET', cols.net, rowY + 26);
      ctx.textAlign = 'right';
      ctx.fillText('AMOUNT', cols.amount, rowY + 26);
      ctx.textAlign = 'left';
      rowY += 40;

      items.forEach(item => {
        ctx.strokeStyle = '#e7ece2';
        ctx.beginPath();
        ctx.moveTo(padding + 16, rowY + rowHeight);
        ctx.lineTo(canvasWidth - padding - 16, rowY + rowHeight);
        ctx.stroke();

        const unit = item.row.packetFixedPrice ? 'pkt' : 'L';
        ctx.fillStyle = '#263624';
        ctx.font = 'bold 19px Arial';
        ctx.fillText(item.row.milkType, cols.type, rowY + 38);
        ctx.font = '18px Arial';
        ctx.fillStyle = '#43513f';
        ctx.fillText(item.taken + ' ' + unit, cols.taken, rowY + 38);
        ctx.fillText(item.returned + ' ' + unit, cols.returned, rowY + 38);
        ctx.fillStyle = '#29451e';
        ctx.font = 'bold 18px Arial';
        ctx.fillText(item.net + ' ' + unit, cols.net, rowY + 38);
        ctx.textAlign = 'right';
        ctx.fillText(money(item.amount), cols.amount, rowY + 38);
        ctx.textAlign = 'left';
        rowY += rowHeight;
      });

      const footerY = y + height - cardFooter;
      ctx.fillStyle = '#f7f9f4';
      ctx.fillRect(padding, footerY, cardWidth, cardFooter);
      ctx.fillStyle = '#53634b';
      ctx.font = 'bold 19px Arial';
      ctx.fillText('BRAND TOTAL', padding + 22, footerY + 36);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#29451e';
      ctx.font = 'bold 22px Arial';
      ctx.fillText(money(items.reduce((sum, item) => sum + item.amount, 0)), canvasWidth - padding - 22, footerY + 36);
      ctx.textAlign = 'left';
      y += height + cardGap;
    });

    y -= cardGap;
    y += 24;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(padding, y, cardWidth, totalsHeight);
    ctx.strokeStyle = '#d5dfca';
    ctx.strokeRect(padding, y, cardWidth, totalsHeight);

    const totals = [
      ['Total taken (litres)', Number(totalTaken.toFixed(2)) + ' L'],
      ['Total returned (litres)', Number(totalReturned.toFixed(2)) + ' L'],
      ['Special packets (net)', Number(totalPackets.toFixed(2)) + ' packets'],
      ['Net litres', Number(totalQuantity.toFixed(2)) + ' L'],
      ['Total amount', money(totalAmount)],
      ['Commission (net litres × ₹5)', '− ' + money(commission)],
      ['FINAL AMOUNT', money(finalAmount)],
    ];
    let totalY = y + 42;
    totals.forEach((item, index) => {
      const isFinal = index === totals.length - 1;
      if (isFinal) {
        ctx.fillStyle = '#e7f0d8';
        ctx.fillRect(padding + 1, totalY - 30, cardWidth - 2, 62);
      }
      ctx.fillStyle = isFinal ? '#29451e' : '#344331';
      ctx.font = isFinal ? 'bold 25px Arial' : '20px Arial';
      ctx.fillText(item[0], padding + 22, totalY + (isFinal ? 8 : 0));
      ctx.textAlign = 'right';
      ctx.font = isFinal ? 'bold 27px Arial' : 'bold 20px Arial';
      ctx.fillText(item[1], canvasWidth - padding - 22, totalY + (isFinal ? 8 : 0));
      ctx.textAlign = 'left';
      totalY += isFinal ? 54 : 39;
    });

    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob || blob.type !== 'image/png') { notify('Could not create the PNG collection image.'); return; }
    const file = new File([blob], 'today-milk-collection.png', { type: 'image/png' });
    try {
      if (typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: 'Today Milk Collection', files: [file] });
        return;
      }
    } catch (error) {
      if ((error as Error).name === 'AbortError') return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    notify('PNG image downloaded. Open it from Downloads and share the image on WhatsApp. This browser cannot share image files directly.');
  }

  return <section className="collection-calculator">
    <div className="collection-heading">
      <div><h2>Today Milk Collection</h2><p>Enter regular milk in litres and the two special products in packets.</p></div>
      <span>{dateLabel(date)}</span>
    </div>
    {brands.length === 0 ? <p className="hint">Add customer milk products to see the brand-wise calculator.</p> : <div className="collection-brand-grid">{brands.map(brand => {
      const items = calculations.filter(item => item.row.brand === brand);
      const brandAmount = items.reduce((sum, item) => sum + item.amount, 0);
      const sortedItems = [...items].sort((a, b) => {
        const ai = typeOrder.indexOf(normalize(a.row.milkType)), bi = typeOrder.indexOf(normalize(b.row.milkType));
        return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi) || a.row.milkType.localeCompare(b.row.milkType);
      });
      return <section className="collection-brand" key={brand}>
        <header><h3>{brand}</h3><strong>{money(brandAmount)}</strong></header>
        <div className="collection-table-head"><span>Type</span><span>Taken</span><span>Return</span></div>
        {sortedItems.map(item => <div className="collection-row" key={item.row.key}>
          <div className="collection-product"><strong>{item.row.milkType}</strong><small>{item.row.packetFixedPrice ? 'Packets' : 'Litres'} · Net {Number(item.net.toFixed(2))} · {money(item.amount)}</small></div>
          <label><input aria-label={brand + ' ' + item.row.milkType + ' taken'} type="number" min="0" step={item.row.packetFixedPrice ? '1' : '0.01'} inputMode="decimal" placeholder="0" value={(quantities[item.row.key] || { taken: '', returned: '' }).taken} onChange={event => setQuantities(old => ({ ...old, [item.row.key]: { ...(old[item.row.key] || { taken: '', returned: '' }), taken: event.target.value } }))} /></label>
          <label><input aria-label={brand + ' ' + item.row.milkType + ' returned'} type="number" min="0" step={item.row.packetFixedPrice ? '1' : '0.01'} inputMode="decimal" placeholder="0" value={(quantities[item.row.key] || { taken: '', returned: '' }).returned} onChange={event => setQuantities(old => ({ ...old, [item.row.key]: { ...(old[item.row.key] || { taken: '', returned: '' }), returned: event.target.value } }))} /></label>
        </div>)}
        <footer>Amount after returns <strong>{money(brandAmount)}</strong></footer>
      </section>;
    })}</div>}
    <dl className="collection-totals">
      <dt>Total taken (litres)</dt><dd>{Number(totalTaken.toFixed(2))} L</dd>
      <dt>Total returned (litres)</dt><dd>{Number(totalReturned.toFixed(2))} L</dd>
      {totalPackets > 0 && <><dt>Special packets (net)</dt><dd>{Number(totalPackets.toFixed(2))} packets</dd></>}
      <dt>Net litres</dt><dd>{Number(totalQuantity.toFixed(2))} L</dd>
      <dt>Total amount</dt><dd>{money(totalAmount)}</dd>
      <dt className="minus">Commission ({Number(totalQuantity.toFixed(2))} L × ₹5)</dt><dd className="minus">− {money(commission)}</dd>
      <dt className="final">Final amount</dt><dd className="final">{money(finalAmount)}</dd>
    </dl>
    <button type="button" className="btn wide gradient" onClick={() => void shareBill()}>Share PNG image</button>
    <p className="hint">Regular milk quantities are entered in litres. Heritage Curd (including Curd-200ml / Small Curd) and Mother Dairy TM-200ml are entered as packets at ₹9 per packet. Commission is ₹5 per net litre only. Other packet-based customer prices are converted to per-litre rates.</p>
  </section>;
}
