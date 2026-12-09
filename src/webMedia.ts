import manifest from './webMediaManifest.json';
export const WEB_ORIGIN='https://depofibra.com';
export const WEB_SOURCE_SHA='fb3050e01c7f1e865994e56559375efea456e850';
export type WebMedia={category:string;path:string;title:string;kind:'photo'|'diagram';scope:'family'|'web-model';webModel?:string;source:string};
export const WEB_MEDIA=manifest as WebMedia[];
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const aliases:Record<string,string[]>={vertical:['Depósito vertical base plana','Depósitos verticales base plana','Depósitos verticales de base plana','Verticales base plana','Depósitos de poliéster verticales de base plana'],cunas:['Depósito horizontal con cunas','Depósitos horizontales con cunas','Horizontales cunas','Depósitos horizontales con patas cuna'],enterrable:['Depósitos horizontales enterrables','Depósito horizontal enterrable','Horizontales enterrables','Depósitos horizontales para enterrar'],vaso:['Depósitos tipo vaso','Depósito tipo vaso','Vasos','Depósitos de poliéster tipo vaso'],cubas:['Cubas y cisternas','Cubas cisternas','Cuba / cisterna','Cubas'],filtro:['Fosas sépticas con filtro','Fosa séptica con filtro','Fosas filtro','Fosa séptica con filtro biológico'],oxidacion:['Fosas de oxidación total','Fosa de oxidación total','Fosas oxidación','Fosas sépticas de oxidación total'],piscinas:['Piscinas']};
export function webMediaCategory(name:string){const key=norm(name);return Object.keys(aliases).find(k=>aliases[k].some(v=>norm(v)===key))||null;}
export function galleryForCategory(name:string){const key=webMediaCategory(name);return key?WEB_MEDIA.filter(m=>m.category===key):[];}
export function imageUrl(item:WebMedia){return WEB_MEDIA.some(m=>m.path===item.path)?WEB_ORIGIN+item.path:null;}
export function sourceUrl(item:WebMedia){return WEB_MEDIA.some(m=>m.path===item.path&&m.source===item.source)?WEB_ORIGIN+item.source:null;}
