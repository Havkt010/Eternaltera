import React,{useMemo,useState,useRef} from 'react';
import {geoGraticule,geoOrthographic,geoPath} from 'd3-geo';
import atlas from './data/earthCountries.json';
import './earth-globe.css';

const syllablesA=['Ael','Bor','Cal','Dra','Eri','Fal','Gor','Ith','Kel','Lun','Mor','Ner','Or','Pra','Quel','Rav','Syl','Tor','Ulv','Vey','Wen','Xan','Yor','Zer'];
const syllablesB=['ara','eth','oria','uun','ovar','essa','yra','alon','eon','ira','oth','enia','aris','uma','oria','eira','une','yss','ora','iel'];
const fictionalName=(index)=>syllablesA[(index*7+3)%syllablesA.length]+syllablesB[(index*11+5)%syllablesB.length]+' '+['Reach','March','Realm','Coast','Basin','Union','Isles','Dominion'][(index*3+1)%8];
const rotatePoint=([lon,lat])=>{
  const rad=Math.PI/180;
  const shiftedLon=lon-82.6+23*Math.sin((lat+37)*rad)+11*Math.sin((lon*1.7-14)*rad)+5*Math.cos((lat+lon)*rad);
  const shiftedLat=Math.max(-86,Math.min(86,lat+13*Math.sin((lon-41)*rad)*Math.cos(lat*rad)+6*Math.sin((lon*2+67)*rad)));
  return [((shiftedLon+540)%360)-180,shiftedLat];
};
const transformCoordinates=value=>Array.isArray(value)&&typeof value[0]==='number'?rotatePoint(value):value.map(transformCoordinates);

// Deterministic midpoint displacement creates a fine, irregular, fractal-like political edge.
// The edge key is direction-independent, so adjacent polygons share the same generated points.
const hashText=text=>{let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const edgeKey=(a,b)=>{const aa=a.map(v=>Number(v).toFixed(5)).join(','),bb=b.map(v=>Number(v).toFixed(5)).join(',');return aa<bb?aa+'|'+bb:bb+'|'+aa};
const displacedMidpoint=(a,b,depth)=>{
  const key=edgeKey(a,b)+'#'+depth;
  const seed=hashText(key);
  const sign=(seed&1)?1:-1;
  const magnitude=(.36/(depth+1))*(.35+((seed>>>1)%1000)/1000*.65);
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy)||1;
  const mid=[(a[0]+b[0])/2+(-dy/length)*magnitude*sign,(a[1]+b[1])/2+(dx/length)*magnitude*sign];
  mid[0]=((mid[0]+540)%360)-180;
  mid[1]=Math.max(-89.5,Math.min(89.5,mid[1]));
  return mid;
};
const fractalSegment=(a,b,depth=2,level=0)=>{
  if(level>=depth)return [a,b];
  const mid=displacedMidpoint(a,b,level);
  const left=fractalSegment(a,mid,depth,level+1);
  const right=fractalSegment(mid,b,depth,level+1);
  return [...left.slice(0,-1),...right];
};
const fractalRing=ring=>{
  if(!ring?.length)return ring;
  const out=[];
  for(let i=0;i<ring.length-1;i++){
    const segment=fractalSegment(ring[i],ring[i+1],2);
    out.push(...segment.slice(0,-1));
  }
  out.push(out[0]);
  return out;
};
const fractalCoordinates=value=>{
  if(!Array.isArray(value))return value;
  if(value.length&&typeof value[0]?.[0]==='number')return fractalRing(value);
  return value.map(fractalCoordinates);
};
const baseFeatures=atlas.features.map((feature,index)=>{
  const name=fictionalName(index+37);
  const coordinates=transformCoordinates(feature.geometry.coordinates);
  return {...feature,properties:{...feature.properties,id:'ET-'+String(index+1).padStart(3,'0'),name,sovereign:name,code:'ET'+String(index+1).padStart(3,'0')},geometry:{...feature.geometry,coordinates:fractalCoordinates(coordinates)}};
});
const archipelagoSeeds=[[-148,18],[-126,-12],[-103,34],[-78,-28],[-42,8],[-18,-39],[16,24],[39,-16],[68,42],[91,-31],[119,12],[143,-22],[165,37],[-171,-43],[-151,-55],[-94,-52],[-8,57],[57,-55],[108,58],[178,-8]];
const islandRing=(cx,cy,rx,ry,seed)=>{
  const points=[];
  for(let i=0;i<13;i++){
    const angle=(Math.PI*2*i)/13,wobble=.68+(((i*7+seed*3)%11)/20);
    points.push([((cx+Math.cos(angle)*rx*wobble+540)%360)-180,Math.max(-82,Math.min(82,cy+Math.sin(angle)*ry*wobble))]);
  }
  points.push(points[0]);
  return fractalRing(points);
};
const archipelagoFeatures=archipelagoSeeds.flatMap(([cx,cy],group)=>Array.from({length:7},(_,island)=>{
  const offset=island-3,x=cx+offset*(1.35+(group%3)*.18)+Math.sin((island+group)*1.8)*.8;
  const y=cy+Math.sin((island+group)*1.15)*(1.1+(group%2)*.5);
  const rx=.72+((group*3+island*5)%5)*.09,ry=.48+((group*7+island*2)%4)*.08,index=group*7+island;
  const name=syllablesA[(group*5+island*3)%syllablesA.length]+syllablesB[(group*7+island*11)%syllablesB.length]+' Isle';
  return {type:'Feature',properties:{id:'ARC-'+String(index+1).padStart(3,'0'),name,sovereign:'Independent archipelago',code:'ARC'+String(index+1).padStart(3,'0'),status:'Archipelago territory',areaKm2:Math.round(1200+rx*ry*85000),islandParts:1,isCountry:false,countryClass:'Archipelago'},geometry:{type:'Polygon',coordinates:[islandRing(x,y,rx,ry,index+1)]}};
}));
const features=[...baseFeatures,...archipelagoFeatures];
const oceanTile={type:'ocean',id:'OCEAN-001',name:'World Ocean',kind:'One continuous maritime tile',description:'All ocean surface is represented as one connected fictional-world tile.'};

