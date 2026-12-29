import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Crown,MapPin,ChevronRight,Info} from 'lucide-react';

const W=1600,H=900,DEFAULT_ZOOM=.72,MIN_ZOOM=.45,MAX_ZOOM=1000,EDGE_INSET=58;
const pactSeeds=[
 {id:'pact-aurora',name:'Aurora Pact',subtitle:'Northern continental alliance',x:210,y:245},
 {id:'pact-verdant',name:'Verdant Pact',subtitle:'Western equatorial alliance',x:710,y:300},
 {id:'pact-solstice',name:'Solstice Pact',subtitle:'Central highland alliance',x:1090,y:410},
 {id:'pact-tide',name:'Tide Pact',subtitle:'Eastern maritime alliance',x:1370,y:510},
 {id:'pact-ember',name:'Ember Pact',subtitle:'Southern continental alliance',x:690,y:710},
];
const first=['Aver','Bel','Cael','Dara','Eld','Fara','Galen','Hara','Iver','Jora','Kelan','Luma','Maren','Nera','Orin','Pela','Quen','Rava','Soren','Tala','Uven','Vara','Wren','Xara','Yven','Zora'];
const second=['dell','mere','vane','ford','hold','reach','haven','crest','fall','wyn','gard','moor','stead','watch','march','vale','shore','field','mont','port','spire','wood','cliff','cross','run','wick'];
const seeded=n=>{let x=n>>>0;return()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296}};
const randomName=(r,i)=>first[Math.floor(r()*first.length)]+second[Math.floor(r()*second.length)][0].toUpperCase()+second[Math.floor(r()*second.length)].slice(1)+' '+String(i+1).padStart(3,'0');

