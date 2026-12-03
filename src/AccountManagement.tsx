import {useEffect,useRef,useState,type FormEvent,type CSSProperties} from 'react';
import {request,ApiError} from '../secure/api';
import { UsersRound, Plus, Search, X, CheckCircle2, LockKeyhole } from 'lucide-react';

type Profile={username:string;email:string|null;email_verified_at:string|null;email_alerts_enabled:boolean;mailEnabled:boolean;alertsEnabled:boolean};
type User={id:string;username:string;email:string|null;role:'direccion'|'oficina';active:boolean;email_verified_at:string|null;last_login_at:string|null};
type Activity={at:string;username:string;role:string|null;action:string;resource:string;resource_id:string};
type Order={id:string;product:string;capacity:string;factory:string;deliveryDate:string};
const action:CSSProperties={background:'#01488e',color:'#fff',padding:'8px 16px',border:0,borderRadius:8,fontWeight:600,cursor:'pointer'};
const field:CSSProperties={display:'block',width:'100%',maxWidth:420,padding:'12px',margin:'4px 0 12px',border:'1px solid #b9cbe0',borderRadius:8,fontSize:16};
const secondary:CSSProperties={...action,background:'#eaf2fb',color:'#002d59'};
const format=(v:string|null)=>v?new Date(v).toLocaleString('es-ES',{timeZone:'Europe/Madrid'}):'—';
const message=(e:unknown)=>e instanceof ApiError&&e.status===409?'El usuario o correo ya existe, o hay una vinculación pendiente.':e instanceof ApiError&&e.status===403?'Operación no autorizada. Revisa tu contraseña o permisos.':'No se ha podido completar la operación. Revisa la conexión y configuración.';
const post=(path:string,data:unknown)=>request(path,{method:'POST',body:JSON.stringify(data)});
const labels:Record<string,string>={login_ok:'Inicio de sesión',login_fail:'Acceso incorrecto',logout:'Cierre de sesión',created:'Creación',updated:'Modificación',deleted:'Eliminación',email_verification_requested:'Verificación solicitada',email_verified:'Correo verificado',account_activated:'Cuenta activada',password_reset:'Contraseña restablecida',user_created:'Usuario creado',user_disable:'Usuario suspendido',user_enable:'Usuario reactivado',user_invite:'Invitación solicitada',alerts_enabled:'Avisos activados',alerts_disabled:'Avisos desactivados',orders_viewed:'Consulta de pedidos',workspace_exported:'Exportación de datos'};
const resources:Record<string,string>={opportunities:'Oportunidad',quotes:'Presupuesto',customers:'Cliente',orders:'Pedido',tasks:'Tarea',products:'Producto',productCategories:'Categoría',commissionPayments:'Comisión',orderAlerts:'Aviso de pedido',internalNotes:'Nota',transport:'Transporte',account:'Cuenta',session:'Sesión',legacy_opportunity:'Oportunidad (histórica)',workspace:'Espacio de trabajo'};

