import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Crown,MapPin,Info,RotateCcw} from 'lucide-react';
import {geoOrthographic,geoPath,geoCentroid,geoDistance} from 'd3-geo';

const SIZE=820;
const PACT_SEEDS=[
 {id:'pact-aurora',name:'Aurora Pact',subtitle:'Northern continental alliance',coords:[-42,62],color:'#d9a441',dark:'#79551f'},
 {id:'pact-verdant',name:'Verdant Pact',subtitle:'Western equatorial alliance',coords:[-64,-7],color:'#55b98a',dark:'#245c45'},
 {id:'pact-solstice',name:'Solstice Pact',subtitle:'Central highland alliance',coords:[42,25],color:'#7b9de4',dark:'#354d86'},
 {id:'pact-tide',name:'Tide Pact',subtitle:'Eastern maritime alliance',coords:[124,18],color:'#4bc3cf',dark:'#22616b'},
 {id:'pact-ember',name:'Ember Pact',subtitle:'Southern continental alliance',coords:[25,-25],color:'#d87865',dark:'#783c35'}
];

function makeHex(lon,lat,rx,ry,phase=0){
 const ring=[];
 for(let k=0;k<6;k++){const a=phase+k*Math.PI/3;ring.push([lon+Math.cos(a)*rx,Math.max(-82,Math.min(82,lat+Math.sin(a)*ry))]);}
 ring.push(ring[0]);return {type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[ring]}};
}
function sunflower(count,cx,cy,rx,ry,phase=0){
 const out=[],golden=Math.PI*(3-Math.sqrt(5));
 for(let i=0;i<count;i++){const radius=Math.sqrt((i+.5)/count),a=i*golden+phase;out.push([cx+Math.cos(a)*rx*radius,cy+Math.sin(a)*ry*radius]);}
 return out;
}
function buildWorld(){
 const regions=[];
 const continents=[
  {name:'Asterion',count:150,cx:-112,cy:24,rx:39,ry:30},
  {name:'Vespera',count:150,cx:-12,cy:13,rx:37,ry:29},
  {name:'Kharon',count:150,cx:100,cy:22,rx:42,ry:31},
  {name:'Neridia',count:80,cx:35,cy:-39,rx:23,ry:17}
 ];
 let n=1;
 continents.forEach((land,ci)=>{
  const points=sunflower(land.count,land.cx,land.cy,land.rx,land.ry,ci*.7);
  points.forEach(([lon,lat],i)=>{
   const radius=ci===3?2.9:3.15;
   const feature=makeHex(lon,lat,radius,radius*.82,(i%5)*.08);
   const name=land.name+' '+String(i+1).padStart(3,'0');
   feature.properties={name,admin:land.name};
   regions.push({id:'land-'+String(n++).padStart(3,'0'),name,country:land.name,displayName:name+' · '+land.name,centroid:[lon,lat],feature,index:regions.length,kind:'land'});
  });
 });
 // Seventy small archipelago territories form a broken chain around Neridia.
 for(let i=0;i<70;i++){
  const a=(i/70)*Math.PI*2,rad=1+(i%4)*.7;
  const lon=35+Math.cos(a)*(27+rad),lat=-39+Math.sin(a)*(20+rad*.55);
  const feature=makeHex(lon,lat,1.05,0.82,a);
  const name='Neridia Isles '+String(i+1).padStart(2,'0');
  feature.properties={name,admin:'Outer Neridian Archipelago'};
  regions.push({id:'isle-'+String(i+1).padStart(3,'0'),name,country:'Outer Neridian Archipelago',displayName:name,centroid:[lon,lat],feature,index:regions.length,kind:'island'});
 }
 // Fifty large ocean jurisdictions, split between the two open oceans.
 for(let i=0;i<50;i++){
  const side=i<25?0:1,j=i%25,lon=(side===0?-67:151)+(j%5-2)*10,lat=-48+Math.floor(j/5)*23+(j%2)*3;
  const feature=makeHex(lon,lat,8.4,6.2,(j%3)*.2);
  const name=(side===0?'Pelagic Ocean':'Thalassic Ocean')+' Sector '+String(j+1).padStart(2,'0');
  feature.properties={name,admin:side===0?'Pelagic Ocean':'Thalassic Ocean'};
  regions.push({id:'ocean-'+String(i+1).padStart(3,'0'),name,country:feature.properties.admin,displayName:name,centroid:[lon,lat],feature,index:regions.length,kind:'ocean'});
 }
 const claimed=new Set();
 const pacts=PACT_SEEDS.map(seed=>{
  const territories=regions.filter(r=>r.kind!=='ocean'&&!claimed.has(r.id)).map(region=>({region,distance:geoDistance(seed.coords,region.centroid)})).sort((a,b)=>a.distance-b.distance).slice(0,12).map(x=>x.region);
  territories.forEach(r=>claimed.add(r.id));
  return {...seed,regions:territories,capitalId:territories[0]?.id||null,capitalName:territories[0]?.displayName||'Unassigned'};
 });
 const pactByRegion=new Map(pacts.flatMap(p=>p.regions.map(r=>[r.id,p])));
 return {regions,pacts,pactByRegion};
}

