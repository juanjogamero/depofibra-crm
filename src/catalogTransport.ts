import type {CrmState, Product, ProductCategory, TrailerRate} from './domain';

export const BANDS_MM=[1000,2000,3000,4000,6000,8000,10000,13600] as const;
export const transportBand=(mm:number)=>Number.isFinite(mm)&&mm>0?BANDS_MM.findIndex(x=>x>=mm):-1;
export const trailerQuote=(row:TrailerRate|undefined,mm:number,special:number)=>{
 const index=transportBand(mm);
 if(!row||!validTrailerRow(row)||index<0||!Number.isFinite(special)||special<0)return null;
 const base=row.base[index],increase=Math.round(base*row.increase)/100;
 return {band:BANDS_MM[index],base,increase,total:Math.round((base+increase+special)*100)/100};
};
const clean=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const aliases:Record<string,string[]>={
 vasos:['Vasos','Depósitos tipo vaso','Depósitos de poliéster tipo vaso'],
 vertical:['Verticales base plana','Depósitos verticales base plana','Depósito vertical base plana','Depósitos verticales de base plana','Depósitos de poliéster verticales de base plana'],
 enterrable:['Horizontales enterrables','Depósitos horizontales enterrables','Depósito horizontal enterrable','Depósitos horizontales para enterrar','Depósitos de poliéster horizontales enterrables','Depósitos de poliéster horizontales para enterrar'],
 cunas:['Horizontales cunas','Depósitos horizontales con cunas','Depósito horizontal con cunas','Depósitos horizontales con patas cuna','Depósitos de poliéster horizontales con cunas','Depósitos de poliéster horizontales con patas cuna','Depósitos horizontales con patas'],
 cuba:['Cubas cisternas','Cubas y cisternas','Cuba / cisterna','Cubas'],
 piscina:['Piscinas'],
 filtro:['Fosas filtro','Fosas sépticas con filtro','Fosa séptica con filtro'],
 oxidacion:['Fosas oxidación','Fosas de oxidación total','Fosas sépticas de oxidación total','Fosa de oxidación total']
};
const isRecord=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const string=(v:unknown,max=200):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const number=(v:unknown,max:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max;
export function validTrailerRow(x:unknown):x is TrailerRate{
 return isRecord(x)&&string(x.destination,80)&&Array.isArray(x.base)&&x.base.length===8&&x.base.every(v=>number(v,100000)&&v>0)&&number(x.increase,1000);
}
export function validTrailer(rows:unknown):rows is TrailerRate[]{
 return Array.isArray(rows)&&rows.length>0&&rows.length<=100&&rows.every(validTrailerRow)&&new Set(rows.map(r=>clean(r.destination))).size===rows.length;
}
export type CatalogSeed={
 schema:'depofibra-catalog-transport-v1';
 categories:{key:string;name:string;family:string}[];
 products:(Pick<Product,'id'|'name'|'capacity'|'description'|'diameterMm'|'lengthMm'|'widthMm'|'heightMm'>&{categoryKey:string})[];
 trailer:TrailerRate[];
};
const dimensions=['diameterMm','lengthMm','widthMm','heightMm'] as const;
export function parseCatalogSeed(x:unknown):CatalogSeed{
 if(!isRecord(x)||x.schema!=='depofibra-catalog-transport-v1'||!Array.isArray(x.categories)||x.categories.length<1||x.categories.length>30||!Array.isArray(x.products)||x.products.length<1||x.products.length>1000||!validTrailer(x.trailer))throw Error('Archivo de catálogo inválido.');
 const cats=x.categories;
 if(!cats.every(c=>isRecord(c)&&string(c.key,40)&&Object.hasOwn(aliases,c.key)&&string(c.name,120)&&string(c.family,100))||new Set(cats.map(c=>c.key)).size!==cats.length)throw Error('Categorías inválidas o duplicadas.');
 const keys=new Set(cats.map(c=>c.key));
 if(!x.products.every(p=>isRecord(p)&&string(p.id,100)&&/^DF-[A-Z0-9-]+$/.test(p.id)&&string(p.categoryKey,40)&&keys.has(p.categoryKey)&&string(p.name,120)&&string(p.capacity,120)&&typeof p.description==='string'&&p.description.length<=200&&dimensions.every(k=>p[k]===undefined||(number(p[k],100000)&&Number.isInteger(p[k])&&(p[k] as number)>0)))||new Set(x.products.map(p=>p.id)).size!==x.products.length)throw Error('Referencias inválidas o duplicadas.');
 const seed=x as unknown as CatalogSeed;
 return {schema:seed.schema,categories:seed.categories.map(c=>({key:c.key,name:c.name,family:c.family})),
  products:seed.products.map(p=>({id:p.id,categoryKey:p.categoryKey,name:p.name,capacity:p.capacity,description:p.description,
   diameterMm:p.diameterMm,lengthMm:p.lengthMm,widthMm:p.widthMm,heightMm:p.heightMm})),
  trailer:seed.trailer.map(r=>({destination:r.destination,base:[...r.base],increase:r.increase}))};
}
const capKey=(v:string)=>clean(v.split('·')[0]);
/** A single workspace mutation; preserve existing prices, attributes and all other business data. */
export function planCatalogImport(state:CrmState,seed:CatalogSeed){
 const categories=[...(state.productCategories||[])],products=[...state.products];
 const map=new Map<string,ProductCategory>();
 const conflicts:string[]=[];
 let added=0,existing=0,filled=0,newCategories=0;
 for(const c of seed.categories){
  const names=new Set([c.name,...aliases[c.key]].map(clean));
  const matches=categories.filter(a=>a.id==='DF-CAT-'+c.key||names.has(clean(a.name)));
  if(matches.length>1){conflicts.push('Categoría ambigua: '+c.name);continue;}
  let target=matches[0];
  if(!target){target={id:'DF-CAT-'+c.key,name:c.name,family:c.family,attributes:[]};categories.push(target);newCategories++;}
  map.set(c.key,target);
 }
 for(const p of seed.products){
  const cat=map.get(p.categoryKey);
  if(!cat)continue;
  const exact=products.find(q=>q.id===p.id);
  if(exact){existing++;continue;}
  const candidates=products.filter(q=>q.categoryId===cat.id&&capKey(q.capacity)===capKey(p.capacity));
  const same=candidates.filter(q=>q.diameterMm===p.diameterMm&&q.lengthMm===p.lengthMm&&clean(q.capacity)===clean(p.capacity));
  const matchingDims=candidates.filter(q=>p.lengthMm!==undefined&&q.lengthMm===p.lengthMm&&q.diameterMm===p.diameterMm);
  const match=same.length===1?same[0]:matchingDims.length===1?matchingDims[0]:undefined;
  if(match){existing++;continue;}
  const ambiguous=candidates.filter(q=>q.lengthMm===undefined||q.diameterMm===undefined&&p.diameterMm!==undefined);
  const knownDescription=ambiguous.filter(q=>q.description&&p.description&&clean(q.description)===clean(p.description));
  if(knownDescription.length===1&&dimensions.every(k=>knownDescription[0][k]===undefined||p[k]===undefined||knownDescription[0][k]===p[k])){
   const old=knownDescription[0],next={...old};
   for(const k of dimensions)if(next[k]===undefined&&p[k]!==undefined)next[k]=p[k];
   products[products.indexOf(old)]=next;filled++;existing++;continue;
  }
  const variants=seed.products.filter(q=>q.categoryKey===p.categoryKey&&capKey(q.capacity)===capKey(p.capacity));
  if(ambiguous.length){
   if(ambiguous.length===1&&candidates.length===1&&variants.length===1&&dimensions.every(k=>ambiguous[0][k]===undefined||p[k]===undefined||ambiguous[0][k]===p[k])){
    const old=ambiguous[0]; const next={...old};
    for(const k of dimensions)if(next[k]===undefined&&p[k]!==undefined)next[k]=p[k];
    products[products.indexOf(old)]=next;filled++;existing++;
   }else conflicts.push(cat.name+' · '+p.capacity+' (revisar variante existente)');
   continue;
  }
  if(candidates.some(q=>clean(q.capacity)===clean(p.capacity))){conflicts.push(cat.name+' · '+p.capacity+' (medidas distintas)');continue;}
  const {categoryKey:_,...item}=p;
  products.push({...item,categoryId:cat.id,family:cat.family,price:0,salePriceConfigured:false,active:true});added++;
 }
 // No sobrescribir una tabla de portes ya configurada ni precios existentes.
 const trailerAdded=!state.transport.trailer?.length;
 const transport=trailerAdded?{...state.transport,smallRate:1.10,largeRate:1.40,distanceLimit:290,specialExtra:150,buffer:state.transport.buffer||20,trailer:seed.trailer.map(r=>({...r,base:[...r.base]}))}:state.transport;
 const changed=added>0||filled>0||newCategories>0||trailerAdded;
 return {state:changed?{...state,products,productCategories:categories,transport}:state,added,existing,filled,newCategories,conflicts,trailerAdded};
}
