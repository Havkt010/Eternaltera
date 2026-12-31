import React,{useEffect,useMemo,useState} from 'react';
import {
  Activity,ArrowDownRight,ArrowUpRight,Bell,BookOpen,Building2,ChevronRight,
  CircleDollarSign,Compass,Globe2,Handshake,Landmark,LogOut,Menu,ScrollText,
  Shield,ShieldCheck,Swords,Users,X,FlaskConical,TrendingUp,Radio,Map,
  Sparkles,Send,Factory,HeartPulse
} from 'lucide-react';
import WorldMap from './WorldMap.jsx';

const PACTS=[
 {id:'pact-aurora',name:'Aurora Pact',short:'AUR',color:'#d9a441',tone:'gold',description:'Northern continental alliance'},
 {id:'pact-verdant',name:'Verdant Pact',short:'VER',color:'#55b98a',tone:'jade',description:'Western continental alliance'},
 {id:'pact-solstice',name:'Solstice Pact',short:'SOL',color:'#7b9de4',tone:'blue',description:'Eastern continental alliance'},
 {id:'pact-tide',name:'Tide Pact',short:'TID',color:'#4bc3cf',tone:'cyan',description:'Southern archipelago alliance'},
 {id:'pact-ember',name:'Ember Pact',short:'EMB',color:'#d87865',tone:'coral',description:'Southern frontier alliance'}
];
const NAV=[
 {id:'command',label:'Command',icon:Compass,group:'CORE'},
 {id:'world',label:'World atlas',icon:Globe2,group:'CORE'},
 {id:'diplomacy',label:'Diplomacy',icon:Handshake,group:'GOVERNANCE'},
 {id:'economy',label:'Economy',icon:CircleDollarSign,group:'GOVERNANCE'},
 {id:'research',label:'Research',icon:FlaskConical,group:'GOVERNANCE'},
 {id:'chronicle',label:'World chronicle',icon:ScrollText,group:'NETWORK'}
];
const number=n=>new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format(Number(n||0));
const money=n=>'¤ '+number(n);
const pactFor=id=>PACTS.find(p=>p.id===id)||null;

