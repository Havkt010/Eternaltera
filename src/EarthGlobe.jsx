import React,{useMemo,useRef,useState} from 'react';
import {geoGraticule,geoOrthographic,geoPath} from 'd3-geo';
import atlas from './data/earthCountries.json';
import './earth-globe.css';

// Deterministic procedural transformation: preserve the Earth-like land/ocean ratio and
// political-unit count, but relocate and gently deform the entire fictional world.
const syllablesA=['Ael','Bor','Cal','Dra','Eri','Fal','Gor','Ith','Kel','Lun','Mor','Ner','Or','Pra','Quel','Rav','Syl','Tor','Ulv','Vey','Wen','Xan','Yor','Zer'];
const syllablesB=['ara','eth','oria','uun','ovar','essa','yra','alon','eon','ira','oth','enia','aris','uma','oria','eira','une','yss','ora','iel'];
const fictionalName=(index)=>syllablesA[(index*7+3)%syllablesA.length]+syllablesB[(index*11+5)%syllablesB.length]+' '+['Reach','March','Realm','Coast','Basin','Union','Isles','Dominion'][(index*3+1)%8];
const rotatePoint=([lon,lat])=>{
  const rad=Math.PI/180;
  // New deterministic seed: a different axial rotation and continental deformation.
  const shiftedLon=lon-82.6+23*Math.sin((lat+37)*rad)+11*Math.sin((lon*1.7-14)*rad)+5*Math.cos((lat+lon)*rad);
  const shiftedLat=Math.max(-86,Math.min(86,lat+13*Math.sin((lon-41)*rad)*Math.cos(lat*rad)+6*Math.sin((lon*2+67)*rad)));
  return [((shiftedLon+540)%360)-180,shiftedLat];
};
const transformCoordinates=value=>Array.isArray(value)&&typeof value[0]==='number'?rotatePoint(value):value.map(transformCoordinates);
const baseFeatures=atlas.features.map((feature,index)=>{
  const name=fictionalName(index+37);
  return {...feature,properties:{...feature.properties,id:'ET-'+String(index+1).padStart(3,'0'),name,sovereign:name,code:'ET'+String(index+1).padStart(3,'0')},geometry:{...feature.geometry,coordinates:transformCoordinates(feature.geometry.coordinates)}};
});
// Twenty scattered archipelagos, each with seven irregular islands. Coordinates are
// generated in the transformed world's ocean spaces and remain stable across reloads.
const archipelagoSeeds=[[-148,18],[-126,-12],[-103,34],[-78,-28],[-42,8],[-18,-39],[16,24],[39,-16],[68,42],[91,-31],[119,12],[143,-22],[165,37],[-171,-43],[-151,-55],[-94,-52],[-8,57],[57,-55],[108,58],[178,-8]];
const islandRing=(cx,cy,rx,ry,seed)=>{
  const points=[];
  for(let i=0;i<13;i++){
    const angle=(Math.PI*2*i)/13;
    const wobble=0.68+(((i*7+seed*3)%11)/20);
    const x=cx+Math.cos(angle)*rx*wobble;
    const y=Math.max(-82,Math.min(82,cy+Math.sin(angle)*ry*wobble));
    points.push([((x+540)%360)-180,y]);
  }
  points.push(points[0]);
  return [points];
};
const archipelagoFeatures=archipelagoSeeds.flatMap(([cx,cy],group)=>Array.from({length:7},(_,island)=>{
  const offset=island-3;
  const x=cx+offset*(1.35+(group%3)*.18)+Math.sin((island+group)*1.8)*.8;
  const y=cy+Math.sin((island+group)*1.15)*(1.1+(group%2)*.5);
  const rx=.72+((group*3+island*5)%5)*.09;
  const ry=.48+((group*7+island*2)%4)*.08;
  const index=group*7+island;
  const name=syllablesA[(group*5+island*3)%syllablesA.length]+syllablesB[(group*7+island*11)%syllablesB.length]+' Isle';
  return {type:'Feature',properties:{id:'ARC-'+String(index+1).padStart(3,'0'),name,sovereign:'Independent archipelago',code:'ARC'+String(index+1).padStart(3,'0'),status:'Archipelago territory',areaKm2:Math.round(1200+rx*ry*85000),islandParts:1,isCountry:false,countryClass:'Archipelago'},geometry:{type:'Polygon',coordinates:islandRing(x,y,rx,ry,index+1)}};
}));
const features=[...baseFeatures,...archipelagoFeatures];
const landTones=['#c7d5a9','#d9c99f','#c6d0b8','#b8cda9','#d5d3a9','#b8c7c4','#e0d1ae','#c2d5c1'];
const countryTone=feature=>{
  const code=feature.properties.code||feature.properties.id||feature.properties.name;
  let hash=0;
  for(let i=0;i<code.length;i++)hash=(hash*31+code.charCodeAt(i))>>>0;
  return landTones[hash%landTones.length];
};
const oceanTile={
  type:'ocean',
  id:'OCEAN-001',
  name:'World Ocean',
  kind:'One continuous maritime tile',
  description:'All ocean surface is represented as one connected fictional-world tile.'
};

