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
*{box-sizing:border-box}body{margin:0;background:#080d13;color:#e8edf2;font-family:Inter,Arial,sans-serif}main{min-height:100vh;background:radial-gradient(ellipse at 50% 45%,#142535 0,#0a111a 52%,#070b10 100%);padding:0 22px 16px;max-width:none!important}header{height:66px;border-bottom:1px solid #273747;display:flex;align-items:center;justify-content:space-between;gap:18px;background:#0a121bcc;position:relative;z-index:2}.brand{display:flex;align-items:center;gap:12px}.brand svg{color:#e0b56c;width:27px;height:27px}.brand b{font:800 22px 'Barlow Condensed';letter-spacing:2px}.brand small{display:block;color:#75899a;font-size:9px;letter-spacing:2px;margin-top:2px}.status{color:#8dc6a7;font-size:9px;letter-spacing:1.5px}header>button,.maptitle button{border:1px solid #394b5c;background:#111d29;color:#d9e1e8;padding:9px 13px;display:flex;align-items:center;gap:8px;font-size:10px;letter-spacing:1px}.intro{height:88px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #1d2c39}.intro label,.maptitle label,.details>label{color:#d5ac6b;font-size:9px;letter-spacing:2px}.intro h1{font:700 28px 'Barlow Condensed';margin:3px 0}.intro h1 i{color:#d9b779;font-style:normal}.intro p{display:none}.intro>strong{font:700 26px 'Barlow Condensed';color:#e5c58c;text-align:right}.intro>strong small{display:block;color:#8293a0;font:500 9px Inter;letter-spacing:1.5px}.layout{display:grid;grid-template-columns:240px minmax(400px,1fr) 265px;gap:12px;height:calc(100vh - 214px);min-height:570px;padding-top:12px}aside,.map{background:linear-gradient(155deg,#111d29f2,#0b141ef2);border:1px solid #2a3b49;box-shadow:0 12px 36px #0005;min-height:0}aside{padding:15px;overflow:auto}aside h3{font:700 13px 'Barlow Condensed';letter-spacing:1.5px;color:#d9e1e7;margin:2px 0 13px;display:flex;justify-content:space-between}aside h3 em{font:500 9px Inter;color:#bd9b62;font-style:normal}.search{display:flex;align-items:center;gap:8px;background:#080f17;border:1px solid #293b4b;padding:9px;color:#8da0ad}.search input{background:transparent;border:0;outline:0;color:#fff;width:100%;font-size:11px}.stats{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:12px 0 20px}.stats article{background:#0a131d;border:1px solid #253747;padding:10px;display:grid;gap:5px}.stats svg{width:15px;color:#d1a96a}.stats b{font:700 22px 'Barlow Condensed'}.stats small{font-size:8px;color:#8395a4;letter-spacing:1px}.continent{display:flex;align-items:center;gap:9px;padding:7px 2px;border-bottom:1px solid #1d2a35;font-size:11px;color:#c6d0d8}.continent>small{color:#c7a36d;font:600 10px 'Barlow Condensed'}.continent i{margin-left:auto;width:5px;height:5px;background:#75b99a;border-radius:50%;box-shadow:0 0 8px #75b99a}.continent span small{color:#778a99;font-size:8px}.legend{font-size:10px;color:#d2b47e}.legend span{margin-left:12px;color:#77a6c3}.profile{margin-top:16px;padding:10px;background:#0a131d;border:1px solid #293b49}.profile>div{display:flex;align-items:center;gap:8px}.profile svg{color:#d4ae73;width:14px}.profile b{font-size:11px}.profile button{margin-left:auto;background:none;border:0;color:#a9b8c3}.profile p,.profile>small{font-size:9px;color:#8293a0}.profile>small{letter-spacing:1px}.map{position:relative;display:flex;flex-direction:column;padding:13px 15px 8px;overflow:hidden;background:radial-gradient(ellipse at center,#182b3a 0,#0b151f 70%)}.maptitle{display:flex;justify-content:space-between;align-items:center;z-index:1}.maptitle h2{font:700 19px 'Barlow Condensed';margin:2px 0;color:#edf1f4}.maptitle button{font-size:9px;padding:7px 10px}.globe{flex:1;min-height:0;position:relative}.globe canvas{width:100%;height:100%;display:block;cursor:grab;touch-action:none}.globe canvas:active{cursor:grabbing}.globe>small{position:absolute;bottom:8px;left:8px;color:#8ba1af;font-size:8px;letter-spacing:1.3px;z-index:1}.map2d{background:#081723}.map2d:after{content:'';position:absolute;inset:0;pointer-events:none;border:1px solid #45627455}.map>footer{font-size:8px;color:#81a18f;letter-spacing:1.4px;border-top:1px solid #263947;padding:9px 2px 2px}.map>footer span{color:#8799a7;margin:0 16px}.details h2{font:700 22px 'Barlow Condensed';margin:8px 0 2px;color:#f0d7a9}.details code{font-size:10px;color:#8ca3b3}.details hr{border:0;border-top:1px solid #2a3a47;margin:14px 0}.row{display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #1c2b37}.row small{font-size:8px;letter-spacing:1px;color:#8396a4}.row b{font-size:10px;text-align:right}.note{font-size:9px;line-height:1.7;color:#91a1ad}.verified{font-size:8px;color:#81929f;letter-spacing:1px;margin-top:14px}.verified b{display:block;color:#8dc6a7;margin-top:5px}.bottom{border-top:1px solid #253543;margin-top:12px;padding-top:10px;color:#718492;font-size:8px;letter-spacing:1.4px;display:flex;justify-content:space-between}.results{position:absolute;z-index:5;background:#101c28;border:1px solid #354858;width:205px}.results button{display:block;width:100%;text-align:left;background:none;color:#e4ebef;border:0;padding:8px;font-size:10px}.results button:hover{background:#243748}.results small{display:block;color:#90a1ac}.modal{position:fixed;inset:0;background:#000b;z-index:20;display:grid;place-items:center}.modal form{background:#111e2a;border:1px solid #45586a;padding:22px;width:min(380px,90vw)}.modal h3{font:700 18px 'Barlow Condensed';letter-spacing:1px}.modal label{display:block;font-size:9px;color:#c4a36e;margin:14px 0}.modal input,.modal textarea{display:block;width:100%;margin-top:7px;background:#080f17;border:1px solid #344756;color:white;padding:10px}.modal form>div{display:flex;justify-content:flex-end;gap:8px}.modal button{padding:9px 13px;background:#1a2b3a;color:#e5edf2;border:1px solid #3b5061;font-size:10px}.modal .save{background:#b68b4f;color:#111;border-color:#b68b4f}
@media(max-width:1000px){main{padding:0 12px 12px}.layout{grid-template-columns:210px minmax(300px,1fr);height:auto;min-height:620px}.details{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:8px}.details h3,.details>label,.details h2,.details code,.details hr,.details .note,.details .verified{grid-column:1/-1}.details .row{padding:5px}.bottom span:nth-child(2){display:none}}
@media(max-width:650px){header{height:58px}.status{display:none}.brand b{font-size:19px}.intro{height:72px}.intro h1{font-size:23px}.intro>strong{font-size:22px}.layout{display:flex;flex-direction:column;height:auto;min-height:0}.map{height:440px;order:0}.layout>aside:first-child{order:1}.details{order:2;display:block}.globe{min-height:350px}.bottom{font-size:7px}.bottom span{display:none!important}}
`;

function Globe({select,reset}){
 const ref=useRef(null),view=useRef({x:0,y:0,scale:1}),selected=useRef(null);
 useEffect(()=>{
  const el=ref.current;if(!el)return;const ctx=el.getContext('2d');let w=0,h=0,dpr=1,raf=0,drag=null;
  const project=(lon,lat)=>({x:w/2+(lon/360)*w*view.current.scale+view.current.x,y:h/2-(lat/180)*h*view.current.scale+view.current.y});
  const draw=()=>{
   dpr=Math.min(window.devicePixelRatio||1,2);w=el.clientWidth;h=el.clientHeight;
   if(!w||!h)return;el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
   ctx.fillStyle='#081723';ctx.fillRect(0,0,w,h);
   const s=view.current.scale,ox=view.current.x,oy=view.current.y;
   // Render procedural bathymetry and elevation as a detailed equirectangular raster.
   const step=Math.max(.35,1.15/s),left=(-180-ox/w*360/s),right=(180-ox/w*360/s),top=(90+oy/h*180/s),bottom=(-90+oy/h*180/s);
   for(let lat=Math.max(-90,Math.floor(bottom/step)*step);lat<=Math.min(90,top);lat+=step){
    for(let lon=Math.floor(left/step)*step;lon<=right;lon+=step){
     const ll=((lon+180)%360+360)%360-180,e=terrainAt(lat,ll),n=Math.sin(lat*.31+ll*.17)*.5+Math.cos(ll*.27-lat*.19)*.3;
     let c;if(e.height>0){const v=e.height+n*2.5;c=v<3?[179,159,119]:v<9?[158,137,99]:v<17?[137,119,91]:v<26?[120,112,94]:[151,145,132];}
     else{const dep=-e.height;c=dep<4?[49,103,119]:dep<12?[26,72,96]:dep<22?[15,49,73]:[8,30,49];}
     const p=project(lon,lat);ctx.fillStyle='rgb('+c.map(v=>Math.max(0,Math.min(255,Math.round(v+n*5))).join(',')+')';
     const pw=Math.max(1.2,w*step/360*s+1),ph=Math.max(1.2,h*step/180*s+1);ctx.fillRect(p.x,p.y,pw,ph);
    }
   }
   // Geographic graticule and coordinate labels.
   ctx.strokeStyle='rgba(173,202,216,.17)';ctx.lineWidth=1;ctx.font='10px Inter,Arial';ctx.fillStyle='#9bb0bc';
   for(let lat=-80;lat<=80;lat+=20){const a=project(-180,lat),b=project(180,lat);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();if(s<2.2)ctx.fillText(lat+'°',8,a.y-3)}
   for(let lon=-180;lon<=180;lon+=30){const a=project(lon,-90),b=project(lon,90);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();if(s<2.2)ctx.fillText(Math.abs(lon)+'°'+(lon<0?'W':lon>0?'E':''),a.x+3,14)}
   // Draw territory boundaries as compact, latitude-corrected cell outlines.
   const cellLon=Math.max(.42,1.5/s),cellLat=Math.max(.42,1.5/s);
   ctx.lineWidth=Math.max(.45,.7/s);ctx.strokeStyle='rgba(226,218,193,.36)';
   TERRITORIES.forEach(t=>{const p=project(t.lon,t.lat),rx=w*cellLon/360*s,ry=h*cellLat/180*s;if(p.x<-rx||p.x>w+rx||p.y<-ry||p.y>h+ry)return;ctx.strokeRect(p.x-rx/2,p.y-ry/2,rx,ry)});
   // Volcanic mountain arc, highland ridges and capital locations.
   ctx.strokeStyle='#d08e56';ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.beginPath();RING_ARC.forEach((q,i)=>{const p=project(q[1],q[0]);if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y)});ctx.stroke();ctx.setLineDash([]);
   CAPITALS.forEach(cap=>{const p=project(cap.lon,cap.lat);if(p.x<0||p.x>w||p.y<0||p.y>h)return;ctx.fillStyle='#f4d08f';ctx.beginPath();ctx.arc(p.x,p.y,4.2,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#101b24';ctx.lineWidth=2;ctx.stroke();if(s>=.85){ctx.font='600 10px Inter,Arial';ctx.fillStyle='#f4d8a8';ctx.fillText(cap.name,p.x+7,p.y-7)}});
   if(selected.current){const p=project(selected.current.lon,selected.current.lat);ctx.strokeStyle='#fff0bd';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,9,0,Math.PI*2);ctx.stroke()}
   ctx.fillStyle='#d8c39e';ctx.font='600 10px Inter,Arial';ctx.fillText('EQUIRECTANGULAR STRATEGIC PROJECTION',14,h-16);
   ctx.fillStyle='#8ea5b3';ctx.fillText('ZOOM '+s.toFixed(2)+'×',w-95,h-16);
  };
  const resize=new ResizeObserver(draw);resize.observe(el);
  const down=e=>{drag={x:e.clientX,y:e.clientY,ox:view.current.x,oy:view.current.y,moved:false};el.setPointerCapture(e.pointerId)};
  const move=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>3)drag.moved=true;view.current.x=drag.ox+dx;view.current.y=drag.oy+dy;draw()};
  const up=e=>{if(!drag)return;const wasDrag=drag.moved;drag=null;if(wasDrag)return;const rect=el.getBoundingClientRect(),px=e.clientX-rect.left,py=e.clientY-rect.top;let best=null,dist=Infinity;for(const t of TERRITORIES){const p=project(t.lon,t.lat),dd=(p.x-px)**2+(p.y-py)**2;if(dd<dist){dist=dd;best=t}}if(best&&dist<Math.max(18,22*view.current.scale)**2){selected.current=best;select(best);draw()}};
  const wheel=e=>{e.preventDefault();const old=view.current.scale,ns=Math.max(.7,Math.min(8,old*(e.deltaY<0?1.18:.85))),rect=el.getBoundingClientRect(),mx=e.clientX-rect.left-w/2-view.current.x,my=e.clientY-rect.top-h/2-view.current.y,k=ns/old;view.current.x-=mx*(k-1);view.current.y-=my*(k-1);view.current.scale=ns;draw()};
  el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('wheel',wheel,{passive:false});
  draw();return()=>{resize.disconnect();el.removeEventListener('pointerdown',down);el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);el.removeEventListener('wheel',wheel);cancelAnimationFrame(raf)};
 },[select]);
 useEffect(()=>{view.current={x:0,y:0,scale:1};selected.current=null;const el=ref.current;if(el){const ctx=el.getContext('2d');if(ctx){} }},[reset]);
 return <div className="globe map2d"><canvas ref={ref} aria-label="Peta strategis 2D Eternaltera yang dapat digeser, diperbesar, dan dipilih wilayahnya"/><small>DRAG TO PAN · SCROLL TO ZOOM · TAP A TERRITORY TO INSPECT</small></div>
}
export default function App(){const[chosen,setChosen]=useState(TERRITORIES[0]),[query,setQuery]=useState(''),[reset,setReset]=useState(0),[profile,setProfile]=useState(()=>JSON.parse(localStorage.getItem('et-profile')||'{"name":"New Explorer","bio":"Mapping the unknown."}')),[edit,setEdit]=useState(false),[draft,setDraft]=useState(profile);const land=4000,results=useMemo(()=>query?TERRITORIES.filter(t=>(t.id+' '+t.name).toLowerCase().includes(query.toLowerCase())).slice(0,8):[],[query]);const choose=t=>{setChosen(t);setQuery(t.id)};return <main><style>{MMO_CSS}</style><header><div className="brand"><Compass/><div><b>ETERNALTERA</b><small>2D GEOPOLITICAL STRATEGY</small></div></div><span className="status">● SERVER ONLINE &nbsp; · &nbsp; SEASON 01: THE FRONTIER</span><button onClick={()=>{setDraft(profile);setEdit(true)}}><UserRound size={16}/>{profile.name}</button></header><section className="intro"><div><label><Compass size={14}/> ETERNALTERA MMO · GRAND STRATEGY</label><h1>Conquer the <i>unknown.</i></h1><p>A living geopolitical world.</p></div><strong>10,000<small>GENERATED TERRITORIES</small></strong></section><section className="layout"><aside><h3>COMMAND CENTER <em>ONLINE</em></h3><div className="search"><Search size={15}/><input placeholder="Search territory or ID..." value={query} onChange={e=>setQuery(e.target.value)}/></div>{results.length>0&&<div className="results">{results.map(t=><button key={t.id} onClick={()=>choose(t)}>{t.name}<small>{t.id}</small></button>)}</div>}<div className="stats"><article><Mountain/><b>{land.toLocaleString()}</b><small>LAND TERRITORIES</small></article><article><Anchor/><b>{(10000-land).toLocaleString()}</b><small>OCEAN TERRITORIES</small></article></div><h3>WORLD REGIONS <em>05</em></h3>{CONTINENTS.map((c,i)=><div className="continent" key={c[0]}><small>0{i+1}</small>{c[0]}<i/></div>)}<h3>MAJOR CAPITALS <em>05</em></h3>{CAPITALS.map((cap,i)=><div className="continent" key={cap.name}><small>0{i+1}</small><span>{cap.name}<small style={{display:'block',marginLeft:0}}>{cap.continent}</small></span><i/></div>)}<h3>TERRITORY TYPE</h3><p className="legend">● Land <span>● Ocean</span></p><div className="profile"><div><UserRound/><b>{profile.name}</b><button onClick={()=>{setDraft(profile);setEdit(true)}}><Edit3 size={13}/></button></div><p>{profile.bio}</p><small>RANK PATHFINDER · DISCOVERIES 0</small></div></aside><section className="map"><div className="maptitle"><div><label>2D STRATEGIC MAP · LIVE SERVER</label><h2>World Command</h2></div><button onClick={()=>setReset(x=>x+1)}><RotateCcw size={14}/> RESET VIEW</button></div><Globe select={choose} reset={reset}/><footer>WORLD SIMULATION ACTIVE <span>10,000 TERRITORIES · 5 REGIONS</span> DIPLOMACY NETWORK ONLINE</footer></section><aside className="details"><h3>INTELLIGENCE REPORT</h3><label>⌖ SELECTED TERRITORY</label><h2>{chosen.name}</h2><code>{chosen.id}</code><hr/>{[['CLASSIFICATION',chosen.type],['CONTINENT',chosen.continent],['LATITUDE',chosen.lat+'°'],['LONGITUDE',chosen.lon+'°'],['ELEVATION INDEX',chosen.elevation]].map(x=><div className="row" key={x[0]}><small>{x[0]}</small><b>{x[1]}</b></div>)}<hr/><p className="note">A procedural arid world shaped by an elevated Ring of Fire. Coastal elevation forms irregular capes, narrow straits, peninsulas and island chains. Select another territory to inspect its coordinates and classification.</p><div className="verified">INTEL STATUS <b>RECON DATA · ET-CORE</b></div></aside></section><footer className="bottom">ETERNALTERA MMO © 2026 <span>EXPLORE · EXPAND · EXPLOIT · EXTERMINATE</span><span>SEASON 01</span></footer>{edit&&<div className="modal"><form onSubmit={e=>{e.preventDefault();setProfile(draft);localStorage.setItem('et-profile',JSON.stringify(draft));setEdit(false)}}><h3>EDIT EXPLORER PROFILE</h3><label>DISPLAY NAME<input value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label><label>PROFILE BIO<textarea value={draft.bio} onChange={e=>setDraft({...draft,bio:e.target.value})}/></label><div><button type="button" onClick={()=>setEdit(false)}>CANCEL</button><button className="save">SAVE PROFILE</button></div></form></div>}</main>}