function StatCard({label,value,sub,icon:Icon,accent,trend}){
 return <article className="stat-card">
  <div className="stat-top"><span>{label}</span><span className="stat-icon" style={{'--accent':accent}}><Icon size={16}/></span></div>
  <strong>{value}</strong>
  <div className="stat-bottom"><span>{sub}</span>{trend&&<span className="stat-trend"><ArrowUpRight size={12}/>{trend}</span>}</div>
 </article>;
}
function SectionHeading({eyebrow,title,description,action}){
 return <div className="section-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{description&&<p>{description}</p>}</div>{action||null}</div>;
}
function ActionButton({icon:Icon,title,description,cost,onClick,disabled,busy}){
 return <button className="action-button" onClick={onClick} disabled={disabled||busy}>
  <span className="action-icon"><Icon size={17}/></span>
  <span className="action-copy"><b>{title}</b><small>{description}</small></span>
  <span className="action-cost">{busy?'WORKING…':money(cost)}<ChevronRight size={14}/></span>
 </button>;
}
function EventList({events,compact=false}){
 if(!events?.length)return <div className="empty-state"><Radio size={18}/><span>No world events yet. Your first decision will begin the chronicle.</span></div>;
 return <div className={'event-list '+(compact?'compact':'')}>{events.map((event,i)=>{
  const pact=pactFor(event.pactId);
  return <div className="event-row" key={event.id||i}>
   <span className="event-dot" style={{'--event-color':pact?.color||'#98a9b5'}}/>
   <div className="event-content"><b>{event.title}</b><p>{event.detail}</p><small>{event.playerName||'WORLD SYSTEM'}{pact?' · '+pact.name:''} · {new Date(event.createdAt).toLocaleString()}</small></div>
  </div>;
 })}</div>;
}
function AuthScreen({mode,setMode,form,setForm,busy,error,onSubmit}){
 const update=key=>e=>setForm(v=>({...v,[key]:e.target.value}));
 return <main className="auth-screen">
  <div className="auth-ambient auth-ambient-a"/><div className="auth-ambient auth-ambient-b"/>
  <header className="auth-header"><a className="brand-lockup" href="/"><span className="brand-emblem"><Globe2 size={21}/></span><span>ETERNALTERA<small>THE GEOPOLITICAL FRONTIER</small></span></a><span className="secure-pill"><ShieldCheck size={13}/> PERSISTENT WORLD NETWORK</span></header>
  <section className="auth-layout">
   <div className="auth-story">
    <span className="eyebrow"><i/> A WORLD SHAPED BY ITS PEOPLE</span>
    <h1>History is not<br/>written. It is <em>made.</em></h1>
    <p>Enter a persistent geopolitical universe. Lead a state, build an economy, negotiate alliances and shape the balance of power alongside other players.</p>
    <div className="feature-points">
     <div><span><Globe2 size={16}/></span><section><b>A shared world</b><small>Hundreds of territories across a living atlas.</small></section></div>
     <div><span><Landmark size={16}/></span><section><b>Build a nation</b><small>Develop industry, institutions and research.</small></section></div>
     <div><span><Handshake size={16}/></span><section><b>Geopolitical play</b><small>Forge diplomatic relations between five pacts.</small></section></div>
    </div>
    <div className="auth-orbit" aria-hidden="true"><div/><div/><div/><Globe2 size={42}/></div>
   </div>
   <div className="auth-card">
    <div className="auth-card-kicker"><Sparkles size={14}/> ENTER THE FRONTIER</div>
    <h2>{mode==='login'?'Return to the world.':'Establish your presence.'}</h2>
    <p>{mode==='login'?'Continue your nation’s story.':'Create a commander account and choose your pact after registration.'}</p>
    <div className="auth-tabs"><button className={mode==='login'?'active':''} onClick={()=>setMode('login')}>Sign in</button><button className={mode==='register'?'active':''} onClick={()=>setMode('register')}>Create account</button></div>
    <form onSubmit={onSubmit}>
     {mode==='register'&&<label>COMMANDER NAME<input value={form.username} onChange={update('username')} autoComplete="username" placeholder="Choose a name" minLength={2} maxLength={60} required/></label>}
     <label>EMAIL ADDRESS<input type="email" value={form.email} onChange={update('email')} autoComplete="email" placeholder="you@example.com" maxLength={254} required/></label>
     <label>PASSWORD<input type="password" value={form.password} onChange={update('password')} autoComplete={mode==='login'?'current-password':'new-password'} placeholder="At least 10 characters" minLength={10} maxLength={72} required/></label>
     {mode==='register'&&<label>CONFIRM PASSWORD<input type="password" value={form.confirm} onChange={update('confirm')} autoComplete="new-password" placeholder="Repeat your password" minLength={10} maxLength={72} required/></label>}
     {error&&<div className="form-error" role="alert">{error}</div>}
     <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy?'PLEASE WAIT…':mode==='login'?'ENTER THE WORLD':'CREATE COMMANDER ACCOUNT'}<ArrowUpRight size={16}/></button>
    </form>
    <div className="auth-foot"><ShieldCheck size={13}/> Passwords are hashed. Sessions are stored securely.</div>
   </div>
  </section>
  <footer className="auth-footer"><span>ETERNALTERA · PERSISTENT GEOPOLITICAL MMO</span><span>WORLD SEASON 001</span><span>BUILD 1.0</span></footer>
 </main>;
}

function Onboarding({user,onChoosePact,onLogout}){
 return <main className="onboarding-shell">
  <header className="onboarding-header"><a className="brand-lockup" href="/"><span className="brand-emblem"><Globe2 size={20}/></span><span>ETERNALTERA<small>FOUNDATION SEASON</small></span></a><div className="onboarding-user"><span>COMMANDER</span><b>{user.name}</b><button className="icon-button" onClick={onLogout} title="Sign out"><LogOut size={16}/></button></div></header>
  <div className="onboarding-intro"><span className="eyebrow"><i/> YOUR FIRST DECISION</span><h1>Choose your <em>place in history.</em></h1><p>Your registration is complete. Select one of five geopolitical pacts to enter the shared world. This choice determines your starting alignment.</p></div>
  <WorldMap selectionMode onChoosePact={onChoosePact}/>
  <footer className="onboarding-footer"><span>650 TERRITORIES</span><span>5 GEOPOLITICAL PACTS</span><span>ONE PERSISTENT WORLD</span></footer>
 </main>;
}