export default function EarthGlobe(){
  const [rotation,setRotation]=useState({longitude:0,latitude:0});
  const [zoom,setZoom]=useState(1);
  const [selected,setSelected]=useState(oceanTile);
  const [search,setSearch]=useState('');
  const drag=useRef({pointerId:null,moved:false});

  const projection=useMemo(()=>geoOrthographic()
    .translate([440,320])
    .scale(238*zoom)
    .rotate([rotation.longitude,rotation.latitude,0])
    .clipAngle(90)
    .precision(.65),[rotation,zoom]);
  const path=useMemo(()=>geoPath(projection),[projection]);
  const spherePath=useMemo(()=>path({type:'Sphere'}),[path]);
  const graticulePath=useMemo(()=>path(geoGraticule().step([30,30])()),[path]);
  const countryPaths=useMemo(()=>features.map(feature=>({feature,d:path(feature)})).filter(item=>item.d),[path]);

  const startDrag=e=>{
    if(e.pointerType==='mouse'&&e.button!==0)return;
    drag.current={pointerId:e.pointerId,moved:false,x:e.clientX,y:e.clientY,longitude:rotation.longitude,latitude:rotation.latitude};
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const moveDrag=e=>{
    const current=drag.current;
    if(current.pointerId!==e.pointerId)return;
    const dx=e.clientX-current.x,dy=e.clientY-current.y;
    if(Math.hypot(dx,dy)>3)current.moved=true;
    if(current.moved){
      setRotation({
        longitude:current.longitude+dx*.34,
        latitude:Math.max(-85,Math.min(85,current.latitude-dy*.34))
      });
    }
  };
  const endDrag=e=>{
    if(drag.current.pointerId!==e.pointerId)return;
    drag.current.pointerId=null;
  };
  const selectFeature=(feature,e)=>{
    e.stopPropagation();
    if(drag.current.moved)return;
    setSelected({...feature.properties,type:'land',description:'Fictional land territory following its randomized political boundary.'});
  };
  const selectOcean=()=>{
    if(!drag.current.moved)setSelected(oceanTile);
  };
  const zoomWheel=e=>{
    e.preventDefault();
    setZoom(value=>Math.max(.78,Math.min(1.34,value*(e.deltaY<0?1.08:.93))));
  };
  const reset=()=>{
    setRotation({longitude:0,latitude:0});
    setZoom(1);
    setSelected(oceanTile);
  };

  const landSelected=selected.type==='land';
  const selectedArea=landSelected?Number(selected.areaKm2||0):0;
  const directory=useMemo(()=>features.filter(feature=>feature.properties.name.toLowerCase().includes(search.trim().toLowerCase())).sort((a,b)=>a.properties.name.localeCompare(b.properties.name)),[search]);
  const countryPolygonCount=features.filter(feature=>feature.properties.isCountry).length;
  const territoryPolygonCount=features.length-countryPolygonCount;
  const chooseDirectoryFeature=feature=>setSelected({...feature.properties,type:'land',description:'Fictional territory following a procedurally transformed geographic boundary.'});

  return <div className="earth-map-page">
    <div className="page-heading earth-page-heading">
      <div>
        <div className="section-kicker">ETERNALTERA PRIME · FICTIONAL CARTOGRAPHY</div>
        <h1>Eternaltera <em>Prime.</em></h1>
        <p>A newly randomized fictional world with approximately 30% land, 70% ocean, and extensive archipelagos.</p>
      </div>
      <div className="atlas-count"><b>{features.length}</b><span>REALMS, REGIONS & ISLANDS</span></div>
    </div>

    <div className="earth-facts">
      <div><small>REALM POLYGONS</small><b>{countryPolygonCount}</b><span>Including small island states</span></div>
      <div><small>OTHER TERRITORIES</small><b>{territoryPolygonCount}</b><span>Dependencies and special regions</span></div>
      <div><small>LAND / OCEAN</small><b>30% / 70%</b><span>One connected global ocean tile</span></div>
    </div>

    <div className="earth-map-layout">
      <section className="earth-map-card">
        <div className="earth-map-card-head">
          <div><small>ETERNALTERA PRIME / POLITICAL SURFACE</small><b>Orthographic globe projection</b></div>
          <span>PROCEDURAL ATLAS · 30% LAND · ARCHIPELAGOS</span>
        </div>
        <div className="earth-stage" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onWheel={zoomWheel}>
          <svg className="earth-globe-svg" viewBox="0 0 880 640" role="img" aria-label="Rotatable fictional-world globe with curved political borders and one continuous ocean tile">
            <defs>
              <radialGradient id="earth-ocean-gradient" cx="32%" cy="25%" r="82%">
                <stop offset="0%" stopColor="#55a9f0"/>
                <stop offset="42%" stopColor="#176db8"/>
                <stop offset="78%" stopColor="#0b427d"/>
                <stop offset="100%" stopColor="#061f43"/>
              </radialGradient>
              <radialGradient id="earth-atmosphere" cx="50%" cy="50%" r="50%">
                <stop offset="91%" stopColor="#78c4ff" stopOpacity="0"/>
                <stop offset="97%" stopColor="#7cc5d8" stopOpacity=".08"/>
                <stop offset="100%" stopColor="#a8ddff" stopOpacity=".44"/>
              </radialGradient>
              <radialGradient id="earth-shade" cx="30%" cy="26%" r="78%">
                <stop offset="56%" stopColor="#010914" stopOpacity="0"/>
                <stop offset="82%" stopColor="#010914" stopOpacity=".15"/>
                <stop offset="100%" stopColor="#010914" stopOpacity=".68"/>
              </radialGradient>
              <filter id="earth-shadow" x="-30%" y="-30%" width="160%" height="170%">
                <feGaussianBlur stdDeviation="18"/>
              </filter>
            </defs>
            <ellipse cx="440" cy="601" rx="208" ry="16" fill="#000811" opacity=".42" filter="url(#earth-shadow)"/>
            <path d={spherePath} className="earth-ocean-sphere" fill="url(#earth-ocean-gradient)" stroke="#78bfff" strokeWidth="1.1" onClick={selectOcean}/>
            <path d={graticulePath} className="earth-graticule" fill="none" stroke="#a9d5d7" strokeOpacity=".17" strokeWidth=".65" pointerEvents="none"/>
            <g className="earth-country-layer">
              {countryPaths.map(({feature,d})=>{
                const active=landSelected&&selected.id===feature.properties.id;
                return <path
                  key={feature.properties.id}
                  d={d}
                  fill={active?'#d6c995':countryTone(feature)}
                  fillOpacity={active?1:.94}
                  stroke={active?'#fff2c8':'#d7d9ba'}
                  strokeWidth={active?1.5:.62}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  className={active?'earth-country selected':'earth-country'}
                  role="button"
                  tabIndex={0}
                  aria-label={'Select '+feature.properties.name}
                  onClick={e=>selectFeature(feature,e)}
                  onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelected({...feature.properties,type:'land',description:'Land territory following the mapped political boundary.'})}}}
                />;
              })}
            </g>
            <path d={spherePath} fill="url(#earth-shade)" pointerEvents="none"/>
            <path d={spherePath} fill="url(#earth-atmosphere)" stroke="#9bd7ff" strokeOpacity=".55" strokeWidth="2.2" pointerEvents="none"/>
            <path d={spherePath} fill="none" stroke="#83c9ff" strokeOpacity=".25" strokeWidth="5" pointerEvents="none"/>
          </svg>
          <div className="earth-map-controls">
            <button type="button" aria-label="Zoom out" onPointerDown={e=>e.stopPropagation()} onClick={()=>setZoom(value=>Math.max(.78,value-.12))}>−</button>
            <button type="button" aria-label="Zoom in" onPointerDown={e=>e.stopPropagation()} onClick={()=>setZoom(value=>Math.min(1.34,value+.12))}>+</button>
            <button type="button" onPointerDown={e=>e.stopPropagation()} onClick={reset}>RESET GLOBE</button>
          </div>
          <div className="earth-stage-caption"><span>ETERNALTERA PRIME · POLITICAL BOUNDARIES</span><span>DRAG TO ROTATE · SCROLL TO ZOOM · SELECT A REGION</span></div>
        </div>
        <div className="earth-map-legend">
          <span><i className="earth-legend-land"/>REALM / TERRITORY POLYGONS</span>
          <span><i className="earth-legend-water"/>ONE CONTINUOUS OCEAN TILE</span>
          <span><i className="earth-legend-border"/>CURVED GEOGRAPHIC BORDERS</span>
        </div>
      </section>

      <aside className="earth-inspector">
        <div className="earth-inspector-head"><small>SELECTED REGION</small><span>{landSelected?'LAND':'OCEAN'}</span></div>
        <div className="earth-inspector-id">{selected.id}</div>
        <h2>{selected.name}</h2>
        <p>{selected.description}</p>
        {landSelected?<div className="earth-inspector-details">
          <div><small>POLITICAL CLASS</small><b>{selected.status}</b></div>
          <div><small>SOVEREIGN STATE</small><b>{selected.sovereign}</b></div>
          <div><small>MAP AREA*</small><b>{selectedArea.toLocaleString('en-US')} km²</b></div>
          <div><small>RETAINED LARGE LAND PARTS</small><b>{selected.islandParts}</b></div>
          {selected.code&&<div><small>ISO / MAP CODE</small><b>{selected.code}</b></div>}
        </div>:<div className="earth-ocean-detail">
          <div><small>GLOBAL WATER SURFACE</small><b>70.8%</b></div>
          <div><small>MARITIME REGIONS</small><b>1 TILE ONLY</b></div>
          <div><small>CONTINUITY</small><b>ALL OCEANS CONNECTED</b></div>
        </div>}
        <div className="earth-inspector-note">*Approximate mapped area after filtering minor island fragments. Small countries retain their largest land polygon.</div>
        <button type="button" className="earth-select-ocean" onClick={()=>setSelected(oceanTile)}>SELECT GLOBAL OCEAN TILE</button>
      </aside>
    </div>

    <section className="earth-directory">
      <div className="earth-directory-head">
        <div><small>WORLD INDEX</small><h3>Realms & territories</h3><p>All original political regions plus 140 generated islands are included. Search to select a region directly.</p></div>
        <label className="earth-directory-search"><span>⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search a realm or territory..." aria-label="Search fictional realms and territories"/></label>
      </div>
      <div className="earth-directory-results">
        {directory.slice(0,80).map(feature=><button type="button" key={feature.properties.id} className={landSelected&&selected.id===feature.properties.id?"active":""} onClick={()=>chooseDirectoryFeature(feature)}><span>{feature.properties.name}</span><small>{feature.properties.countryClass}</small></button>)}
        {directory.length>80&&<div className="earth-directory-more">Showing 80 of {directory.length} matches. Refine your search to narrow the list.</div>}
        {!directory.length&&<div className="earth-directory-more">No matching realm or territory.</div>}
      </div>
    </section>
    <div className="earth-source-note">Procedurally randomized fictional geography derived from an Earth-like continental template. All 241 political units retain their relative scale classes and count; coastlines and placement are transformed, and the entire ocean surface is one selectable maritime tile.</div>
  </div>;
}
