import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Check, X } from 'lucide-react';
import { CHANNELS, type Channel, today } from '../domain';
import { useCrm } from '../store';
import { Field } from '../ui';
import OpportunityAttributeFields from './OpportunityAttributeFields';
import './opportunity-wizard-v22.css';

const steps=[
 {title:'¿Quién solicita información?',description:'Identifica al comprador y el canal por el que ha contactado.'},
 {title:'¿Qué producto necesita?',description:'Selecciona la categoría y anota el producto, la capacidad y el destino.'},
 {title:'¿Qué requisitos tiene?',description:'Anota los detalles que haya facilitado el comprador. Puedes completar lo que falte más adelante.'},
 {title:'¿Cuándo hacemos el seguimiento?',description:'Revisa la solicitud y guarda el próximo seguimiento.'},
];
const initialForm=()=>({name:'',channel:'WhatsApp' as Channel,originChannel:'' as Channel|'',contact:'',alias:'',conversation:'',product:'Depósito vertical base plana',capacity:'',destination:'',message:'',nextDate:today()});

export default function OpportunityWizard({onClose,onSaved}:{onClose:()=>void;onSaved:()=>void}){
 const {data,addOpportunity}=useCrm();
 const [step,setStep]=useState(0);
 const [form,setForm]=useState(initialForm);
 const [categoryId,setCategoryId]=useState('');
 const [answers,setAnswers]=useState<Record<string,string>>({});
 const [error,setError]=useState('');
 const dialogRef=useRef<HTMLDialogElement>(null);
 const bodyRef=useRef<HTMLDivElement>(null);
 const headingRef=useRef<HTMLHeadingElement>(null);
 const savedRef=useRef(false);
 const category=data.productCategories?.find(c=>c.id===categoryId);
 const setField=<K extends keyof ReturnType<typeof initialForm>,>(key:K,value:ReturnType<typeof initialForm>[K])=>setForm(old=>({...old,[key]:value}));
 const selectCategory=(id:string)=>{
   const next=data.productCategories?.find(c=>c.id===id);
   setCategoryId(id);setAnswers({});
   if(next)setForm(old=>({...old,product:next.name,capacity:''}));
 };
 useEffect(()=>{
   const el=dialogRef.current;
   if(!el)return;
   const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
   el.showModal();
   return()=>{if(el.open)el.close();if(previous?.isConnected)previous.focus({preventScroll:true});};
 },[]);
 useEffect(()=>{
   if(bodyRef.current)bodyRef.current.scrollTop=0;
   headingRef.current?.focus({preventScroll:true});
   setError('');
 },[step]);
 const close=()=>{
   const initial=initialForm();
   const changed=Object.keys(initial).some(key=>form[key as keyof typeof form]!==initial[key as keyof typeof initial])||Boolean(categoryId)||Object.keys(answers).length>0;
   if(changed&&!window.confirm('¿Cancelar el registro? Se perderán los datos de esta solicitud sin guardar.'))return;
   onClose();
 };
 const submit=(event:FormEvent<HTMLFormElement>)=>{
   event.preventDefault();
   if(step===0&&!form.name.trim()){setError('Introduce el nombre o identificador del comprador.');return;}
   if(step===1&&!form.product.trim()){setError('Introduce el producto solicitado.');return;}
   if(step<steps.length-1){setStep(old=>old+1);return;}
   if(!form.name.trim()||!form.product.trim()){setStep(!form.name.trim()?0:1);return;}
   if(savedRef.current)return;
   savedRef.current=true;
   addOpportunity({...form,name:form.name.trim(),product:form.product.trim(),originChannel:form.originChannel||undefined,status:'Nueva',nextAction:'Responder consulta inicial',
     categoryId:category?.id,attributeAnswers:category?.attributes.filter(a=>a.responseType&&!a.hidden&&answers[a.id]?.trim()).map(a=>({attributeId:a.id,label:a.label,value:answers[a.id]}))});
   onSaved();
 };
 return createPortal(<dialog ref={dialogRef} className="op-wizard-dialog" aria-label="Registrar solicitud" onCancel={e=>{e.preventDefault();close();}}>
   <form className="op-wizard-form" onSubmit={submit}>
     <header className="op-wizard-header">
       <div className="op-wizard-meta"><span>Registrar solicitud · Paso {step+1} de {steps.length}</span><button type="button" className="op-wizard-close" onClick={close} aria-label="Cerrar formulario"><X size={20}/></button></div>
       <div className="op-wizard-progress" role="progressbar" aria-label="Progreso del registro" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={step+1}><span style={{width:((step+1)/steps.length*100)+'%'}}/></div>
     </header>
     <div className="op-wizard-body" ref={bodyRef}>
       <h2 ref={headingRef} tabIndex={-1}>{steps[step].title}</h2>
       <p className="op-wizard-description">{steps[step].description}</p>
       {step===0&&<div className="op-wizard-fields">
         <Field label="Nombre o identificador *"><input required value={form.name} onChange={e=>setField('name',e.target.value)} placeholder="Ej. Empresa o referencia de consulta"/></Field>
         <fieldset className="op-wizard-channels"><legend>Canal de contacto</legend><div className="op-wizard-options">
           {CHANNELS.map(channel=><label key={channel} className={'op-wizard-option'+(form.channel===channel?' is-selected':'')}><input type="radio" name="op-channel" value={channel} checked={form.channel===channel} onChange={()=>setField('channel',channel)}/>{form.channel===channel&&<Check size={14} aria-hidden="true"/>}<span>{channel}</span></label>)}
         </div></fieldset>
         <Field label="Origen de captación"><select value={form.originChannel} onChange={e=>setField('originChannel',e.target.value as Channel|'')}><option value="">No identificado · usar canal de contacto</option>{CHANNELS.map(c=><option key={c}>{c}</option>)}</select></Field>
         <div className="op-wizard-grid"><Field label="Contacto"><input value={form.contact} onChange={e=>setField('contact',e.target.value)} placeholder="Teléfono, correo o identificador"/></Field><Field label="Alias"><input value={form.alias} onChange={e=>setField('alias',e.target.value)} placeholder="@alias"/></Field></div>
       </div>}
       {step===1&&<div className="op-wizard-fields">
         <Field label="Categoría (opcional)"><select value={categoryId} onChange={e=>selectCategory(e.target.value)}><option value="">Sin categoría · producto manual</option>{(data.productCategories||[]).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
         <Field label="Producto *"><input required value={form.product} onChange={e=>setField('product',e.target.value)}/></Field>
         <div className="op-wizard-grid"><Field label="Capacidad"><input value={form.capacity} onChange={e=>setField('capacity',e.target.value)} placeholder="Ej. 10.000 L"/></Field><Field label="Localidad de destino"><input value={form.destination} onChange={e=>setField('destination',e.target.value)} placeholder="Localidad o provincia"/></Field></div>
       </div>}
       {step===2&&<div className="op-wizard-fields">
         <Field label="Necesidad del comprador"><textarea rows={4} value={form.message} onChange={e=>setField('message',e.target.value)} placeholder="Uso, características, dudas o condiciones indicadas por el comprador"/></Field>
         <OpportunityAttributeFields category={category} values={answers} onChange={(id,value)=>setAnswers(old=>({...old,[id]:value}))}/>
       </div>}
       {step===3&&<div className="op-wizard-fields">
         <Field label="Fecha de seguimiento"><input type="date" value={form.nextDate} onChange={e=>setField('nextDate',e.target.value)}/></Field>
         <Field label="Enlace a la conversación"><input value={form.conversation} onChange={e=>setField('conversation',e.target.value)} placeholder="https://... (opcional)"/></Field>
         <dl className="op-wizard-summary"><div><dt>Comprador</dt><dd>{form.name}</dd></div><div><dt>Canal</dt><dd>{form.channel}</dd></div><div><dt>Producto</dt><dd>{form.product}{form.capacity?' · '+form.capacity:''}</dd></div><div><dt>Destino</dt><dd>{form.destination||'Por concretar'}</dd></div></dl>
         <p className="op-wizard-demo">Entorno de demostración: se guarda en este navegador. No introduzcas información sensible.</p>
       </div>}
       {error&&<p className="op-wizard-error" role="alert">{error}</p>}
     </div>
     <footer className="op-wizard-footer">
       <button type="button" className="op-wizard-back" onClick={()=>step===0?close():setStep(old=>old-1)}>{step===0?'Cancelar':'Atrás'}</button>
       <button type="submit" className="op-wizard-next">{step===steps.length-1?'Guardar solicitud':'Siguiente'}{step===steps.length-1&&<Check size={16}/>}</button>
     </footer>
   </form>
 </dialog>,document.body);
}
