import {mockData,type CrmState,type Product} from '../src/domain';
import {WEB_MEDIA,webMediaCategory} from '../src/webMedia';
export class ApiError extends Error{constructor(public readonly status:number,public readonly errorCode:string){super(errorCode)}}
const KEY='depofibra-showcase-v41-20261210';
const get=<T>(key:string,fallback:T):T=>{try{const raw=localStorage.getItem(KEY+'-'+key);return raw?JSON.parse(raw) as T:fallback}catch{return fallback}};
const put=(key:string,value:unknown)=>{try{localStorage.setItem(KEY+'-'+key,JSON.stringify(value))}catch{}};
const clone=<T>(v:T):T=>JSON.parse(JSON.stringify(v));
const categories=[
 ['cubas','Cubas y cisternas','Cubas y cisternas',22],
 ['vertical','Depósitos de poliéster verticales de base plana','Depósitos PRFV',17],
 ['cunas','Depósitos horizontales con cunas','Depósitos PRFV',23],
 ['enterrable','Depósitos horizontales enterrables','Depósitos PRFV',23],
 ['vaso','Depósitos tipo vaso','Depósitos PRFV',9],
 ['oxidacion','Fosas de oxidación total','Fosas sépticas',7],
 ['filtro','Fosas sépticas con filtro','Fosas sépticas',7],
 ['piscinas','Piscinas','Piscinas',5]
] as const;
function seed():CrmState{
 const state=clone(mockData);
 state.productCategories=categories.map(([id,name,family])=>({id:'demo-'+id,name,family,attributes:[]}));
 state.products=categories.flatMap(([id,name,family,count],ci)=>Array.from({length:count},(_,i):Product=>{
 const l=id==='vertical'?[5000,5000,6000,8000,9000,10000,12000,15000,18000,20000,25000,30000,35000,40000,45000,50000,60000][i]:1000*(i+1);
 const pool=[[3000,2000],[4500,2500],[5000,2800],[6000,3000],[7000,3000]][i];
 const dia=id==='vertical'&&i<2?(i===0?1600:2100):1200+(i%7)*150;
 const length=id==='vertical'&&i<2?(i===0?2600:1550):1800+i*220;
 return {id:'DEMO-'+id+'-'+i,name,categoryId:'demo-'+id,family,capacity:id==='piscinas'?String(pool[0]/1000).replace('.',',')+' × '+String(pool[1]/1000).replace('.',',')+' m':l.toLocaleString('es-ES')+' L',price:Math.round((720+ci*110+i*180)/10)*10,active:true,salePriceConfigured:true,description:'Referencia ficticia para mostrar el funcionamiento. No es una oferta real.',...(id==='piscinas'?{lengthMm:pool[0],widthMm:pool[1],heightMm:1400}:{diameterMm:dia,lengthMm:length})};
 }));
 const dest=['Sevilla','Córdoba','Jaén','Málaga','Granada','Huelva','Cádiz','Almería','Badajoz','Cáceres','Ciudad Real','Toledo','Albacete','Cuenca','Guadalajara','Madrid','Murcia','Alicante','Valencia','Castellón','Teruel','Zaragoza','Huesca','Barcelona','Girona','Lleida','Tarragona','Soria','Segovia','Ávila','Salamanca','Valladolid','Palencia','Burgos','León','Zamora','Asturias','Cantabria','Bizkaia','Gipuzkoa','Álava','Navarra','La Rioja','Ourense','Pontevedra','Lugo','A Coruña'];
 state.transport={smallRate:1.25,largeRate:1.65,buffer:35,distanceLimit:280,specialExtra:120,trailer:dest.map((destination,i)=>({destination,base:[1,2,3,4,6,8,10,13.6].map(m=>Math.round((80+i*9+m*45)/5)*5),increase:12}))};
 return state;
}
let workspace=get('workspace',{version:0,state:seed()});
let identity:{username:string;role:'direccion'|'oficina'}|null=null;
try{identity=JSON.parse(sessionStorage.getItem(KEY+'-session')||'null')}catch{}
const setIdentity=(value:typeof identity)=>{identity=value;try{sessionStorage.setItem(KEY+'-session',JSON.stringify(value))}catch{}};
type Sheet={id:string;token:string;created_at:string;expires_at:string;revoked_at:string|null;snapshot:any};
let sheets=get<Sheet[]>('sheets',[]);
const readSheets=()=>{sheets=get('sheets',sheets);return sheets};
const saveSheets=()=>put('sheets',sheets);
const users=get<any[]>('users',[{id:'demo-direccion',username:'demo',email:'demo@example.invalid',role:'direccion',active:true,email_verified_at:'2026-01-01',last_login_at:null},{id:'demo-oficina',username:'oficina',email:'oficina@example.invalid',role:'oficina',active:true,email_verified_at:'2026-01-01',last_login_at:null}]);
const fail=(status:number,error:string):never=>{throw new ApiError(status,error)};
const randomToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>String.fromCharCode(v)).join('');
const token=()=>btoa(randomToken()).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const id=()=>crypto.randomUUID?.()||'demo-'+Date.now()+'-'+Math.random().toString(36).slice(2);
const iso=()=>new Date().toISOString();
export async function request<T>(path:string,options:RequestInit={}):Promise<T>{
 const method=options.method||'GET';const x=options.body?JSON.parse(String(options.body)):{};
 let out:unknown;
 if(path==='/api/login'){
  const name=String(x.identifier||x.username||'').trim().toLowerCase();
  if(!['demo','demo@example.invalid','oficina','oficina@example.invalid'].includes(name)||x.password!=='demo1234')fail(401,'acceso_denegado');
  setIdentity({username:name.startsWith('oficina')?'oficina':'demo',role:name.startsWith('oficina')?'oficina':'direccion'});out={ok:true};
 }else if(path==='/api/logout'){setIdentity(null);out={ok:true}}
 else if(path==='/api/public-sheet'){
  const s=readSheets().find(s=>s.token===x.token&&!s.revoked_at&&Date.parse(s.expires_at)>Date.now());
  if(!s)return fail(404,'ficha_no_disponible');out={sheet:{...s.snapshot,expiresAt:s.expires_at}};
 }else if(path==='/api/account/reset-request'||path==='/api/account/redeem'){return fail(503,'demo_sin_correo')}
 else{
  if(!identity)return fail(401,'sin_sesion');
  if(path==='/api/me')out=identity;
  else if(path==='/api/office/orders')out={orders:workspace.state.orders.map(o=>({id:o.id,product:o.product,capacity:o.capacity,factory:o.factory,deliveryDate:o.deliveryDate}))};
  else if(path==='/api/account/profile')out={username:identity.username,email:identity.username+'@example.invalid',email_verified_at:'2026-01-01',email_alerts_enabled:false,mailEnabled:false,alertsEnabled:false};
  else{
   if(identity.role!=='direccion')return fail(403,'sin_permiso');
   if(path==='/api/workspace'){
    if(method==='PUT'){if(x.version!==workspace.version||!x.state)return fail(409,'version');workspace={version:workspace.version+1,state:clone(x.state)};put('workspace',workspace);out={version:workspace.version}}
    else out=clone(workspace);
   }else if(path==='/api/admin/export')out=clone(workspace);
   else if(path==='/api/admin/activity')out={items:[{at:iso(),username:'demo',role:'direccion',action:'login_demo',resource:'demo',resource_id:'local'}]};
   else if(path==='/api/admin/users'){if(method==='POST'){users.push({id:id(),username:String(x.username||'usuario-demo'),email:'nuevo@example.invalid',role:'oficina',active:true,email_verified_at:null,last_login_at:null});put('users',users);out={ok:true}}else out={users:clone(users)}}
   else if(path.startsWith('/api/admin/users/')){const u=users.find(u=>path.includes('/'+u.id+'/'));if(u){u.active=!u.active;put('users',users)}out={ok:true}}
   else if(path==='/api/commercial-sheets'){
    readSheets();
    if(method==='POST'){
     const p=workspace.state.products.find(p=>p.id===x.productId&&p.active);
     if(!p||!x.verified||!String(x.title||'').trim()||![1,7,15,30].includes(x.days))return fail(400,'datos_invalidos');
     const c=workspace.state.productCategories?.find(c=>c.id===p.categoryId);
     const area=c?webMediaCategory(c.name):null;
     const snapshot={title:String(x.title),capacity:String(x.capacity||''),description:String(x.description||''),equipment:Array.isArray(x.equipment)?x.equipment:[],dimensions:(Array.isArray(x.dimensions)?x.dimensions:[]).filter((k:string)=>['diameterMm','lengthMm','widthMm','heightMm'].includes(k)).map((k:string)=>({key:k,mm:p[k as keyof Product]})),images:(Array.isArray(x.images)?x.images:[]).flatMap((path:string)=>{const m=WEB_MEDIA.find(m=>m.path===path&&m.category===area);return m?[{url:'https://depofibra.com'+m.path,alt:m.title,label:m.kind==='diagram'?'Esquema orientativo':'Fotografía de referencia'}]:[]}),price:x.includePrice&&p.salePriceConfigured?p.price:null};
     const s:Sheet={id:id(),token:token(),created_at:iso(),expires_at:new Date(Date.now()+x.days*86400000).toISOString(),revoked_at:null,snapshot};sheets.push(s);saveSheets();out={id:s.id,token:s.token,expiresAt:s.expires_at};
    }else out={items:sheets.slice().reverse().map(s=>({id:s.id,title:s.snapshot.title,created_at:s.created_at,expires_at:s.expires_at,revoked_at:s.revoked_at}))};
   }else if(/^\/api\/commercial-sheets\/[^/]+\/revoke$/.test(path)){const s=readSheets().find(s=>s.id===path.split('/')[3]);if(!s)return fail(404,'no_encontrado');s.revoked_at=iso();saveSheets();out={ok:true}}
   else return fail(503,'integracion_no_conectada_en_demo');
  }
 }
 return clone(out) as T;
}
export function resetShowcase(){try{for(const k of Object.keys(localStorage))if(k.startsWith(KEY+'-'))localStorage.removeItem(k);sessionStorage.removeItem(KEY+'-session')}catch{};location.href=location.href.split('#')[0]}