export default function EarthGlobe(){
  const [zoom,setZoom]=useState(1);
  const [rotation,setRotation]=useState([0,-8]);
  const [selected,setSelected]=useState(oceanTile);
  const [search,setSearch]=useState('');
  const drag=useRef(null);
  const mapCollection=useMemo(()=>({type:'FeatureCollection',features}),[]);
  const projection=useMemo(()=>{
    const p=geoOrthographic().clipAngle(90).precision(.22).rotate(rotation);
    p.fitExtent([[24,24],[776,776]],{type:'Sphere'});
    p.scale(p.scale()*zoom);
    return p;
  },[rotation,zoom]);
  const path=useMemo(()=>geoPath(projection),[projection]);
  const spherePath=useMemo(()=>path({type:'Sphere'}),[path]);
  const graticulePath=useMemo(()=>path(geoGraticule().step([15,15])()),[path]);
  const countryPaths=useMemo(()=>features.map(feature=>({feature,d:path(feature)})).filter(item=>item.d),[path]);
  const landSelected=selected.type==='land';
  const selectFeature=(feature,e)=>{e.stopPropagation();setSelected({...feature.properties,type:'land',description:'Fractalized fictional land territory following its mapped political boundary.'})};
  const zoomWheel=e=>{e.preventDefault();setZoom(v=>Math.max(.78,Math.min(2.1,v*(e.deltaY<0?1.08:.93))))};
  const beginDrag=e=>{drag.current={x:e.clientX,y:e.clientY,rotation:[...rotation]};e.currentTarget.setPointerCapture?.(e.pointerId)};
  const moveDrag=e=>{if(!drag.current)return;const dx=e.clientX-drag.current.x,dy=e.clientY-drag.current.y;setRotation([drag.current.rotation[0]+dx*.35,Math.max(-85,Math.min(85,drag.current.rotation[1]-dy*.35))])};
  const endDrag=()=>{drag.current=null};
  const reset=()=>{setZoom(1);setRotation([0,-8]);setSelected(oceanTile)};
  const directory=useMemo(()=>features.filter(f=>f.properties.name.toLowerCase().includes(search.trim().toLowerCase())).sort((a,b)=>a.properties.name.localeCompare(b.properties.name)),[search]);
  const countryPolygonCount=features.filter(f=>f.properties.isCountry).length;
  const territoryPolygonCount=features.length-countryPolygonCount;
  const chooseDirectoryFeature=feature=>setSelected({...feature.properties,type:'land',description:'Fractalized fictional territory following a procedurally generated geographic boundary.'});
  return <div className="earth-map-page">
    <div className="page-heading earth-page-heading"><div><div className="section-kicker">ETERNALTERA PRIME · FRACTAL CARTOGRAPHY</div><h1>Eternaltera <em>Prime.</em></h1><p>A rotatable orthographic globe with irregular fractal political borders, intricate land polygons, and a continuous global ocean.</p></div><div className="atlas-count"><b>{features.length}</b><span>REALMS, REGIONS & ISLANDS</span></div></div>
    <div className="earth-facts"><div><small>REALM POLYGONS</small><b>{countryPolygonCount}</b><span>Earth-derived political units</span></div><div><small>OTHER TERRITORIES</small><b>{territoryPolygonCount}</b><span>Islands and special regions</span></div><div><small>GEOGRAPHY</small><b>FRACTAL EDGES</b><span>Recursive irregular boundary detail</span></div></div>
    <div className="earth-map-layout">
      <section className="earth-map-card">
        <div className="earth-map-card-head"><div><small>ETERNALTERA PRIME / POLITICAL SURFACE</small><b>Orthographic fractal globe</b></div><span>ROTATABLE · ZOOMABLE · SELECTABLE POLYGONS</span></div>
        <div className="earth-stage earth-fractal-stage" onWheel={zoomWheel} onPointerDown={beginDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
          <svg className="earth-globe-svg earth-fractal-svg" viewBox="0 0 800 800" role="img" aria-label="Rotatable globe with intricate fractal land boundaries and black ocean">
            <defs><clipPath id="fractal-globe-clip"><path d={spherePath}/></clipPath><radialGradient id="fractal-ocean" cx="34%" cy="28%" r="76%"><stop offset="0%" stopColor="#171717"/><stop offset="100%" stopColor="#000000"/></radialGradient></defs>
            <path d={spherePath} fill="url(#fractal-ocean)" stroke="#555" strokeWidth="1.2" onClick={()=>setSelected(oceanTile)}/>
            <g clipPath="url(#fractal-globe-clip)">
              <path d={graticulePath} fill="none" stroke="#444" strokeWidth=".55" opacity=".22" pointerEvents="none"/>
              <g className="earth-country-layer">{countryPaths.map(({feature,d})=><path key={feature.properties.id} d={d} fill={landSelected&&selected.id===feature.properties.id?'#e6e6e6':'#fafafa'} stroke={landSelected&&selected.id===feature.properties.id?'#000':'#777'} strokeWidth={landSelected&&selected.id===feature.properties.id?1.35:.68} strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="earth-country" role="button" tabIndex={0} aria-label={'Select '+feature.properties.name} onClick={e=>selectFeature(feature,e)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelected({...feature.properties,type:'land',description:'Fractalized land territory following its mapped political boundary.'})}}}/>)}</g>
            </g>
          </svg>
          <div className="earth-map-controls"><button type="button" aria-label="Zoom out" onPointerDown={e=>e.stopPropagation()} onClick={()=>setZoom(v=>Math.max(.78,v-.12))}>−</button><button type="button" aria-label="Zoom in" onPointerDown={e=>e.stopPropagation()} onClick={()=>setZoom(v=>Math.min(2.1,v+.12))}>+</button><button type="button" onPointerDown={e=>e.stopPropagation()} onClick={reset}>RESET GLOBE</button></div>
          <div className="earth-stage-caption"><span>FRACTAL POLITICAL BOUNDARIES</span><span>DRAG TO ROTATE · SCROLL TO ZOOM</span></div>
        </div>
        <div className="earth-map-legend"><span><i className="earth-legend-land"/>LAND POLYGONS</span><span><i className="earth-legend-water"/>CONTINUOUS OCEAN</span><span><i className="earth-legend-border"/>FRACTAL BORDERS</span></div>
      </section>
      <aside className="earth-inspector"><div className="earth-inspector-head"><small>SELECTED REGION</small><span>{landSelected?'LAND':'OCEAN'}</span></div><div className="earth-inspector-id">{selected.id}</div><h2>{selected.name}</h2><p>{selected.description}</p>
        {landSelected?<div className="earth-inspector-details"><div><small>POLITICAL CLASS</small><b>{selected.status||selected.countryClass||'Realm'}</b></div><div><small>SOVEREIGN STATE</small><b>{selected.sovereign}</b></div><div><small>MAP AREA*</small><b>{Number(selected.areaKm2||0).toLocaleString('en-US')} km²</b></div><div><small>LAND PARTS</small><b>{selected.islandParts||1}</b></div><div><small>MAP CODE</small><b>{selected.code}</b></div></div>:<div className="earth-ocean-detail"><div><small>GLOBAL WATER SURFACE</small><b>ONE CONTINUOUS TILE</b></div><div><small>CONTINUITY</small><b>ALL OCEANS CONNECTED</b></div></div>}
        <div className="earth-inspector-note">Fractal detail is generated deterministically along polygon edges. Shared boundaries use matching subdivision points wherever source segments coincide.</div><button type="button" className="earth-select-ocean" onClick={()=>setSelected(oceanTile)}>SELECT GLOBAL OCEAN TILE</button>
      </aside>
    </div>
    <section className="earth-directory"><div className="earth-directory-head"><div><small>WORLD INDEX</small><h3>Realms & territories</h3><p>Select a realm from the index or directly from the globe.</p></div><label className="earth-directory-search"><span>⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search a realm or territory..." aria-label="Search fictional realms and territories"/></label></div><div className="earth-directory-results">{directory.slice(0,80).map(feature=><button type="button" key={feature.properties.id} className={landSelected&&selected.id===feature.properties.id?'active':''} onClick={()=>chooseDirectoryFeature(feature)}><span>{feature.properties.name}</span><small>{feature.properties.countryClass||'Realm'}</small></button>)}{directory.length>80&&<div className="earth-directory-more">Showing 80 of {directory.length} matches.</div>}{!directory.length&&<div className="earth-directory-more">No matching realm or territory.</div>}</div></section>
    <div className="earth-source-note">Fictional geography based on transformed Earth political units. Polygon edges are recursively subdivided with deterministic midpoint displacement to create the irregular, fine-grained cartographic appearance shown in the reference image.</div>
  </div>;
}
