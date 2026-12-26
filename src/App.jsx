import React,{useEffect,useMemo,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {Globe2,Search,UserRound,Compass,RotateCcw,MapPin,Mountain,Anchor,Edit3} from 'lucide-react';
const CONTINENTS=[['Aurelia'],['Veyra'],['Caldris'],['Nymora'],['Ossara']];
function random(seed){let x=seed;return()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296}}
const LAND_SHAPES=[
 [[145,300],[205,220],[310,175],[405,188],[485,245],[520,315],[480,385],[430,425],[390,510],[320,555],[265,500],[225,430],[170,390]],
 [[535,570],[585,515],[655,530],[700,590],[680,675],[635,755],[580,805],[525,755],[495,675]],
 [[815,255],[875,195],[965,165],[1060,180],[1125,235],[1150,300],[1105,355],[1035,370],[985,430],[920,410],[875,350],[825,330]],
 [[1005,470],[1085,425],[1170,445],[1245,510],[1260,600],[1215,690],[1150,765],[1070,805],[1015,745],[975,665],[960,570]],
 [[1390,235],[1470,185],[1575,195],[1665,245],[1735,315],[1710,385],[1630,415],[1550,395],[1485,350],[1415,325]],
 [[1470,605],[1535,560],[1610,580],[1660,640],[1640,715],[1570,760],[1500,725]]
].map((poly,i)=>{const r=random(4200+i*83),cx=poly.reduce((a,p)=>a+p[0],0)/poly.length,cy=poly.reduce((a,p)=>a+p[1],0)/poly.length;return poly.map(([x,y])=>[cx+(x-cx)*1.08+(r()-.5)*32,cy+(y-cy)*1.08+(r()-.5)*28])}).concat((()=>{const clusters=[[650,350],[735,790],[1290,330],[1320,865],[350,700],[1780,500],[710,145],[900,915],[1850,850]];const islands=[];clusters.forEach(([cx,cy],g)=>{const r=random(9100+g*37);for(let n=0;n<4;n++){const x=cx+(r()-.5)*125,y=cy+(r()-.5)*95,rx=7+r()*12,ry=5+r()*9,sides=6+Math.floor(r()*4),poly=[];for(let k=0;k<sides;k++){const a=k*Math.PI*2/sides,rough=.72+r()*.55;poly.push([x+Math.cos(a)*rx*rough,y+Math.sin(a)*ry*rough])}islands.push(poly)}});return islands})());
const LAND_BOUNDS=LAND_SHAPES.map(poly=>({minX:Math.min(...poly.map(p=>p[0])),maxX:Math.max(...poly.map(p=>p[0])),minY:Math.min(...poly.map(p=>p[1])),maxY:Math.max(...poly.map(p=>p[1]))}));
const CONTINENT_SHAPES=[[0,1],[2],[3],[4,5]];
const TERRITORIES=[];
function Globe({select,reset}){const ref=useRef(null),controlsRef=useRef(null);useEffect(()=>{const el=ref.current,scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,el.clientWidth/el.clientHeight,.1,100);camera.position.z=3.2;const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(el.clientWidth,el.clientHeight);el.appendChild(renderer.domElement);const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.autoRotate=false;controls.minDistance=1.7;controls.maxDistance=5;controlsRef.current={camera,controls};scene.add(new THREE.AmbientLight(0xa9b9c4,1.35));const light=new THREE.DirectionalLight(0xd5e0e5,2.4);light.position.set(3,2,4);scene.add(light);const fill=new THREE.PointLight(0x718995,8);fill.position.set(-3,-1,-3);scene.add(fill);
const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;const ctx=canvas.getContext('2d');const ocean=ctx.createLinearGradient(0,0,2048,1024);ocean.addColorStop(0,'#172b35');ocean.addColorStop(.48,'#263b43');ocean.addColorStop(1,'#101e27');ctx.fillStyle=ocean;ctx.fillRect(0,0,2048,1024);
// High-detail barren planetary surface: layered mineral colour, dry basins, ridges and subtle ocean bathymetry.
LAND_SHAPES.forEach((poly,i)=>{
 ctx.beginPath();poly.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
 const g=ctx.createLinearGradient(0,poly[0][1],0,900);
 g.addColorStop(0,'#a49a83');g.addColorStop(.28,'#817a68');g.addColorStop(.62,'#625f55');g.addColorStop(1,'#414743');
 ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#aaa18d';ctx.lineWidth=4;ctx.stroke();
 ctx.save();ctx.clip();
 const noise=random(8120+i*97);
 for(let k=0;k<9500;k++){
  const x=Math.random()*2048,y=Math.random()*1024,shade=noise();
  ctx.fillStyle=shade>.52?'rgba(210,190,151,.075)':'rgba(12,20,20,.085)';
  ctx.beginPath();ctx.ellipse(x,y,2+noise()*30,1+noise()*11,noise()*Math.PI,0,Math.PI*2);ctx.fill();
 }
 // Dry mountain chains and eroded highlands.
 for(let ridge=0;ridge<7;ridge++){
  const x0=poly.reduce((a,p)=>a+p[0],0)/poly.length+(noise()-.5)*240;
  const y0=poly.reduce((a,p)=>a+p[1],0)/poly.length+(noise()-.5)*260;
  ctx.beginPath();ctx.moveTo(x0-110,y0+70);
  for(let t=0;t<=12;t++){const x=x0-110+t*19;ctx.lineTo(x,y0+Math.sin(t*.8+ridge)*22+(noise()-.5)*35)}
  ctx.strokeStyle='rgba(31,37,34,.22)';ctx.lineWidth=3+noise()*5;ctx.stroke();
  ctx.strokeStyle='rgba(213,199,166,.16)';ctx.lineWidth=1;ctx.stroke();
 }
 ctx.restore();
});
for(let i=0;i<3600;i++){
 const x=Math.random()*2048,y=Math.random()*1024;
 ctx.fillStyle=i%3?'rgba(138,158,161,.035)':'rgba(0,8,15,.10)';
 ctx.beginPath();ctx.ellipse(x,y,18+Math.random()*100,2+Math.random()*10,Math.random()*Math.PI,0,Math.PI*2);ctx.fill();
}
// Exactly 7,650 irregular administrative territories. Voronoi-like cells are clipped to the natural coastlines.
const pointInPolygon=(x,y,poly)=>{let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const xi=poly[i][0],yi=poly[i][1],xj=poly[j][0],yj=poly[j][1];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))inside=!inside}return inside};
const isLand=(x,y)=>{for(let i=0;i<LAND_SHAPES.length;i++){const b=LAND_BOUNDS[i];if(x>=b.minX&&x<=b.maxX&&y>=b.minY&&y<=b.maxY&&pointInPolygon(x,y,LAND_SHAPES[i]))return true}return false};
let candidates=[];
for(const pitch of [6.6,6.4,6.2]){
 candidates=[];const cols=Math.ceil(2048/pitch),rows=Math.ceil(1024/pitch),jitter=random(7650+Math.round(pitch*100));
 const nodes=Array.from({length:rows+1},(_,yy)=>Array.from({length:cols+1},(_,xx)=>[xx*pitch+(jitter()-.5)*.8,yy*pitch+(jitter()-.5)*.8]));
 for(let yy=0;yy<rows;yy++)for(let xx=0;xx<cols;xx++){
  const a=nodes[yy][xx],b=nodes[yy][xx+1],c=nodes[yy+1][xx+1],d=nodes[yy+1][xx],cx=(a[0]+b[0]+c[0]+d[0])/4,cy=(a[1]+b[1]+c[1]+d[1])/4;
  if(isLand(cx,cy))candidates.push([cx,cy]);
 }
 if(candidates.length>=7650)break;
}
const sites=[];
for(let i=0;i<7650;i++){const p=candidates[Math.min(candidates.length-1,Math.floor((i+.5)*candidates.length/7650))];if(p)sites.push(p)}
const bucketSize=48,buckets=new Map();
sites.forEach((p,i)=>{const key=Math.floor(p[0]/bucketSize)+','+Math.floor(p[1]/bucketSize);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(i)});
const clipHalfPlane=(poly,nx,ny,c)=>{
 const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=a[0]*nx+a[1]*ny-c,db=b[0]*nx+b[1]*ny-c,ina=da<=0,inb=db<=0;
 if(ina)out.push(a);if(ina!==inb){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}
 return out;
};
ctx.save();ctx.beginPath();LAND_SHAPES.forEach(poly=>{ctx.moveTo(poly[0][0],poly[0][1]);poly.slice(1).forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath()});ctx.clip();
sites.forEach((p,i)=>{
 const bx=Math.floor(p[0]/bucketSize),by=Math.floor(p[1]/bucketSize),near=[];
 for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){const arr=buckets.get((bx+ox)+','+(by+oy));if(arr)arr.forEach(j=>{if(j!==i){const q=sites[j],dx=q[0]-p[0],dy=q[1]-p[1];near.push([dx*dx+dy*dy,j])}})}
 near.sort((a,b)=>a[0]-b[0]);let cell=[[0,0],[2048,0],[2048,1024],[0,1024]];
 for(let k=0;k<Math.min(22,near.length)&&cell.length;k++){const q=sites[near[k][1]],nx=q[0]-p[0],ny=q[1]-p[1],c=(q[0]*q[0]+q[1]*q[1]-p[0]*p[0]-p[1]*p[1])/2;cell=clipHalfPlane(cell,nx,ny,c)}
 if(cell.length>2){ctx.beginPath();ctx.moveTo(cell[0][0],cell[0][1]);cell.slice(1).forEach(v=>ctx.lineTo(v[0],v[1]));ctx.closePath();ctx.strokeStyle='rgba(23,29,28,.82)';ctx.lineWidth=1.15;ctx.stroke()}
});
ctx.restore();
// Procedural elevation map: broad plateaus, eroded valleys, mountain ridges and coastal shelves.
const heightCanvas=document.createElement('canvas');heightCanvas.width=1024;heightCanvas.height=512;
const hctx=heightCanvas.getContext('2d'),heightImage=hctx.createImageData(1024,512);
const hash=(x,y,seed)=>{let n=(x*374761393+y*668265263+seed*1442695041)|0;n=(n^(n>>>13))*1274126177;return ((n^(n>>>16))>>>0)/4294967295};
const smooth=t=>t*t*(3-2*t);
const valueNoise=(x,y,scale,seed)=>{const gx=x/scale,gy=y/scale,ix=Math.floor(gx),iy=Math.floor(gy),fx=smooth(gx-ix),fy=smooth(gy-iy);const a=hash(ix,iy,seed),b=hash(ix+1,iy,seed),c=hash(ix,iy+1,seed),d=hash(ix+1,iy+1,seed);return (a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy};
for(let y=0;y<512;y++)for(let x=0;x<1024;x++){
 const px=x*2,py=y*2,idx=(y*1024+x)*4,land=isLand(px,py);
 let h=0;
 if(land){
  const broad=valueNoise(px,py,310,11),mid=valueNoise(px,py,112,23),fine=valueNoise(px,py,34,37),detail=valueNoise(px,py,10,53);
  const ridges=1-Math.abs(2*valueNoise(px+83,py-41,78,71)-1);
  const mountain=Math.pow(Math.max(0,(mid*.48+broad*.32+ridges*.20)-.47),1.7);
  h=.30+broad*.22+mid*.18+fine*.11+detail*.055+mountain*.62;
  h=Math.max(.20,Math.min(1,h));
 }
 const v=land?Math.round(54+h*201):Math.round(valueNoise(px,py,90,91)*13);
 heightImage.data[idx]=v;heightImage.data[idx+1]=v;heightImage.data[idx+2]=v;heightImage.data[idx+3]=255;
}
hctx.putImageData(heightImage,0,0);
const heightMap=new THREE.CanvasTexture(heightCanvas);heightMap.colorSpace=THREE.NoColorSpace;heightMap.wrapS=THREE.RepeatWrapping;heightMap.wrapT=THREE.ClampToEdgeWrapping;heightMap.anisotropy=8;
const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
const planetGroup=new THREE.Group();
const terrainMaterial=new THREE.MeshStandardMaterial({map:texture,roughness:1,metalness:0,bumpMap:heightMap,bumpScale:.032,displacementMap:heightMap,displacementScale:.052,displacementBias:-.004});
const planet=new THREE.Mesh(new THREE.SphereGeometry(1,512,256),terrainMaterial);planetGroup.add(planet);planetGroup.add(new THREE.Mesh(new THREE.SphereGeometry(1.045,64,64),new THREE.MeshBasicMaterial({color:0x71808a,side:THREE.BackSide,transparent:true,opacity:.13})));scene.add(planetGroup);
const DAY_LENGTH_SECONDS=6*60*60,ANGULAR_SPEED=(Math.PI*2)/DAY_LENGTH_SECONDS;let lastTime=Date.now(),id;const animate=()=>{id=requestAnimationFrame(animate);const now=Date.now(),delta=Math.max(0,(now-lastTime)/1000);lastTime=now;planetGroup.rotation.y=(planetGroup.rotation.y+delta*ANGULAR_SPEED)%(Math.PI*2);controls.update();renderer.render(scene,camera)};animate();const resize=new ResizeObserver(()=>{camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight)});resize.observe(el);return()=>{cancelAnimationFrame(id);resize.disconnect();controls.dispose();renderer.dispose();el.removeChild(renderer.domElement)}},[]);useEffect(()=>{if(controlsRef.current){controlsRef.current.camera.position.set(0,0,3.2);controlsRef.current.controls.reset()}},[reset]);return <div className="globe" ref={ref}><small>DRAG TO ROTATE · SCROLL TO ZOOM</small></div>}
export default function App(){const[reset,setReset]=useState(0);return <main><header><div className="brand"><Globe2/><div><b>ETERNALTERA</b><small>THE INFINITE WORLD ATLAS</small></div></div><span className="status">● PLANETARY DAY · 06:00 EARTH HOURS</span></header><section className="intro"><div><label><Compass size={14}/> NEW WORLD GENERATION</label><h1>A barren <i>world.</i></h1><p>A newly reset planet shaped by vast natural continents, rugged coastlines and deep open oceans.</p></div><strong>01<small>PLANET RESET</small></strong></section><section className="layout" style={{gridTemplateColumns:'minmax(0,1fr)'}}><section className="map"><div className="maptitle"><div><label>PLANETARY VIEW</label><h2>Surface overview · 7,650 territories</h2></div><button onClick={()=>setReset(x=>x+1)}><RotateCcw size={14}/> RESET VIEW</button></div><Globe reset={reset}/><footer>AXIAL ROTATION · 1 PLANETARY DAY = 6 EARTH HOURS <span>7,650 LAND TERRITORIES</span> BARREN PLANET · NATURAL LAND AND SEA</footer></section></section><footer className="bottom">ETERNALTERA © 2026 <span>AN INFINITE WORLD, WAITING TO BE DISCOVERED</span><span>BUILD 1.1.0</span></footer></main>}
