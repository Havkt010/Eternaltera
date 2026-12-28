import React,{useMemo,useRef,useState} from 'react';
import {geoGraticule,geoOrthographic,geoPath} from 'd3-geo';
import earth from './data/earthCountries.json';
import './earth-globe.css';

const features=earth.features;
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
  name:'Global Ocean',
  kind:'One continuous maritime tile',
  description:'All ocean surface is represented as one connected global tile.'
};

export default function EarthGlobe(){
  const [rotation,setRotation]=useState({longitude:0,latitude:0});
  const [zoom,setZoom]=useState(1);
  const [selected,setSelected]=useState(oceanTile);\n  const [search,setSearch]=useState('');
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
    setSelected({...feature.properties,type:'land',description:'Land territory following the mapped political boundary.'});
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
  const selectedArea=landSelected?Number(selected.areaKm2||0):0;\n  const directory=useMemo(()=>features.filter(feature=>feature.properties.name.toLowerCase().includes(search.trim().toLowerCase())).sort((a,b)=>a.properties.name.localeCompare(b.properties.name)),[search]);\n  const countryPolygonCount=features.filter(feature=>feature.properties.isCountry).length;\n  const territoryPolygonCount=features.length-countryPolygonCount;\n  const chooseDirectoryFeature=feature=>setSelected({...feature.properties,type:'land',description:'Mapped country or political territory following its real-world geographic boundary.'});

  return <div className="earth-map-page">
    <div className="page-heading earth-page-heading">
      <div>
        <div className="section-kicker">EARTH · REAL-WORLD CARTOGRAPHY</div>
        <h1>World <em>globe.</em></h1>
        <p>Actual country boundaries and coastlines projected onto a rotatable Earth.</p>
      </div>
      <div className="atlas-count"><b>{features.length}</b><span>COUNTRIES & REGIONS</span></div>
    </div>

    <div className="earth-facts">
      <div><small>COUNTRY POLYGONS</small><b>{countryPolygonCount}</b><span>Including small island states</span></div>
      <div><small>OTHER TERRITORIES</small><b>{territoryPolygonCount}</b><span>Dependencies and special regions</span></div>
      <div><small>GLOBAL OCEAN</small><b>1 TILE</b><span>All connected ocean water</span></div>
    </div>

    <div className="earth-map-layout">
      <section className="earth-map-card">
        <div className="earth-map-card-head">
          <div><small>EARTH / POLITICAL SURFACE</small><b>Orthographic globe projection</b></div>
          <span>NATURAL EARTH · 1:50M GEOGRAPHIC DATA</span>
        </div>
        <div className="earth-stage" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onWheel={zoomWheel}>
          <svg className="earth-globe-svg" viewBox="0 0 880 640" role="img" aria-label="Rotatable globe of Earth with curved political borders and one continuous ocean tile">
            <defs>
              <radialGradient id="earth-ocean-gradient" cx="32%" cy="25%" r="82%">
                <stop offset="0%" stopColor="#397b90"/>
                <stop offset="42%" stopColor="#15516a"/>
                <stop offset="78%" stopColor="#092f48"/>
                <stop offset="100%" stopColor="#061827"/>
              </radialGradient>
              <radialGradient id="earth-atmosphere" cx="50%" cy="50%" r="50%">
                <stop offset="91%" stopColor="#7cc5d8" stopOpacity="0"/>
                <stop offset="97%" stopColor="#7cc5d8" stopOpacity=".08"/>
                <stop offset="100%" stopColor="#9bddec" stopOpacity=".44"/>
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
            <path d={spherePath} className="earth-ocean-sphere" fill="url(#earth-ocean-gradient)" stroke="#6fa8b9" strokeWidth="1.1" onClick={selectOcean}/>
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
            <path d={spherePath} fill="url(#earth-atmosphere)" stroke="#9bd7e5" strokeOpacity=".55" strokeWidth="2.2" pointerEvents="none"/>
            <path d={spherePath} fill="none" stroke="#8ac9d8" strokeOpacity=".25" strokeWidth="5" pointerEvents="none"/>
          </svg>
          <div className="earth-map-controls">
            <button type="button" aria-label="Zoom out" onPointerDown={e=>e.stopPropagation()} onClick={()=>setZoom(value=>Math.max(.78,value-.12))}>−</button>
            <button type="button" aria-label="Zoom in" onPointerDown={e=>e.stopPropagation()} onClick={()=>setZoom(value=>Math.min(1.34,value+.12))}>+</button>
            <button type="button" onPointerDown={e=>e.stopPropagation()} onClick={reset}>RESET GLOBE</button>
          </div>
          <div className="earth-stage-caption"><span>EARTH · POLITICAL BOUNDARIES</span><span>DRAG TO ROTATE · SCROLL TO ZOOM · SELECT A REGION</span></div>
        </div>
        <div className="earth-map-legend">
          <span><i className="earth-legend-land"/>COUNTRY / TERRITORY POLYGONS</span>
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

    <section className="earth-directory">\n      <div className="earth-directory-head">\n        <div><small>WORLD INDEX</small><h3>Countries & territories</h3><p>All mapped countries and political regions are included. Search to select a region directly.</p></div>\n        <label className="earth-directory-search"><span>⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search a country or territory..." aria-label="Search countries and territories"/></label>\n      </div>\n      <div className="earth-directory-results">\n        {directory.slice(0,80).map(feature=><button type="button" key={feature.properties.id} className={landSelected&&selected.id===feature.properties.id?"active":""} onClick={()=>chooseDirectoryFeature(feature)}><span>{feature.properties.name}</span><small>{feature.properties.countryClass}</small></button>)}\n        {directory.length>80&&<div className="earth-directory-more">Showing 80 of {directory.length} matches. Refine your search to narrow the list.</div>}\n        {!directory.length&&<div className="earth-directory-more">No matching country or territory.</div>}\n      </div>\n    </section>\n    <div className="earth-source-note">Geographic geometry: Natural Earth 1:50m Admin-0 country and territory boundaries. All 241 mapped political units are included, including small island countries. Minor offshore fragments are simplified; the entire ocean surface is one selectable maritime tile.</div>
  </div>;
}
