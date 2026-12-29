import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Crown,MapPin,ChevronRight,Info} from 'lucide-react';
import {geoNaturalEarth1,geoPath,geoCentroid,geoDistance,geoArea} from 'd3-geo';

const W=1920,H=1080,DEFAULT_ZOOM=.72,MIN_ZOOM=.45,MAX_ZOOM=1000;
const DATA_URL='https://raw.githubusercontent.com/datasets/geo-ne-admin1/master/data/admin1.geojson';
const PACT_SEEDS=[
 {id:'pact-aurora',name:'Aurora Pact',subtitle:'Northern continental alliance',coords:[-42,62]},
 {id:'pact-verdant',name:'Verdant Pact',subtitle:'Western equatorial alliance',coords:[-64,-7]},
 {id:'pact-solstice',name:'Solstice Pact',subtitle:'Central highland alliance',coords:[42,25]},
 {id:'pact-tide',name:'Tide Pact',subtitle:'Eastern maritime alliance',coords:[124,18]},
 {id:'pact-ember',name:'Ember Pact',subtitle:'Southern continental alliance',coords:[25,-25]}
];

function buildWorld(data){
 const features=(data.features||[]).filter(f=>f&&f.geometry&&f.properties);
 const projection=geoNaturalEarth1().fitExtent([[18,18],[W-18,H-18]],{type:'FeatureCollection',features});
 const pathGenerator=geoPath(projection);
 const regions=features.map((feature,index)=>{
  const props=feature.properties||{};
  const centroid=geoCentroid(feature);
  const point=projection(centroid)||[W/2,H/2];
  const country=props.admin||props.geonunit||props.sovereignt||props.name_0||'Unknown country';
  const local=props.name||props.name_en||props.name_alt||('Administrative area '+(index+1));
  const code=props.iso_3166_2||props.hasc||props.adm0_a3||'ADM';
  return {
   id:'adm1-'+String(code).replace(/[^a-zA-Z0-9-]/g,'-')+'-'+index,
   name:local,
   country,
   displayName:local+' · '+country,
   x:point[0],y:point[1],centroid,
   area:geoArea(feature),
   path:pathGenerator(feature)||'',
   index
  };
 }).filter(r=>r.path);
 const claimed=new Set();
 const pacts=PACT_SEEDS.map(seed=>{
  const regionsNear=regions.filter(r=>!claimed.has(r.id)).map(r=>({region:r,distance:geoDistance(seed.coords,r.centroid)})).sort((a,b)=>a.distance-b.distance).slice(0,12).map(x=>x.region);
  regionsNear.forEach(r=>claimed.add(r.id));
  const capital=regionsNear[0]||null;
  return {...seed,regions:regionsNear,capitalId:capital?.id||null,capitalName:capital?.displayName||'Unassigned'};
 });
 const pactByRegion=new Map(pacts.flatMap(p=>p.regions.map(r=>[r.id,p])));
 return {regions,pacts,pactByRegion};
}

function MapCopy({regions,pacts,pactByRegion,onSelect,selectedId,copyId,zoom}){
 const labelsVisible=zoom>=2.2;
 return <svg className="et-world-svg" style={{width:W*zoom,height:H*zoom,minWidth:W*zoom,minHeight:H*zoom}} viewBox={'0 0 '+W+' '+H} role="group" aria-label={'Interactive world map with '+regions.length+' real administrative regions'}>
  <defs>
   <linearGradient id={'land-tone-'+copyId} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#e5e5d9"/><stop offset="55%" stopColor="#cbd4cc"/><stop offset="100%" stopColor="#aebdb9"/></linearGradient>
   <pattern id={'sea-grid-'+copyId} width="64" height="64" patternUnits="userSpaceOnUse"><path d="M64 0H0V64" fill="none" stroke="#244052" strokeWidth=".7" opacity=".32"/></pattern>
  </defs>
  <rect x="0" y="0" width={W} height={H} fill="#07131d"/>
  <rect x="0" y="0" width={W} height={H} fill={'url(#sea-grid-'+copyId+')'}/>
  <g>
   {regions.map(region=><path key={region.id} d={region.path} className={'et-region '+(selectedId===region.id?'selected':'')} fill={'url(#land-tone-'+copyId+')'} fillRule="evenodd" stroke="#c94e60" strokeWidth=".72" strokeLinejoin="round" vectorEffect="non-scaling-stroke" role="button" tabIndex="0" aria-label={region.displayName} onClick={()=>onSelect(region,pactByRegion.get(region.id)||null)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(region,pactByRegion.get(region.id)||null)}}}/>)}
   {labelsVisible&&<g className="et-region-labels">{regions.filter(r=>r.area>.0025).map(region=><text key={region.id+'-label'} x={region.x} y={region.y} textAnchor="middle" pointerEvents="none">{region.name}</text>)}</g>}
   {pacts.map(p=>{const cap=p.regions.find(r=>r.id===p.capitalId);return cap?<g key={p.id} className="et-capital"><circle cx={cap.x} cy={cap.y} r="5"/><path d={'M '+(cap.x-2.4)+' '+(cap.y+1)+' L '+cap.x+' '+(cap.y-2.8)+' L '+(cap.x+2.4)+' '+(cap.y+1)+' Z'}/></g>:null})}
  </g>
 </svg>;
}

