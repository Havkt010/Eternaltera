import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Crown,MapPin,Info,RotateCcw} from 'lucide-react';
import {geoEquirectangular,geoPath,geoContains,geoDistance} from 'd3-geo';

const SIZE=1600,MAP_HEIGHT=900;
const PACT_SEEDS=[
 {id:'pact-aurora',name:'Aurora Pact',subtitle:'Northern continental alliance',coords:[-119,47],color:'#d9a441',dark:'#79551f'},
 {id:'pact-verdant',name:'Verdant Pact',subtitle:'Western equatorial alliance',coords:[-13,28],color:'#55b98a',dark:'#245c45'},
 {id:'pact-solstice',name:'Solstice Pact',subtitle:'Eastern continental alliance',coords:[105,39],color:'#7b9de4',dark:'#354d86'},
 {id:'pact-tide',name:'Tide Pact',subtitle:'Southern archipelago alliance',coords:[39,-42],color:'#4bc3cf',dark:'#22616b'},
 {id:'pact-ember',name:'Ember Pact',subtitle:'Southern frontier alliance',coords:[-8,4],color:'#d87865',dark:'#783c35'}
];

function seeded(seed,step=0){
 const x=Math.sin((seed+1)*127.1+(step+1)*311.7)*43758.5453;
 return x-Math.floor(x);
}
function hashSeed(value){
 let h=2166136261;for(let i=0;i<String(value).length;i++){h^=String(value).charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;
}
function randomGenerator(seed){
 let x=seed>>>0;
 return ()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296;};
}
const boundaryEdgeCache=new Map();
const comparePoint=(a,b)=>a[0]===b[0]?(a[1]<=b[1]?-1:1):(a[0]<=b[0]?-1:1);
function fractalEdge(inputA,inputB,depth=3,roughness=.085){
 const roundPoint=p=>[+p[0].toFixed(2),+p[1].toFixed(2)];
 const a=roundPoint(inputA),b=roundPoint(inputB),reversed=comparePoint(a,b)>0;
 const start=reversed?b:a,end=reversed?a:b;
 const key=[start[0],start[1],end[0],end[1],depth,roughness].join(':');
 if(!boundaryEdgeCache.has(key)){
  const points=[start];
  const walk=(p0,p1,level,index)=>{
   if(level===0){points.push(p1);return;}
   const dx=p1[0]-p0[0],dy=p1[1]-p0[1],length=Math.hypot(dx,dy)||1;
   const rng=randomGenerator(hashSeed(key+':'+level+':'+index));
   const offset=(rng()*2-1)*length*roughness;
   const midpoint=[(p0[0]+p1[0])/2-(dy/length)*offset,(p0[1]+p1[1])/2+(dx/length)*offset];
   walk(p0,midpoint,level-1,index*2);
   walk(midpoint,p1,level-1,index*2+1);
  };
  walk(start,end,depth,1);
  boundaryEdgeCache.set(key,points);
 }
 const points=boundaryEdgeCache.get(key);
 return reversed?[...points].reverse():points;
}
function fractalizeRing(poly,depth=3,roughness=.085){
 const points=poly.map(p=>[+p[0].toFixed(2),+p[1].toFixed(2)]),out=[];
 for(let i=0;i<points.length;i++){
  const edge=fractalEdge(points[i],points[(i+1)%points.length],depth,roughness);
  out.push(...edge.slice(0,-1));
 }
 return out;
}
function featureFromRing(ring){
 const closed=ring.length&&ring[0][0]===ring[ring.length-1][0]&&ring[0][1]===ring[ring.length-1][1]?ring:ring.concat([ring[0]]);
 return {type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[closed]}};
}
function clipHalfPlane(poly,nx,ny,c){
 if(!poly.length)return [];
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length];
  const va=nx*a[0]+ny*a[1]-c,vb=nx*b[0]+ny*b[1]-c;
  const insideA=va<=1e-8,insideB=vb<=1e-8;
  if(insideA!==insideB){
   const t=va/(va-vb);
   out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
  }
  if(insideB)out.push(b);
 }
 return out;
}
function makeVoronoiCells(points,cx,cy,rx,ry){
 const sx=Math.max(.48,Math.cos(cy*Math.PI/180));
 const sites=points.map(p=>[(p.lon-cx)*sx,p.lat-cy]);
 return points.map((point,i)=>{
  let poly=[[-rx*sx*1.48,-ry*1.48],[rx*sx*1.48,-ry*1.48],[rx*sx*1.48,ry*1.48],[-rx*sx*1.48,ry*1.48]];
  const a=sites[i];
  for(let j=0;j<sites.length&&poly.length;j++){
   if(i===j)continue;
   const b=sites[j],dx=b[0]-a[0],dy=b[1]-a[1];
   if(dx*dx+dy*dy>Math.pow(Math.max(rx,ry)*2.9,2))continue;
   poly=clipHalfPlane(poly,2*dx,2*dy,b[0]*b[0]+b[1]*b[1]-a[0]*a[0]-a[1]*a[1]);
  }
  // Every shared Voronoi edge is fractured from one cached curve, so neighboring cells line up exactly.
  const curved=fractalizeRing(poly,3,.085);
  const ring=curved.map(p=>[cx+p[0]/sx,cy+p[1]]);
  return featureFromRing(ring.length>=3?ring:[[point.lon-.2,point.lat-.2],[point.lon+.2,point.lat-.2],[point.lon,point.lat+.2]]);
 });
}
function makeCoast(land){
 const rng=randomGenerator(land.seed*7919+31),noise=Array.from({length:24},()=>rng()*2-1),base=[];
 const count=64;
 for(let i=0;i<count;i++){
  const angle=i/count*Math.PI*2,slot=angle/(Math.PI*2)*noise.length,index=Math.floor(slot),blend=slot-index;
  const smooth=blend*blend*(3-2*blend),n=noise[index]*(1-smooth)+noise[(index+1)%noise.length]*smooth;
  const radial=1+.145*Math.sin(2*angle+land.seed*.35)+.105*Math.sin(3*angle-land.seed*.7)+.07*Math.sin(5*angle+land.seed*1.8)+.035*Math.sin(9*angle-land.seed)+.045*n;
  base.push([land.cx+Math.cos(angle)*land.rx*radial,land.cy+Math.sin(angle)*land.ry*radial]);
 }
 return featureFromRing(fractalizeRing(base,2,.17));
}
function pointInRing(point,feature){
 const ring=feature.geometry.coordinates[0];
 const x=point[0],y=point[1];let inside=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const xi=ring[i][0],yi=ring[i][1],xj=ring[j][0],yj=ring[j][1];
  const cross=((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi+1e-12)+xi);
  if(cross)inside=!inside;
 }
 return inside;
}
function sampleLandSites(land,mask,count){
 const random=randomGenerator(land.seed*104729+20261231),points=[];
 const minDistances=[2.05,1.7,1.35,.9],cosLat=Math.max(.48,Math.cos(land.cy*Math.PI/180));
 for(const minDistance of minDistances){
  let attempts=0;
  while(points.length<count&&attempts<180000){
   attempts++;
   const lon=land.cx+(random()*2-1)*land.rx*1.22;
   const lat=land.cy+(random()*2-1)*land.ry*1.22;
   if(!pointInRing([lon,lat],mask))continue;
   const separated=points.every(p=>Math.hypot((p.lon-lon)*cosLat,p.lat-lat)>=minDistance);
   if(separated)points.push({lon,lat});
  }
  if(points.length>=count)break;
 }
 if(points.length<count)throw new Error('Unable to seed '+count+' Voronoi regions for '+land.name+' ('+points.length+' found).');
 return points.slice(0,count);
}
function makeIsland(lon,lat,index){
 const sides=7+(index%4),base=[];
 const rx=.76+(index%5)*.11,ry=.48+(index%4)*.085;
 for(let k=0;k<sides;k++){
  const a=(k/sides)*Math.PI*2+seeded(index,1)*.28;
  const r=.72+seeded(index,k+2)*.55;
  base.push([lon+Math.cos(a)*rx*r,lat+Math.sin(a)*ry*r]);
 }
 return featureFromRing(fractalizeRing(base,2,.13));
}
function buildWorld(){
 const regions=[],masks=[];
 const continents=[
  {name:'Asterion',count:150,cx:-112,cy:31,rx:34,ry:26,seed:1},
  {name:'Vespera',count:150,cx:-10,cy:28,rx:30,ry:24,seed:2},
  {name:'Kharon',count:150,cx:103,cy:30,rx:38,ry:28,seed:3},
  {name:'Neridia',count:80,cx:38,cy:-42,rx:24,ry:18,seed:4}
 ];
 let n=1;
 // Fifty irregular ocean jurisdictions form two broad maritime corridors.
 const oceanGroups=[
  {name:'Pelagic Ocean',cx:-62,cy:27,rx:17,ry:40,seed:21},
  {name:'Thalassic Ocean',cx:47,cy:27,rx:17,ry:39,seed:22}
 ];
 oceanGroups.forEach(group=>{
  const points=[];
  for(let row=0;row<5;row++)for(let col=0;col<5;col++){
   const index=row*5+col;
   points.push({lon:group.cx+(col-2)*group.rx*.47+(seeded(group.seed,index)-.5)*1.05,lat:group.cy+(row-2)*group.ry*.43+(seeded(group.seed,index+31)-.5)*1.1});
  }
  const cells=makeVoronoiCells(points,group.cx,group.cy,group.rx,group.ry);
  cells.forEach((feature,i)=>{
   const name=group.name+' Sector '+String(i+1).padStart(2,'0');
   feature.properties={name,admin:group.name};
   regions.push({id:'ocean-'+String(n++).padStart(3,'0'),name,country:group.name,displayName:name,centroid:[points[i].lon,points[i].lat],feature,index:regions.length,kind:'ocean'});
  });
 });
 continents.forEach((land,ci)=>{
  const mask=makeCoast(land);masks.push({name:land.name,feature:mask});
  const points=sampleLandSites(land,mask,land.count);
  const cells=makeVoronoiCells(points,land.cx,land.cy,land.rx,land.ry);
  cells.forEach((feature,i)=>{
   const name=land.name+' '+String(i+1).padStart(3,'0');
   feature.properties={name,admin:land.name};
   regions.push({id:'land-'+String(n++).padStart(3,'0'),name,country:land.name,displayName:name+' · '+land.name,centroid:[points[i].lon,points[i].lat],feature,index:regions.length,kind:'land',continent:land.name});
  });
 });
 // Seventy small, individually named fractal islands form a broken arc around Neridia.
 for(let i=0;i<70;i++){
  const a=(i/70)*Math.PI*2,ring=1+(i%5)*.23;
  const lon=38+Math.cos(a)*(27+ring*1.15)+(seeded(71,i)-.5)*1.1;
  const lat=-42+Math.sin(a)*(19+ring*.75)+(seeded(91,i)-.5)*.8;
  const feature=makeIsland(lon,lat,i);
  const name='Neridia Isles '+String(i+1).padStart(2,'0');
  feature.properties={name,admin:'Outer Neridian Archipelago'};
  regions.push({id:'isle-'+String(i+1).padStart(3,'0'),name,country:'Outer Neridian Archipelago',displayName:name,centroid:[lon,lat],feature,index:regions.length,kind:'island'});
 }
 if(regions.length!==650)throw new Error('Globe generator expected 650 regions but produced '+regions.length+'.');
  const claimed=new Set();
 const pacts=PACT_SEEDS.map(seed=>{
  const territories=regions.filter(r=>r.kind!=='ocean'&&!claimed.has(r.id)).map(region=>({region,distance:geoDistance(seed.coords,region.centroid)})).sort((a,b)=>a.distance-b.distance).slice(0,12).map(x=>x.region);
  territories.forEach(r=>claimed.add(r.id));
  return {...seed,regions:territories,capitalId:territories[0]?.id||null,capitalName:territories[0]?.displayName||'Unassigned'};
 });
 const pactByRegion=new Map(pacts.flatMap(p=>p.regions.map(r=>[r.id,p])));
 return {regions,masks,pacts,pactByRegion};
}

