import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Crown,MapPin,Info,RotateCcw} from 'lucide-react';
import {geoOrthographic,geoPath,geoContains,geoDistance} from 'd3-geo';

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
function organicCenters(count,cx,cy,rx,ry,seed=0){
 const candidates=[];
 const stepX=4.35,stepY=3.75;
 for(let row=-14;row<=14;row++){
  for(let col=-18;col<=18;col++){
   const x=col*stepX+(row%2)*stepX*.5;
   const y=row*stepY;
   const angle=Math.atan2(y/ry,x/rx);
   const wave=1+.105*Math.sin(angle*3+seed)+.065*Math.cos(angle*5-seed*.8)+.035*Math.sin(angle*9+seed*1.7);
   const radius=Math.sqrt((x/rx)**2+(y/ry)**2);
   if(radius<wave)candidates.push({lon:cx+x,lat:cy+y,score:radius+Math.sin(col*1.7+row*.8+seed)*.018});
  }
 }
 candidates.sort((a,b)=>a.score-b.score);
 return candidates.slice(0,count);
}
function buildWorld(){
 const regions=[];
 const continents=[
  {name:'Asterion',count:150,cx:-112,cy:24,rx:35,ry:27,seed:1},
  {name:'Vespera',count:150,cx:-12,cy:13,rx:34,ry:26,seed:2},
  {name:'Kharon',count:150,cx:100,cy:22,rx:38,ry:28,seed:3},
  {name:'Neridia',count:80,cx:35,cy:-39,rx:21,ry:15,seed:4}
 ];
 let n=1;
 continents.forEach((land,ci)=>{
  const points=organicCenters(land.count,land.cx,land.cy,land.rx,land.ry,land.seed);
  points.forEach(({lon,lat},i)=>{
   const feature=makeHex(lon,lat,2.55,2.22,((i*7+ci*3)%9)*.035);
   const name=land.name+' '+String(i+1).padStart(3,'0');
   feature.properties={name,admin:land.name};
   regions.push({id:'land-'+String(n++).padStart(3,'0'),name,country:land.name,displayName:name+' · '+land.name,centroid:[lon,lat],feature,index:regions.length,kind:'land'});
  });
 });
 // A broken chain of seventy fictional island territories surrounds Neridia.
 for(let i=0;i<70;i++){
  const a=(i/70)*Math.PI*2,rad=1+(i%5)*.55;
  const lon=35+Math.cos(a)*(26+rad),lat=-39+Math.sin(a)*(19+rad*.55);
  const feature=makeHex(lon,lat,1.12,.88,a*.7);
  const name='Neridia Isles '+String(i+1).padStart(2,'0');
  feature.properties={name,admin:'Outer Neridian Archipelago'};
  regions.push({id:'isle-'+String(i+1).padStart(3,'0'),name,country:'Outer Neridian Archipelago',displayName:name,centroid:[lon,lat],feature,index:regions.length,kind:'island'});
 }
 // Fifty custom ocean jurisdictions are distributed through the two fictional oceans.
 for(let i=0;i<50;i++){
  const side=i<25?0:1,j=i%25;
  const lon=(side===0?-67:151)+(j%5-2)*10;
  const lat=-48+Math.floor(j/5)*23+(j%2)*3;
  const feature=makeHex(lon,lat,7.6,5.6,(j%3)*.2);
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
 const viewport=useRef(null),drag=useRef(null),moved=useRef(false);
 const [world,setWorld]=useState(null),[loadError,setLoadError]=useState(''),[selected,setSelected]=useState(null),[activePact,setActivePact]=useState(null),[choosing,setChoosing]=useState(false),[selectionError,setSelectionError]=useState('');
 const [rotation,setRotation]=useState([20,-12]),[zoom,setZoom]=useState(1);
 useEffect(()=>{setWorld(buildWorld())},[]);
 const projection=useMemo(()=>geoOrthographic().translate([SIZE/2,SIZE/2]).scale(340*zoom).rotate(rotation).clipAngle(90),[rotation,zoom]);
 const regions=world?.regions||[],pacts=world?.pacts||[],pactByRegion=world?.pactByRegion||new Map();
 useEffect(()=>{
  const canvas=viewport.current;if(!canvas||!world)return;
  const dpr=Math.min(window.devicePixelRatio||1,1.5);canvas.width=Math.round(SIZE*dpr);canvas.height=Math.round(SIZE*dpr);
  const ctx=canvas.getContext('2d',{alpha:false,desynchronized:true});ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,SIZE,SIZE);
  const center=SIZE/2,radius=340*zoom;
  const ocean=ctx.createRadialGradient(center-85,center-100,35,center,center,radius);ocean.addColorStop(0,'#173e51');ocean.addColorStop(.72,'#0c2738');ocean.addColorStop(1,'#061522');
  ctx.beginPath();ctx.arc(center,center,radius,0,Math.PI*2);ctx.fillStyle=ocean;ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(center,center,radius,0,Math.PI*2);ctx.clip();
  const drawPath=geoPath(projection,ctx);ctx.beginPath();drawPath({type:'Sphere'});ctx.strokeStyle='#3c7184';ctx.lineWidth=1;ctx.setLineDash([3,8]);ctx.stroke();ctx.setLineDash([]);
  regions.forEach(r=>{const pact=pactByRegion.get(r.id),isOcean=r.kind==='ocean';ctx.beginPath();drawPath(r.feature);ctx.fillStyle=pact?pact.color:(isOcean?'#17465a':r.kind==='island'?'#9caa8b':'#aab9a9');ctx.globalAlpha=pact?.88:.78;ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle=pact?pact.dark:(isOcean?'#39758a':'#506b69');ctx.lineWidth=pact?1.05:.5;ctx.stroke();if(selected?.id===r.id){ctx.beginPath();drawPath(r.feature);ctx.strokeStyle='#fff';ctx.lineWidth=2.1;ctx.stroke();}});
  pacts.forEach(p=>{const region=p.regions[0];if(!region)return;const xy=projection(region.centroid);if(!xy)return;ctx.beginPath();ctx.arc(xy[0],xy[1],5,0,Math.PI*2);ctx.fillStyle=p.color;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.stroke();});
  ctx.restore();const atmosphere=ctx.createRadialGradient(center,center,radius*.78,center,center,radius);atmosphere.addColorStop(0,'rgba(114,182,208,0)');atmosphere.addColorStop(1,'rgba(114,182,208,.22)');ctx.beginPath();ctx.arc(center,center,radius,0,Math.PI*2);ctx.fillStyle=atmosphere;ctx.fill();
 },[world,projection,regions,pacts,pactByRegion,selected,zoom]);
 const onDown=e=>{if(e.pointerType==='mouse'&&e.button!==0)return;moved.current=false;drag.current={x:e.clientX,y:e.clientY,rotation};e.currentTarget.setPointerCapture?.(e.pointerId)};
 const onMove=e=>{if(!drag.current)return;const dx=e.clientX-drag.current.x,dy=e.clientY-drag.current.y;if(Math.abs(dx)+Math.abs(dy)>3)moved.current=true;setRotation([drag.current.rotation[0]+dx*.42,Math.max(-85,Math.min(85,drag.current.rotation[1]-dy*.42))]);drag.current={x:e.clientX,y:e.clientY,rotation};};
 const onUp=()=>{drag.current=null};
 const onCanvasClick=e=>{if(moved.current)return;const rect=e.currentTarget.getBoundingClientRect();const point=[(e.clientX-rect.left)/rect.width*SIZE,(e.clientY-rect.top)/rect.height*SIZE];const ll=projection.invert(point);if(!ll)return;for(let i=regions.length-1;i>=0;i--){const region=regions[i];if(geoContains(region.feature,ll)){setSelected(region);setActivePact(pactByRegion.get(region.id)||null);break;}}};
 async function choose(p){setChoosing(true);setSelectionError('');try{await onChoosePact(p.id);setActivePact(p)}catch(e){setSelectionError(e.message||'Unable to save your choice.')}finally{setChoosing(false)}}
 const pactColor=p=>p?.color||'#b7c5c7';
 return <div className="et-map-page et-globe-page">
  <div className="et-map-heading"><div><div className="section-kicker"><span/> PLANETARY CARTOGRAPHY</div><h1>World <em>globe.</em></h1><p>Fictional planet atlas · {world?regions.length.toLocaleString():'—'} generated polygon territories · five pacts.</p></div><div className="et-map-count"><b>{world?regions.length.toLocaleString():'—'}</b><span>TOTAL POLYGONS</span><b>05</b><span>PACTS</span></div></div>
  <div className="et-map-frame et-globe-frame">
   <div className="et-map-toolbar"><span>ETERNALTERA · FICTIONAL WORLD / PRIME</span><div className="et-map-zoom"><button onClick={()=>setZoom(z=>Math.max(.65,z/1.2))}>−</button><strong>{zoom.toFixed(2)}×</strong><button onClick={()=>setZoom(z=>Math.min(2.5,z*1.2))}>+</button><button onClick={()=>{setRotation([20,-12]);setZoom(1)}}><RotateCcw size={12}/></button></div></div>
   {loadError?<div className="et-map-hint" role="alert"><Info size={18}/>{loadError}</div>:!world?<div className="et-map-hint"><Info size={18}/> Generating spherical territory atlas…</div>:<div className="et-globe-stage"><div className="et-globe-viewport" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={onUp} onWheel={e=>setZoom(z=>Math.max(.65,Math.min(2.5,z*Math.exp(-e.deltaY*.001))))}>
    <canvas ref={viewport} className="et-globe-svg et-globe-canvas" aria-label="Interactive fictional Eternaltera globe" onClick={onCanvasClick} />
   </div><div className="et-globe-instruction">DRAG TO ROTATE · SCROLL TO ZOOM</div></div>}
   <div className="et-map-legend et-pact-legend">{pacts.map(p=><span key={p.id}><i style={{background:p.color}}/>{p.name.toUpperCase()}</span>)}<span><i className="et-legend-land"/> UNALIGNED TERRITORY</span></div>
  </div>
  <div className="et-map-details"><div className="et-pact-list"><div className="et-panel-title">FIVE PACTS <small>12 REGIONS EACH</small></div>{pacts.map(p=><button key={p.id} className={'et-pact-row '+(activePact?.id===p.id?'active':'')} onClick={()=>setActivePact(p)}><span className="et-pact-marker" style={{background:p.color,boxShadow:'0 0 10px '+p.color+'66'}}/><span><b>{p.name}</b><small>{p.capitalName} · Capital</small></span><strong>{p.regions.length}</strong></button>)}</div>
   <div className="et-region-detail"><div className="et-panel-title">TERRITORY INSPECTOR <small>SELECT A REGION</small></div>{selected?<><div className="et-region-name">{selected.name}</div><p>{selected.country} · {activePact?.name||'Unaligned territory'} · {selected.id===activePact?.capitalId?'Pact capital':activePact?'Pact territory':'Unaligned territory'}</p></>:<div className="et-map-hint"><Info size={18}/> Select a visible territory on the globe to inspect it.</div>}{activePact&&<div className="et-capital-info" style={{color:activePact.color}}><Crown size={15}/><span>{activePact.name}<small>CAPITAL: {activePact.capitalName}</small></span></div>}</div>
  </div>
  <div className="et-map-source">ETERNALTERA PRIME · FICTIONAL PLANET · ORIGINAL CONTINENTS · 650 CUSTOM POLYGONS · FIVE PACTS</div>
  {selectionMode&&<div className="et-pact-chooser"><div className="et-chooser-head"><div className="section-kicker">FOUND YOUR PLACE</div><h2>Choose your <em>pact.</em></h2><p>Choose one of five pacts. Each controls twelve assigned territories. Your choice is permanent.</p></div>{selectionError&&<p className="et-chooser-error" role="alert">{selectionError}</p>}<div className="et-chooser-grid">{pacts.map(p=><article key={p.id} className="et-chooser-card" style={{borderTop:'3px solid '+p.color}}><div className="et-chooser-card-top" style={{color:p.color}}><Crown size={18}/><span>12 REGIONS</span></div><h3>{p.name}</h3><p>{p.subtitle}</p><div className="et-chooser-capital"><MapPin size={13}/> CAPITAL <b>{p.capitalName}</b></div><div className="et-chooser-regions">{p.regions.map((r,i)=><span key={r.id}>{String(i+1).padStart(2,'0')} · {r.displayName}</span>)}</div><button disabled={choosing||!world} onClick={()=>choose(p)}>{choosing?'CONFIRMING…':'CHOOSE THIS PACT'}</button></article>)}</div></div>}
 </div>
}