// Hand-traced continental silhouettes, proportioned to the supplied 16:9 reference.
const continents=[
 [[0,105],[65,85],[120,95],[180,115],[260,105],[330,130],[420,170],[430,225],[390,265],[345,280],[320,330],[275,355],[250,410],[210,455],[145,480],[90,465],[45,490],[0,475]],
 [[0,0],[190,0],[250,22],[340,12],[430,35],[510,20],[600,40],[660,25],[735,42],[810,25],[890,42],[970,28],[1050,45],[1110,20],[1190,30],[1280,15],[1370,38],[1470,22],[1600,55],[1600,0]],
 [[590,120],[660,100],[720,125],[780,110],[840,130],[900,115],[940,155],[920,205],[870,235],[850,285],[800,315],[760,360],[700,375],[650,350],[610,310],[570,275],[590,225],[555,180]],
 [[960,270],[1020,245],[1080,260],[1120,300],[1180,290],[1240,260],[1320,275],[1390,255],[1470,285],[1530,330],[1560,390],[1535,455],[1490,490],[1450,535],[1390,550],[1340,520],[1290,535],[1230,505],[1180,475],[1120,465],[1070,430],[1010,420],[970,375],[930,340]],
 [[300,570],[360,540],[430,555],[500,590],[560,600],[620,625],[680,610],[740,635],[790,675],[840,710],[900,740],[930,790],[900,835],[820,850],[750,825],[690,845],[610,825],[540,800],[470,815],[400,790],[345,750],[300,700],[270,640]],
 [[1000,650],[1060,630],[1120,655],[1170,690],[1220,680],[1270,710],[1320,735],[1380,725],[1430,755],[1480,790],[1530,780],[1600,800],[1600,900],[1450,900],[1370,870],[1290,885],[1200,850],[1120,830],[1050,790],[990,740]],
 [[0,790],[80,780],[150,805],[230,790],[300,820],[360,850],[420,900],[0,900]]
];
// Keep land away from horizontal tile edges so repeated copies meet ocean-to-ocean.
continents.forEach(poly=>poly.forEach(point=>{if(point[0]===0)point[0]=EDGE_INSET;else if(point[0]===W)point[0]=W-EDGE_INSET;}));
const polygonPath=poly=>'M '+poly.map(p=>p.join(',')).join(' L ')+' Z';
const smoothPolygonPath=(poly,cut=.14)=>{const n=poly.length,near=(a,b)=>[a[0]+(b[0]-a[0])*cut,a[1]+(b[1]-a[1])*cut],entry=i=>near(poly[i],poly[(i+n-1)%n]),exit=i=>near(poly[i],poly[(i+1)%n]);let d='M '+entry(0).join(',');for(let i=0;i<n;i++)d+=' Q '+poly[i].join(',')+' '+exit(i).join(',')+' L '+entry((i+1)%n).join(',');return d+' Z';};
const landPath=continents.map(smoothPolygonPath).join(' ');
const pointInPoly=(x,y,poly)=>{let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))inside=!inside;}return inside;};
const onLand=(x,y)=>continents.some(p=>pointInPoly(x,y,p));
const sampleSites=()=>{const r=seeded(20261228),pts=[];let tries=0;while(pts.length<182&&tries<300000){tries++;const x=10+r()*(W-20),y=10+r()*(H-20);if(onLand(x,y))pts.push({x,y});}return pts;};
const clipHalfPlane=(poly,nx,ny,c)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=nx*a.x+ny*a.y-c,db=nx*b.x+ny*b.y-c,ina=da<=1e-7,inb=db<=1e-7;if(ina)out.push(a);if(ina!==inb){const t=da/(da-db);out.push({x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y)});}}return out;};
const sites=sampleSites();
const names=(()=>{const r=seeded(90125),used=new Set();return sites.map((p,i)=>{let n;do{const a=first[Math.floor(r()*first.length)],b=second[Math.floor(r()*second.length)];n=a+b[0].toUpperCase()+b.slice(1)+'-'+String(i+1).padStart(3,'0');}while(used.has(n));used.add(n);return n;});})();
const allRegions=sites.map((site,i)=>{let poly=[{x:0,y:0},{x:W,y:0},{x:W,y:H},{x:0,y:H}];for(let j=0;j<sites.length&&poly.length;j++){if(i===j)continue;const q=sites[j],nx=q.x-site.x,ny=q.y-site.y,c=(q.x*q.x+q.y*q.y-site.x*site.x-site.y*site.y)/2;poly=clipHalfPlane(poly,nx,ny,c);}return{id:'territory-'+String(i+1).padStart(3,'0'),name:names[i],x:site.x,y:site.y,path:poly.length>2?polygonPath(poly.map(p=>[+p.x.toFixed(2),+p.y.toFixed(2)])):'',index:i};});
const pactRegions=new Map();const claimed=new Set();
pactSeeds.forEach((p,pi)=>{const near=allRegions.filter(r=>!claimed.has(r.id)).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,12);near.forEach(r=>claimed.add(r.id));const r=seeded(91827+pi*997),capital=near[Math.floor(r()*near.length)];pactRegions.set(p.id,near.map((v,i)=>({...v,pactId:p.id,pactName:p.name,index:i})));p.capitalId=capital.id;p.capitalName=capital.name;});
export const PACTS=pactSeeds.map(p=>({...p,regions:pactRegions.get(p.id)}));
const pactByRegion=new Map(PACTS.flatMap(p=>p.regions.map(r=>[r.id,p])));
const regionById=new Map(allRegions.map(r=>[r.id,r]));
function MapCopy({onSelect,selectedId,copyId,zoom=1}){return <svg className="et-world-svg" style={{width:W*zoom,height:H*zoom,minWidth:W*zoom,minHeight:H*zoom}} viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Interactive world map with 182 named territories">
 <defs>
  <clipPath id={`land-clip-${copyId}`}><path d={landPath}/></clipPath>
  <linearGradient id={`land-tone-${copyId}`} x1="0" y1="0" x2="1" y2="1">
   <stop offset="0%" stopColor="#e5e5d9"/><stop offset="55%" stopColor="#cbd4cc"/><stop offset="100%" stopColor="#aebdb9"/>
  </linearGradient>
  <pattern id={`sea-grid-${copyId}`} width="64" height="64" patternUnits="userSpaceOnUse">
   <path d="M64 0H0V64" fill="none" stroke="#244052" strokeWidth=".7" opacity=".32"/>
  </pattern>
 </defs>
 <rect x="0" y="0" width={W} height={H} fill="#07131d"/>
 <rect x="0" y="0" width={W} height={H} fill={`url(#sea-grid-${copyId})`}/>
 <path d={landPath} fill={`url(#land-tone-${copyId})`} stroke="#9aaca9" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"/>
 <g clipPath={`url(#land-clip-${copyId})`}>
  {allRegions.map(region=><path key={region.id} d={region.path} className={`et-region ${selectedId===region.id?'selected':''}`} fill="rgba(255,255,255,.015)" stroke="#c94e60" strokeWidth={1.25} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" role="button" tabIndex="0" aria-label={region.name} onClick={()=>onSelect(region,pactByRegion.get(region.id)||null)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(region,pactByRegion.get(region.id)||null)}}}/>)}
  <g className="et-region-labels">{allRegions.map(region=><text key={region.id+'-label'} x={region.x} y={region.y} textAnchor="middle" pointerEvents="none">{region.name}</text>)}</g>
  {PACTS.map(p=>{const cap=regionById.get(p.capitalId);return cap?<g key={p.id} className="et-capital"><circle cx={cap.x} cy={cap.y} r="5"/><path d={`M ${cap.x-2.4} ${cap.y+1} L ${cap.x} ${cap.y-2.8} L ${cap.x+2.4} ${cap.y+1} Z`}/></g>:null})}
 </g>
 </svg>}
export default function WorldMap({userPactId,onChoosePact,selectionMode=false}){
 const viewport=useRef(null),[selected,setSelected]=useState(null),[activePact,setActivePact]=useState(null),[choosing,setChoosing]=useState(false);
 const [selectionError,setSelectionError]=useState(''),[zoom,setZoom]=useState(DEFAULT_ZOOM),previousZoom=useRef(DEFAULT_ZOOM);
 useEffect(()=>{const el=viewport.current;if(!el){previousZoom.current=zoom;return;}const center=el.clientWidth/2,ratio=zoom/previousZoom.current;el.scrollLeft=(el.scrollLeft+center)*ratio-center;previousZoom.current=zoom;},[zoom]);
 useEffect(()=>{const el=viewport.current;if(el)el.scrollLeft=W*DEFAULT_ZOOM;},[]);
 const worldWidth=W*zoom;
 const onScroll=()=>{const el=viewport.current;if(!el)return;if(el.scrollLeft<worldWidth*.45)el.scrollLeft+=worldWidth;if(el.scrollLeft>worldWidth*1.55)el.scrollLeft-=worldWidth;};
 const onWheel=e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();setZoom(z=>Math.max(MIN_ZOOM,Math.min(MAX_ZOOM,z*Math.exp(-e.deltaY*.003))));return;}if(Math.abs(e.deltaX)<Math.abs(e.deltaY)&&e.shiftKey){e.currentTarget.scrollLeft+=e.deltaY;e.preventDefault();}};
 const zoomBy=f=>setZoom(z=>Math.max(MIN_ZOOM,Math.min(MAX_ZOOM,z*f)));
 const start=useRef(null),pointerDown=e=>{if(e.pointerType==='mouse'&&e.button!==0)return;if(e.pointerType!=='mouse')return;start.current={x:e.clientX,left:viewport.current.scrollLeft};},pointerMove=e=>{if(start.current)viewport.current.scrollLeft=start.current.left-(e.clientX-start.current.x);},pointerUp=()=>{start.current=null;};
 function selectRegion(region,pact){setSelected(region);setActivePact(pact);}
 async function choose(p){setChoosing(true);setSelectionError('');try{await onChoosePact(p.id);setActivePact(p);}catch(err){setSelectionError(err.message||'Unable to save your choice.');}finally{setChoosing(false);}}
 return <div className="et-map-page">
 <div className="et-map-heading"><div><div className="section-kicker"><span/> WORLD CARTOGRAPHY</div><h1>World <em>maps.</em></h1><p>Procedural vector atlas · 182 named territories · five geopolitical pacts.</p></div><div className="et-map-count"><b>182</b><span>TERRITORIES</span><b>05</b><span>PACTS</span></div></div>
 <div className="et-map-frame"><div className="et-map-toolbar"><span>PROCEDURAL VECTOR ATLAS</span><div className="et-map-zoom"><button type="button" onClick={()=>zoomBy(.5)} disabled={zoom<=MIN_ZOOM}>−</button><strong>{zoom.toFixed(zoom>=100?0:zoom>=10?1:2)}×</strong><button type="button" onClick={()=>zoomBy(2)} disabled={zoom>=1000}>+</button><button type="button" onClick={()=>setZoom(DEFAULT_ZOOM)}>RESET</button><span>MIN 0.45× · MAX 1000×</span></div></div>
 <div className="et-map-viewport" ref={viewport} onScroll={onScroll} onWheel={onWheel} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onPointerLeave={pointerUp}>
 <div className="et-map-track" style={{width:W*3*zoom,height:H*zoom}}>{['a','b','c'].map(copy=><div className="et-map-zoom-copy" key={copy} style={{width:W*zoom,height:H*zoom}}><MapCopy copyId={'atlas-'+copy} onSelect={selectRegion} selectedId={selected?.id} zoom={zoom}/></div>)}</div></div>
 <div className="et-map-legend"><span><i className="et-legend-land"/> LAND / TERRITORY</span><span><i className="et-legend-border"/> TERRITORY BOUNDARY</span><span><i className="et-legend-sea"/> OCEAN</span><span><i className="et-legend-capital"/> PACT CAPITAL</span></div></div>
 <div className="et-map-details"><div className="et-pact-list"><div className="et-panel-title">FIVE PACTS <small>12 TERRITORIES EACH</small></div>{PACTS.map(p=><button key={p.id} className={'et-pact-row '+(activePact?.id===p.id?'active':'')} onClick={()=>setActivePact(p)}><span className="et-pact-marker"/><span><b>{p.name}</b><small>{p.capitalName} · Capital</small></span><strong>12</strong></button>)}</div>
 <div className="et-region-detail"><div className="et-panel-title">TERRITORY INSPECTOR <small>SELECT A REGION</small></div>{selected?<><div className="et-region-name">{selected.name}</div><p>{activePact?.name||'Independent territory'} · {selected.id===activePact?.capitalId?'Pact capital':activePact?'Member territory':'Unaligned territory'}</p></>:<div className="et-map-hint"><Info size={18}/> Select a territory on the map to inspect its name and pact.</div>}{activePact&&<div className="et-capital-info"><Crown size={15}/><span>{activePact.name}<small>CAPITAL: {activePact.capitalName}</small></span></div>}</div></div>
 {selectionMode&&<div className="et-pact-chooser"><div className="et-chooser-head"><div className="section-kicker">FOUND YOUR PLACE</div><h2>Choose your <em>pact.</em></h2><p>Choose one of five pacts. Each controls twelve neighboring territories. Your choice is permanent.</p></div>{selectionError&&<p className="et-chooser-error" role="alert">{selectionError}</p>}<div className="et-chooser-grid">{PACTS.map(p=><article key={p.id} className="et-chooser-card"><div className="et-chooser-card-top"><Crown size={18}/><span>12 TERRITORIES</span></div><h3>{p.name}</h3><p>{p.subtitle}</p><div className="et-chooser-capital"><MapPin size={13}/> CAPITAL <b>{p.capitalName}</b></div><div className="et-chooser-regions">{p.regions.map((region,i)=><span key={region.id}>{String(i+1).padStart(2,'0')} · {region.name}</span>)}</div><button disabled={choosing} onClick={()=>choose(p)}>{choosing?'CONFIRMING…':'CHOOSE THIS PACT'} <ChevronRight size={14}/></button></article>)}</div></div>}
 </div>;
}
