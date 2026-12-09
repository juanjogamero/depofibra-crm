// Solo claves de navegador Google Maps restringidas por sitio web y API.
// No usar para claves de servicios web, contraseñas ni tokens del CRM.
export const STORAGE_KEY='depofibra-browser-maps-key';
const store=(type:'localStorage'|'sessionStorage')=>window[type];
const read=(type:'localStorage'|'sessionStorage')=>{
 try{return store(type).getItem(STORAGE_KEY)||''}catch{return ''}
};
const write=(type:'localStorage'|'sessionStorage',key:string)=>{
 try{
  if(key)store(type).setItem(STORAGE_KEY,key);
  else store(type).removeItem(STORAGE_KEY);
  return (store(type).getItem(STORAGE_KEY)||'')===key;
 }catch{return false}
};
export const readRememberedKey=()=>read('localStorage');
export const readKey=()=>read('sessionStorage')||readRememberedKey();
export const saveKey=(key:string)=>write('sessionStorage',key);
export function rememberKey(key:string){
 const value=key.trim();
 if(!value)return false;
 saveKey(value);
 return write('localStorage',value);
}
export function forgetKey(){
 const session=write('sessionStorage','');
 const local=write('localStorage','');
 return session&&local;
}
