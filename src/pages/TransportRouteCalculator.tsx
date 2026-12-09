import {catalogProductLabel,compareCatalogProducts} from '../catalogPresentation';
import {useRef,useState,type FormEvent} from 'react';
import {Check,CheckCircle2,ChevronDown,Copy,ExternalLink,Info,LoaderCircle,MapPin,RotateCcw,Route,Truck} from 'lucide-react';
import {decimal,type TransportSettings,type Product} from '../domain';
import {trailerQuote,validTrailer} from '../catalogTransport';
import {TransportTariffMap} from './CommercialTools';
import {calculateGoogleRoute,googleRouteUrl,ORIGIN} from './googleTransportRoutes';

import {readKey,readRememberedKey,saveKey,rememberKey,forgetKey} from './browserMapsKey';
const formatKm=(value:number)=>new Intl.NumberFormat('es-ES',{maximumFractionDigits:1}).format(value);
const formatLength=(value:number)=>new Intl.NumberFormat('es-ES',{maximumFractionDigits:3}).format(value);
type CalculatedRoute={km:number;minutes:number|null;destination:string};

export default function TransportRouteCalculator({tariffs,products=[]}:{tariffs:TransportSettings;products?:Product[]}){
 const [destination,setDestination]=useState('');
 const [country,setCountry]=useState<'España'|'Portugal'>('España');
 const [kilometres,setKilometres]=useState('');
 const [diameter,setDiameter]=useState<'small'|'large'>('small');
 const [special,setSpecial]=useState(false);
 const [productId,setProductId]=useState('');
 const [loadMetres,setLoadMetres]=useState('');
 const [tariffDestination,setTariffDestination]=useState('');
 const [diameterConfirmed,setDiameterConfirmed]=useState(true);
 const product=products.find(p=>p.id===productId&&p.active);
 const trailerRows=validTrailer(tariffs.trailer)?tariffs.trailer:[];
 const chooseProduct=(id:string)=>{
  setProductId(id);setCopied(false);
  const p=products.find(x=>x.id===id);
  setLoadMetres(p?.lengthMm?String(p.lengthMm/1000):'');
  const mm=p?.diameterMm;
  setDiameterConfirmed(!id||Boolean(mm&&(mm<=2450||mm>=3000)));
  if(mm&&(mm<=2450||mm>=3000))setDiameter(mm<=2450?'small':'large');
 };
 const [apiKey,setApiKey]=useState(readKey);
 const [showApiKey,setShowApiKey]=useState(false);
 const [rememberedKey,setRememberedKey]=useState(readRememberedKey);
 const [keyNotice,setKeyNotice]=useState('');
 const [route,setRoute]=useState<CalculatedRoute|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [copied,setCopied]=useState(false);
 const requestId=useRef(0);

 const keyRemembered=Boolean(apiKey.trim())&&apiKey.trim()===rememberedKey;
 const target=destination.trim()?destination.trim()+', '+country:'';
 const km=kilometres.trim()?Number(kilometres.replace(',','.')):NaN;
 const validKm=Number.isFinite(km)&&km>0&&km<=20000;
 const tooFar=validKm&&km>tariffs.distanceLimit;
 const rate=diameter==='small'?tariffs.smallRate:tariffs.largeRate;
 const validRate=Number.isFinite(rate)&&rate>0;
 const adjustment=tariffs.buffer;
 const surcharge=special?tariffs.specialExtra:0;
 const mm=loadMetres.trim()?Math.ceil(Number(loadMetres.replace(',','.'))*1000-1e-8):NaN;
 const row=trailerRows.find(r=>r.destination===tariffDestination);
 const shared=tooFar&&country==='España'?trailerQuote(row,mm,surcharge):null;
 const estimate=tooFar?(shared?.total??NaN):validKm&&validRate&&diameterConfirmed?km*rate+adjustment+surcharge:NaN;
 const canEstimate=validKm&&Number.isFinite(estimate)&&estimate>=0;
 const chooseTariffDestination=(value:string)=>{setTariffDestination(value);setCopied(false)};

 // Invalidar las rutas en curso y los kilómetros del destino anterior.
 const invalidate=(clearKilometres=false)=>{
  requestId.current++;
  setBusy(false);setRoute(null);setError('');setCopied(false);
  if(clearKilometres)setKilometres('');
 };
 const clear=()=>{
  invalidate(true);setDestination('');setCountry('España');setDiameter('small');setSpecial(false);setProductId('');setLoadMetres('');setTariffDestination('');setDiameterConfirmed(true);
 };
 const calculate=async(e:FormEvent)=>{
  e.preventDefault();
  const seq=++requestId.current;setError('');setCopied(false);setRoute(null);
  if(destination.trim().length<3){setError('Indica el municipio y, si es posible, la provincia o distrito.');return}
  if(!apiKey.trim()){
   setError('Para obtener kilómetros automáticamente, añade primero la clave de Google Maps. También puedes introducir los km a mano.');
   setShowApiKey(true);return;
  }
  setBusy(true);
  try{
   const answer=await calculateGoogleRoute(apiKey.trim(),target);
   if(seq!==requestId.current)return;
   setKilometres(String(answer.km));
   setRoute({...answer,destination:target});
  }catch(e){
   if(seq!==requestId.current)return;
   const message=e instanceof Error?e.message:'No se ha podido calcular la ruta.';
   setError(/billing|REQUEST_DENIED|api key|ApiKey|referer/i.test(message)
    ?'Google Maps ha rechazado la consulta. Revisa las restricciones de la clave, las APIs activadas y la facturación.'
    :message);
  }finally{if(seq===requestId.current)setBusy(false)}
 };
 const copyEstimate=async()=>{
  if(!canEstimate)return;
  const body=[
   'DEPOFIBRA · Estimación interna de transporte',
   'Ruta de referencia: '+ORIGIN+' → '+target,
   'Distancia de ida: '+formatKm(km)+' km'+(route?' (Google Maps)':' (introducción manual)'),
   ...(product?['Producto: '+product.name+' · '+catalogProductLabel(product)]:[]),
   ...(tooFar&&shared?['Tráiler · '+tariffDestination+' · '+formatLength(mm/1000)+' m ocupados → tramo '+formatLength(shared.band/1000)+' m','Base: '+decimal(shared.base),'Incremento '+row?.increase+' %: '+decimal(shared.increase)]:[
   'Diámetro: '+(diameter==='small'?'hasta 2,45 m':'desde 3,00 m'),
   'Cálculo: '+formatKm(km)+' km × '+decimal(rate)+'/km',
   'Ajuste: '+decimal(adjustment)]),
   'Transporte especial: '+(special?decimal(surcharge):'No aplicado'),
   'TOTAL ORIENTATIVO: '+decimal(estimate),
   'Sin IVA ni descarga. Pendiente de validar con transportista y origen real de carga.'
  ].join('\n');
  try{await navigator.clipboard.writeText(body);setCopied(true);setError('')}
  catch{setError('No se ha podido copiar automáticamente. Revisa los permisos del portapapeles.')}
 };
 const result=!validKm?'—':canEstimate?decimal(estimate):tooFar?'Consultar porte':!validRate?'Sin tarifa':'Por confirmar';
 const link=googleRouteUrl(target||'España');

 return <>
 <section className="transport-maps-standalone" aria-label="Configuración de Google Maps">
  <div className="transport-fast-bottom">
   <button type="button" className="transport-fast-key-trigger" aria-expanded={showApiKey} aria-controls="transport-maps-api-panel"
    onClick={()=>setShowApiKey(v=>!v)}>Configurar Google Maps{keyRemembered?' · Clave guardada':''} <ChevronDown size={15} className={showApiKey?'turned':''}/></button>
  </div>
  {showApiKey&&<div className="transport-fast-key-panel" id="transport-maps-api-panel">
   <label className="transport-fast-field" htmlFor="transport-fast-key"><span>Clave API de Google Maps para navegador</span>
    <input id="transport-fast-key" type="password" autoComplete="off" value={apiKey}
     placeholder="Clave restringida al dominio del CRM" onChange={e=>{invalidate(Boolean(route));setApiKey(e.target.value);saveKey(e.target.value);setKeyNotice('')}}/>
   </label>
   <div className="transport-fast-route-actions">
    <button type="button" className="transport-fast-primary" disabled={!apiKey.trim()||keyRemembered} onClick={()=>{
     const value=apiKey.trim();
     if(rememberKey(value)){
      setApiKey(value);setRememberedKey(value);setKeyNotice('Clave guardada en este navegador. No tendrás que volver a introducirla al cerrar la pestaña.');
     }else setKeyNotice('El navegador no ha permitido guardarla permanentemente. Revisa sus permisos de almacenamiento.');
    }}><Check size={16}/>Guardar en este navegador</button>
    <button type="button" className="transport-fast-clear" disabled={!apiKey&&!rememberedKey} onClick={()=>{
     invalidate(Boolean(route));
     const removed=forgetKey();
     setApiKey('');setRememberedKey(readRememberedKey());
     setKeyNotice(removed?'Clave olvidada en este navegador.':'No se ha podido confirmar el borrado. Revisa los datos del sitio en el navegador.');
    }}><RotateCcw size={15}/>Olvidar clave</button>
   </div>
   <p role="status">{keyNotice||(keyRemembered?'Clave recordada en este navegador.':'Sin guardar permanentemente, solo se conserva en esta pestaña.')}</p>
   <p>Guarda únicamente una clave de navegador restringida a panel.depofibra.com y a Maps JavaScript API y Routes API. No guardes claves de servidor ni uses esta opción en equipos compartidos. Google puede aplicar cargos; se requiere facturación habilitada.</p>
   <a href="https://developers.google.com/maps/documentation/javascript/routes/start" target="_blank" rel="noopener noreferrer">Documentación oficial <ExternalLink size={13}/></a>
   <p className="transport-fast-key-info">Casariche es únicamente la referencia comercial; la ruta por carretera no garantiza acceso a camiones.</p>
   <p className="transport-fast-attribution">Las distancias automáticas se consultan con <span translate="no">Google Maps</span> solo al pulsar «Obtener kilómetros».</p>
  </div>}
 </section>
 <section className="transport-fast" aria-label="Calculadora rápida de portes">
  <div className="transport-fast-main">
   <form className="transport-fast-form" onSubmit={calculate}>
    <div className="transport-fast-step-label"><span>01</span><strong>Ruta de transporte</strong></div>
    <div className="transport-fast-origin"><MapPin size={16} aria-hidden="true"/> <span>Origen de referencia</span><strong>{ORIGIN}</strong></div>
    <div className="transport-fast-row transport-fast-destination">
     <label className="transport-fast-field">
      <span>Destino</span>
      <input type="text" autoComplete="off" value={destination} placeholder="Ej. Lucena, Córdoba o 14900"
       onChange={e=>{invalidate(true);setDestination(e.target.value);setTariffDestination('')}}/>
     </label>
     <label className="transport-fast-field transport-fast-country"><span>País</span>
      <select value={country} onChange={e=>{invalidate(true);setCountry(e.target.value as 'España'|'Portugal');setTariffDestination('')}}>
       <option value="España">España</option><option value="Portugal">Portugal</option>
      </select>
     </label>
    </div>
    <div className="transport-fast-route-actions">
     <button type="submit" className="transport-fast-primary" disabled={busy||destination.trim().length<3}>
      {busy?<LoaderCircle size={16} className="transport-fast-spinner"/>:<Route size={16}/>}
      {busy?'Consultando ruta…':'Obtener kilómetros'}
     </button>
     <a href={link} target="_blank" rel="noopener noreferrer" aria-disabled={destination.trim().length<3}
      onClick={e=>{if(destination.trim().length<3)e.preventDefault()}}>Ver en Google Maps <ExternalLink size={14}/></a>
    </div>
    {error&&<p className="transport-fast-error" role="alert"><Info size={16}/>{error}</p>}
    <div className="transport-fast-divider"/>
    <div className="transport-fast-step-label"><span>02</span><strong>Condiciones de la carga</strong></div>
    <label className="transport-fast-field"><span>Producto del catálogo</span>
      <select value={productId} onChange={e=>chooseProduct(e.target.value)}><option value="">Carga manual / sin producto</option>
       {[...new Set(products.filter(p=>p.active).map(p=>p.name))].sort((a,b)=>a.localeCompare(b,'es')).map(name=><optgroup key={name} label={name}>
        {products.filter(p=>p.active&&p.name===name).slice().sort(compareCatalogProducts).map(p=><option key={p.id} value={p.id}>{catalogProductLabel(p)}</option>)}
       </optgroup>)}
      </select>
      {product&&<small>Medidas nominales del catálogo: {product.lengthMm?formatLength(product.lengthMm/1000)+' m de largo':'longitud pendiente'}{product.diameterMm?' · Ø '+formatLength(product.diameterMm/1000)+' m':''}. Confirma medidas reales y disposición de carga.</small>}
    </label>
    <div className="transport-fast-inputs">
     <label className="transport-fast-field transport-fast-km">
      <span>Kilómetros de ida</span>
      <input type="number" inputMode="decimal" min=".1" max="20000" step=".1" value={kilometres}
       placeholder="0" onChange={e=>{invalidate();setKilometres(e.target.value)}}/>
      <small>{route?'Distancia calculada por Google Maps':'Editable manualmente'}</small>
     </label>
     {!tooFar&&<fieldset className="transport-fast-diameter">
      <legend>Diámetro del producto</legend>
      <div className="transport-fast-choice" role="group" aria-label="Diámetro del transporte">
       <button type="button" aria-pressed={diameter==='small'} className={diameter==='small'?'selected':''}
        onClick={()=>{setDiameter('small');setDiameterConfirmed(true);setCopied(false)}}>Hasta Ø 2,45 m</button>
       <button type="button" aria-pressed={diameter==='large'} className={diameter==='large'?'selected':''}
        onClick={()=>{setDiameter('large');setDiameterConfirmed(true);setCopied(false)}}>Ø 3,00 m o más</button>
      </div>
      {!diameterConfirmed&&<small>Diámetro sin tarifa determinada: confirma una opción o consulta el porte.</small>}
     </fieldset>}
    </div>
    {tooFar&&<div className="transport-fast-inputs">
     <label className="transport-fast-field"><span>Destino de tarifa de tráiler</span>
      <select value={tariffDestination} onChange={e=>chooseTariffDestination(e.target.value)} disabled={country!=='España'}>
       <option value="">Selecciona provincia / destino</option>{trailerRows.map(r=><option key={r.destination}>{r.destination}</option>)}
      </select><small>Confirma manualmente la zona de la lista; Algeciras tiene tarifa propia.</small>
     </label>
     <label className="transport-fast-field"><span>Metros ocupados en el tráiler</span><input type="number" inputMode="decimal" min=".001" step=".001" value={loadMetres} onChange={e=>{setLoadMetres(e.target.value);setCopied(false)}} placeholder="Longitud total real"/>
      <small>Se propone la longitud de una unidad del catálogo. Edita si hay varias unidades, salientes o una disposición distinta.</small>
     </label>
    </div>}
    <label className="transport-fast-special">
     <input type="checkbox" checked={special} onChange={e=>{setSpecial(e.target.checked);setCopied(false)}}/>
     <span>Añadir recargo de transporte especial</span>
    </label>
    {route&&<p className="transport-fast-route-ok" role="status"><CheckCircle2 size={15}/>
      Ruta calculada: {formatKm(route.km)} km <span translate="no">· Google Maps</span>
     </p>}
   </form>

   <aside className="transport-fast-estimate" aria-label="Resultado del transporte" aria-live="polite">
    <div className="transport-fast-estimate-header"><span>03 · Resultado orientativo</span><Truck size={19} aria-hidden="true"/></div>
    <strong className={'transport-fast-total'+(!canEstimate?' is-empty':'')}>{result}</strong>
    <p className="transport-fast-result-description">
     {!validKm?'Introduce un destino y obtén los kilómetros, o escríbelos manualmente.'
      :tooFar?(shared?'Tarifa de tráiler calculada por destino y tramo superior.':country!=='España'?'Portugal no está incluido en la tabla. Consulta el porte.':!trailerRows.length?'Importa primero las tarifas privadas desde Catálogo.':!row?'Selecciona el destino de tarifa.':'Confirma los metros ocupados (hasta 13,60 m).')
      :!validRate?'Configura primero la tarifa correspondiente al diámetro seleccionado.'
      :!diameterConfirmed?'Confirma el diámetro antes de calcular.':'Coste calculado con los parámetros internos guardados.'}
    </p>
    <div className="transport-fast-breakdown">
     <div><span>Recorrido (ida)</span><strong>{validKm?formatKm(km)+' km':'—'}</strong></div>
     {tooFar?<>
      <div><span>Modalidad</span><strong>Tráiler compartido</strong></div>
      <div><span>Tramo de carga</span><strong>{shared?formatLength(shared.band/1000)+' m':'—'}</strong></div>
      <div><span>Tarifa base</span><strong>{shared?decimal(shared.base):'—'}</strong></div>
      <div><span>Incremento {row?row.increase+' %':''}</span><strong>{shared?decimal(shared.increase):'—'}</strong></div>
     </>:<>
      <div><span>Tarifa por km</span><strong>{validRate?decimal(rate)+'/km':'Sin configurar'}</strong></div>
      <div><span>Ajuste fijo</span><strong>{decimal(adjustment)}</strong></div>
     </>}
     {special&&<div><span>Recargo especial</span><strong>{decimal(surcharge)}</strong></div>}
    </div>
    <div className="transport-fast-result-actions">
     <button type="button" disabled={!canEstimate} onClick={copyEstimate} className="transport-fast-copy">
      {copied?<Check size={16}/>:<Copy size={16}/>} {copied?'Copiado':'Copiar desglose'}
     </button>
     <button type="button" onClick={clear} className="transport-fast-clear"><RotateCcw size={15}/> Limpiar</button>
    </div>
    <p className="transport-fast-caution">Uso interno · Sin IVA ni descarga. Confirmar porte real, accesos y origen de carga antes de ofertar.</p>
   </aside>
  </div>
 </section>
 <TransportTariffMap tariffs={tariffs} products={products}/>
 </>;
}
