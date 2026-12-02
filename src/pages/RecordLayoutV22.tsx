import { useEffect, useRef, useState, type ReactNode, type PointerEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ChevronDown, ChevronUp } from 'lucide-react';
import { Panel, Status } from '../ui';
import { dateText } from '../domain';

export function RecordTabs({tabs,selected,onSelect,counts={}}:{tabs:string[];selected:string;onSelect:(tab:string)=>void;counts?:Record<string,number>}){
 return <div className="detail-tabs" role="group" aria-label="Secciones de la ficha">{tabs.map(t=><button type="button" key={t} className={selected===t?'selected':''} aria-pressed={selected===t} onClick={()=>onSelect(t)}>{t}{counts[t]!==undefined&&<span className="tab-count">{counts[t]}</span>}</button>)}</div>;
}

export function RecordBody({children,resetKey,showScrollHint=false}:{children:ReactNode;resetKey:string;showScrollHint?:boolean}){
 const ref=useRef<HTMLDivElement>(null),content=useRef<HTMLDivElement>(null),drag=useRef(0);
 const [metrics,setMetrics]=useState({height:0,total:0,top:0});
 const sync=()=>{const el=ref.current;if(!el)return;const next={height:el.clientHeight,total:el.scrollHeight,top:el.scrollTop};setMetrics(old=>old.height===next.height&&old.total===next.total&&old.top===next.top?old:next);};
 const max=Math.max(0,metrics.total-metrics.height),overflow=metrics.height>0&&max>1;
 const ratio=overflow?Math.max(.09,Math.min(1,metrics.height/metrics.total)):1,progress=overflow?Math.min(1,Math.max(0,metrics.top/max)):0;
 useEffect(()=>{if(ref.current)ref.current.scrollTop=0;sync();},[resetKey]);
 useEffect(()=>{const el=ref.current,inner=content.current;if(!el||!inner)return;sync();const observer=new ResizeObserver(sync);observer.observe(el);observer.observe(inner);return()=>observer.disconnect();},[]);
 const move=(e:PointerEvent<HTMLDivElement>)=>{const el=ref.current;if(!el)return;const bounds=e.currentTarget.getBoundingClientRect(),travel=bounds.height*(1-ratio);if(travel<=0)return;el.scrollTop=Math.min(1,Math.max(0,(e.clientY-bounds.top-drag.current)/travel))*max;};
 const down=(e:PointerEvent<HTMLDivElement>)=>{if(e.button!==0)return;e.preventDefault();const bounds=e.currentTarget.getBoundingClientRect(),height=bounds.height*ratio,top=bounds.height*(1-ratio)*progress,y=e.clientY-bounds.top;drag.current=y>=top&&y<=top+height?y-top:height/2;e.currentTarget.focus({preventScroll:true});e.currentTarget.setPointerCapture(e.pointerId);move(e);};
 const key=(e:KeyboardEvent<HTMLDivElement>)=>{const el=ref.current;if(!el)return;const offsets:Record<string,number>={ArrowDown:40,ArrowUp:-40,PageDown:el.clientHeight,PageUp:-el.clientHeight,Home:-el.scrollHeight,End:el.scrollHeight};if(!(e.key in offsets))return;e.preventDefault();el.scrollTop+=offsets[e.key];};
 const moreBelow=overflow&&max-metrics.top>2;
 const scrollMore=()=>{const el=ref.current;if(!el)return;const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;el.scrollTo({top:moreBelow?Math.min(max,el.scrollTop+Math.max(80,el.clientHeight*.8)):0,behavior:reduced?'auto':'smooth'});};
 return <><div className={'crm-record-body-frame'+(overflow?' has-overflow':'')}><div ref={ref} id="crm-record-body-scroll" className="crm-record-body-scroll" onScroll={sync} tabIndex={0} role="region" aria-label="Contenido de la ficha"><div className="crm-record-body-content" ref={content}>{children}</div></div>{overflow&&<div role="scrollbar" tabIndex={0} className="crm-record-scroll-rail" aria-label="Desplazar ficha" aria-controls="crm-record-body-scroll" aria-orientation="vertical" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress*100)} onPointerDown={down} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))move(e);}} onKeyDown={key}><span aria-hidden="true" style={{height:ratio*100+'%',top:(1-ratio)*progress*100+'%'}}/></div>}</div>{showScrollHint&&overflow&&<button type="button" className={'crm-record-scroll-hint'+(moreBelow?' has-more':'')} onClick={scrollMore} aria-controls="crm-record-body-scroll">{moreBelow?<><ChevronDown size={18} aria-hidden="true"/> Hay más contenido debajo <span>Desplazar</span></>:<><ChevronUp size={18} aria-hidden="true"/> Fin de esta sección <span>Volver arriba</span></>}</button>}</>;
}
type RelatedRow={kind:string;id:string;description:string;status:string;date:string;to:string};
export function RelatedRecords({title,rows}:{title:string;rows:RelatedRow[]}){
 return <Panel title={title} className="crm-record-related">{rows.length?<div className="crm-record-related-scroll"><table className="crm-record-related-table"><thead><tr><th>Tipo</th><th>Referencia</th><th>Descripción</th><th>Estado</th><th>Fecha</th><th aria-label="Abrir ficha"/></tr></thead><tbody>{rows.map(row=><tr key={row.kind+row.id}><td>{row.kind}</td><td><Link to={row.to}>{row.id}</Link></td><td>{row.description}</td><td><Status value={row.status}/></td><td>{dateText(row.date)}</td><td><Link to={row.to} aria-label={'Abrir '+row.id}><ChevronRight size={17}/></Link></td></tr>)}</tbody></table></div>:<p className="muted">No hay registros vinculados.</p>}</Panel>;
}
