import type {Product} from './domain';

const locale=new Intl.NumberFormat('es-ES',{minimumFractionDigits:2,maximumFractionDigits:3});
const litresFormat=new Intl.NumberFormat('es-ES',{maximumFractionDigits:3,useGrouping:true});
const valid=(n:number|undefined):n is number=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const litresPattern=/^\s*(\d+(?:[.\s]\d{3})*(?:,\d+)?)\s*(?:litros?|l)\b/i;
export function capacityLitres(capacity:string):number|null{
 const match=capacity.match(litresPattern);
 if(!match)return null;
 const n=Number(match[1].replace(/[.\s]/g,'').replace(',','.'));
 return Number.isFinite(n)&&n>0?n:null;
}
export function catalogCapacity(p:Product):string{
 const n=capacityLitres(p.capacity);
 if(n===null)return p.capacity.trim();
 const match=p.capacity.match(litresPattern)!;
 // Only remove an explicit dimensional suffix when its structured dimensions exist.
 // Other variants (inhabitants, etc.) must remain visible.
 const tail=p.capacity.slice(match[0].length).trim();
 const redundant=valid(p.diameterMm)&&valid(p.lengthMm)&&/^·\s*Ø\s*\d+(?:[.,]\d+)?(?:\s*[×x]\s*\d+(?:[.,]\d+)?)?\s*m$/i.test(tail);
 const formatted=Number.isInteger(n)?String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.'):litresFormat.format(n);
 return formatted+' L'+(tail&&!redundant?' '+tail:'');
}
export function catalogDimensions(p:Product):string{
 const parts:string[]=[];
 if(valid(p.diameterMm))parts.push('Ø '+locale.format(p.diameterMm/1000)+' m');
 if(valid(p.lengthMm))parts.push('Long. '+locale.format(p.lengthMm/1000)+' m');
 if(valid(p.widthMm))parts.push('Ancho '+locale.format(p.widthMm/1000)+' m');
 if(valid(p.heightMm))parts.push('Alto '+locale.format(p.heightMm/1000)+' m');
 return parts.join(' · ');
}
export function catalogProductLabel(p:Product):string{
 const dims=catalogDimensions(p);
 return catalogCapacity(p)+(dims?' · '+dims:'');
}
const orderNumber=(n:number|undefined)=>valid(n)?n:Number.POSITIVE_INFINITY;
const cmp=(a:number,b:number)=>a===b?0:a<b?-1:1;
export function compareCatalogProducts(a:Product,b:Product):number{
 const al=capacityLitres(a.capacity),bl=capacityLitres(b.capacity);
 if(al!==null&&bl!==null){
  const c=cmp(al,bl);if(c)return c;
 }else if(al!==null||bl!==null)return al!==null?-1:1;
 else {
  const c=cmp(orderNumber(a.lengthMm),orderNumber(b.lengthMm))||cmp(orderNumber(a.widthMm),orderNumber(b.widthMm));
  if(c)return c;
 }
 return cmp(orderNumber(a.diameterMm),orderNumber(b.diameterMm))
  ||cmp(orderNumber(a.lengthMm),orderNumber(b.lengthMm))
  ||cmp(orderNumber(a.widthMm),orderNumber(b.widthMm))
  ||cmp(orderNumber(a.heightMm),orderNumber(b.heightMm))
  ||a.capacity.localeCompare(b.capacity,'es',{numeric:true})
  ||a.name.localeCompare(b.name,'es')
  ||a.id.localeCompare(b.id,'es');
}
