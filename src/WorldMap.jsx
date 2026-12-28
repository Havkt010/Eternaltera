import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Crown,MapPin,ChevronLeft,ChevronRight,Info} from 'lucide-react';

const pactSeeds=[
 {id:'pact-aurora',name:'Aurora Pact',subtitle:'Northern continental alliance',x:70,y:90},
 {id:'pact-verdant',name:'Verdant Pact',subtitle:'Western equatorial alliance',x:380,y:220},
 {id:'pact-solstice',name:'Solstice Pact',subtitle:'Central highland alliance',x:690,y:75},
 {id:'pact-tide',name:'Tide Pact',subtitle:'Eastern maritime alliance',x:1000,y:245},
 {id:'pact-ember',name:'Ember Pact',subtitle:'Southern continental alliance',x:1320,y:105},
];
const first=['Aver','Bel','Cael','Dara','Eld','Fara','Galen','Hara','Iver','Jora','Kelan','Luma','Maren','Nera','Orin','Pela','Quen','Rava','Soren','Tala','Uven','Vara','Wren','Xara','Yven','Zora'];
const second=['dell','mere','vane','ford','hold','reach','haven','crest','fall','wyn','gard','moor','stead','watch','march','vale','shore','field','mont','port','spire','wood','cliff','cross','run','wick'];
const seeded=(n)=>{let x=n>>>0;return()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296}};
const randomName=(r,i)=>{const a=first[Math.floor(r()*first.length)],b=second[Math.floor(r()*second.length)];return a+b[0].toUpperCase()+b.slice(1)+' '+String(i+1).padStart(2,'0')};
const makePacts=()=>{
 const used=new Set();return pactSeeds.map((p,pi)=>{
  const r=seeded(91827+pi*997);const regions=Array.from({length:12},(_,i)=>{let name=randomName(r,i+pi*12);while(used.has(name))name=randomName(r,i+pi*12)+String(i+1);used.add(name);return{id:p.id+'-r'+String(i+1).padStart(2,'0'),name,x:i%4,y:Math.floor(i/4),pactId:p.id,index:i}});
  const capitalIndex=Math.floor(r()*12);return{...p,regions,capitalId:regions[capitalIndex].id,capitalName:regions[capitalIndex].name};
 });
};
export const PACTS=makePacts();
const W=1600,H=620,CELL_W=49,CELL_H=47;
const landPath=(x,y,seed)=>{
 const r=seeded(seed);const pts=Array.from({length:44},(_,i)=>{const a=i*Math.PI*2/44,noise=.83+r()*.32;return[x+Math.cos(a)*126*noise,y+Math.sin(a)*104*noise]});
 return 'M '+pts.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' L ')+' Z';
};
const edgePoints=(a,b)=>{
 const forward=a.x<b.x||(a.x===b.x&&a.y<=b.y),u=forward?a:b,v=forward?b:a;
 const dx=v.x-u.x,dy=v.y-u.y,len=Math.hypot(dx,dy)||1;
 const hash=Math.sin((u.x+v.x)*12.9898+(u.y+v.y)*78.233)*43758.5453;
 const bend=(hash-Math.floor(hash)-.5)*7;
 const pts=[.33,.66].map(t=>({x:u.x+dx*t-(dy/len)*bend,y:u.y+dy*t+(dx/len)*bend}));
 return forward?pts:pts.reverse();
};
const buildCells=(p,pi)=>{
 const r=seeded(3321+pi*421);const ox=p.x,oy=p.y;
 const nodes=Array.from({length:4},(_,row)=>Array.from({length:5},(_,col)=>({x:ox+col*CELL_W+(col===0?0:(r()-.5)*10),y:oy+row*CELL_H+(row===0?0:(r()-.5)*9)})));
 return p.regions.map((region,i)=>{
  const col=i%4,row=Math.floor(i/4);
  const corners=[nodes[row][col],nodes[row][col+1],nodes[row+1][col+1],nodes[row+1][col]];
  const points=[];
  corners.forEach((a,j)=>{const b=corners[(j+1)%4];points.push(a,...edgePoints(a,b));});
  return{...region,path:'M '+points.map(v=>v.x.toFixed(1)+','+v.y.toFixed(1)).join(' L ')+' Z'};
 });
};
const pactCells=PACTS.map((p,i)=>({p,cells:buildCells(p,i),coast:landPath(p.x+CELL_W*2,p.y+CELL_H*1.5,100+i*31)}));
function MapCopy({onSelect,selectedId,copyId,zoom=1}){return <svg className="et-world-svg" style={{width:W*zoom,height:H*zoom,minWidth:W*zoom,minHeight:H*zoom}} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Continuous world map with five pacts and sixty named territories">
 <rect width={W} height={H} fill="#030405"/>
 {pactCells.map(({p,cells,coast})=>{const clipId=copyId+'-'+p.id+'-coast';return <g key={p.id}>
  <defs><clipPath id={clipId}><path d={coast}/></clipPath></defs>
  <path d={coast} fill="#fff"/>
  <g clipPath={`url(#${clipId})`}>{cells.map(c=><path key={c.id} d={c.path} fill="#fff" stroke="#c94e60" strokeWidth="1.45" strokeLinejoin="round" className={selectedId===c.id?'et-region selected':'et-region'} onClick={()=>onSelect(c,p)}><title>{c.name} · {p.name}</title></path>)}<g className="et-region-labels" pointerEvents="none">{cells.map(c=><text key={'label-'+c.id} x={p.x+(c.x+.5)*CELL_W} y={p.y+(c.y+.5)*CELL_H+2} textAnchor="middle">{c.name}</text>)}</g></g>
  {cells.filter(c=>c.id===p.capitalId).map(c=><g key={'cap-'+c.id} className="et-capital" transform={`translate(${p.x+(c.x+0.5)*CELL_W},${p.y+(c.y+0.5)*CELL_H})`}><circle r="10"/><path d="M-5 3V-3L0-7L5-3V3Z"/></g>)}
  <text x={p.x+CELL_W*2} y={p.y-16} className="et-pact-label">{p.name.toUpperCase()}</text>
 </g>})}
 </svg>}
