import type {Product,TrailerRate,TransportSettings} from './domain';
import {trailerQuote} from './catalogTransport';

export const knownPositive=(v:number|undefined):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>0;
export const confirmedPrice=(p:Product):number|null=>p.salePriceConfigured===true&&knownPositive(p.price)?p.price:null;
export function areaKey(name:string):string {
 const key=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const aliases:Record<string,string>={arabaalava:'alava',alacantalicante:'alicante',castellocastellon:'castellon',gipuzkoaguipuzcoa:'gipuzkoa',valenciavalencia:'valencia',bizkaiavizcaya:'bizkaia',lacoruna:'acoruna',coruna:'acoruna',gerona:'girona',lerida:'lleida',vizcaya:'bizkaia',guipuzcoa:'gipuzkoa',castello:'castellon',araba:'alava',vitoria:'alava',logrono:'larioja',pamplona:'navarra',oviedo:'asturias',santander:'cantabria',baleares:'illesbalears',islasbaleares:'illesbalears',palma:'illesbalears'};
 return aliases[key]||key;
}
export function localDiameter(p:Product|undefined):'small'|'large'|null{
 if(!knownPositive(p?.diameterMm))return null;
 return p!.diameterMm!<=2450?'small':p!.diameterMm!>=3000?'large':null;
}
export function estimateArea(t:TransportSettings,p:Product|undefined,row:TrailerRate|undefined,mm:number,km:number|null,special:boolean,scenario:boolean){
 const surcharge=special?t.specialExtra:0;
 if(!Number.isFinite(surcharge)||surcharge<0)return null;
 if(!scenario&&(!knownPositive(km??undefined)||!knownPositive(t.distanceLimit)||km!>20000))return null;
 if(scenario||km!>t.distanceLimit){
  const quote=trailerQuote(row,mm,surcharge);
  return quote?{total:quote.total,kind:'trailer' as const,band:quote.band}:null;
 }
 const diameter=localDiameter(p);
 const rate=diameter==='small'?t.smallRate:diameter==='large'?t.largeRate:0;
 if(!knownPositive(rate)||!Number.isFinite(t.buffer)||t.buffer<0)return null;
 return {total:Math.round((km!*rate+t.buffer+surcharge)*100)/100,kind:'km' as const,band:null};
}