export default function WorldMap({userPactId,onChoosePact,selectionMode=false}){
 const viewport=useRef(null),drag=useRef(null),moved=useRef(false);
 const [world,setWorld]=useState(null),[loadError,setLoadError]=useState(''),[selected,setSelected]=useState(null),[activePact,setActivePact]=useState(null),[choosing,setChoosing]=useState(false),[selectionError,setSelectionError]=useState('');
 const [pan,setPan]=useState([0,0]),[zoom,setZoom]=useState(1);
 useEffect(()=>{setWorld(buildWorld())},[]);
 const projection=useMemo(()=>geoEquirectangular().translate([SIZE/2+pan[0],MAP_HEIGHT/2+pan[1]]).scale(255*zoom),[pan,zoom]);
 const regions=world?.regions||[],pacts=world?.pacts||[],pactByRegion=world?.pactByRegion||new Map();
 useEffect(()=>{
  const canvas=viewport.current;if(!canvas||!world)return;
  const dpr=Math.min(window.devicePixelRatio||1,1.5);canvas.width=Math.round(SIZE*dpr);canvas.height=Math.round(MAP_HEIGHT*dpr);
  const ctx=canvas.getContext('2d',{alpha:false,desynchronized:true});ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,SIZE,MAP_HEIGHT);
  const drawPath=geoPath(projection,ctx);
  // Entire atlas is procedurally painted: no external map image, texture, or raster asset.
  const sea=ctx.createLinearGradient(0,0,0,MAP_HEIGHT);
  sea.addColorStop(0,'#071b35');sea.addColorStop(.28,'#0b4770');sea.addColorStop(.52,'#087b98');sea.addColorStop(.76,'#075276');sea.addColorStop(1,'#071d3a');
  ctx.fillStyle=sea;ctx.fillRect(0,0,SIZE,MAP_HEIGHT);
  const glow=ctx.createRadialGradient(SIZE*.49,MAP_HEIGHT*.48,80,SIZE*.49,MAP_HEIGHT*.48,820);
  glow.addColorStop(0,'#39a7b2');glow.addColorStop(.52,'#12668a');glow.addColorStop(1,'#06152b');
  ctx.globalAlpha=.32;ctx.fillStyle=glow;ctx.fillRect(0,0,SIZE,MAP_HEIGHT);ctx.globalAlpha=1;
  // Subtle ocean depth bands and latitude/longitude guides.
  ctx.strokeStyle='rgba(137,211,218,.13)';ctx.lineWidth=.8;
  for(let x=0;x<=SIZE;x+=100){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,MAP_HEIGHT);ctx.stroke();}
  for(let y=0;y<=MAP_HEIGHT;y+=100){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(SIZE,y);ctx.stroke();}
  regions.filter(r=>r.kind==='ocean').forEach(r=>{
   ctx.beginPath();drawPath(r.feature);
   const g=ctx.createLinearGradient(0,0,0,MAP_HEIGHT);g.addColorStop(0,'#0b3155');g.addColorStop(.5,'#1685a0');g.addColorStop(1,'#092747');
   ctx.fillStyle=g;ctx.globalAlpha=.22;ctx.fill();ctx.globalAlpha=1;
   ctx.strokeStyle='rgba(109,201,211,.22)';ctx.lineWidth=.55;ctx.stroke();
   if(selected?.id===r.id){ctx.beginPath();drawPath(r.feature);ctx.strokeStyle='#fff';ctx.lineWidth=2.1;ctx.stroke();}
  });
  const landPalette=(r)=>{
   const lat=Math.abs(r.centroid[1]),x=r.centroid[0],seed=hashSeed(r.id)%17;
   let colors=lat>62?['#c9d8cf','#8faeaa','#e3e8d9']:lat>43?['#526f5c','#91a36e','#c3b88c']:lat>24?['#a2a56c','#c6a56d','#6e875c']:lat>10?['#397b59','#77a66c','#c1ad76']:lat>0?['#2f795c','#6ca66d','#b2a56a']:['#477c67','#a0a66c','#b9a77b'];
   if(seed%5===0)colors=['#8c8e72','#c4ae82','#5f7869'];
   if(x>145||x< -145)colors=['#a7b7a7','#d4d6c5','#78978b'];
   return colors;
  };
  (world.masks||[]).forEach(mask=>{
   const anchor=mask.feature.geometry.coordinates[0][0],g=ctx.createLinearGradient(0,0,SIZE,MAP_HEIGHT);
   g.addColorStop(0,'#b7b58a');g.addColorStop(.34,'#648c62');g.addColorStop(.68,'#a5a06e');g.addColorStop(1,'#557b61');
   ctx.beginPath();drawPath(mask.feature);ctx.fillStyle=g;ctx.fill();
   ctx.save();ctx.beginPath();drawPath(mask.feature);ctx.clip();
   regions.filter(r=>r.kind==='land'&&r.continent===mask.name).forEach(r=>{
    const pact=pactByRegion.get(r.id),colors=landPalette(r),xy=projection(r.centroid)||[SIZE/2,MAP_HEIGHT/2];
    const g=ctx.createLinearGradient(xy[0]-38,xy[1]-30,xy[0]+42,xy[1]+38);
    g.addColorStop(0,colors[0]);g.addColorStop(.52,colors[1]);g.addColorStop(1,colors[2]);
    ctx.beginPath();drawPath(r.feature);ctx.fillStyle=g;ctx.globalAlpha=.94;ctx.fill();ctx.globalAlpha=1;
    if(pact){ctx.fillStyle=pact.color;ctx.globalAlpha=.20;ctx.fill();ctx.globalAlpha=1;}
    ctx.strokeStyle=pact?'rgba(245,237,207,.58)':'rgba(34,65,56,.46)';ctx.lineWidth=pact?1.05:.62;ctx.stroke();
    if(selected?.id===r.id){ctx.beginPath();drawPath(r.feature);ctx.strokeStyle='#fff';ctx.lineWidth=2.15;ctx.stroke();}
   });
   ctx.restore();
   ctx.beginPath();drawPath(mask.feature);ctx.strokeStyle='#d2d7b5';ctx.lineWidth=1.45;ctx.stroke();
  });
  regions.filter(r=>r.kind==='island').forEach(r=>{
   const pact=pactByRegion.get(r.id),colors=landPalette(r),xy=projection(r.centroid)||[SIZE/2,MAP_HEIGHT/2];
   const g=ctx.createLinearGradient(xy[0]-20,xy[1]-18,xy[0]+24,xy[1]+22);
   g.addColorStop(0,colors[0]);g.addColorStop(.55,colors[1]);g.addColorStop(1,colors[2]);
   ctx.beginPath();drawPath(r.feature);ctx.fillStyle=g;ctx.fill();
   if(pact){ctx.fillStyle=pact.color;ctx.globalAlpha=.20;ctx.fill();ctx.globalAlpha=1;}
   ctx.strokeStyle='rgba(224,226,194,.55)';ctx.lineWidth=.7;ctx.stroke();
   if(selected?.id===r.id){ctx.beginPath();drawPath(r.feature);ctx.strokeStyle='#fff';ctx.lineWidth=2.1;ctx.stroke();}
  });
  pacts.forEach(p=>{const region=p.regions[0];if(!region)return;const xy=projection(region.centroid);if(!xy)return;ctx.beginPath();ctx.arc(xy[0],xy[1],5,0,Math.PI*2);ctx.fillStyle=p.color;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.stroke();});
 },[world,projection,regions,pacts,pactByRegion,selected,zoom]);
 const onDown=e=>{if(e.pointerType==='mouse'&&e.button!==0)return;moved.current=false;drag.current={x:e.clientX,y:e.clientY,pan,rect:e.currentTarget.getBoundingClientRect()};e.currentTarget.setPointerCapture?.(e.pointerId)};
 const onMove=e=>{if(!drag.current)return;const dx=e.clientX-drag.current.x,dy=e.clientY-drag.current.y;if(Math.abs(dx)+Math.abs(dy)>3)moved.current=true;const nextX=drag.current.pan[0]+dx*SIZE/drag.current.rect.width,nextY=drag.current.pan[1]+dy*MAP_HEIGHT/drag.current.rect.height;setPan([nextX,nextY]);drag.current={x:e.clientX,y:e.clientY,pan:[nextX,nextY],rect:drag.current.rect};};
 const onUp=()=>{drag.current=null};
 const onCanvasClick=e=>{
  if(moved.current)return;
  const rect=e.currentTarget.getBoundingClientRect(),point=[(e.clientX-rect.left)/rect.width*SIZE,(e.clientY-rect.top)/rect.height*MAP_HEIGHT],ll=projection.invert(point);
  if(!ll)return;
  const inContinent=(world?.masks||[]).some(mask=>pointInRing(ll,mask.feature));
  for(let i=regions.length-1;i>=0;i--){
   const region=regions[i];
   if(region.kind==='land'&&!inContinent)continue;
   if(geoContains(region.feature,ll)){setSelected(region);setActivePact(pactByRegion.get(region.id)||null);break;}
  }
 };
 async function choose(p){setChoosing(true);setSelectionError('');try{await onChoosePact(p.id);setActivePact(p)}catch(e){setSelectionError(e.message||'Unable to save your choice.')}finally{setChoosing(false)}}
 return <div className={'et-map-page et-globe-page '+(selectionMode?'et-pact-onboarding':'')} data-map-engine="simple-flat-voronoi">
  <div className="et-map-heading"><div><div className="section-kicker"><span/> PLANETARY CARTOGRAPHY</div><h1>{selectionMode?'Choose your ':'World '}<em>{selectionMode?'place in history.':'atlas.'}</em></h1><p>{selectionMode?'Explore the flat world map, then select one of five founding pacts.':'Simple flat world map · '+(world?regions.length.toLocaleString():'—')+' territories · five pacts.'}</p></div><div className="et-map-count"><b>{world?regions.length.toLocaleString():'—'}</b><span>TOTAL POLYGONS</span><b>05</b><span>PACTS</span></div></div>
  <div className="et-map-frame et-flatmap-frame">
   <div className="et-map-toolbar"><span>ETERNALTERA · WORLD ATLAS</span><div className="et-map-zoom"><button aria-label="Zoom out" onClick={()=>setZoom(z=>Math.max(.65,z/1.2))}>−</button><strong>{zoom.toFixed(2)}×</strong><button aria-label="Zoom in" onClick={()=>setZoom(z=>Math.min(2.5,z*1.2))}>+</button><button aria-label="Reset map view" onClick={()=>{setPan([0,0]);setZoom(1)}}><RotateCcw size={12}/></button></div></div>
   {loadError?<div className="et-map-hint" role="alert"><Info size={18}/>{loadError}</div>:!world?<div className="et-map-hint"><Info size={18}/> Generating world map…</div>:<div className="et-flatmap-stage"><div className="et-flatmap-viewport" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={onUp} onWheel={e=>{e.preventDefault();setZoom(z=>Math.max(.65,Math.min(2.5,z*Math.exp(-e.deltaY*.001))))}}>
    <canvas ref={viewport} className="et-flatmap-canvas" aria-label="Interactive flat fictional Eternaltera world map" onClick={onCanvasClick}/>
   </div><div className="et-globe-instruction">DRAG TO PAN · SCROLL TO ZOOM · SELECT A TERRITORY</div></div>}
   <div className="et-map-legend et-pact-legend">{pacts.map(p=><span key={p.id}><i style={{background:p.color}}/>{p.name.toUpperCase()}</span>)}<span><i className="et-legend-land"/> UNALIGNED TERRITORY</span></div>
  </div>
  {!selectionMode&&(<div className="et-map-details"><div className="et-pact-list"><div className="et-panel-title">FIVE PACTS <small>12 REGIONS EACH</small></div>{pacts.map(p=><button key={p.id} className={'et-pact-row '+(activePact?.id===p.id?'active':'')} onClick={()=>setActivePact(p)}><span className="et-pact-marker" style={{background:p.color,boxShadow:'0 0 10px '+p.color+'66'}}/><span><b>{p.name}</b><small>{p.capitalName} · Capital</small></span><strong>{p.regions.length}</strong></button>)}</div>
   <div className="et-region-detail"><div className="et-panel-title">TERRITORY INSPECTOR <small>SELECT A REGION</small></div>{selected?<><div className="et-region-name">{selected.name}</div><p>{selected.country} · {activePact?.name||'Unaligned territory'} · {selected.id===activePact?.capitalId?'Pact capital':activePact?'Pact territory':'Unaligned territory'}</p></>:<div className="et-map-hint"><Info size={18}/> Select a territory on the map to inspect it.</div>}{activePact&&<div className="et-capital-info" style={{color:activePact.color}}><Crown size={15}/><span>{activePact.name}<small>CAPITAL: {activePact.capitalName}</small></span></div>}</div>
  </div>)}
  <div className="et-map-source">ETERNALTERA · SIMPLE WORLD ATLAS · 650 TERRITORIES · FIVE PACTS</div>
  {selectionMode&&<div className="et-pact-chooser"><div className="et-chooser-head"><div className="section-kicker">FOUND YOUR PLACE</div><h2>Choose your <em>pact.</em></h2><p>Choose one of five pacts. Each controls twelve assigned territories. Your choice is permanent.</p></div>{selectionError&&<p className="et-chooser-error" role="alert">{selectionError}</p>}<div className="et-chooser-grid">{pacts.map(p=><article key={p.id} className="et-chooser-card" style={{borderTop:'3px solid '+p.color}}><div className="et-chooser-card-top" style={{color:p.color}}><Crown size={18}/><span>12 REGIONS</span></div><h3>{p.name}</h3><p>{p.subtitle}</p><div className="et-chooser-capital"><MapPin size={13}/> CAPITAL <b>{p.capitalName}</b></div><div className="et-chooser-regions">{p.regions.map((r,i)=><span key={r.id}>{String(i+1).padStart(2,'0')} · {r.displayName}</span>)}</div><button disabled={choosing||!world} onClick={()=>choose(p)}>{choosing?'CONFIRMING…':'CHOOSE THIS PACT'}</button></article>)}</div></div>}
 </div>
}