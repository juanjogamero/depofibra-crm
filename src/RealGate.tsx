import { useEffect, useState, type FormEvent, type CSSProperties } from 'react';
import App from './App';
import { OfficeWorkspace } from './AccountManagement';
import { CrmProvider } from './store';
import { ApiError, request } from '../secure/api';
import type { RealIdentity } from './real-workspace';

const center: CSSProperties = {
  minHeight: '100dvh', display: 'grid', placeItems: 'center',
  background: '#eaf2fb', padding: '24px', color: '#002d59',
  fontFamily: 'Inter, Arial, sans-serif'
};
const box: CSSProperties = {
  width: 'min(100%, 420px)', padding: '32px',
  background: '#fff', borderRadius: '14px',
  border: '1px solid #d7e5f3'
};
const field: CSSProperties = {
  display: 'block', width: '100%', margin: '8px 0 18px',
  padding: '13px 14px', boxSizing: 'border-box',
  border: '1px solid #b9cbe0', borderRadius: '8px',
  fontSize: '16px'
};
const action: CSSProperties = {
  background: '#01488e', color: 'white', width: '100%',
  padding: '14px', border: 0, borderRadius: '8px',
  cursor: 'pointer', fontWeight: 700
};

export default function RealGate() {
  const [phase, setPhase] = useState<'checking'|'guest'|'ready'|'fault'>('checking');
  const [identity, setIdentity] = useState<RealIdentity | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [mailNotice,setMailNotice]=useState('');
  const [link,setLink]=useState(()=>{const match=/^#\/(recuperar|verificar)\/([A-Za-z0-9_-]{43})$/.exec(window.location.hash);return match?{kind:match[1],token:match[2]}:null;});
  const [forgot,setForgot]=useState(false);
  const [confirm,setConfirm]=useState('');
  useEffect(()=>{if(link)window.history.replaceState(null,'',window.location.pathname+window.location.search+'#/');},[link]);
  const mailSubmit=async(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();setWorking(true);setError('');setMailNotice('');
    try{
      if(link){
        if(link.kind==='recuperar'&&password!==confirm)throw new Error('mismatch');
        const result=await request<{purpose:string}>('/api/account/redeem',{method:'POST',body:JSON.stringify({token:link.token,password:link.kind==='recuperar'?password:undefined})});
        setLink(null);setForgot(false);
        if(result.purpose==='verify'){
          setMailNotice('Correo verificado. Ya puedes iniciar sesión con tu correo.');
        }else{
          setIdentity(null);setPhase('guest');setMailNotice('Contraseña establecida. Inicia sesión con tu correo.');
        }
      }else{
        await request('/api/account/reset-request',{method:'POST',body:JSON.stringify({email:username})});
        setMailNotice('Si la cuenta está habilitada y el correo verificado, recibirás un enlace.');
        setForgot(false);
      }
    }catch(e){setError(e instanceof Error&&e.message==='mismatch'?'Las contraseñas no coinciden.':'No se ha podido completar la solicitud. Comprueba el enlace o vuelve a solicitarlo.');}
    finally{setWorking(false);setPassword('');setConfirm('');}
  };

  useEffect(() => {
    let active = true;
    request<RealIdentity>('/api/me')
      .then(user => {
        if (!active) return;
        setIdentity(user);
        setPhase('ready');
      })
      .catch(reason => {
        if (!active) return;
        setPhase(reason instanceof ApiError && reason.status === 401 ? 'guest' : 'fault');
      });
    return () => { active = false; };
  }, []);

  const login = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setWorking(true); setError('');
    try {
      await request('/api/login', { method: 'POST', body: JSON.stringify({ identifier: username, password }) });
      const user = await request<RealIdentity>('/api/me');
      setIdentity(user);
      setPhase('ready');
    } catch (reason) {
      setError(reason instanceof ApiError && reason.status === 401
        ? 'Correo o contraseña incorrectos.'
        : 'No se ha podido verificar el acceso. No se han cargado datos.');
    } finally {
      setPassword('');
      setWorking(false);
    }
  };
  const logout = async () => {
    try {
      await request('/api/logout', { method: 'POST' });
      setIdentity(null); setPhase('guest'); setPassword('');
    } catch {
      window.alert('No se ha podido revocar la sesión. Vuelve a intentarlo.');
    }
  };

  if (!link && !forgot && !mailNotice && phase === 'ready' && identity?.role === 'direccion') {
    return <CrmProvider key={identity.username} realIdentity={identity}>
      <App onSecureLogout={logout}/>
    </CrmProvider>;
  }
  if(!link&&!forgot&&!mailNotice&&phase==='ready'&&identity?.role==='oficina')return <OfficeWorkspace username={identity.username} logout={logout}/>;
  return <main className="crm-real-login" style={center}>
    <section style={box} aria-label="Acceso al CRM Depofibra">
      <img
        src="https://depofibra.com/images/depofibra_brand_assets/depofibra-logo-horizontal.png?v=20261113"
        width={200} alt="Depofibra" style={{ maxWidth: '100%', height: 'auto' }}
      />
      {mailNotice ? <><h1>Solicitud de cuenta</h1><p role="status">{mailNotice}</p><button style={action} onClick={()=>{setMailNotice('');window.location.reload();}}>Continuar</button></>
      : link || forgot ? <>
        <h1>{link?.kind==='verificar'?'Verificar correo':link?'Establecer contraseña':'Recuperar contraseña'}</h1>
        <form onSubmit={mailSubmit}>
          {link?.kind==='recuperar'?<>
            <label>Nueva contraseña<input style={field} type="password" autoComplete="new-password" minLength={14} maxLength={1024} required value={password} onChange={e=>setPassword(e.target.value)}/></label>
            <label>Repetir contraseña<input style={field} type="password" autoComplete="new-password" minLength={14} maxLength={1024} required value={confirm} onChange={e=>setConfirm(e.target.value)}/></label>
            <p>Mínimo 14 caracteres. No reutilices la contraseña de Gmail.</p>
          </>:link?<p>Confirma que controlas el buzón asociado al CRM.</p>:<label>Correo electrónico<input style={field} type="email" autoComplete="email" maxLength={254} required value={username} onChange={e=>setUsername(e.target.value)}/></label>}
          {error&&<p role="alert" style={{color:'#a11919'}}>{error}</p>}
          <button style={action} disabled={working}>{working?'Procesando…':link?'Confirmar':'Solicitar enlace'}</button>
        </form>
        <button type="button" style={{...action,background:'#eaf2fb',color:'#002d59',marginTop:12}} onClick={()=>{setLink(null);setForgot(false);setError('');setPassword('');setConfirm('');}}>Volver al acceso</button>
      </> : phase === 'checking' ? <p>Comprobando tu sesión segura…</p>
      : phase === 'fault' ? <>
        <h1>Conexión no disponible</h1>
        <p>El servidor no ha confirmado la sesión. No se cargarán datos de demostración.</p>
        <button style={action} onClick={() => window.location.reload()}>Reintentar</button>
      </>
      : phase === 'ready' ? <>
        <h1>Acceso pendiente</h1>
        <p>El espacio operativo completo está habilitado únicamente para Dirección.
          No se habilitarán permisos de Oficina hasta verificarlos en el servidor.</p>
        <button style={action} onClick={() => void logout()}>Cerrar sesión</button>
      </>
      : <>
        <h1>Acceso privado</h1>
        <p>Entra con tu correo verificado o tu usuario autorizado. Los datos se guardarán en PostgreSQL, no en este navegador.</p>
        <form onSubmit={login}>
          <label htmlFor="real-username">Correo electrónico</label>
          <input id="real-username" style={field} autoComplete="username" value={username}
            required minLength={3} maxLength={254}
            onChange={event => setUsername(event.target.value)} placeholder="tu@empresa.es"/>
          <label htmlFor="real-password">Contraseña</label>
          <input id="real-password" style={field} type="password" autoComplete="current-password"
            value={password} required onChange={event => setPassword(event.target.value)}/>
          {error && <p role="alert" style={{ color: '#a11919' }}>{error}</p>}
          <button type="submit" style={action} disabled={working}>
            {working ? 'Comprobando…' : 'Entrar al CRM'}
          </button>
        </form>
        <button type="button" style={{...action,background:'#eaf2fb',color:'#002d59',marginTop:12}} onClick={()=>{setForgot(true);setError('');setPassword('');}}>He olvidado mi contraseña</button>
      </>}
    </section>
  </main>;
}