export function AccountManagement({section}:{section:'seguridad'|'usuarios'|'actividad'}){
 const [profile,setProfile]=useState<Profile|null>(null);
 const [users,setUsers]=useState<User[]>([]);
 const [events,setEvents]=useState<Activity[]>([]);
 const [filter,setFilter]=useState('');
 const [userSearch,setUserSearch]=useState('');
 const [userStatus,setUserStatus]=useState('all');
 const [inviting,setInviting]=useState(false);
 const inviteDialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  const dialog=inviteDialog.current;
  if(!dialog)return;
  if(inviting&&!dialog.open)dialog.showModal();
  else if(!inviting&&dialog.open)dialog.close();
 },[inviting]);
 const [email,setEmail]=useState('');
 const [username,setUsername]=useState('');
 const [password,setPassword]=useState('');
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const load=async()=>{
  setLoading(true);setError('');
  try{
   if(section==='seguridad'||section==='usuarios'){
    const p=await request<Profile>('/api/account/profile');setProfile(p);
    if(section==='seguridad')setEmail(p.email||'');
   }
   if(section==='usuarios')setUsers((await request<{users:User[]}>('/api/admin/users')).users);
   if(section==='actividad')setEvents((await request<{items:Activity[]}>('/api/admin/activity')).items);
  }catch(e){setError(message(e));}finally{setLoading(false);}
 };
 useEffect(()=>{setNotice('');setPassword('');setEmail('');void load();},[section]);
 const run=async(fn:()=>Promise<unknown>,success:string)=>{
  setBusy(true);setError('');setNotice('');
  try{await fn();setNotice(success);await load();}catch(e){setError(message(e));}
  finally{setBusy(false);setPassword('');}
 };
 const submitLink=(e:FormEvent)=>{e.preventDefault();void run(()=>post('/api/account/link',{email,password}),'Solicitud registrada. Revisa el buzón; el correo no queda verificado hasta confirmar el enlace.');};
 const create=(e:FormEvent)=>{e.preventDefault();void run(async()=>{await post('/api/admin/users',{email,username});setEmail('');setUsername('');setInviting(false);},'Cuenta creada. Invitación en cola; pendiente de recepción y activación por su titular.');};
 const statusOf=(u:User)=>!u.active?"suspended":u.email_verified_at?"verified":"pending";
 const visibleUsers=users.filter(u=>(userStatus==="all"||statusOf(u)===userStatus)&&`${u.username} ${u.email||""}`.toLocaleLowerCase("es-ES").includes(userSearch.trim().toLocaleLowerCase("es-ES")));
 const closeInvite=()=>{if(!busy){setInviting(false);setEmail("");setUsername("");setError("");}};
 return <section className={"settings-panel"+(section==="usuarios"?" df-users-panel":"")} style={{minWidth:0}}>
  <div className="settings-panel-head">{section==="usuarios"&&<span className="df-users-heading-icon" aria-hidden="true"><UsersRound size={25}/></span>}<div><h2>{section==='seguridad'?'Acceso y seguridad':section==='usuarios'?'Usuarios y permisos':'Registro de actividad'}</h2><p>{section==='seguridad'?'Correo verificado, recuperación y avisos del sistema.':section==='usuarios'?'Cuentas individuales de Oficina. No pueden acceder a datos financieros ni administración.':'Últimos 200 eventos del servidor; filtra por cuenta. No contiene contraseñas ni valores privados de los campos.'}</p></div>{section==='usuarios'&&<button type="button" className="df-user-primary" disabled={busy||loading||!profile?.mailEnabled} onClick={()=>{setError('');setNotice('');setInviting(true)}}><Plus size={18}/>Invitar usuario</button>}</div>
  {loading&&<p role="status">Cargando datos del servidor…</p>}
  {error&&!inviting&&<p className="settings-error" role="alert">{error}</p>}
  {notice&&<p className="settings-success" role="status">{notice}</p>}
  {section==='seguridad'&&profile&&<>
   <p><strong>Usuario:</strong> {profile.username}</p>
   <p><strong>Correo:</strong> {profile.email||'Sin vincular'} · {profile.email_verified_at?'Verificado':'Pendiente de verificación'}</p>
   {!profile.mailEnabled&&<p role="status">El servicio de correo está desactivado en el servidor. No se pueden enviar enlaces hasta configurar SMTP.</p>}
   {!profile.email_verified_at&&<form onSubmit={submitLink}>
    <label>Correo electrónico<input style={field} type="email" required maxLength={254} value={email} readOnly={!!profile.email} onChange={e=>setEmail(e.target.value)}/></label>
    <label>Contraseña actual del CRM<input style={field} type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>
    <button style={action} disabled={busy||!profile.mailEnabled}>Vincular y solicitar verificación</button>
   </form>}
   {profile.email_verified_at&&<div className="settings-feature-row"><div><strong>Recuperar contraseña</strong><p>Solicita un enlace de un solo uso, válido durante 30 minutos tras su emisión.</p></div><button style={secondary} disabled={busy||!profile.mailEnabled} onClick={()=>void run(()=>post('/api/account/reset-request',{email:profile.email}),'Solicitud registrada. Si corresponde, se enviará el enlace.')}>Solicitar enlace</button></div>}
   <div className="settings-feature-row"><div><strong>Notificaciones comerciales</strong><p>Nuevas oportunidades, seguimientos, tareas y vencimiento de presupuestos enviados y cambios de fase de pedidos.</p><small>{profile.alertsEnabled?'Servicio habilitado en servidor':'Servicio global pendiente de activación'}</small></div><label><input type="checkbox" checked={profile.email_alerts_enabled} disabled={busy||!profile.email_verified_at||!profile.alertsEnabled} onChange={e=>void run(()=>post('/api/account/alerts',{enabled:e.target.checked}),'Preferencia guardada.')}/> Recibir avisos</label></div>
  </>}
  {section==='usuarios'&&<>
   {profile&&!profile.mailEnabled&&<p role="status">El servicio de correo está desactivado. No se pueden enviar invitaciones.</p>}
   <div className="df-users-controls">
    <label className="df-user-search"><Search size={18} aria-hidden="true"/><input type="search" aria-label="Buscar usuario o correo electrónico" placeholder="Buscar usuario o correo electrónico…" value={userSearch} onChange={e=>setUserSearch(e.target.value)}/></label>
    <select aria-label="Filtrar por estado" value={userStatus} onChange={e=>setUserStatus(e.target.value)}><option value="all">Todos los estados</option><option value="verified">Activo · verificado</option><option value="pending">Pendiente de verificar</option><option value="suspended">Suspendido</option></select>
   </div>
   <div className="df-users-table-wrap" role="region" aria-label="Listado de usuarios" tabIndex={0}><table className="df-users-table"><thead><tr><th scope="col">Usuario</th><th scope="col">Perfil</th><th scope="col">Estado</th><th scope="col">Último acceso</th><th scope="col">Acciones</th></tr></thead><tbody>
   {visibleUsers.map(u=><tr key={u.id}><td><strong>{u.username}</strong><small>{u.email||'Sin correo'}</small></td><td>{u.role==='direccion'?'Dirección':'Oficina'}</td><td><span className={'df-user-status '+statusOf(u)}>{statusOf(u)==='verified'&&<CheckCircle2 size={15} aria-hidden="true"/>}{!u.active?'Suspendido':u.email_verified_at?'Activo · verificado':'Pendiente de verificar'}</span></td><td>{format(u.last_login_at)}</td><td>{u.role==='oficina'?<div className="df-user-actions"><button type="button" className="df-user-secondary" disabled={busy} onClick={()=>{if(window.confirm(u.active?'¿Suspender la cuenta y revocar sus sesiones?':'¿Reactivar esta cuenta?'))void run(()=>post('/api/admin/users/'+u.id,{action:u.active?'disable':'enable'}),'Estado actualizado.');}}>{u.active?'Suspender':'Reactivar'}</button>{u.active&&!u.email_verified_at&&<button type="button" className="df-user-secondary" disabled={busy||!profile?.mailEnabled} onClick={()=>void run(()=>post('/api/admin/users/'+u.id,{action:'invite'}),'Invitación solicitada; se evita el envío repetido inmediato.')}>Reenviar invitación</button>}</div>:<span className="df-user-protected">Cuenta protegida</span>}</td></tr>)}
   </tbody></table>
   {!loading&&!error&&!visibleUsers.length&&<p className="df-users-empty">{users.length?'No hay usuarios que coincidan con los filtros.':'No hay cuentas registradas.'}</p>}
   </div>
   <dialog ref={inviteDialog} className="df-invite-dialog" aria-labelledby="df-invite-title" onCancel={e=>{e.preventDefault();closeInvite();}}>
    <div className="df-invite-head"><h2 id="df-invite-title">Invitar usuario de Oficina</h2><button type="button" className="df-user-secondary" aria-label="Cerrar invitación" disabled={busy} onClick={closeInvite}><X size={20}/></button></div>
    <p>La persona recibirá un enlace para elegir su contraseña. No se crean administradores ni se comparte la contraseña de Dirección.</p>
    <form onSubmit={create} aria-busy={busy}>
     <label>Nombre de usuario<input autoFocus autoComplete="off" value={username} required minLength={3} maxLength={64} pattern="[a-zA-Z0-9_.\\-]+" disabled={busy} onChange={e=>setUsername(e.target.value)}/></label>
     <label>Correo electrónico<input autoComplete="off" type="email" required maxLength={254} value={email} disabled={busy} onChange={e=>setEmail(e.target.value)}/></label>
     <p className="df-invite-permission"><LockKeyhole size={16}/> Perfil Oficina · Sin acceso a finanzas ni administración.</p>
     {error&&inviting&&<p className="settings-error" role="alert">{error}</p>}
     <div className="df-invite-actions"><button type="button" className="df-user-secondary" disabled={busy} onClick={closeInvite}>Cancelar</button><button type="submit" className="df-user-primary" disabled={busy||!profile?.mailEnabled}>{busy?'Creando…':'Crear usuario de Oficina'}</button></div>
    </form>
   </dialog>
  </>}
  {section==='actividad'&&<>
   <label>Filtrar por usuario<select style={field} value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Todos</option>{[...new Set(events.map(e=>e.username))].sort().map(u=><option key={u}>{u}</option>)}</select></label>
   <button style={secondary} disabled={loading} onClick={()=>void load()}>Actualizar registro</button>
   <div style={{overflowX:'auto',marginTop:16}}><table style={{width:'100%',borderCollapse:'collapse'}}><thead><tr><th>Fecha y hora</th><th>Usuario</th><th>Perfil</th><th>Acción</th><th>Registro</th></tr></thead><tbody>{events.filter(e=>!filter||e.username===filter).map((e,i)=><tr key={i}><td>{format(e.at)}</td><td>{e.username}</td><td>{e.role==='direccion'?'Dirección':e.role==='oficina'?'Oficina':'—'}</td><td>{labels[e.action]||e.action}</td><td>{resources[e.resource]||e.resource} {e.resource_id&&<small>· {e.resource_id}</small>}</td></tr>)}</tbody></table></div>
   {!loading&&!events.filter(e=>!filter||e.username===filter).length&&<p>No hay eventos para este filtro.</p>}
  </>}
 </section>;
}
export function OfficeWorkspace({username,logout}:{username:string;logout:()=>Promise<void>}){
 const [orders,setOrders]=useState<Order[]>([]);
 const [error,setError]=useState('');
 const [loading,setLoading]=useState(true);
 const load=async()=>{setLoading(true);setError('');try{setOrders((await request<{orders:Order[]}>('/api/office/orders')).orders);}catch(e){setError(message(e));}finally{setLoading(false);}};
 useEffect(()=>{void load();},[]);
 return <main className="page crm-workspace crm-office-mobile" style={{padding:24,maxWidth:1100,margin:'auto'}}>
  <header className="op-screen-heading"><div><h1>Oficina · pedidos</h1><p>{username} · Consulta operativa limitada</p></div><button style={secondary} onClick={()=>void logout()}>Cerrar sesión</button></header>
  <section className="settings-panel"><h2>Seguimiento de pedidos</h2><p>Vista de solo lectura. Sin importes, comisiones, contacto del cliente ni acceso a Configuración de Dirección.</p>
  <button style={secondary} disabled={loading} onClick={()=>void load()}>Actualizar</button>
  {error&&<p role="alert">{error}</p>}
  <div style={{overflowX:'auto',marginTop:16}}><table style={{width:'100%'}}><thead><tr><th>Referencia</th><th>Producto</th><th>Capacidad</th><th>Estado</th><th>Entrega prevista</th></tr></thead><tbody>{orders.map(o=><tr key={o.id}><td>{o.id}</td><td>{o.product}</td><td>{o.capacity}</td><td>{o.factory}</td><td>{o.deliveryDate||'Pendiente'}</td></tr>)}</tbody></table></div>
  {!loading&&!orders.length&&!error&&<p>No hay pedidos registrados.</p>}{loading&&<p role="status">Cargando…</p>}
  </section>
 </main>;
}
