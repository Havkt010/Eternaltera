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
].map((poly,i)=>{const r=random(4200+i*83),cx=poly.reduce((a,p)=>a+p[0],0)/poly.length,cy=poly.reduce((a,p)=>a+p[1],0)/poly.length;const base=poly.map(([x,y])=>[cx+(x-cx)*1.08+(r()-.5)*32,cy+(y-cy)*1.08+(r()-.5)*28]);const coast=[];for(let e=0;e<base.length;e++){const a=base[e],b=base[(e+1)%base.length],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),steps=Math.max(8,Math.ceil(len/13));for(let s=0;s<steps;s++){const t=s/steps, nx=-dy/(len||1),ny=dx/(len||1),wave=Math.sin(t*Math.PI*2*3+e*2.1)*5+Math.sin(t*Math.PI*2*7+e*1.7)*2.2+(r()-.5)*2.4;coast.push([a[0]+dx*t+nx*wave,a[1]+dy*t+ny*wave])}}return coast}).concat((()=>{const clusters=[[650,350],[735,790],[1290,330],[1320,865],[350,700],[1780,500],[710,145],[900,915],[1850,850]];const islands=[];clusters.forEach(([cx,cy],g)=>{const r=random(9100+g*37);for(let n=0;n<4;n++){const x=cx+(r()-.5)*125,y=cy+(r()-.5)*95,rx=7+r()*12,ry=5+r()*9,sides=6+Math.floor(r()*4),poly=[];for(let k=0;k<sides;k++){const a=k*Math.PI*2/sides,rough=.72+r()*.55;poly.push([x+Math.cos(a)*rx*rough,y+Math.sin(a)*ry*rough])}islands.push(poly)}});return islands})());
const LAND_BOUNDS=LAND_SHAPES.map(poly=>({minX:Math.min(...poly.map(p=>p[0])),maxX:Math.max(...poly.map(p=>p[0])),minY:Math.min(...poly.map(p=>p[1])),maxY:Math.max(...poly.map(p=>p[1]))}));
const MOUNTAIN_RANGES=[[[245,285],[285,255],[330,265],[370,315],[415,335],[455,370]],[[555,620],[590,600],[625,635],[660,680]],[[855,280],[900,250],[950,260],[1000,305],[1050,315],[1095,345]],[[1000,565],[1045,535],[1090,555],[1135,605],[1180,625]],[[1430,285],[1480,250],[1530,270],[1580,315],[1640,345]],[[1500,655],[1540,625],[1580,650],[1620,690]]];
const CONTINENT_SHAPES=[[0,1],[2],[3],[4,5]];
const TERRITORIES=[];
function Globe({select,reset,layer}){const ref=useRef(null),controlsRef=useRef(null),layerRef=useRef(layer);layerRef.current=layer;useEffect(()=>{const el=ref.current,scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,el.clientWidth/el.clientHeight,.1,100);camera.position.z=3.2;const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2.5));renderer.setSize(el.clientWidth,el.clientHeight);el.appendChild(renderer.domElement);const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.autoRotate=false;controls.minDistance=1.16;controls.maxDistance=5.8;controls.zoomSpeed=1.25;controlsRef.current={camera,controls};controlsRef.current={camera,controls};scene.add(new THREE.HemisphereLight(0xc8d9df,0x302b25,1.05));scene.add(new THREE.AmbientLight(0x8fa5ae,.45));const light=new THREE.DirectionalLight(0xffe4bf,2.15);light.position.set(3,2,4);scene.add(light);const fill=new THREE.PointLight(0x8aa3ad,5);fill.position.set(-3,-1,-3);scene.add(fill);
const canvas=document.createElement('canvas');canvas.width=4096;canvas.height=2048;const ctx=canvas.getContext('2d');ctx.scale(2,2);const ocean=ctx.createLinearGradient(0,0,2048,1024);ocean.addColorStop(0,'#263e49');ocean.addColorStop(.22,'#1d3540');ocean.addColorStop(.52,'#294650');ocean.addColorStop(.78,'#192f3a');ocean.addColorStop(1,'#101f2a');ctx.fillStyle=ocean;ctx.fillRect(0,0,2048,1024);
for(let band=0;band<18;band++){ctx.beginPath();const y=band*63+18;ctx.moveTo(0,y);for(let x=0;x<=2048;x+=32)ctx.lineTo(x,y+Math.sin(x*.009+band)*9+Math.sin(x*.021-band)*4);ctx.strokeStyle=band%3===0?'rgba(125,157,157,.055)':'rgba(4,17,25,.055)';ctx.lineWidth=8+band%4*4;ctx.stroke()}
// High-detail barren planetary surface: layered mineral colour, dry basins, ridges and subtle ocean bathymetry.
LAND_SHAPES.forEach((poly,i)=>{
 ctx.beginPath();poly.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
 const centerY=poly.reduce((a,p)=>a+p[1],0)/poly.length;const climate=centerY<250?'polar':centerY<390?'cool-arid':centerY<650?'hot-arid':'polar';
 const g=ctx.createLinearGradient(0,poly[0][1],0,900);
 if(climate==='polar'){g.addColorStop(0,'#aaa99a');g.addColorStop(.24,'#929184');g.addColorStop(.62,'#777666');g.addColorStop(1,'#55594f')}else if(climate==='cool-arid'){g.addColorStop(0,'#b1a17e');g.addColorStop(.25,'#9c8b69');g.addColorStop(.58,'#81775c');g.addColorStop(1,'#5d6254')}else{g.addColorStop(0,'#c1a071');g.addColorStop(.2,'#ad8c5e');g.addColorStop(.48,'#927653');g.addColorStop(.72,'#7e7258');g.addColorStop(1,'#626552')}
 ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#c4b28d';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='rgba(228,205,161,.22)';ctx.lineWidth=12;ctx.stroke();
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
 // Clearly defined mountain systems: dark foothills, bright ridgelines and jagged peaks.
 MOUNTAIN_RANGES.forEach((range,ri)=>{if(ri===i||((i>=6)&&ri===Math.floor(i/2))) {ctx.beginPath();range.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle='rgba(35,39,35,.52)';ctx.lineWidth=18;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();ctx.beginPath();range.forEach(([x,y],j)=>j?ctx.lineTo(x-3,y-8):ctx.moveTo(x-3,y-8));ctx.strokeStyle='rgba(205,193,164,.72)';ctx.lineWidth=5;ctx.stroke();range.forEach(([x,y],j)=>{if(j>0&&j<range.length-1){ctx.beginPath();ctx.moveTo(x-10,y+8);ctx.lineTo(x,y-13);ctx.lineTo(x+11,y+8);ctx.closePath();ctx.fillStyle='rgba(190,184,160,.48)';ctx.fill()}})}});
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
// Nested administrative units: districts contain territories, regionals contain districts, pacts contain regionals.
const makeGroups=(count,min,max,seed)=>{const r=random(seed),ids=new Array(count);let cursor=0,group=0;while(cursor<count){let size=min+Math.floor(r()*(max-min+1));const remaining=count-cursor;if(remaining-size>0&&remaining-size<min)size=remaining-min;size=Math.min(size,remaining);for(let j=cursor;j<cursor+size;j++)ids[j]=group;cursor+=size;group++}return {ids,count:group}};
const districtGroups=makeGroups(sites.length,2,10,12031);
const regionalGroups=makeGroups(districtGroups.count,2,15,12032);
const pactGroups=makeGroups(regionalGroups.count,3,9,12033);
const districtOf=sites.map((_,i)=>districtGroups.ids[i]);
const regionalOf=sites.map((_,i)=>regionalGroups.ids[districtOf[i]]);
const pactOf=sites.map((_,i)=>pactGroups.ids[regionalOf[i]]);

const bucketSize=48,buckets=new Map();
sites.forEach((p,i)=>{const key=Math.floor(p[0]/bucketSize)+','+Math.floor(p[1]/bucketSize);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(i)});
const clipHalfPlane=(poly,nx,ny,c)=>{
 const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=a[0]*nx+a[1]*ny-c,db=b[0]*nx+b[1]*ny-c,ina=da<=0,inb=db<=0;
 if(ina)out.push(a);if(ina!==inb){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}
 return out;
};
ctx.save();ctx.beginPath();LAND_SHAPES.forEach(poly=>{ctx.moveTo(poly[0][0],poly[0][1]);poly.slice(1).forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath()});ctx.clip();
const sharedEdges=new Map();
sites.forEach((p,i)=>{
 const bx=Math.floor(p[0]/bucketSize),by=Math.floor(p[1]/bucketSize),near=[];
 for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){const arr=buckets.get((bx+ox)+','+(by+oy));if(arr)arr.forEach(j=>{if(j!==i){const q=sites[j],dx=q[0]-p[0],dy=q[1]-p[1];near.push([dx*dx+dy*dy,j])}})}
 near.sort((a,b)=>a[0]-b[0]);let cell=[[0,0],[2048,0],[2048,1024],[0,1024]];
 for(let k=0;k<Math.min(22,near.length)&&cell.length;k++){const q=sites[near[k][1]],nx=q[0]-p[0],ny=q[1]-p[1],c=(q[0]*q[0]+q[1]*q[1]-p[0]*p[0]-p[1]*p[1])/2;cell=clipHalfPlane(cell,nx,ny,c)}
 if(cell.length>2){
  for(let e=0;e<cell.length;e++){const a=cell[e],b=cell[(e+1)%cell.length];const ax=Math.round(a[0]*10)/10,ay=Math.round(a[1]*10)/10,bx=Math.round(b[0]*10)/10,by=Math.round(b[1]*10)/10;const ka=ax+','+ay,kb=bx+','+by,key=ka<kb?ka+'|'+kb:kb+'|'+ka;if(!sharedEdges.has(key))sharedEdges.set(key,{a,b,sites:[]});sharedEdges.get(key).sites.push(i)}
  // Administrative borders are rendered on separate zoom-aware overlay layers.
 }
});

ctx.restore();
// Procedural elevation map: broad plateaus, eroded valleys, mountain ridges and coastal shelves.
const heightCanvas=document.createElement('canvas');heightCanvas.width=2048;heightCanvas.height=1024;
const hctx=heightCanvas.getContext('2d'),heightImage=hctx.createImageData(2048,1024);
const hash=(x,y,seed)=>{let n=(x*374761393+y*668265263+seed*1442695041)|0;n=(n^(n>>>13))*1274126177;return ((n^(n>>>16))>>>0)/4294967295};
const smooth=t=>t*t*(3-2*t);
const valueNoise=(x,y,scale,seed)=>{const gx=x/scale,gy=y/scale,ix=Math.floor(gx),iy=Math.floor(gy),fx=smooth(gx-ix),fy=smooth(gy-iy);const a=hash(ix,iy,seed),b=hash(ix+1,iy,seed),c=hash(ix,iy+1,seed),d=hash(ix+1,iy+1,seed);return (a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy};
for(let y=0;y<1024;y++)for(let x=0;x<2048;x++){
 const px=x,py=y,idx=(y*2048+x)*4,land=isLand(px,py);
 let h=0;
 if(land){
  const broad=valueNoise(px,py,310,11),fine=valueNoise(px,py,54,37),detail=valueNoise(px,py,13,53);
  // Broad low-relief plains with height concentrated along mapped mountain belts.
  let mountain=0;MOUNTAIN_RANGES.forEach(range=>{for(let k=0;k<range.length-1;k++){const [ax,ay]=range[k],[bx,by]=range[k+1],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy))),dist=Math.hypot(px-(ax+t*dx),py-(ay+t*dy));mountain=Math.max(mountain,Math.exp(-(dist*dist)/(2*24*24)))}});
  // Elevation is tied to distance from the actual coastline: shallow shelves rise
  // gradually into low coastal plains, inland plateaus and mountain systems.
  let coastDistance=999;for(const poly of LAND_SHAPES){for(let k=0;k<poly.length;k++){const [ax,ay]=poly[k],[bx,by]=poly[(k+1)%poly.length],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1)));coastDistance=Math.min(coastDistance,Math.hypot(px-(ax+t*dx),py-(ay+t*dy)))}}
  const inland=smooth(Math.min(1,coastDistance/170));
  const plateau=Math.max(0,broad-.43)*.19;
  const valley=Math.max(0,.38-fine)*.045;
  h=.12+inland*.23+broad*.11+fine*.045+detail*.014+plateau-valley+mountain*.58;
  h=Math.max(.10,Math.min(1,h));
 }
 const v=land?Math.round(54+h*201):Math.round(valueNoise(px,py,90,91)*13);
 heightImage.data[idx]=v;heightImage.data[idx+1]=v;heightImage.data[idx+2]=v;heightImage.data[idx+3]=255;
}
hctx.putImageData(heightImage,0,0);
const heightMap=new THREE.CanvasTexture(heightCanvas);heightMap.colorSpace=THREE.NoColorSpace;heightMap.wrapS=THREE.RepeatWrapping;heightMap.wrapT=THREE.ClampToEdgeWrapping;heightMap.anisotropy=16;
const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=16;
const planetGroup=new THREE.Group();
const terrainMaterial=new THREE.MeshStandardMaterial({map:texture,roughness:.96,metalness:0,bumpMap:heightMap,bumpScale:.065,displacementMap:heightMap,displacementScale:.065,displacementBias:-.012});
const planet=new THREE.Mesh(new THREE.SphereGeometry(1,512,256),terrainMaterial);planetGroup.add(planet);
// Administrative borders are independent transparent layers, revealed progressively as the player zooms in.
const makeBorderTexture=(draw)=>{const c=document.createElement('canvas');c.width=2048;c.height=1024;const g=c.getContext('2d');draw(g);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;return t};
const drawEdges=(g,predicate,color,width)=>{g.beginPath();sharedEdges.forEach(edge=>{if(edge.sites.length<2)return;const a=edge.sites[0],b=edge.sites[1];if(predicate(a,b)){g.moveTo(edge.a[0],edge.a[1]);g.lineTo(edge.b[0],edge.b[1])}});g.strokeStyle=color;g.lineWidth=width;g.lineJoin='round';g.stroke()};
const borderLayers=[
 {distance:3.8,radius:1.001,texture:makeBorderTexture(g=>drawEdges(g,()=>true,'rgba(20,28,27,.9)',1.15))},
 {distance:3.25,radius:1.002,texture:makeBorderTexture(g=>drawEdges(g,(a,b)=>districtOf[a]!==districtOf[b],'rgba(109,190,207,.98)',2.1))},
 {distance:2.65,radius:1.003,texture:makeBorderTexture(g=>drawEdges(g,(a,b)=>regionalOf[a]!==regionalOf[b],'rgba(231,183,92,1)',3.3))},
 {distance:2.15,radius:1.004,texture:makeBorderTexture(g=>drawEdges(g,(a,b)=>pactOf[a]!==pactOf[b],'rgba(226,112,104,1)',5))}
].map(layer=>{const mesh=new THREE.Mesh(new THREE.SphereGeometry(layer.radius,512,256),new THREE.MeshBasicMaterial({map:layer.texture,displacementMap:heightMap,displacementScale:.065,displacementBias:-.012,transparent:true,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:THREE.FrontSide}));mesh.visible=false;planetGroup.add(mesh);return {...layer,mesh}});
// Thin, sparse weather systems: high-altitude cloud wisps over a dry, cold atmosphere.
// Geographic data overlays: fictional district/resource/volcano coordinates on the same equirectangular atlas.
const overlayCanvas=(draw)=>{const c=document.createElement('canvas');c.width=2048;c.height=1024;const g=c.getContext('2d');draw(g);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;return t};
const districtPins=[{name:'AURELIA BASIN',x:330,y:380},{name:'VEYRA HIGHLANDS',x:610,y:650},{name:'CALDRIS RIFT',x:970,y:300},{name:'NYMORA SHELF',x:1110,y:610},{name:'OSSARA ESCARPMENT',x:1550,y:310},{name:'SABLE EXPANSE',x:420,y:450}];
const volcanoPins=[{name:'KHARON',x:1000,y:300},{name:'VEYRA CALDERA',x:620,y:620},{name:'ASHEN CROWN',x:1570,y:300},{name:'NYMORA SHIELD',x:1100,y:590}];
const makePin=(g,x,y,color,label)=>{g.save();g.shadowColor=color;g.shadowBlur=14;g.fillStyle=color;g.beginPath();g.arc(x,y,8,0,Math.PI*2);g.fill();g.shadowBlur=0;g.strokeStyle='#111b20';g.lineWidth=3;g.stroke();g.font='bold 15px Arial';g.lineWidth=4;g.strokeStyle='rgba(9,17,21,.9)';g.strokeText(label,x+13,y-9);g.fillStyle='#f2e8d4';g.fillText(label,x+13,y-9);g.restore()};
const climateOverlay=overlayCanvas(g=>{[[260,360,230,'rgba(203,174,111,.22)'],[600,630,190,'rgba(119,157,173,.24)'],[1000,330,240,'rgba(194,117,75,.27)'],[1120,600,190,'rgba(190,153,105,.20)'],[1550,330,220,'rgba(164,137,106,.22)']].forEach(([x,y,r,color])=>{const q=g.createRadialGradient(x,y,8,x,y,r);q.addColorStop(0,color);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)})});
const districtOverlay=overlayCanvas(g=>districtPins.forEach(p=>makePin(g,p.x,p.y,'#e6c58c',p.name)));
const resourceOverlay=overlayCanvas(g=>{const resources=[['Fe · Cu · Si',330,380],['Ni · Co · REE',610,650],['Li · Geothermal',970,300],['Ti · Salt',1110,610],['U · Basalt',1550,310],['Phosphate · He-3',420,450]];resources.forEach(([label,x,y])=>{g.fillStyle='rgba(16,27,31,.88)';g.fillRect(x-6,y-20,150,28);g.strokeStyle='#c2a675';g.strokeRect(x-6,y-20,150,28);g.fillStyle='#f0d49e';g.font='bold 13px Arial';g.fillText(label,x,y)})});
const volcanoOverlay=overlayCanvas(g=>volcanoPins.forEach(p=>{g.save();g.fillStyle='#e77d5e';g.shadowColor='#f05e3d';g.shadowBlur=18;g.beginPath();g.moveTo(p.x,p.y-13);g.lineTo(p.x-11,p.y+9);g.lineTo(p.x+11,p.y+9);g.closePath();g.fill();g.shadowBlur=0;g.strokeStyle='#241b18';g.lineWidth=3;g.stroke();g.fillStyle='#ffe0c5';g.font='bold 14px Arial';g.lineWidth=4;g.strokeStyle='rgba(9,17,21,.9)';g.strokeText(p.name,p.x+15,p.y+3);g.fillText(p.name,p.x+15,p.y+3);g.restore()}));
const overlayLayers=[['CLIMATE',climateOverlay],['DISTRICTS',districtOverlay],['RESOURCES',resourceOverlay],['VOLCANOES',volcanoOverlay]].map(([name,tex])=>{const mesh=new THREE.Mesh(new THREE.SphereGeometry(1.006,512,256),new THREE.MeshBasicMaterial({map:tex,displacementMap:heightMap,displacementScale:.065,displacementBias:-.012,transparent:true,depthTest:true,depthWrite:false,side:THREE.FrontSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));mesh.visible=false;planetGroup.add(mesh);return {name,mesh}});
const cloudCanvas=document.createElement('canvas');cloudCanvas.width=1024;cloudCanvas.height=512;const cctx=cloudCanvas.getContext('2d');cctx.clearRect(0,0,1024,512);for(let n=0;n<180;n++){const x=Math.random()*1024,y=Math.random()*512,grad=cctx.createRadialGradient(x,y,1,x,y,12+Math.random()*34);grad.addColorStop(0,'rgba(205,215,214,.18)');grad.addColorStop(1,'rgba(205,215,214,0)');cctx.fillStyle=grad;cctx.beginPath();cctx.ellipse(x,y,22+Math.random()*55,2+Math.random()*8,Math.random()*.3,0,Math.PI*2);cctx.fill()}const cloudTexture=new THREE.CanvasTexture(cloudCanvas);cloudTexture.colorSpace=THREE.SRGBColorSpace;const clouds=new THREE.Mesh(new THREE.SphereGeometry(1.009,256,128),new THREE.MeshBasicMaterial({map:cloudTexture,transparent:true,opacity:.38,depthWrite:false}));planetGroup.add(clouds);
planetGroup.add(new THREE.Mesh(new THREE.SphereGeometry(1.028,96,96),new THREE.MeshBasicMaterial({color:0x8eb8c9,side:THREE.BackSide,transparent:true,opacity:.12})));scene.add(planetGroup);
const DAY_LENGTH_SECONDS=6*60*60,ANGULAR_SPEED=(Math.PI*2)/DAY_LENGTH_SECONDS;let lastTime=Date.now(),id;const animate=()=>{id=requestAnimationFrame(animate);const now=Date.now(),delta=Math.max(0,(now-lastTime)/1000);lastTime=now;planetGroup.rotation.y=(planetGroup.rotation.y+delta*ANGULAR_SPEED)%(Math.PI*2);clouds.rotation.y=(clouds.rotation.y+delta*ANGULAR_SPEED*1.18)%(Math.PI*2);controls.update();const zoomDistance=camera.position.distanceTo(controls.target);borderLayers.forEach(layer=>{layer.mesh.visible=zoomDistance<=layer.distance});overlayLayers.forEach(item=>{item.mesh.visible=item.name===layerRef.current});renderer.render(scene,camera)};animate();const resize=new ResizeObserver(()=>{camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight)});resize.observe(el);return()=>{cancelAnimationFrame(id);resize.disconnect();controls.dispose();renderer.dispose();el.removeChild(renderer.domElement)}},[]);useEffect(()=>{if(controlsRef.current){controlsRef.current.camera.position.set(0,0,3.2);controlsRef.current.controls.reset()}},[reset]);return <div className="globe" ref={ref}><small>DRAG TO ROTATE · SCROLL TO ZOOM</small></div>}
const WORLD_DISTRICTS=[{name:'Aurelia Basin',continent:'Aurelia',temp:'34°C',climate:'Hot desert',resource:'Iron, copper, silica',volcano:'Dormant'},{name:'Veyra Highlands',continent:'Veyra',temp:'12°C',climate:'Cold steppe',resource:'Nickel, cobalt, rare earths',volcano:'Active'},{name:'Caldris Rift',continent:'Caldris',temp:'41°C',climate:'Hyper-arid',resource:'Lithium, geothermal energy',volcano:'Active'},{name:'Nymora Shelf',continent:'Nymora',temp:'26°C',climate:'Arid coastal',resource:'Titanium, salt, offshore minerals',volcano:'Dormant'},{name:'Ossara Escarpment',continent:'Ossara',temp:'19°C',climate:'Highland desert',resource:'Uranium, iron, basalt',volcano:'Extinct'},{name:'Sable Expanse',continent:'Aurelia',temp:'46°C',climate:'Extreme desert',resource:'Silica, phosphate, helium-3',volcano:'Dormant'}];
const VOLCANOES=[{name:'Mount Kharon',region:'Caldris Rift',status:'ACTIVE',elevation:'4,820 m'},{name:'Veyra Caldera',region:'Veyra Highlands',status:'DORMANT',elevation:'3,640 m'},{name:'Ashen Crown',region:'Ossara Escarpment',status:'ACTIVE',elevation:'5,110 m'},{name:'Nymora Shield',region:'Nymora Shelf',status:'EXTINCT',elevation:'2,270 m'}];
export default function App(){const[reset,setReset]=useState(0),[tab,setTab]=useState('CLIMATE'),[selected,setSelected]=useState(0);const d=WORLD_DISTRICTS[selected];const tabs=['CLIMATE','DISTRICTS','RESOURCES','VOLCANOES'];return <main><header><div className="brand"><Globe2/><div><b>ETERNALTERA</b><small>THE INFINITE WORLD ATLAS</small></div></div><span className="status">● PLANETARY DAY · 06:00 EARTH HOURS</span></header><section className="intro"><div><label><Compass size={14}/> NEW WORLD GENERATION</label><h1>A barren <i>world.</i></h1><p>A desolate terrestrial planet with mineral deserts, fractured highlands, volcanic belts and a thin atmospheric envelope.</p></div><strong>01<small>PLANET RESET</small></strong></section><section className="layout" style={{gridTemplateColumns:'minmax(0,1fr)'}}><section className="map"><div className="maptitle"><div><label>PLANETARY VIEW</label><h2>Surface overview · 7,650 territories</h2></div><button onClick={()=>setReset(x=>x+1)}><RotateCcw size={14}/> RESET VIEW</button></div><Globe reset={reset} layer={tab}/><footer>AXIAL ROTATION · 1 PLANETARY DAY = 6 EARTH HOURS <span>7,650 LAND TERRITORIES</span> DISTRICT 2–10 TERRITORIES · REGIONAL 2–15 DISTRICTS · PACT 3–9 REGIONALS · LOW PLAINS · MOUNTAIN RANGES · THIN ATMOSPHERE</footer></section></section><section style={{marginTop:22,display:'grid',gridTemplateColumns:'minmax(0,1.7fr) minmax(280px,1fr)',gap:14,color:'#d7dfe0'}}><div style={{border:'1px solid #34464b',background:'#101a1f',padding:18}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,flexWrap:'wrap'}}><div><small style={{color:'#8da3a7',letterSpacing:2}}>PLANETARY DATA LAYERS</small><h2 style={{fontSize:20,margin:'7px 0 14px'}}>Surface intelligence</h2></div><span style={{fontSize:10,color:'#8eb8c9',border:'1px solid #405a63',padding:'6px 9px'}}>THIN ATMOSPHERE · 0.18 BAR</span></div><nav style={{display:'flex',gap:7,flexWrap:'wrap',marginBottom:16}}>{tabs.map(t=><button key={t} onClick={()=>setTab(t)} style={{background:tab===t?'#c2a675':'#1b292e',color:tab===t?'#111a1d':'#aebdc0',border:'1px solid #46565a',padding:'8px 12px',fontSize:10,letterSpacing:1,cursor:'pointer'}}>{t}</button>)}</nav>{tab==='CLIMATE'&&<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))',gap:9}}>{[{v:'−68°C',l:'POLAR MINIMUM'},{v:'46°C',l:'EQUATORIAL MAX'},{v:'−11°C',l:'GLOBAL MEAN'},{v:'0.18 bar',l:'SURFACE PRESSURE'}].map(x=><div key={x.l} style={{background:'#1a282d',padding:13,borderLeft:'2px solid #b99a67'}}><b style={{fontSize:21,color:'#e0c18c'}}>{x.v}</b><small style={{display:'block',fontSize:9,color:'#91a3a5',marginTop:5,letterSpacing:1}}>{x.l}</small></div>)}<div style={{gridColumn:'1/-1',padding:'10px 12px',background:'linear-gradient(90deg,#7b9da5,#c2b58c,#bd754f,#8f5548)',color:'#152025',fontSize:10,fontWeight:700,letterSpacing:1}}>POLAR FROST → COLD STEPPE → ARID DESERT → HYPER-ARID BASIN</div></div>}{tab==='DISTRICTS'&&<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))',gap:8}}>{WORLD_DISTRICTS.map((x,i)=><button key={x.name} onClick={()=>setSelected(i)} style={{textAlign:'left',padding:12,background:selected===i?'#34464a':'#1a282d',border:'1px solid '+(selected===i?'#c2a675':'#35474c'),color:'#dce3e2',cursor:'pointer'}}><b style={{display:'block',fontSize:12}}>{String(i+1).padStart(2,'0')} · {x.name}</b><small style={{color:'#93a7aa'}}>{x.continent} · {x.temp} · {x.climate}</small></button>)}</div>}{tab==='RESOURCES'&&<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))',gap:9}}>{WORLD_DISTRICTS.map(x=><div key={x.name} style={{padding:12,background:'#1a282d',border:'1px solid #35474c'}}><b style={{fontSize:12}}>{x.name}</b><p style={{fontSize:11,color:'#b9c6c5',margin:'7px 0 0'}}>{x.resource}</p></div>)}</div>}{tab==='VOLCANOES'&&<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))',gap:9}}>{VOLCANOES.map(v=><div key={v.name} style={{padding:12,background:'#1a282d',border:'1px solid #35474c'}}><b style={{fontSize:12}}>▲ {v.name}</b><small style={{display:'block',color:v.status==='ACTIVE'?'#e18b70':'#d0b77d',marginTop:7,letterSpacing:1}}>{v.status} VOLCANO</small><small style={{display:'block',color:'#93a7aa',marginTop:4}}>{v.region} · {v.elevation}</small></div>)}</div>}</div><aside style={{border:'1px solid #34464b',background:'#101a1f',padding:18}}><small style={{color:'#8da3a7',letterSpacing:2}}>SELECTED DISTRICT</small><h2 style={{fontSize:20,margin:'8px 0 3px'}}>{d.name}</h2><small style={{color:'#8fa5a8'}}>{d.continent.toUpperCase()} CONTINENT</small><div style={{height:1,background:'#34464b',margin:'15px 0'}}/>{[['SURFACE TEMPERATURE',d.temp],['CLIMATE',d.climate],['PRIMARY RESOURCES',d.resource],['VOLCANIC ACTIVITY',d.volcano]].map(([k,v])=><div key={k} style={{marginBottom:14}}><small style={{display:'block',fontSize:9,color:'#82989c',letterSpacing:1,marginBottom:4}}>{k}</small><span style={{fontSize:12,color:'#e0c18c'}}>{v}</span></div>)}<div style={{marginTop:16,padding:11,background:'#1a282d',fontSize:10,color:'#9fb0b1',lineHeight:1.6}}>ADMINISTRATIVE HIERARCHY<br/>DISTRICT: 2–10 TERRITORIES<br/>REGIONAL: 2–15 DISTRICTS<br/>PACT: 3–9 REGIONALS</div></aside></section><footer className="bottom">ETERNALTERA © 2026 <span>AN INFINITE WORLD, WAITING TO BE DISCOVERED</span><span>BUILD 1.3.0</span></footer></main>}