export default function WorldMap({userPactId,onChoosePact,selectionMode=false}){
 const viewport=useRef(null),[world,setWorld]=useState(null),[loadError,setLoadError]=useState(''),[selected,setSelected]=useState(null),[activePact,setActivePact]=useState(null),[choosing,setChoosing]=useState(false),[selectionError,setSelectionError]=useState('');
 const [zoom,setZoom]=useState(DEFAULT_ZOOM),previousZoom=useRef(DEFAULT_ZOOM);
 useEffect(()=>{
  const controller=new AbortController();
  fetch(DATA_URL,{signal:controller.signal,cache:'force-cache'}).then(response=>{if(!response.ok)throw new Error('Unable to load the global administrative boundary dataset.');return response.json();}).then(data=>setWorld(buildWorld(data))).catch(error=>{if(error.name!=='AbortError')setLoadError(error.message||'Map data could not be loaded.');});
  return()=>controller.abort();
 },[]);
 useEffect(()=>{const el=viewport.current;if(!el){previousZoom.current=zoom;return;}const center=el.clientWidth/2,ratio=zoom/previousZoom.current;el.scrollLeft=(el.scrollLeft+center)*ratio-center;previousZoom.current=zoom;},[zoom]);
 useEffect(()=>{const el=viewport.current;if(el)el.scrollLeft=W*DEFAULT_ZOOM;},[world]);
 const worldWidth=W*zoom;
 const onScroll=()=>{const el=viewport.current;if(!el)return;if(el.scrollLeft<worldWidth*.45)el.scrollLeft+=worldWidth;if(el.scrollLeft>worldWidth*1.55)el.scrollLeft-=worldWidth;};
 const onWheel=e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();setZoom(z=>Math.max(MIN_ZOOM,Math.min(MAX_ZOOM,z*Math.exp(-e.deltaY*.003))));return;}if(Math.abs(e.deltaX)<Math.abs(e.deltaY)&&e.shiftKey){e.currentTarget.scrollLeft+=e.deltaY;e.preventDefault();}};
 const zoomBy=f=>setZoom(z=>Math.max(MIN_ZOOM,Math.min(MAX_ZOOM,z*f)));
 const drag=useRef(null),pointerDown=e=>{if(e.pointerType==='mouse'&&e.button!==0)return;if(e.pointerType!=='mouse')return;drag.current={x:e.clientX,left:viewport.current.scrollLeft};},pointerMove=e=>{if(drag.current)viewport.current.scrollLeft=drag.current.left-(e.clientX-drag.current.x);},pointerUp=()=>{drag.current=null;};
 const regions=world?.regions||[],pacts=world?.pacts||[],pactByRegion=world?.pactByRegion||new Map();
 function selectRegion(region,pact){setSelected(region);setActivePact(pact);}
 async function choose(p){setChoosing(true);setSelectionError('');try{await onChoosePact(p.id);setActivePact(p);}catch(err){setSelectionError(err.message||'Unable to save your choice.');}finally{setChoosing(false);}}
 return <div className="et-map-page">
  <div className="et-map-heading"><div><div className="section-kicker"><span/> WORLD CARTOGRAPHY</div><h1>World <em>maps.</em></h1><p>1920 × 1080 · 16:9 real-world atlas · {world?regions.length.toLocaleString():'—'} administrative regions · five pacts.</p></div><div className="et-map-count"><b>{world?regions.length.toLocaleString():'—'}</b><span>REGIONS</span><b>05</b><span>PACTS</span></div></div>
  <div className="et-map-frame">
   <div className="et-map-toolbar"><span>EARTH ADMINISTRATIVE ATLAS · 1920×1080</span><div className="et-map-zoom"><button type="button" onClick={()=>zoomBy(.5)} disabled={zoom<=MIN_ZOOM}>−</button><strong>{zoom.toFixed(zoom>=100?0:zoom>=10?1:2)}×</strong><button type="button" onClick={()=>zoomBy(2)} disabled={zoom>=MAX_ZOOM}>+</button><button type="button" onClick={()=>setZoom(DEFAULT_ZOOM)}>RESET</button><span>MIN 0.45× · MAX 1000×</span></div></div>
   {loadError?<div className="et-map-hint" role="alert"><Info size={18}/>{loadError} Check the network connection and reload the map.</div>:!world?<div className="et-map-hint"><Info size={18}/> Loading real country and administrative boundaries…</div>:<div className="et-map-viewport" ref={viewport} onScroll={onScroll} onWheel={onWheel} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onPointerLeave={pointerUp}>
    <div className="et-map-track" style={{width:W*3*zoom,height:H*zoom}}>{['a','b','c'].map(copy=><div className="et-map-zoom-copy" key={copy} style={{width:W*zoom,height:H*zoom}}><MapCopy copyId={'earth-'+copy} regions={regions} pacts={pacts} pactByRegion={pactByRegion} onSelect={selectRegion} selectedId={selected?.id} zoom={zoom}/></div>)}</div>
   </div>}
   <div className="et-map-legend"><span><i className="et-legend-land"/> LAND / ADMINISTRATIVE REGION</span><span><i className="et-legend-border"/> DISTRICT / PROVINCE BOUNDARY</span><span><i className="et-legend-sea"/> OCEAN</span><span><i className="et-legend-capital"/> PACT CAPITAL</span></div>
  </div>
  <div className="et-map-details"><div className="et-pact-list"><div className="et-panel-title">FIVE PACTS <small>12 REGIONS EACH</small></div>{pacts.map(p=><button key={p.id} className={'et-pact-row '+(activePact?.id===p.id?'active':'')} onClick={()=>setActivePact(p)}><span className="et-pact-marker"/><span><b>{p.name}</b><small>{p.capitalName} · Capital</small></span><strong>{p.regions.length}</strong></button>)}</div>
   <div className="et-region-detail"><div className="et-panel-title">REGION INSPECTOR <small>SELECT A REGION</small></div>{selected?<><div className="et-region-name">{selected.name}</div><p>{selected.country} · {activePact?.name||'Independent territory'} · {selected.id===activePact?.capitalId?'Pact capital':activePact?'Member territory':'Unaligned territory'}</p></>:<div className="et-map-hint"><Info size={18}/> Select a province, state, or administrative region on the map to inspect it.</div>}{activePact&&<div className="et-capital-info"><Crown size={15}/><span>{activePact.name}<small>CAPITAL: {activePact.capitalName}</small></span></div>}</div>
  </div>
  <div className="et-map-source">GEOGRAPHIC SOURCE: NATURAL EARTH 1:10M · ADMIN-1 STATES & PROVINCES · PUBLIC DOMAIN</div>
  {selectionMode&&<div className="et-pact-chooser"><div className="et-chooser-head"><div className="section-kicker">FOUND YOUR PLACE</div><h2>Choose your <em>pact.</em></h2><p>Choose one of five pacts. Each controls twelve neighboring administrative regions. Your choice is permanent.</p></div>{selectionError&&<p className="et-chooser-error" role="alert">{selectionError}</p>}<div className="et-chooser-grid">{pacts.map(p=><article key={p.id} className="et-chooser-card"><div className="et-chooser-card-top"><Crown size={18}/><span>12 REGIONS</span></div><h3>{p.name}</h3><p>{p.subtitle}</p><div className="et-chooser-capital"><MapPin size={13}/> CAPITAL <b>{p.capitalName}</b></div><div className="et-chooser-regions">{p.regions.map((region,i)=><span key={region.id}>{String(i+1).padStart(2,'0')} · {region.displayName}</span>)}</div><button disabled={choosing||!world} onClick={()=>choose(p)}>{choosing?'CONFIRMING…':'CHOOSE THIS PACT'} <ChevronRight size={14}/></button></article>)}</div></div>}
 </div>;
}