export default function WorldMap({userPactId,onChoosePact,selectionMode=false}){
 const viewport=useRef(null),[selected,setSelected]=useState(null),[activePact,setActivePact]=useState(null),[choosing,setChoosing]=useState(false);
 const [selectionError,setSelectionError]=useState('');
 const [zoom,setZoom]=useState(1);
 const previousZoom=useRef(1);
 useEffect(()=>{const el=viewport.current;if(!el){previousZoom.current=zoom;return;}const center=el.clientWidth/2;const ratio=zoom/previousZoom.current;el.scrollLeft=(el.scrollLeft+center)*ratio-center;previousZoom.current=zoom;},[zoom]);
 useEffect(()=>{const el=viewport.current;if(!el)return;el.scrollLeft=W;},[]);
 const worldWidth=W*zoom;
 const onScroll=()=>{const el=viewport.current;if(!el)return;if(el.scrollLeft<worldWidth*.45)el.scrollLeft+=worldWidth;if(el.scrollLeft>worldWidth*1.55)el.scrollLeft-=worldWidth;};
 const onWheel=e=>{if(e.ctrlKey||e.metaKey){e.preventDefault();setZoom(z=>Math.max(1,Math.min(1000,z*Math.exp(-e.deltaY*.003))));return;}if(Math.abs(e.deltaX)<Math.abs(e.deltaY)&&e.shiftKey){e.currentTarget.scrollLeft+=e.deltaY;e.preventDefault()}};
 const zoomBy=factor=>setZoom(z=>Math.max(1,Math.min(1000,z*factor)));
 const resetZoom=()=>setZoom(1);
 const start=useRef(null);
 const pointerDown=e=>{if(e.pointerType==='mouse'&&e.button!==0)return;start.current={x:e.clientX,left:viewport.current.scrollLeft,id:e.pointerId};};
 const pointerMove=e=>{if(!start.current)return;const dx=e.clientX-start.current.x;viewport.current.scrollLeft=start.current.left-dx;};
 const pointerUp=()=>{start.current=null};
 function selectRegion(region,pact){setSelected(region);setActivePact(pact)}
 async function choose(p){setChoosing(true);setSelectionError('');try{await onChoosePact(p.id);setActivePact(p);}catch(err){setSelectionError(err.message||'Unable to save your choice.');}finally{setChoosing(false)}}
 return <div className="et-map-page">
  <div className="et-map-heading"><div><div className="section-kicker"><span/> WORLD CARTOGRAPHY</div><h1>World <em>maps.</em></h1><p>Sixty named territories · five geopolitical pacts · one continuous world.</p></div><div className="et-map-count"><b>60</b><span>TERRITORIES</span><b>05</b><span>PACTS</span></div></div>
  <div className="et-map-frame">
   <div className="et-map-toolbar"><span>PLANETARY ATLAS / CONTINUOUS WORLD MAP</span><div className="et-map-zoom"><button type="button" onClick={()=>zoomBy(1/2)} disabled={zoom<=1} aria-label="Zoom out">−</button><strong>{zoom>=100?zoom.toFixed(0):zoom>=10?zoom.toFixed(1):zoom.toFixed(2)}×</strong><button type="button" onClick={()=>zoomBy(2)} disabled={zoom>=1000} aria-label="Zoom in">+</button><button type="button" onClick={resetZoom}>RESET</button><span>MAX 1000×</span></div></div>
   <div className="et-map-viewport" ref={viewport} onScroll={onScroll} onWheel={onWheel} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onPointerLeave={pointerUp}>
    <div className="et-map-track" style={{width:W*3*zoom,height:H*zoom}}><div className="et-map-zoom-copy" style={{width:W*zoom,height:H*zoom}}><MapCopy copyId="copy-a" onSelect={selectRegion} selectedId={selected?.id} zoom={zoom}/></div><div className="et-map-zoom-copy" style={{width:W*zoom,height:H*zoom}}><MapCopy copyId="copy-b" onSelect={selectRegion} selectedId={selected?.id} zoom={zoom}/></div><div className="et-map-zoom-copy" style={{width:W*zoom,height:H*zoom}}><MapCopy copyId="copy-c" onSelect={selectRegion} selectedId={selected?.id} zoom={zoom}/></div></div>
   </div>
   <div className="et-map-legend"><span><i className="et-legend-land"/> LAND / TERRITORY</span><span><i className="et-legend-border"/> TERRITORIAL BORDER</span><span><i className="et-legend-sea"/> OPEN OCEAN</span><span><i className="et-legend-capital"/> PACT CAPITAL</span></div>
  </div>
  <div className="et-map-details">
   <div className="et-pact-list"><div className="et-panel-title">FIVE PACTS <small>12 TERRITORIES EACH</small></div>{PACTsSafe().map(p=><button key={p.id} className={'et-pact-row '+(activePact?.id===p.id?'active':'')} onClick={()=>setActivePact(p)}><span className="et-pact-marker"/><span><b>{p.name}</b><small>{p.capitalName} · Capital</small></span><strong>12</strong></button>)}</div>
   <div className="et-region-detail"><div className="et-panel-title">TERRITORY INSPECTOR <small>SELECT A REGION</small></div>{selected?<><div className="et-region-name">{selected.name}</div><p>{activePact?.name||'Independent territory'} · {selected.id===activePact?.capitalId?'Pact capital':'Member territory'}</p></>:<div className="et-map-hint"><Info size={18}/> Select a territory on the map to inspect its name and pact.</div>}{activePact&&<div className="et-capital-info"><Crown size={15}/><span>{activePact.name}<small>CAPITAL: {activePact.capitalName}</small></span></div>}</div>
  </div>
  {selectionMode&&<div className="et-pact-chooser"><div className="et-chooser-head"><div className="section-kicker">FOUND YOUR PLACE</div><h2>Choose your <em>pact.</em></h2><p>Choose one of five pacts. Each controls twelve neighboring territories. Your choice is permanent.</p></div>{selectionError&&<p className="et-chooser-error" role="alert">{selectionError}</p>}<div className="et-chooser-grid">{PACTsSafe().map(p=><article key={p.id} className="et-chooser-card"><div className="et-chooser-card-top"><Crown size={18}/><span>12 TERRITORIES</span></div><h3>{p.name}</h3><p>{p.subtitle}</p><div className="et-chooser-capital"><MapPin size={13}/> CAPITAL <b>{p.capitalName}</b></div><div className="et-chooser-regions">{p.regions.map((r,i)=><span key={r.id}>{String(i+1).padStart(2,'0')} · {r.name}</span>)}</div><button disabled={choosing} onClick={()=>choose(p)}>{choosing?'CONFIRMING…':'CHOOSE THIS PACT'} <ChevronRight size={14}/></button></article>)}</div></div>}
 </div>
}
function PACTsSafe(){return PACTS;}