export default function App(){
 const [mode,setMode]=useState('login'),[user,setUser]=useState(null),[checking,setChecking]=useState(true);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[form,setForm]=useState({username:'',email:'',password:'',confirm:''});
 const [section,setSection]=useState('command'),[sidebarOpen,setSidebarOpen]=useState(false),[notice,setNotice]=useState('');
 const [game,setGame]=useState(null),[gameLoading,setGameLoading]=useState(false),[actionBusy,setActionBusy]=useState('');
 const pact=useMemo(()=>pactFor(user?.pactId),[user?.pactId]);

 const announce=message=>{setNotice(message);window.clearTimeout(window.__eternalteraNotice);window.__eternalteraNotice=window.setTimeout(()=>setNotice(''),3600);};
 const loadGame=async()=>{
  setGameLoading(true);
  try{const r=await fetch('/api/game/state',{credentials:'same-origin'});const d=await r.json();if(!r.ok)throw new Error(d.error||'Unable to load the world state.');setGame(d);}
  catch(e){announce(e.message||'Unable to synchronize the world.');}
  finally{setGameLoading(false);}
 };
 useEffect(()=>{
  let active=true;
  fetch('/api/auth/me',{credentials:'same-origin'}).then(async r=>r.ok?r.json():null).then(d=>{if(active&&d?.user)setUser(d.user);}).catch(()=>{}).finally(()=>{if(active)setChecking(false);});
  return ()=>{active=false;};
 },[]);
 useEffect(()=>{
  if(!user?.pactId){setGame(null);return;}
  let active=true;
  const refresh=async()=>{try{const r=await fetch('/api/game/state',{credentials:'same-origin'});const d=await r.json();if(!r.ok)throw new Error(d.error||'Unable to load the world state.');if(active)setGame(d);}catch(e){if(active)announce(e.message||'Unable to synchronize the world.');}finally{if(active)setGameLoading(false);}};
  setGameLoading(true);refresh();
  const timer=window.setInterval(refresh,45000);
  return ()=>{active=false;window.clearInterval(timer);};
 },[user?.id,user?.pactId]);

 const updateForm=patch=>setForm(v=>({...v,...patch}));
 const switchMode=value=>{setMode(value);setError('');setForm({username:'',email:'',password:'',confirm:''});};
 const submit=async e=>{
  e.preventDefault();setError('');
  if(mode==='register'&&form.password!==form.confirm){setError('Passwords do not match.');return;}
  setBusy(true);
  try{
   const r=await fetch('/api/auth/'+mode,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({name:form.username,email:form.email,password:form.password})});
   const d=await r.json();if(!r.ok)throw new Error(d.error||'Authentication failed.');
   setUser(d.user);setSection('command');
  }catch(e){setError(e.message||'Unable to connect. Please try again.');}
  finally{setBusy(false);}
 };
 const logout=async()=>{
  try{await fetch('/api/auth/logout',{method:'POST',credentials:'same-origin'});}catch{}
  setUser(null);setGame(null);switchMode('login');setSection('command');
 };
 const choosePact=async pactId=>{
  const r=await fetch('/api/world/choose-pact',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({pactId})});
  const d=await r.json();
  if(!r.ok){if(d.user)setUser(d.user);throw new Error(d.error||'Unable to save your pact.');}
  setUser(d.user);setSection('command');announce('Your founding pact has been recorded. Welcome to the world.');
 };
 const runAction=async(action,targetPactId)=>{
  setActionBusy(action+(targetPactId||''));
  try{
   const r=await fetch('/api/game/actions',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({action,targetPactId})});
   const d=await r.json();if(!r.ok)throw new Error(d.error||'The action could not be completed.');
   setGame(d.state);announce(d.message||'Your order has been recorded.');
  }catch(e){announce(e.message||'The action could not be completed.');}
  finally{setActionBusy('');}
 };
 const navTo=id=>{setSection(id);setSidebarOpen(false);};

 if(checking)return <main className="loading-screen"><div className="brand-emblem"><Globe2 size={23}/></div><span>CONNECTING TO THE WORLD NETWORK…</span></main>;
 if(!user)return <AuthScreen mode={mode} setMode={switchMode} form={form} setForm={updateForm} busy={busy} error={error} onSubmit={submit}/>;
 if(!user.pactId)return <Onboarding user={user} onChoosePact={choosePact} onLogout={logout}/>;

 const state=game||{treasury:18000,influence:42,stability:72,population:1240000,incomePerHour:1100,industryLevel:1,researchLevel:1,researchPoints:0,defenseLevel:1,memberCount:0,registeredPlayers:0,events:[],pactMembers:[],relations:[]};
 const pactMembers=state.pactMembers?.find(p=>p.pactId===user.pactId)?.members||0;
 const sectionName=NAV.find(n=>n.id===section)?.label||'Command';
 const ownRelation=target=>state.relations?.find(r=>r.toPactId===target||r.fromPactId===target);
 const actionAllowed=cost=>Number(state.treasury)>=cost&&!actionBusy;

 const renderCommand=()=> <div className="page-stack">
  <SectionHeading eyebrow="NATIONAL COMMAND" title={<>Welcome back, <em>{user.name}.</em></>} description={<>You command the {pact?.name||'independent'} delegation. Your decisions shape the shared world.</> } action={<span className="world-cycle"><i/> WORLD CYCLE 001 · PERSISTENT</span>}/>
  <div className="stat-grid">
   <StatCard label="NATIONAL TREASURY" value={money(state.treasury)} sub={money(state.incomePerHour)+'/ hour'} icon={CircleDollarSign} accent="#d9a441" trend="Accruing"/>
   <StatCard label="INFLUENCE" value={number(state.influence)} sub="Diplomatic reach" icon={Handshake} accent="#7b9de4"/>
   <StatCard label="PUBLIC STABILITY" value={number(state.stability)+'%'} sub="Domestic order" icon={HeartPulse} accent="#55b98a"/>
   <StatCard label="POPULATION" value={number(state.population)} sub="Citizens represented" icon={Users} accent="#4bc3cf"/>
  </div>
  <div className="dashboard-grid">
   <section className="panel command-panel"><div className="panel-heading"><div><span className="eyebrow">STATE OVERVIEW</span><h2>National capacity</h2></div><span className="live-tag"><i/> PERSISTENT</span></div>
    <div className="capacity-grid">
     <div className="capacity-item"><span><Factory size={15}/> INDUSTRY</span><b>Level {state.industryLevel}</b><small>Economic production</small></div>
     <div className="capacity-item"><span><FlaskConical size={15}/> RESEARCH</span><b>Level {state.researchLevel}</b><small>{number(state.researchPoints)} research points</small></div>
     <div className="capacity-item"><span><Shield size={15}/> DEFENCE</span><b>Level {state.defenseLevel}</b><small>National readiness</small></div>
     <div className="capacity-item"><span><Users size={15}/> PACT MEMBERS</span><b>{number(pactMembers)}</b><small>Registered commanders</small></div>
    </div>
    <div className="capacity-foot"><span>YOUR PACT</span><b style={{color:pact?.color}}>{pact?.name}</b><span className="capacity-foot-right">{number(state.registeredPlayers)} WORLD COMMANDERS REGISTERED</span></div>
   </section>
   <section className="panel orders-panel"><div className="panel-heading"><div><span className="eyebrow">EXECUTIVE ORDERS</span><h2>Direct your state</h2></div><Landmark size={17}/></div>
    <ActionButton icon={Factory} title="Expand industry" description="Increase production and hourly income." cost={2500} disabled={!actionAllowed(2500)} busy={actionBusy==='industry'} onClick={()=>runAction('industry')}/>
    <ActionButton icon={FlaskConical} title="Fund research" description="Advance national research capability." cost={2200} disabled={!actionAllowed(2200)} busy={actionBusy==='research'} onClick={()=>runAction('research')}/>
    <ActionButton icon={HeartPulse} title="Public programme" description="Invest in domestic stability." cost={1200} disabled={!actionAllowed(1200)} busy={actionBusy==='stability'} onClick={()=>runAction('stability')}/>
   </section>
  </div>
  <section className="panel chronicle-panel"><div className="panel-heading"><div><span className="eyebrow">SHARED MULTIPLAYER FEED</span><h2>World chronicle</h2></div><button className="text-button" onClick={()=>navTo('chronicle')}>OPEN CHRONICLE <ChevronRight size={13}/></button></div><EventList events={state.events} compact/></section>
 </div>;

 const renderDiplomacy=()=> <div className="page-stack">
  <SectionHeading eyebrow="FOREIGN AFFAIRS" title="Diplomatic <em>relations.</em>" description="Establish channels with other pacts. Diplomatic actions are shared across the persistent world."/>
  <div className="diplomacy-grid">{PACTS.filter(p=>p.id!==user.pactId).map(other=>{
   const relation=ownRelation(other.id),open=relation?.status==='channel_open';
   return <article className="panel pact-diplomacy-card" key={other.id} style={{'--pact-color':other.color}}>
    <div className="diplomacy-card-top"><span className="pact-symbol" style={{color:other.color,borderColor:other.color}}>{other.short}</span><span className={'relation-state '+(open?'open':'')}>{open?'CHANNEL OPEN':'NO FORMAL CHANNEL'}</span></div>
    <h2>{other.name}</h2><p>{other.description}</p><div className="diplomacy-card-foot"><span>{number(state.pactMembers?.find(p=>p.pactId===other.id)?.members||0)} commanders</span><button className="secondary-button" disabled={open||!actionAllowed(1500)||actionBusy.startsWith('diplomacy')} onClick={()=>runAction('diplomacy',other.id)}>{open?'ESTABLISHED':actionBusy.startsWith('diplomacy')?'DISPATCHING…':<>SEND ENVOY <Send size={13}/></>}</button></div>
   </article>;
  })}</div>
  <section className="panel"><div className="panel-heading"><div><span className="eyebrow">PACT ALIGNMENT</span><h2>Five powers, one world</h2></div></div><div className="pact-bar-list">{PACTS.map(p=><div className="pact-bar-row" key={p.id}><span className="pact-bar-name"><i style={{background:p.color}}/>{p.name}</span><div className="pact-bar-track"><i style={{width:Math.min(100,((state.pactMembers?.find(x=>x.pactId===p.id)?.members||0)/Math.max(1,state.registeredPlayers))*100)+'%',background:p.color}}/></div><b>{number(state.pactMembers?.find(x=>x.pactId===p.id)?.members||0)}</b></div>)}</div></section>
 </div>;

 const renderEconomy=()=> <div className="page-stack">
  <SectionHeading eyebrow="NATIONAL ECONOMY" title="Build your <em>productive base.</em>" description="Treasury accumulates over time. Invest in industry to increase your national income."/>
  <div className="economy-hero panel"><div><span className="eyebrow">AVAILABLE TREASURY</span><strong>{money(state.treasury)}</strong><p>Current national income: {money(state.incomePerHour)} per hour.</p></div><div className="economy-hero-mark"><TrendingUp size={38}/></div></div>
  <div className="development-grid">
   <article className="panel development-card"><span className="development-icon gold"><Factory size={20}/></span><span className="eyebrow">PRODUCTION</span><h2>Industrial network</h2><strong>Level {state.industryLevel}</strong><p>Each expansion increases your national production and recurring treasury income.</p><ActionButton icon={Building2} title="Expand industry" description="Increase hourly income by 650." cost={2500} disabled={!actionAllowed(2500)} busy={actionBusy==='industry'} onClick={()=>runAction('industry')}/></article>
   <article className="panel development-card"><span className="development-icon blue"><Shield size={20}/></span><span className="eyebrow">NATIONAL SECURITY</span><h2>Defence infrastructure</h2><strong>Level {state.defenseLevel}</strong><p>Develop defensive institutions and improve the state's strategic readiness.</p><ActionButton icon={Shield} title="Upgrade defence" description="Increase defence readiness." cost={2800} disabled={!actionAllowed(2800)} busy={actionBusy==='defense'} onClick={()=>runAction('defense')}/></article>
  </div>
 </div>;

 const renderResearch=()=> <div className="page-stack">
  <SectionHeading eyebrow="KNOWLEDGE & DEVELOPMENT" title="National <em>research.</em>" description="Invest in discovery to strengthen your state's long-term capabilities."/>
  <div className="research-overview panel"><div className="research-symbol"><FlaskConical size={28}/></div><div><span className="eyebrow">RESEARCH LEVEL</span><strong>{state.researchLevel}</strong><p>{number(state.researchPoints)} accumulated research points</p></div><div className="research-divider"/><div><span className="eyebrow">NEXT INVESTMENT</span><b>¤ 2,200</b><p>One research level per investment.</p></div></div>
  <section className="panel research-action"><div><span className="eyebrow">RESEARCH DIRECTIVE</span><h2>Fund the national research programme</h2><p>Allocate treasury to universities, laboratories and strategic research institutions.</p></div><button className="primary-button" onClick={()=>runAction('research')} disabled={!actionAllowed(2200)||actionBusy==='research'}>{actionBusy==='research'?'PROCESSING…':'ALLOCATE ¤ 2,200'}<ArrowUpRight size={15}/></button></section>
 </div>;

 const renderChronicle=()=> <div className="page-stack">
  <SectionHeading eyebrow="PERSISTENT WORLD HISTORY" title="World <em>chronicle.</em>" description="A shared record of founding decisions, economic investments and diplomatic actions across the world." action={<button className="secondary-button" onClick={loadGame} disabled={gameLoading}>{gameLoading?'SYNCING…':'REFRESH FEED'}<Activity size={13}/></button>}/>
  <section className="panel full-chronicle"><EventList events={state.events}/></section>
 </div>;

 const content=()=>{
  if(section==='world')return <WorldMap userPactId={user.pactId}/>;
  if(section==='diplomacy')return renderDiplomacy();
  if(section==='economy')return renderEconomy();
  if(section==='research')return renderResearch();
  if(section==='chronicle')return renderChronicle();
  return renderCommand();
 };
 return <main className="game-shell">
  <header className="game-topbar"><button className="mobile-menu" onClick={()=>setSidebarOpen(v=>!v)} aria-label="Toggle navigation">{sidebarOpen?<X size={18}/>:<Menu size={18}/>}</button>
   <a className="brand-lockup game-brand" href="#" onClick={e=>{e.preventDefault();navTo('command')}}><span className="brand-emblem"><Globe2 size={20}/></span><span>ETERNALTERA<small>GEOPOLITICAL WORLD NETWORK</small></span></a>
   <div className="topbar-world"><span className="server-indicator"><i/> WORLD NETWORK</span><span>SEASON 001 · THE AWAKENING</span></div>
   <div className="topbar-player"><span className="topbar-pact-dot" style={{background:pact?.color}}/><div><b>{user.name}</b><small>{pact?.name||'COMMANDER'}</small></div><button className="icon-button" onClick={logout} title="Sign out"><LogOut size={16}/></button></div>
  </header>
  <div className="game-layout">
   <aside className={'game-sidebar '+(sidebarOpen?'sidebar-open':'')}>
    <div className="sidebar-identity"><span className="eyebrow">YOUR GOVERNMENT</span><b>{pact?.name}</b><small>PACT MEMBER · COMMANDER</small></div>
    {['CORE','GOVERNANCE','NETWORK'].map(group=><div className="nav-group" key={group}><span className="nav-group-label">{group}</span>{NAV.filter(n=>n.group===group).map(item=>{const Icon=item.icon;return <button key={item.id} className={'nav-item '+(section===item.id?'active':'')} onClick={()=>navTo(item.id)}><Icon size={16}/><span>{item.label}</span>{item.id==='world'&&<i className="nav-side-mark"/>}</button>;})}</div>)}
    <div className="sidebar-bottom"><div className="sidebar-world-card"><span className="server-indicator"><i/> PERSISTENT</span><b>{number(state.registeredPlayers)} commanders</b><small>Registered across all pacts</small></div><div className="sidebar-build">ETERNALTERA · FOUNDATION 1.0</div></div>
   </aside>
   <section className="game-content">
    <div className="content-topline"><span>WORLD / {sectionName.toUpperCase()}</span><span>{gameLoading?'SYNCHRONIZING…':'WORLD STATE SAVED'}</span></div>
    {content()}
    <footer className="game-footer"><span>ETERNALTERA · A PERSISTENT GEOPOLITICAL MMO</span><span>YOUR STATE · {pact?.name.toUpperCase()}</span></footer>
   </section>
  </div>
  {sidebarOpen&&<button className="sidebar-scrim" onClick={()=>setSidebarOpen(false)} aria-label="Close navigation"/>}
  {notice&&<div className="toast"><span/><b>{notice}</b></div>}
 </main>;
}
