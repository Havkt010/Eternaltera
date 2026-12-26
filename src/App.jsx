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

const MMO_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700&display=swap');
*{box-sizing:border-box}body{margin:0;background:#080d13;color:#e8edf2;font-family:Inter,Arial,sans-serif}main{min-height:100vh;background:radial-gradient(ellipse at 50% 45%,#142535 0,#0a111a 52%,#070b10 100%);padding:0 22px 16px;max-width:none!important}header{height:66px;border-bottom:1px solid #273747;display:flex;align-items:center;justify-content:space-between;gap:18px;background:#0a121bcc;position:relative;z-index:2}.brand{display:flex;align-items:center;gap:12px}.brand svg{color:#e0b56c;width:27px;height:27px}.brand b{font:800 22px 'Barlow Condensed';letter-spacing:2px}.brand small{display:block;color:#75899a;font-size:9px;letter-spacing:2px;margin-top:2px}.status{color:#8dc6a7;font-size:9px;letter-spacing:1.5px}header>button,.maptitle button{border:1px solid #394b5c;background:#111d29;color:#d9e1e8;padding:9px 13px;display:flex;align-items:center;gap:8px;font-size:10px;letter-spacing:1px}.intro{height:88px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #1d2c39}.intro label,.maptitle label,.details>label{color:#d5ac6b;font-size:9px;letter-spacing:2px}.intro h1{font:700 28px 'Barlow Condensed';margin:3px 0}.intro h1 i{color:#d9b779;font-style:normal}.intro p{display:none}.intro>strong{font:700 26px 'Barlow Condensed';color:#e5c58c;text-align:right}.intro>strong small{display:block;color:#8293a0;font:500 9px Inter;letter-spacing:1.5px}.layout{display:grid;grid-template-columns:240px minmax(400px,1fr) 265px;gap:12px;height:calc(100vh - 214px);min-height:570px;padding-top:12px}aside,.map{background:linear-gradient(155deg,#111d29f2,#0b141ef2);border:1px solid #2a3b49;box-shadow:0 12px 36px #0005;min-height:0}aside{padding:15px;overflow:auto}aside h3{font:700 13px 'Barlow Condensed';letter-spacing:1.5px;color:#d9e1e7;margin:2px 0 13px;display:flex;justify-content:space-between}aside h3 em{font:500 9px Inter;color:#bd9b62;font-style:normal}.search{display:flex;align-items:center;gap:8px;background:#080f17;border:1px solid #293b4b;padding:9px;color:#8da0ad}.search input{background:transparent;border:0;outline:0;color:#fff;width:100%;font-size:11px}.stats{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:12px 0 20px}.stats article{background:#0a131d;border:1px solid #253747;padding:10px;display:grid;gap:5px}.stats svg{width:15px;color:#d1a96a}.stats b{font:700 22px 'Barlow Condensed'}.stats small{font-size:8px;color:#8395a4;letter-spacing:1px}.continent{display:flex;align-items:center;gap:9px;padding:7px 2px;border-bottom:1px solid #1d2a35;font-size:11px;color:#c6d0d8}.continent>small{color:#c7a36d;font:600 10px 'Barlow Condensed'}.continent i{margin-left:auto;width:5px;height:5px;background:#75b99a;border-radius:50%;box-shadow:0 0 8px #75b99a}.continent span small{color:#778a99;font-size:8px}.legend{font-size:10px;color:#d2b47e}.legend span{margin-left:12px;color:#77a6c3}.profile{margin-top:16px;padding:10px;background:#0a131d;border:1px solid #293b49}.profile>div{display:flex;align-items:center;gap:8px}.profile svg{color:#d4ae73;width:14px}.profile b{font-size:11px}.profile button{margin-left:auto;background:none;border:0;color:#a9b8c3}.profile p,.profile>small{font-size:9px;color:#8293a0}.profile>small{letter-spacing:1px}.map{position:relative;display:flex;flex-direction:column;padding:13px 15px 8px;overflow:hidden;background:radial-gradient(ellipse at center,#182b3a 0,#0b151f 70%)}.maptitle{display:flex;justify-content:space-between;align-items:center;z-index:1}.maptitle h2{font:700 19px 'Barlow Condensed';margin:2px 0;color:#edf1f4}.maptitle button{font-size:9px;padding:7px 10px}.globe{flex:1;min-height:0;position:relative}.globe canvas{width:100%;height:100%;display:block}.globe>small{position:absolute;bottom:8px;left:8px;color:#8ba1af;font-size:8px;letter-spacing:1.3px;z-index:1}.map>footer{font-size:8px;color:#81a18f;letter-spacing:1.4px;border-top:1px solid #263947;padding:9px 2px 2px}.map>footer span{color:#8799a7;margin:0 16px}.details h2{font:700 22px 'Barlow Condensed';margin:8px 0 2px;color:#f0d7a9}.details code{font-size:10px;color:#8ca3b3}.details hr{border:0;border-top:1px solid #2a3a47;margin:14px 0}.row{display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #1c2b37}.row small{font-size:8px;letter-spacing:1px;color:#8396a4}.row b{font-size:10px;text-align:right}.note{font-size:9px;line-height:1.7;color:#91a1ad}.verified{font-size:8px;color:#81929f;letter-spacing:1px;margin-top:14px}.verified b{display:block;color:#8dc6a7;margin-top:5px}.bottom{border-top:1px solid #253543;margin-top:12px;padding-top:10px;color:#718492;font-size:8px;letter-spacing:1.4px;display:flex;justify-content:space-between}.results{position:absolute;z-index:5;background:#101c28;border:1px solid #354858;width:205px}.results button{display:block;width:100%;text-align:left;background:none;color:#e4ebef;border:0;padding:8px;font-size:10px}.results button:hover{background:#243748}.results small{display:block;color:#90a1ac}.modal{position:fixed;inset:0;background:#000b;z-index:20;display:grid;place-items:center}.modal form{background:#111e2a;border:1px solid #45586a;padding:22px;width:min(380px,90vw)}.modal h3{font:700 18px 'Barlow Condensed';letter-spacing:1px}.modal label{display:block;font-size:9px;color:#c4a36e;margin:14px 0}.modal input,.modal textarea{display:block;width:100%;margin-top:7px;background:#080f17;border:1px solid #344756;color:white;padding:10px}.modal form>div{display:flex;justify-content:flex-end;gap:8px}.modal button{padding:9px 13px;background:#1a2b3a;color:#e5edf2;border:1px solid #3b5061;font-size:10px}.modal .save{background:#b68b4f;color:#111;border-color:#b68b4f}
@media(max-width:1000px){main{padding:0 12px 12px}.layout{grid-template-columns:210px minmax(300px,1fr);height:auto;min-height:620px}.details{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:8px}.details h3,.details>label,.details h2,.details code,.details hr,.details .note,.details .verified{grid-column:1/-1}.details .row{padding:5px}.bottom span:nth-child(2){display:none}}
@media(max-width:650px){header{height:58px}.status{display:none}.brand b{font-size:19px}.intro{height:72px}.intro h1{font-size:23px}.intro>strong{font-size:22px}.layout{display:flex;flex-direction:column;height:auto;min-height:0}.map{height:440px;order:0}.layout>aside:first-child{order:1}.details{order:2;display:block}.globe{min-height:350px}.bottom{font-size:7px}.bottom span{display:none!important}}
`;

function Globe({select,reset}){const ref=useRef(null),fallbackRef=useRef(null),controlsRef=useRef(null);
useEffect(()=>{const el=fallbackRef.current;if(!el)return;const draw=()=>{const w=Math.max(300,el.clientWidth),h=Math.max(300,el.clientHeight),d=Math.min(window.devicePixelRatio||1,2);el.width=w*d;el.height=h*d;const g=el.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);const r=Math.min(w*.82,h*.82)/2,x=w/2,y=h/2;const fill=g.createRadialGradient(x-r*.25,y-r*.3,r*.05,x,y,r);fill.addColorStop(0,'#1b4358');fill.addColorStop(1,'#071521');g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();g.save();g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.clip();for(let lat=-88;lat<=88;lat+=2)for(let lon=-178;lon<=178;lon+=2){const px=x+lon/180*r*.98,py=y-lat/90*r*.98;if(Math.hypot(px-x,py-y)>r)continue;const e=terrainAt(lat,lon);g.fillStyle=e.height>0?'#b89a70':e.height>-5?'#37677a':'#102b40';g.fillRect(px,py,2.8,2.8)}g.strokeStyle='rgba(190,216,230,.2)';g.lineWidth=1;for(let lat=-60;lat<=60;lat+=30){g.beginPath();g.ellipse(x,y,r*.98,r*.98*Math.cos(lat*Math.PI/180),0,0,Math.PI*2);g.stroke()}g.restore();g.strokeStyle='#6796ae';g.lineWidth=2;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();g.fillStyle='#e4c58d';g.font='10px Arial';g.textAlign='center';g.fillText('ETERNALTERA · STRATEGIC WORLD',x,y+r+17)};draw();const ro=new ResizeObserver(draw);ro.observe(el);return()=>ro.disconnect()},[]);useEffect(()=>{const el=ref.current;try{const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,el.clientWidth/el.clientHeight,.1,100);camera.position.z=3.2;const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(el.clientWidth,el.clientHeight);el.appendChild(renderer.domElement);const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.autoRotate=true;controls.autoRotateSpeed=.3;controls.minDistance=1.7;controls.maxDistance=5;controlsRef.current={camera,controls};scene.add(new THREE.AmbientLight(0xffffff,1.05));const light=new THREE.DirectionalLight(0xffe2bd,2.35);light.position.set(-3,2,4);scene.add(light);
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
const arcPts=[];ridge.forEach((p,i)=>{const n=ridge[(i+1)%ridge.length];for(let j=0;j<=8;j++){const t=j/8;arcPts.push(vector(p[0]+(n[0]-p[0])*t,p[1]+((((n[1]-p[1])+540)%360)-180)*t).multiplyScalar(1.009))}});const arcGeo=new THREE.BufferGeometry().setFromPoints(arcPts);scene.add(new THREE.Line(arcGeo,new THREE.LineBasicMaterial({color:0xc18a56,transparent:true,opacity:.75})));const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();ray.params.Points.threshold=.025;const click=e=>{const r=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));ray.setFromCamera(mouse,camera);const hit=ray.intersectObject(points)[0];if(hit)select(TERRITORIES[hit.index])};renderer.domElement.addEventListener('click',click);let id;const animate=()=>{id=requestAnimationFrame(animate);controls.update();clouds.rotation.y+=.000035;renderer.render(scene,camera)};animate();const resize=new ResizeObserver(()=>{camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight)});resize.observe(el);return()=>{cancelAnimationFrame(id);resize.disconnect();renderer.domElement.removeEventListener('click',click);controls.dispose();renderer.dispose();if(renderer.domElement.parentNode===el)el.removeChild(renderer.domElement)}}catch(error){console.warn('3D globe unavailable; loading 2D strategic projection',error);const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');canvas.style.width='100%';canvas.style.height='100%';canvas.style.display='block';el.appendChild(canvas);let selected=null;const draw=()=>{const w=Math.max(320,el.clientWidth),h=Math.max(320,el.clientHeight);canvas.width=w* Math.min(devicePixelRatio||1,2);canvas.height=h*Math.min(devicePixelRatio||1,2);ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);ctx.clearRect(0,0,w,h);const size=Math.min(w*.88,h*.88),cx=w/2,cy=h/2,r=size/2;const grad=ctx.createRadialGradient(cx-r*.25,cy-r*.3,r*.05,cx,cy,r);grad.addColorStop(0,'#183b50');grad.addColorStop(1,'#071522');ctx.fillStyle=grad;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.clip();for(let y=-80;y<=80;y+=2)for(let x=-180;x<=180;x+=2){const lat=y,lon=x,rad=Math.cos(lat*Math.PI/180);if(rad*rad+Math.sin(lat*Math.PI/180)**2>1)continue;const px=cx+(lon/180)*r*.96,py=cy-(lat/90)*r*.96;if(Math.hypot(px-cx,py-cy)>r)continue;const e=terrainAt(lat,lon);ctx.fillStyle=e.height>0?'#b79a70':(e.height>-5?'#315f72':'#102d43');ctx.fillRect(px,py,3,3)}ctx.strokeStyle='rgba(206,224,231,.16)';ctx.lineWidth=1;for(let lat=-60;lat<=60;lat+=30){ctx.beginPath();ctx.ellipse(cx,cy,r*.96*Math.cos(lat*Math.PI/180),r*.96*Math.sin(lat*Math.PI/180),0,0,Math.PI*2);ctx.stroke()}for(let lon=-150;lon<=150;lon+=30){ctx.beginPath();ctx.ellipse(cx,cy,Math.abs(Math.cos(lon*Math.PI/180))*r*.96,r*.96,0,0,Math.PI*2);ctx.stroke()}ctx.restore();ctx.strokeStyle='rgba(116,178,209,.8)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#e4c58d';ctx.font='10px Inter,Arial';ctx.textAlign='center';ctx.fillText('STRATEGIC GLOBE · FALLBACK PROJECTION',cx,cy+r+18)};draw();const resize=new ResizeObserver(draw);resize.observe(el);return()=>{resize.disconnect();if(canvas.parentNode===el)el.removeChild(canvas)}}},[select]);useEffect(()=>{if(controlsRef.current){controlsRef.current.camera.position.set(0,0,3.2);controlsRef.current.controls.reset()}},[reset]);return <div className="globe" ref={ref}><div className="globe-static" style={{position:"absolute",inset:0,display:"grid",placeItems:"center",pointerEvents:"none",zIndex:0}}><div style={{width:"min(76%,520px)",aspectRatio:"1",borderRadius:"50%",position:"relative",overflow:"hidden",background:"radial-gradient(circle at 34% 28%,#24516a 0%,#123449 48%,#071522 78%)",boxShadow:"inset -28px -12px 55px #020810,0 0 55px #28516a55",border:"1px solid #54819a"}}><svg viewBox="0 0 500 500" style={{width:"100%",height:"100%"}}><g fill="#b89a70" stroke="#d1b58a" strokeWidth="2" opacity=".96"><path d="M62 130 93 95 147 76 185 92 196 128 174 150 181 184 151 205 135 245 102 232 89 198 61 178Z"/><path d="M205 225 238 211 263 230 271 270 251 307 244 356 220 382 204 344 209 303 190 271Z"/><path d="M280 110 316 82 369 91 405 122 390 158 359 171 349 203 321 216 294 190 268 159Z"/><path d="M340 245 385 228 427 247 440 285 413 317 373 309 346 282Z"/><path d="M125 300 160 286 186 306 174 341 142 356 113 336Z"/><path d="M43 258 60 247 76 261 68 284 48 282Z"/><path d="M420 175 438 165 453 181 446 200 427 198Z"/><path d="M286 350 306 340 323 355 316 377 296 381Z"/></g><g fill="none" stroke="#d4e2e8" opacity=".22"><ellipse cx="250" cy="250" rx="235" ry="85"/><ellipse cx="250" cy="250" rx="235" ry="160"/><path d="M15 250H485M250 15V485M85 85 415 415M415 85 85 415"/></g><g fill="#f2cf91"><circle cx="142" cy="170" r="5"/><circle cx="320" cy="145" r="5"/><circle cx="365" cy="275" r="5"/><circle cx="220" cy="310" r="5"/><circle cx="170" cy="325" r="5"/></g></svg></div></div><small>DRAG TO ROTATE · SCROLL TO ZOOM</small></div>}
export default function App(){const[chosen,setChosen]=useState(TERRITORIES[0]),[query,setQuery]=useState(''),[reset,setReset]=useState(0),[profile,setProfile]=useState(()=>JSON.parse(localStorage.getItem('et-profile')||'{"name":"New Explorer","bio":"Mapping the unknown."}')),[edit,setEdit]=useState(false),[draft,setDraft]=useState(profile);const land=4000,results=useMemo(()=>query?TERRITORIES.filter(t=>(t.id+' '+t.name).toLowerCase().includes(query.toLowerCase())).slice(0,8):[],[query]);const choose=t=>{setChosen(t);setQuery(t.id)};return <main><style>{MMO_CSS}</style><header><div className="brand"><Globe2/><div><b>ETERNALTERA</b><small>THE INFINITE WORLD ATLAS</small></div></div><span className="status">● SERVER ONLINE &nbsp; · &nbsp; SEASON 01: THE FRONTIER</span><button onClick={()=>{setDraft(profile);setEdit(true)}}><UserRound size={16}/>{profile.name}</button></header><section className="intro"><div><label><Compass size={14}/> ETERNALTERA MMO · GRAND STRATEGY</label><h1>Conquer the <i>unknown.</i></h1><p>A living geopolitical world.</p></div><strong>10,000<small>GENERATED TERRITORIES</small></strong></section><section className="layout"><aside><h3>COMMAND CENTER <em>ONLINE</em></h3><div className="search"><Search size={15}/><input placeholder="Search territory or ID..." value={query} onChange={e=>setQuery(e.target.value)}/></div>{results.length>0&&<div className="results">{results.map(t=><button key={t.id} onClick={()=>choose(t)}>{t.name}<small>{t.id}</small></button>)}</div>}<div className="stats"><article><Mountain/><b>{land.toLocaleString()}</b><small>LAND TERRITORIES</small></article><article><Anchor/><b>{(10000-land).toLocaleString()}</b><small>OCEAN TERRITORIES</small></article></div><h3>WORLD REGIONS <em>05</em></h3>{CONTINENTS.map((c,i)=><div className="continent" key={c[0]}><small>0{i+1}</small>{c[0]}<i/></div>)}<h3>MAJOR CAPITALS <em>05</em></h3>{CAPITALS.map((cap,i)=><div className="continent" key={cap.name}><small>0{i+1}</small><span>{cap.name}<small style={{display:'block',marginLeft:0}}>{cap.continent}</small></span><i/></div>)}<h3>TERRITORY TYPE</h3><p className="legend">● Land <span>● Ocean</span></p><div className="profile"><div><UserRound/><b>{profile.name}</b><button onClick={()=>{setDraft(profile);setEdit(true)}}><Edit3 size={13}/></button></div><p>{profile.bio}</p><small>RANK PATHFINDER · DISCOVERIES 0</small></div></aside><section className="map"><div className="maptitle"><div><label>STRATEGIC WORLD MAP · LIVE SERVER</label><h2>World Command</h2></div><button onClick={()=>setReset(x=>x+1)}><RotateCcw size={14}/> RESET VIEW</button></div><Globe select={choose} reset={reset}/><footer>WORLD SIMULATION ACTIVE <span>10,000 TERRITORIES · 5 REGIONS</span> DIPLOMACY NETWORK ONLINE</footer></section><aside className="details"><h3>INTELLIGENCE REPORT</h3><label>⌖ SELECTED TERRITORY</label><h2>{chosen.name}</h2><code>{chosen.id}</code><hr/>{[['CLASSIFICATION',chosen.type],['CONTINENT',chosen.continent],['LATITUDE',chosen.lat+'°'],['LONGITUDE',chosen.lon+'°'],['ELEVATION INDEX',chosen.elevation]].map(x=><div className="row" key={x[0]}><small>{x[0]}</small><b>{x[1]}</b></div>)}<hr/><p className="note">A procedural arid world shaped by an elevated Ring of Fire. Coastal elevation forms irregular capes, narrow straits, peninsulas and island chains. Select another territory to inspect its coordinates and classification.</p><div className="verified">INTEL STATUS <b>RECON DATA · ET-CORE</b></div></aside></section><footer className="bottom">ETERNALTERA MMO © 2026 <span>EXPLORE · EXPAND · EXPLOIT · EXTERMINATE</span><span>SEASON 01</span></footer>{edit&&<div className="modal"><form onSubmit={e=>{e.preventDefault();setProfile(draft);localStorage.setItem('et-profile',JSON.stringify(draft));setEdit(false)}}><h3>EDIT EXPLORER PROFILE</h3><label>DISPLAY NAME<input value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label><label>PROFILE BIO<textarea value={draft.bio} onChange={e=>setDraft({...draft,bio:e.target.value})}/></label><div><button type="button" onClick={()=>setEdit(false)}>CANCEL</button><button className="save">SAVE PROFILE</button></div></form></div>}</main>}