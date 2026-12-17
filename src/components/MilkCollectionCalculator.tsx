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
    const w=520,g=24,p=36,rowH=58,head=150,foot=58;
    const heights=activeBrands.map(brand=>head+calculations.filter(item=>item.row.brand===brand).length*rowH+foot);
    const bands: number[] = [];for(let i=0;i<heights.length;i+=2)bands.push(Math.max(...heights.slice(i,i+2)));
    const canvas=document.createElement('canvas');canvas.width=p*2+w*2+g;canvas.height=p*2+140+bands.reduce((a,b)=>a+b,0)+(bands.length-1)*g+280;
    const ctx=canvas.getContext('2d');if(!ctx){notify('Could not create collection image.');return;}
    ctx.fillStyle='#f4f7fb';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#10243a';ctx.font='bold 34px Arial';ctx.fillText('BALAJI MILK POINT',p,p+38);ctx.font='bold 24px Arial';ctx.fillText('TODAY MILK COLLECTION',p,p+78);ctx.font='18px Arial';ctx.fillStyle='#526174';ctx.fillText(dateLabel(date),p,p+110);
    let y=p+140;
    activeBrands.forEach((brand,i)=>{const col=i%2,band=Math.floor(i/2);if(col===0&&band>0)y+=bands[band-1]+g;const x=p+col*(w+g),top=y,items=calculations.filter(it=>it.row.brand===brand),h=heights[i];
      ctx.fillStyle='#fff';ctx.fillRect(x,top,w,h);ctx.strokeStyle='#d8e1ec';ctx.strokeRect(x,top,w,h);ctx.fillStyle='#e8f1fb';ctx.fillRect(x,top,w,58);ctx.fillStyle='#10243a';ctx.font='bold 24px Arial';ctx.fillText(brand,x+18,top+37);
      ctx.textAlign='right';ctx.font='bold 20px Arial';ctx.fillText(money(items.reduce((z,it)=>z+it.amount,0)),x+w-18,top+37);ctx.textAlign='left';
      let yy=top+88;items.forEach(it=>{const unit=it.row.packetFixedPrice?'pkt':'L';ctx.fillStyle='#25364a';ctx.font='bold 17px Arial';ctx.fillText(it.row.milkType,x+18,yy);ctx.fillStyle='#526174';ctx.font='15px Arial';ctx.fillText('Taken '+it.taken+' '+unit+' | Return '+it.returned+' '+unit+' | Net '+it.net+' '+unit,x+18,yy+24);ctx.textAlign='right';ctx.fillStyle='#10243a';ctx.font='bold 17px Arial';ctx.fillText(money(it.amount),x+w-18,yy+24);ctx.textAlign='left';yy+=rowH;});
      ctx.strokeStyle='#d8e1ec';ctx.beginPath();ctx.moveTo(x+16,top+h-foot);ctx.lineTo(x+w-16,top+h-foot);ctx.stroke();ctx.fillStyle='#10243a';ctx.font='bold 18px Arial';ctx.fillText('Brand total',x+18,top+h-20);ctx.textAlign='right';ctx.fillText(money(items.reduce((z,it)=>z+it.amount,0)),x+w-18,top+h-20);ctx.textAlign='left';
    });
    const ty0=y+bands[bands.length-1]+g;ctx.fillStyle='#fff';ctx.fillRect(p,ty0,canvas.width-p*2,280);ctx.strokeStyle='#d8e1ec';ctx.strokeRect(p,ty0,canvas.width-p*2,280);
    const totals=[['Taken litres',Number(totalTaken.toFixed(2))+' L'],['Returned litres',Number(totalReturned.toFixed(2))+' L'],['Special packets net',Number(totalPackets.toFixed(2))+' packets'],['Net litres',Number(totalQuantity.toFixed(2))+' L'],['Total amount',money(totalAmount)],['Commission (net litres x Rs 5)','- '+money(commission)],['FINAL AMOUNT',money(finalAmount)]];let ty=ty0+34;
    totals.forEach((v,i)=>{ctx.fillStyle=i===6?'#087443':'#25364a';ctx.font=i===6?'bold 24px Arial':'18px Arial';ctx.fillText(v[0],p+20,ty);ctx.textAlign='right';ctx.fillText(v[1],canvas.width-p-20,ty);ctx.textAlign='left';ty+=i===6?42:31;});
    const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob || blob.type !== 'image/png'){notify('Could not create the PNG collection image.');return;}
    const file=new File([blob],'today-milk-collection.png',{type:'image/png'});
    // Share the actual PNG file only. Never fall back to sharing a text summary.
    try {
      if(typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare({files:[file]})) {
        await navigator.share({title:'Today Milk Collection',files:[file]});
        return;
      }
    } catch(error) {
      if((error as Error).name === 'AbortError') return;
      // If the browser rejects file sharing, save the PNG so it can be attached manually.
    }
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=url;
    link.download=file.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),1500);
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