export default function WorldMap({userPactId,onChoosePact,selectionMode=false}){
 const viewport=useRef(null),drag=useRef(null);
 const [world,setWorld]=useState(null),[loadError,setLoadError]=useState(''),[selected,setSelected]=useState(null),[activePact,setActivePact]=useState(null),[choosing,setChoosing]=useState(false),[selectionError,setSelectionError]=useState('');
 const [rotation,setRotation]=useState([20,-12]),[zoom,setZoom]=useState(1);
 useEffect(()=>{setWorld(buildWorld())},[]);
 const projection=useMemo(()=>geoOrthographic().translate([SIZE/2,SIZE/2]).scale(340*zoom).rotate(rotation).clipAngle(90),[rotation,zoom]);
 const path=useMemo(()=>geoPath(projection),[projection]);
 const regions=world?.regions||[],pacts=world?.pacts||[],pactByRegion=world?.pactByRegion||new Map();
 const onDown=e=>{if(e.pointerType==='mouse'&&e.button!==0)return;drag.current={x:e.clientX,y:e.clientY,rotation};e.currentTarget.setPointerCapture?.(e.pointerId)};
 const onMove=e=>{if(!drag.current)return;const dx=e.clientX-drag.current.x,dy=e.clientY-drag.current.y;setRotation([drag.current.rotation[0]+dx*.42,Math.max(-85,Math.min(85,drag.current.rotation[1]-dy*.42))])};
 const onUp=()=>{drag.current=null};
 async function choose(p){setChoosing(true);setSelectionError('');try{await onChoosePact(p.id);setActivePact(p)}catch(e){setSelectionError(e.message||'Unable to save your choice.')}finally{setChoosing(false)}}
 const pactColor=p=>p?.color||'#b7c5c7';
 return <div className="et-map-page et-globe-page">
  <div className="et-map-heading"><div><div className="section-kicker"><span/> PLANETARY CARTOGRAPHY</div><h1>World <em>globe.</em></h1><p>Interactive spherical atlas · {world?regions.length.toLocaleString():'—'} generated polygon territories · five pacts.</p></div><div className="et-map-count"><b>{world?regions.length.toLocaleString():'—'}</b><span>TOTAL POLYGONS</span><b>05</b><span>PACTS</span></div></div>
  <div className="et-map-frame et-globe-frame">
   <div className="et-map-toolbar"><span>ETERNALTERA PRIME · ORTHOGRAPHIC GLOBE</span><div className="et-map-zoom"><button onClick={()=>setZoom(z=>Math.max(.65,z/1.2))}>−</button><strong>{zoom.toFixed(2)}×</strong><button onClick={()=>setZoom(z=>Math.min(2.5,z*1.2))}>+</button><button onClick={()=>{setRotation([20,-12]);setZoom(1)}}><RotateCcw size={12}/></button></div></div>
   {loadError?<div className="et-map-hint" role="alert"><Info size={18}/>{loadError}</div>:!world?<div className="et-map-hint"><Info size={18}/> Generating spherical territory atlas…</div>:<div className="et-globe-stage"><div className="et-globe-viewport" ref={viewport} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={onUp} onWheel={e=>setZoom(z=>Math.max(.65,Math.min(2.5,z*Math.exp(-e.deltaY*.001))))}>
    <svg className="et-globe-svg" viewBox={'0 0 '+SIZE+' '+SIZE} role="group" aria-label="Interactive Eternaltera spherical globe">
     <defs><radialGradient id="et-ocean"><stop offset="0%" stopColor="#173e51"/><stop offset="72%" stopColor="#0c2738"/><stop offset="100%" stopColor="#061522"/></radialGradient><clipPath id="et-globe-clip"><circle cx={SIZE/2} cy={SIZE/2} r={340*zoom}/></clipPath><radialGradient id="et-atmosphere"><stop offset="78%" stopColor="#72b6d0" stopOpacity="0"/><stop offset="100%" stopColor="#72b6d0" stopOpacity=".22"/></radialGradient></defs>
     <circle cx={SIZE/2} cy={SIZE/2} r={340*zoom} fill="url(#et-ocean)" stroke="#6b9aaa" strokeWidth="1.2"/>
     <g clipPath="url(#et-globe-clip)"><path d={path({type:'Sphere'})} fill="url(#et-ocean)"/><path d={path({type:'Sphere'})} fill="none" stroke="#3c7184" strokeWidth="1" strokeDasharray="3 8"/>
      {regions.map(r=>{const pact=pactByRegion.get(r.id);const d=path(r.feature);if(!d)return null;const ocean=r.kind==='ocean';return <path key={r.id} d={d} fill={pact?pact.color:(ocean?'#17465a':r.kind==='island'?'#9caa8b':'#aab9a9')} fillOpacity={pact ? .88 : .78} stroke={pact?pact.dark:(ocean?'#39758a':'#506b69')} strokeWidth={pact?1.15:.58} className={'et-globe-region '+(selected?.id===r.id?'selected':'')} onClick={()=>{setSelected(r);setActivePact(pact||null)}}><title>{r.displayName}{pact?' · '+pact.name:''}</title></path>})}
      {pacts.map(p=>{const r=p.regions[0];if(!r)return null;const xy=projection(r.centroid);return xy?<g key={p.id} className="et-globe-capital"><circle cx={xy[0]} cy={xy[1]} r="5.5" fill={p.color} stroke="#fff" strokeWidth="1.6"/><path d={'M '+(xy[0]-2.5)+' '+(xy[1]+1)+' L '+xy[0]+' '+(xy[1]-3)+' L '+(xy[0]+2.5)+' '+(xy[1]+1)+' Z'} fill="#fff"/></g>:null})}
     </g><circle cx={SIZE/2} cy={SIZE/2} r={340*zoom} fill="url(#et-atmosphere)" pointerEvents="none"/>
    </svg>
   </div><div className="et-globe-instruction">DRAG TO ROTATE · SCROLL TO ZOOM</div></div>}
   <div className="et-map-legend et-pact-legend">{pacts.map(p=><span key={p.id}><i style={{background:p.color}}/>{p.name.toUpperCase()}</span>)}<span><i className="et-legend-land"/> UNALIGNED TERRITORY</span></div>
  </div>
  <div className="et-map-details"><div className="et-pact-list"><div className="et-panel-title">FIVE PACTS <small>12 REGIONS EACH</small></div>{pacts.map(p=><button key={p.id} className={'et-pact-row '+(activePact?.id===p.id?'active':'')} onClick={()=>setActivePact(p)}><span className="et-pact-marker" style={{background:p.color,boxShadow:'0 0 10px '+p.color+'66'}}/><span><b>{p.name}</b><small>{p.capitalName} · Capital</small></span><strong>{p.regions.length}</strong></button>)}</div>
   <div className="et-region-detail"><div className="et-panel-title">TERRITORY INSPECTOR <small>SELECT A REGION</small></div>{selected?<><div className="et-region-name">{selected.name}</div><p>{selected.country} · {activePact?.name||'Unaligned territory'} · {selected.id===activePact?.capitalId?'Pact capital':activePact?'Pact territory':'Unaligned territory'}</p></>:<div className="et-map-hint"><Info size={18}/> Select a visible territory on the globe to inspect it.</div>}{activePact&&<div className="et-capital-info" style={{color:activePact.color}}><Crown size={15}/><span>{activePact.name}<small>CAPITAL: {activePact.capitalName}</small></span></div>}</div>
  </div>
  <div className="et-map-source">ETERNALTERA PRIME · CUSTOM 650-POLYGON ATLAS · 600 LAND + 50 OCEAN · FIVE PACTS COLOR-CODED</div>
  {selectionMode&&<div className="et-pact-chooser"><div className="et-chooser-head"><div className="section-kicker">FOUND YOUR PLACE</div><h2>Choose your <em>pact.</em></h2><p>Choose one of five pacts. Each controls twelve assigned territories. Your choice is permanent.</p></div>{selectionError&&<p className="et-chooser-error" role="alert">{selectionError}</p>}<div className="et-chooser-grid">{pacts.map(p=><article key={p.id} className="et-chooser-card" style={{borderTop:'3px solid '+p.color}}><div className="et-chooser-card-top" style={{color:p.color}}><Crown size={18}/><span>12 REGIONS</span></div><h3>{p.name}</h3><p>{p.subtitle}</p><div className="et-chooser-capital"><MapPin size={13}/> CAPITAL <b>{p.capitalName}</b></div><div className="et-chooser-regions">{p.regions.map((r,i)=><span key={r.id}>{String(i+1).padStart(2,'0')} · {r.displayName}</span>)}</div><button disabled={choosing||!world} onClick={()=>choose(p)}>{choosing?'CONFIRMING…':'CHOOSE THIS PACT'}</button></article>)}</div></div>}
 </div>
}
