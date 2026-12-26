import React,{useEffect,useMemo,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {Globe2,Search,UserRound,Compass,RotateCcw,MapPin,Mountain,Anchor,Edit3} from 'lucide-react';
const CONTINENTS=[['Aurelia',28,-105],['Veyra',12,-15],['Caldris',48,65],['Nymora',-24,125],['Ossara',-35,-55]];
function random(seed){let x=seed;return()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296}}
const rand=random(241019);
function landShape(lat,lon,c){const dy=(lat-c[1])/24,dx=(((lon-c[2]+540)%360)-180)/34;return dx*dx+dy*dy<1+0.12*Math.sin(lon*.19+lat*.11)+0.08*Math.cos(lon*.31)}
const RING_ARC=[[-58,-72],[-42,-78],[-20,-78],[2,-82],[22,-90],[42,-128],[55,-158],[48,178],[35,150],[18,132],[2,120],[-18,112],[-38,145],[-52,170]];
const ARCHIPELAGO_ISLANDS=[];
const REMOTE_ISLANDS=[];
{
 const rr=random(870231);
 const centers=[[-5,-92,28,40],[30,-145,22,29],[8,30,25,35],[-32,105,24,36],[-48,-18,19,29]];
 centers.forEach(([cl,co,sy,sx],ci)=>{
  // Three distinct, gently curving island chains per continent; seeded offsets keep the world reproducible.
  for(let chain=0;chain<3;chain++){
   const bearing=rr()*Math.PI*2,span=.48+rr()*.42,steps=5+Math.floor(rr()*4),phase=rr()*Math.PI*2;
   for(let j=0;j<steps;j++){
    const t=j/(steps-1),angle=bearing+(t-.5)*span+Math.sin(t*Math.PI*2+phase)*.12;
    const radius=1.02+rr()*.36;
    const lat=cl+Math.sin(angle)*sy*radius+(rr()-.5)*2.2;
    const lon=wrapLon(co+Math.cos(angle)*sx*radius+(rr()-.5)*3.2);
    ARCHIPELAGO_ISLANDS.push({lat,lon,peak:5.8+rr()*3.4,slope:2.5+rr()*1.1});
   }
  }
  // Random satellite islands and mini-clusters, separated by channels.
  for(let k=0;k<15;k++){
   const angle=rr()*Math.PI*2,radius=1.0+rr()*.75;
   ARCHIPELAGO_ISLANDS.push({
    lat:cl+Math.sin(angle)*sy*radius+(rr()-.5)*3.5,
    lon:wrapLon(co+Math.cos(angle)*sx*radius+(rr()-.5)*4.5),
    peak:4.8+rr()*4.2,slope:2.8+rr()*1.25
   });
  }
 });
 for(let i=0;i<42;i++){
  REMOTE_ISLANDS.push({lat:(rr()-.5)*145,lon:(rr()-.5)*360,peak:4.5+rr()*3.5,slope:2.6+rr()*1.1});
 }
}
function ringPoint(r){const seg=Math.floor(r()*RING_ARC.length),a=RING_ARC[seg],b=RING_ARC[(seg+1)%RING_ARC.length],t=r(),wrap=((b[1]-a[1]+540)%360)-180;return [a[0]+(b[0]-a[0])*t+(r()-.5)*5,((a[1]+wrap*t+(r()-.5)*6+540)%360)-180]}
function wrapLon(lon){return ((lon+540)%360)-180}
function terrainAt(lat,lon){
 let nearest=999,segment=0;
 for(let i=0;i<RING_ARC.length-1;i++){
  const a=RING_ARC[i],b=RING_ARC[i+1],cosLat=THREE_UNUSED(lat),dx=wrapLon(b[1]-a[1])*cosLat,dy=b[0]-a[0];
  const px=wrapLon(lon-a[1])*cosLat,py=lat-a[0],t=Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy||1)));
  const d=Math.hypot(px-t*dx,py-t*dy);if(d<nearest){nearest=d;segment=i}
 }
 const n=2.1*Math.sin(lat*.31+lon*.17)+1.5*Math.cos(lon*.27-lat*.19)+.8*Math.sin((lat+lon)*.73);
 // Five separated continental cores. The ocean floor remains below sea level between them.
 let h=-22+n*.32;
 const continentalCenters=[[-5,-92,28,40],[30,-145,22,29],[8,30,25,35],[-32,105,24,36],[-48,-18,19,29]];
 for(const [cl,co,sy,sx] of continentalCenters){
  const dy=(lat-cl)/sy,dx=wrapLon(lon-co)*Math.cos(lat*Math.PI/180)/sx;
  const angle=Math.atan2(dy,dx);
  const tipRadius=1+.27*Math.cos(3*angle+.35)+.15*Math.cos(5*angle-.6)+.09*Math.sin(2*angle);
  const d=Math.sqrt(dx*dx+dy*dy)/tipRadius;
  h=Math.max(h,22-d*30+n*.28);
 }
 // Narrow sea channels deepen the gaps between neighboring landmasses.
 const straits=[[-8,-80],[8,126],[35,148],[-35,150],[-48,-75],[12,-132],[-22,38],[48,25]];
 for(const [sl,so] of straits){const d=Math.hypot(lat-sl,wrapLon(lon-so)*Math.cos(lat*Math.PI/180));h-=Math.max(0,1-d/4.2)*17}
 // Randomized island groups: curved, broken chains and scattered clusters around each continent.
 for(const island of ARCHIPELAGO_ISLANDS){
  const dy=lat-island.lat,dx=wrapLon(lon-island.lon)*Math.cos(lat*Math.PI/180);
  const d=Math.hypot(dx,dy);
  h=Math.max(h,island.peak-d*island.slope);
 }
 // Small isolated seamounts add extra remote islets without joining the continents.
 for(const island of REMOTE_ISLANDS){
  const d=Math.hypot(lat-island.lat,wrapLon(lon-island.lon)*Math.cos(lat*Math.PI/180));
  h=Math.max(h,island.peak-d*island.slope);
 }
 // Raised coastal spurs create pointed capes and narrow peninsulas.
 const capes=[[-32,-76],[18,-104],[42,150],[-12,138],[5,-12]];
 for(const [cl,co] of capes){const d=Math.hypot(lat-cl,wrapLon(lon-co)*Math.cos(lat*Math.PI/180));h+=Math.max(0,1-d/5)*7}
 return {height:h,segment};
}
function THREE_UNUSED(lat){return Math.cos(lat*Math.PI/180)}
function randomTerrainPoint(r,wantLand){
 for(let k=0;k<3000;k++){
  const lat=Math.asin((r()*2)-1)*180/Math.PI,lon=(r()-.5)*360,e=terrainAt(lat,lon);
  if((e.height>0)===wantLand)return {lat,lon,...e};
 }
 // deterministic fallback in the Ring of Fire corridor or far ocean
 const [lat,lon]=wantLand?ringPoint(r):[Math.asin((r()*2)-1)*180/Math.PI,(r()-.5)*360];
 const e=terrainAt(lat,lon);return {lat,lon,...e};
}
const CAPITALS=[
 {name:'Aurelia Prime',continent:'Aurelia',lat:-5,lon:-92},
 {name:'Veyra Crown',continent:'Veyra',lat:30,lon:-145},
 {name:'Caldris Central',continent:'Caldris',lat:8,lon:30},
 {name:'Nymora Haven',continent:'Nymora',lat:-32,lon:105},
 {name:'Ossara Gate',continent:'Ossara',lat:-48,lon:-18}
];
const TERRITORIES=Array.from({length:10000},(_,i)=>{
 const r=random(241019+i*17),isLand=i<4000,p=randomTerrainPoint(r,isLand);
 const group=Math.min(4,Math.floor(p.segment/Math.max(1,(RING_ARC.length-1)/5)));
 const continent=isLand?CONTINENTS[group][0]:'Open Ocean';
 const archipelago=isLand&&p.height<5;
 return {id:'ET-'+String(i+1).padStart(5,'0'),name:(archipelago?'Ring Isle ':isLand?continent+' Territory ':'Ocean Sector ')+String(i+1).padStart(4,'0'),type:isLand?'Land':'Ocean',continent,lat:+p.lat.toFixed(2),lon:+p.lon.toFixed(2),elevation:+p.height.toFixed(1)};
});
function vector(lat,lon){
 const b=THREE.MathUtils.degToRad(lon+180),absLat=Math.abs(lat),sign=lat>=0?1:-1;
 // Polar stereographic cap: the final 12 degrees spread across a flat disk.
 const radial=absLat>78?((90-absLat)/12)*Math.cos(THREE.MathUtils.degToRad(78)):Math.cos(THREE.MathUtils.degToRad(absLat));
 const y=absLat>78?Math.sin(THREE.MathUtils.degToRad(78))*sign:Math.sin(THREE.MathUtils.degToRad(lat));
 return new THREE.Vector3(-radial*Math.cos(b),y,radial*Math.sin(b));
}
function flattenPolarGeometry(geometry){
 const p=geometry.attributes.position,edge=Math.cos(THREE.MathUtils.degToRad(78)),capY=Math.sin(THREE.MathUtils.degToRad(78));
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),lat=Math.asin(THREE.MathUtils.clamp(y,-1,1))*180/Math.PI,absLat=Math.abs(lat);
  if(absLat>78){
   const radial=((90-absLat)/12)*edge,angle=Math.atan2(z,x),sign=lat>=0?1:-1;
   p.setXYZ(i,radial*Math.cos(angle),sign*capY,radial*Math.sin(angle));
  }
 }
 p.needsUpdate=true;geometry.computeVertexNormals();return geometry;
}
function Globe({select,reset}){const ref=useRef(null),controlsRef=useRef(null);useEffect(()=>{const el=ref.current,scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,el.clientWidth/el.clientHeight,.1,100);camera.position.z=3.2;const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(el.clientWidth,el.clientHeight);el.appendChild(renderer.domElement);const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.autoRotate=true;controls.autoRotateSpeed=.3;controls.minDistance=1.7;controls.maxDistance=5;controlsRef.current={camera,controls};scene.add(new THREE.AmbientLight(0xffffff,1.05));const light=new THREE.DirectionalLight(0xffe2bd,2.35);light.position.set(-3,2,4);scene.add(light);
// Procedural planetary surface texture: bathymetry, arid deserts, rocky uplands and pale coastlines.
const mapCanvas=document.createElement('canvas');mapCanvas.width=1024;mapCanvas.height=512;const mapCtx=mapCanvas.getContext('2d'),pixels=mapCtx.createImageData(1024,512);
for(let y=0;y<512;y++)for(let x=0;x<1024;x++){
 const lat=90-y/511*180,lon=x/1023*360-180,e=terrainAt(lat,lon),n=Math.sin(lat*1.7+lon*2.1)*.5+Math.cos(lon*3.4-lat*1.3)*.25+Math.sin((lat-lon)*5.2)*.12;
 let col;
 if(e.height>0){const h=e.height+n*2.5;col=h<3?[174,157,119]:h<9?[157,135,94]:h<17?[132,113,82]:h<25?[112,101,83]:[139,132,119];if(Math.abs(h)<2.5)col=[190,177,143];}
 else{const depth=-e.height;col=depth<4?[55,111,126]:depth<12?[25,76,101]:[8,35,59];}
 const k=(y*1024+x)*4;pixels.data[k]=col[0]+n*5;pixels.data[k+1]=col[1]+n*5;pixels.data[k+2]=col[2]+n*5;pixels.data[k+3]=255;
}
mapCtx.putImageData(pixels,0,0);const surfaceTexture=new THREE.CanvasTexture(mapCanvas);surfaceTexture.colorSpace=THREE.SRGBColorSpace;surfaceTexture.anisotropy=renderer.capabilities.getMaxAnisotropy();
const planetGeometry=flattenPolarGeometry(new THREE.SphereGeometry(1,256,192));
const planet=new THREE.Mesh(planetGeometry,new THREE.MeshStandardMaterial({map:surfaceTexture,bumpMap:surfaceTexture,bumpScale:.025,roughness:.96,metalness:0}));scene.add(planet);
// Thin atmospheric limb and a subtle high-cloud veil.
scene.add(new THREE.Mesh(flattenPolarGeometry(new THREE.SphereGeometry(1.035,256,192)),new THREE.MeshBasicMaterial({color:0x5c9fcb,side:THREE.BackSide,transparent:true,opacity:.19})));
const cloudCanvas=document.createElement('canvas');cloudCanvas.width=512;cloudCanvas.height=256;const cc=cloudCanvas.getContext('2d');cc.clearRect(0,0,512,256);const cr=random(99271);
for(let i=0;i<380;i++){const x=cr()*512,y=cr()*256,rx=3+cr()*15,ry=1+cr()*5,g=cc.createRadialGradient(x,y,0,x,y,rx);g.addColorStop(0,'rgba(235,239,232,.22)');g.addColorStop(1,'rgba(235,239,232,0)');cc.fillStyle=g;cc.beginPath();cc.ellipse(x,y,rx,ry,cr()*.3,0,Math.PI*2);cc.fill()}
const cloudTexture=new THREE.CanvasTexture(cloudCanvas);const clouds=new THREE.Mesh(flattenPolarGeometry(new THREE.SphereGeometry(1.012,256,192)),new THREE.MeshBasicMaterial({map:cloudTexture,transparent:true,opacity:.38,depthWrite:false}));scene.add(clouds);const positions=[],colors=[];const landColor=new THREE.Color('#b89a70'),oceanColor=new THREE.Color('#244d68');TERRITORIES.forEach(t=>{const p=vector(t.lat,t.lon).multiplyScalar(t.type==='Land'?1.012+Math.max(0,t.elevation)*.00012:1.010),c=t.type==='Land'?landColor:oceanColor;positions.push(p.x,p.y,p.z);colors.push(c.r,c.g,c.b)});const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));const points=new THREE.Points(geo,new THREE.PointsMaterial({size:.010,vertexColors:true,sizeAttenuation:true,transparent:true,opacity:.62}));scene.add(points);
// Five national capitals: luminous gold markers with readable floating nameplates.
CAPITALS.forEach(cap=>{
 const base=vector(cap.lat,cap.lon).normalize();
 const marker=new THREE.Group();marker.position.copy(base).multiplyScalar(1.027);
 const core=new THREE.Mesh(new THREE.SphereGeometry(.012,12,12),new THREE.MeshBasicMaterial({color:0xffd27a}));
 const halo=new THREE.Mesh(new THREE.RingGeometry(.018,.026,24),new THREE.MeshBasicMaterial({color:0xffd27a,side:THREE.DoubleSide,transparent:true,opacity:.9}));
 halo.position.z=.001;marker.add(core,halo);
 const labelCanvas=document.createElement('canvas');labelCanvas.width=512;labelCanvas.height=96;
 const ctx=labelCanvas.getContext('2d');ctx.fillStyle='rgba(10,18,27,.82)';ctx.beginPath();ctx.roundRect(4,12,504,72,14);ctx.fill();
 ctx.strokeStyle='rgba(255,210,122,.85)';ctx.lineWidth=3;ctx.stroke();
 ctx.font='bold 34px Arial';ctx.fillStyle='#ffe0a3';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(cap.name.toUpperCase(),256,48);
 const tex=new THREE.CanvasTexture(labelCanvas);tex.colorSpace=THREE.SRGBColorSpace;
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
 sprite.scale.set(.42,.079,1);sprite.position.set(.16,.045,0);marker.add(sprite);scene.add(marker);
});
// Fine territorial border segments, drawn on the globe surface between neighbouring sectors.
const cell=4,bins=new Map(),binKey=(a,b)=>a+':'+b;
TERRITORIES.forEach((t,i)=>{const a=Math.floor((t.lat+90)/cell),b=Math.floor((t.lon+180)/cell),key=binKey(a,b);if(!bins.has(key))bins.set(key,[]);bins.get(key).push(i)});
const borderPositions=[];
for(let i=0;i<TERRITORIES.length;i++){
 const t=TERRITORIES[i],a=Math.floor((t.lat+90)/cell),b=Math.floor((t.lon+180)/cell);
 let best=-1,bestD=Infinity;
 for(let da=-1;da<=1;da++)for(let db=-1;db<=1;db++){
  const list=bins.get(binKey(a+da,(b+db+90/cell)%(360/cell)));if(!list)continue;
  for(const j of list){if(j<=i)continue;const u=TERRITORIES[j],dx=((u.lon-t.lon+540)%360)-180,dy=u.lat-t.lat,d=dx*dx*Math.cos(THREE.MathUtils.degToRad((u.lat+t.lat)/2))**2+dy*dy;if(d<bestD){bestD=d;best=j}}
 }
 if(best>=0&&bestD<25){
  const p=vector(t.lat,t.lon).normalize(),q=vector(TERRITORIES[best].lat,TERRITORIES[best].lon).normalize();
  const mid=p.clone().add(q).normalize().multiplyScalar(1.014),direction=q.clone().sub(p).projectOnPlane(mid.clone().normalize()).normalize();
  const side=mid.clone().normalize().cross(direction).normalize(),half=Math.min(.038,Math.sqrt(bestD)*Math.PI/180*.72);
  const v1=mid.clone().addScaledVector(side,-half),v2=mid.clone().addScaledVector(side,half);
  borderPositions.push(v1.x,v1.y,v1.z,v2.x,v2.y,v2.z);
 }
}
const borderGeo=new THREE.BufferGeometry();borderGeo.setAttribute('position',new THREE.Float32BufferAttribute(borderPositions,3));
scene.add(new THREE.LineSegments(borderGeo,new THREE.LineBasicMaterial({color:0xffedcf,transparent:true,opacity:.92})));
// Arid continental relief: ochre land, deep ocean and a connected volcanic mountain arc.
const ridge=[[-58,-72],[-42,-78],[-20,-78],[2,-82],[22,-90],[42,-128],[55,-158],[48,178],[35,150],[18,132],[2,120],[-18,112],[-38,145],[-52,170]];
const ridgeMat=new THREE.MeshStandardMaterial({color:0x8e7864,roughness:1,flatShading:true});
ridge.forEach((p,i)=>{const next=ridge[(i+1)%ridge.length],steps=10;for(let j=0;j<steps;j++){const t=j/steps,lat=p[0]+(next[0]-p[0])*t,lon=p[1]+((((next[1]-p[1])+540)%360)-180)*t;const c=CONTINENTS.find(x=>landShape(lat,lon,x));if(!c)continue;const v=vector(lat,lon).multiplyScalar(1.008),height=.035+((i*7+j*13)%9)*.006;const cone=new THREE.Mesh(new THREE.ConeGeometry(.018+((i+j)%3)*.004,height,5),ridgeMat);cone.position.copy(v).multiplyScalar(1+height*.45);cone.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().normalize());scene.add(cone)}});
const arcPts=[];ridge.forEach((p,i)=>{const n=ridge[(i+1)%ridge.length];for(let j=0;j<=8;j++){const t=j/8;arcPts.push(vector(p[0]+(n[0]-p[0])*t,p[1]+((((n[1]-p[1])+540)%360)-180)*t).multiplyScalar(1.009))}});const arcGeo=new THREE.BufferGeometry().setFromPoints(arcPts);scene.add(new THREE.Line(arcGeo,new THREE.LineBasicMaterial({color:0xc18a56,transparent:true,opacity:.75})));const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();ray.params.Points.threshold=.025;const click=e=>{const r=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));ray.setFromCamera(mouse,camera);const hit=ray.intersectObject(points)[0];if(hit)select(TERRITORIES[hit.index])};renderer.domElement.addEventListener('click',click);let id;const animate=()=>{id=requestAnimationFrame(animate);controls.update();clouds.rotation.y+=.000035;renderer.render(scene,camera)};animate();const resize=new ResizeObserver(()=>{camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight)});resize.observe(el);return()=>{cancelAnimationFrame(id);resize.disconnect();renderer.domElement.removeEventListener('click',click);controls.dispose();renderer.dispose();el.removeChild(renderer.domElement)}},[select]);useEffect(()=>{if(controlsRef.current){controlsRef.current.camera.position.set(0,0,3.2);controlsRef.current.controls.reset()}},[reset]);return <div className="globe" ref={ref}><small>DRAG TO ROTATE · SCROLL TO ZOOM</small></div>}
export default function App(){const[chosen,setChosen]=useState(TERRITORIES[0]),[query,setQuery]=useState(''),[reset,setReset]=useState(0),[profile,setProfile]=useState(()=>JSON.parse(localStorage.getItem('et-profile')||'{"name":"New Explorer","bio":"Mapping the unknown."}')),[edit,setEdit]=useState(false),[draft,setDraft]=useState(profile);const land=4000,results=useMemo(()=>query?TERRITORIES.filter(t=>(t.id+' '+t.name).toLowerCase().includes(query.toLowerCase())).slice(0,8):[],[query]);const choose=t=>{setChosen(t);setQuery(t.id)};return <main><header><div className="brand"><Globe2/><div><b>ETERNALTERA</b><small>THE INFINITE WORLD ATLAS</small></div></div><span className="status">● WORLD GENERATION COMPLETE</span><button onClick={()=>{setDraft(profile);setEdit(true)}}><UserRound size={16}/>{profile.name}</button></header><section className="intro"><div><label><Compass size={14}/> YOUR WORLD. YOUR FRONTIER.</label><h1>Explore the <i>unknown.</i></h1><p>A living atlas of 10,000 territories: 4,000 land and 6,000 ocean. Every coordinate has a story waiting to be written.</p></div><strong>10,000<small>GENERATED TERRITORIES</small></strong></section><section className="layout"><aside><h3>WORLD INDEX <em>LIVE DATA</em></h3><div className="search"><Search size={15}/><input placeholder="Search territory or ID..." value={query} onChange={e=>setQuery(e.target.value)}/></div>{results.length>0&&<div className="results">{results.map(t=><button key={t.id} onClick={()=>choose(t)}>{t.name}<small>{t.id}</small></button>)}</div>}<div className="stats"><article><Mountain/><b>{land.toLocaleString()}</b><small>LAND TERRITORIES</small></article><article><Anchor/><b>{(10000-land).toLocaleString()}</b><small>OCEAN TERRITORIES</small></article></div><h3>CONTINENTS <em>05</em></h3>{CONTINENTS.map((c,i)=><div className="continent" key={c[0]}><small>0{i+1}</small>{c[0]}<i/></div>)}<h3>FIVE NATIONAL CAPITALS <em>05</em></h3>{CAPITALS.map((cap,i)=><div className="continent" key={cap.name}><small>0{i+1}</small><span>{cap.name}<small style={{display:'block',marginLeft:0}}>{cap.continent}</small></span><i/></div>)}<h3>TERRITORY TYPE</h3><p className="legend">● Land <span>● Ocean</span></p><div className="profile"><div><UserRound/><b>{profile.name}</b><button onClick={()=>{setDraft(profile);setEdit(true)}}><Edit3 size={13}/></button></div><p>{profile.bio}</p><small>RANK PATHFINDER · DISCOVERIES 0</small></div></aside><section className="map"><div className="maptitle"><div><label>PLANETARY VIEW</label><h2>Global overview</h2></div><button onClick={()=>setReset(x=>x+1)}><RotateCcw size={14}/> RESET VIEW</button></div><Globe select={choose} reset={reset}/><footer>ROTATION ENABLED <span>LAT / LON GRID · 3D</span> SECTOR NETWORK ACTIVE</footer></section><aside className="details"><h3>TERRITORY DETAILS</h3><label>⌖ SELECTED SECTOR</label><h2>{chosen.name}</h2><code>{chosen.id}</code><hr/>{[['CLASSIFICATION',chosen.type],['CONTINENT',chosen.continent],['LATITUDE',chosen.lat+'°'],['LONGITUDE',chosen.lon+'°'],['ELEVATION INDEX',chosen.elevation]].map(x=><div className="row" key={x[0]}><small>{x[0]}</small><b>{x[1]}</b></div>)}<hr/><p className="note">A procedural arid world shaped by an elevated Ring of Fire. Coastal elevation forms irregular capes, narrow straits, peninsulas and island chains. Select another territory to inspect its coordinates and classification.</p><div className="verified">ATLAS RECORD <b>VERIFIED · ET-CORE</b></div></aside></section><footer className="bottom">ETERNALTERA © 2026 <span>AN INFINITE WORLD, WAITING TO BE DISCOVERED</span><span>BUILD 1.0.0</span></footer>{edit&&<div className="modal"><form onSubmit={e=>{e.preventDefault();setProfile(draft);localStorage.setItem('et-profile',JSON.stringify(draft));setEdit(false)}}><h3>EDIT EXPLORER PROFILE</h3><label>DISPLAY NAME<input value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label><label>PROFILE BIO<textarea value={draft.bio} onChange={e=>setDraft({...draft,bio:e.target.value})}/></label><div><button type="button" onClick={()=>setEdit(false)}>CANCEL</button><button className="save">SAVE PROFILE</button></div></form></div>}</main>}