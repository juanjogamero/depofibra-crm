export type PublicSheet={title:string;capacity:string;description:string;equipment:string[];dimensions:{key:string;mm:number}[];images:{url:string;alt:string;label:string}[];price:number|null;expiresAt?:string};
export const DIM_LABELS:Record<string,string>={diameterMm:'Diámetro nominal',lengthMm:'Longitud nominal',widthMm:'Ancho nominal',heightMm:'Altura nominal'};
export const money=(n:number)=>n.toLocaleString('es-ES',{style:'currency',currency:'EUR'});
export const sheetLink=(token:string)=>window.location.origin+'/#/ficha/'+token;
