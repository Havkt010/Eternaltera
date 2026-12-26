import React,{useEffect,useMemo,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {Globe2,Search,UserRound,Compass,RotateCcw,MapPin,Mountain,Anchor,Edit3} from 'lucide-react';
const CONTINENTS=['Aurelia','Veyra','Caldris','Nymora','Ossara','Teren'];
const TERRITORY_COUNT=1000;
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
const CONTINENT_SHAPES=[[0],[1],[2],[3],[4],[5]];
const TERRITORIES=[];
function Globe({select,reset,layer}){const ref=useRef(null),controlsRef=useRef(null),layerRef=useRef(layer);layerRef.current=layer;useEffect(()=>{const el=ref.current,scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,el.clientWidth/el.clientHeight,.1,100);camera.position.z=3.2;const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2.5));renderer.setSize(el.clientWidth,el.clientHeight);el.appendChild(renderer.domElement);const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.autoRotate=false;controls.minDistance=1.16;controls.maxDistance=5.8;controls.zoomSpeed=1.25;controlsRef.current={camera,controls};controlsRef.current={camera,controls};scene.add(new THREE.HemisphereLight(0xc8d9df,0x302b25,1.05));scene.add(new THREE.AmbientLight(0x8fa5ae,.45));const light=new THREE.DirectionalLight(0xffe4bf,2.15);light.position.set(3,2,4);scene.add(light);const fill=new THREE.PointLight(0x8aa3ad,5);fill.position.set(-3,-1,-3);scene.add(fill);
const canvas=document.createElement('canvas');canvas.width=4096;canvas.height=2048;const ctx=canvas.getContext('2d');ctx.scale(2,2);const ocean=ctx.createLinearGradient(0,0,2048,1024);ocean.addColorStop(0,'#263e49');ocean.addColorStop(.22,'#1d3540');ocean.addColorStop(.52,'#294650');ocean.addColorStop(.78,'#192f3a');ocean.addColorStop(1,'#101f2a');ctx.fillStyle=ocean;ctx.fillRect(0,0,2048,1024);
for(let band=0;band<18;band++){ctx.beginPath();const y=band*63+18;ctx.moveTo(0,y);for(let x=0;x<=2048;x+=32)ctx.lineTo(x,y+Math.sin(x*.009+band)*9+Math.sin(x*.021-band)*4);ctx.strokeStyle=band%3===0?'rgba(125,157,157,.055)':'rgba(4,17,25,.055)';ctx.lineWidth=8+band%4*4;ctx.stroke()}
// High-detail barren planetary surface: layered mineral colour, dry basins, ridges and subtle ocean bathymetry.
LAND_SHAPES.forEach((poly,i)=>{
 ctx.beginPath();poly.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
 const centerY=poly.reduce((a,p)=>a+p[1],0)/poly.length;const climate=centerY<250?'polar':centerY<390?'cool-arid':centerY<650?'hot-arid':'polar';
 const g=ctx.createLinearGradient(0,poly[0][1],0,900);
 if(climate==='polar'){g.addColorStop(0,'#9da99a');g.addColorStop(.24,'#84977d');g.addColorStop(.62,'#71856b');g.addColorStop(1,'#65765e')}else if(climate==='cool-arid'){g.addColorStop(0,'#a9ad7c');g.addColorStop(.25,'#929d70');g.addColorStop(.58,'#7c9067');g.addColorStop(1,'#647d62')}else{g.addColorStop(0,'#b3ad78');g.addColorStop(.2,'#a4a36e');g.addColorStop(.48,'#8f9865');g.addColorStop(.72,'#7b8b60');g.addColorStop(1,'#637b5c')}
 ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#c4b28d';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='rgba(228,205,161,.22)';ctx.lineWidth=12;ctx.stroke();
 ctx.save();ctx.clip();
 const noise=random(8120+i*97);
 for(let k=0;k<9500;k++){
  const x=Math.random()*2048,y=Math.random()*1024,shade=noise();
  ctx.fillStyle=shade>.52?'rgba(210,190,151,.075)':'rgba(12,20,20,.085)';
  ctx.beginPath();ctx.ellipse(x,y,2+noise()*30,1+noise()*11,noise()*Math.PI,0,Math.PI*2);ctx.fill();
 }
 // Initial world map uses broad, low-relief continental surfaces.
 ctx.restore();
});
for(let i=0;i<3600;i++){
 const x=Math.random()*2048,y=Math.random()*1024;
 ctx.fillStyle=i%3?'rgba(138,158,161,.035)':'rgba(0,8,15,.10)';
 ctx.beginPath();ctx.ellipse(x,y,18+Math.random()*100,2+Math.random()*10,Math.random()*Math.PI,0,Math.PI*2);ctx.fill();
}
// Names of the six primary continents.
ctx.save();ctx.textAlign='center';ctx.font='bold 22px Arial';ctx.fillStyle='rgba(25,43,31,.78)';
[['AURELIA',330,345],['VEYRA',600,650],['CALDRIS',980,300],['NYMORA',1110,610],['OSSARA',1550,305],['TEREN',1560,670]].forEach(([name,x,y])=>{ctx.shadowColor='rgba(235,231,190,.45)';ctx.shadowBlur=4;ctx.fillText(name,x,y)});ctx.restore();
// Exactly 1,000 irregular land territories across six continents and island chains. Voronoi-like cells are clipped to the natural coastlines.
const pointInPolygon=(x,y,poly)=>{let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const xi=poly[i][0],yi=poly[i][1],xj=poly[j][0],yj=poly[j][1];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))inside=!inside}return inside};
const isLand=(x,y)=>{for(let i=0;i<LAND_SHAPES.length;i++){const b=LAND_BOUNDS[i];if(x>=b.minX&&x<=b.maxX&&y>=b.minY&&y<=b.maxY&&pointInPolygon(x,y,LAND_SHAPES[i]))return true}return false};
let candidates=[];
for(const pitch of [18,17,16]){
 candidates=[];const cols=Math.ceil(2048/pitch),rows=Math.ceil(1024/pitch),jitter=random(1000+Math.round(pitch*100));
 const nodes=Array.from({length:rows+1},(_,yy)=>Array.from({length:cols+1},(_,xx)=>[xx*pitch+(jitter()-.5)*.8,yy*pitch+(jitter()-.5)*.8]));
 for(let yy=0;yy<rows;yy++)for(let xx=0;xx<cols;xx++){
  const a=nodes[yy][xx],b=nodes[yy][xx+1],c=nodes[yy+1][xx+1],d=nodes[yy+1][xx],cx=(a[0]+b[0]+c[0]+d[0])/4,cy=(a[1]+b[1]+c[1]+d[1])/4;
  if(isLand(cx,cy))candidates.push([cx,cy]);
 }
 if(candidates.length>=7650)break;
}
const sites=[];
for(let i=0;i<TERRITORY_COUNT;i++){const p=candidates[Math.min(candidates.length-1,Math.floor((i+.5)*candidates.length/TERRITORY_COUNT))];if(p)sites.push(p)}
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
const sharedEdges=new Map();const territoryData=[];
sites.forEach((p,i)=>{
 const bx=Math.floor(p[0]/bucketSize),by=Math.floor(p[1]/bucketSize),near=[];
 for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){const arr=buckets.get((bx+ox)+','+(by+oy));if(arr)arr.forEach(j=>{if(j!==i){const q=sites[j],dx=q[0]-p[0],dy=q[1]-p[1];near.push([dx*dx+dy*dy,j])}})}
 near.sort((a,b)=>a[0]-b[0]);let cell=[[0,0],[2048,0],[2048,1024],[0,1024]];
 for(let k=0;k<Math.min(22,near.length)&&cell.length;k++){const q=sites[near[k][1]],nx=q[0]-p[0],ny=q[1]-p[1],c=(q[0]*q[0]+q[1]*q[1]-p[0]*p[0]-p[1]*p[1])/2;cell=clipHalfPlane(cell,nx,ny,c)}
 if(cell.length>2){
  let twiceArea=0;for(let z=0;z<cell.length;z++){const u=cell[z],v=cell[(z+1)%cell.length];twiceArea+=u[0]*v[1]-v[0]*u[1]}
  const shapeIndex=LAND_SHAPES.findIndex(poly=>pointInPolygon(p[0],p[1],poly));
  const territoryIndex=territoryData.length;
  territoryData.push({id:territoryIndex+1,site:p,planarArea:Math.abs(twiceArea)/2,shapeIndex});
  for(let e=0;e<cell.length;e++){const a=cell[e],b=cell[(e+1)%cell.length];const ax=Math.round(a[0]*10)/10,ay=Math.round(a[1]*10)/10,bx=Math.round(b[0]*10)/10,by=Math.round(b[1]*10)/10;const ka=ax+','+ay,kb=bx+','+by,key=ka<kb?ka+'|'+kb:kb+'|'+ka;if(!sharedEdges.has(key))sharedEdges.set(key,{a,b,sites:[]});sharedEdges.get(key).sites.push(i)}
  // Administrative borders are rendered on separate zoom-aware overlay layers.
 }
});

ctx.restore();
 const territoryCounters=Array(6).fill(0);let islandCounter=0;
 const polygonArea=poly=>{let a=0;for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length];a+=p[0]*q[1]-q[0]*p[1]}return Math.abs(a)/2};
 const totalPlanarArea=territoryData.reduce((sum,t)=>sum+t.planarArea,0);
 const landShare=Math.min(.85,LAND_SHAPES.reduce((sum,poly)=>sum+polygonArea(poly),0)/(2048*1024));
 const estimatedLandArea=4*Math.PI*6371*6371*landShare;
 territoryData.forEach(t=>{if(t.shapeIndex>=0&&t.shapeIndex<6){territoryCounters[t.shapeIndex]++;t.name=CONTINENTS[t.shapeIndex]+' '+String(territoryCounters[t.shapeIndex]).padStart(3,'0')}else{islandCounter++;t.name='Archipelago Isle '+String(islandCounter).padStart(3,'0')}
 t.areaKm2=Math.round(estimatedLandArea*t.planarArea/Math.max(1,totalPlanarArea))});
 // Flat barren-world surface: land has uniform elevation and no terrain displacement.
 const heightCanvas=document.createElement('canvas');heightCanvas.width=2048;heightCanvas.height=1024;
 const hctx=heightCanvas.getContext('2d'),heightImage=hctx.createImageData(2048,1024);
 for(let y=0;y<1024;y++)for(let x=0;x<2048;x++){const idx=(y*2048+x)*4,v=isLand(x,y)?118:8;heightImage.data[idx]=v;heightImage.data[idx+1]=v;heightImage.data[idx+2]=v;heightImage.data[idx+3]=255}
 hctx.putImageData(heightImage,0,0);
 const heightMap=new THREE.CanvasTexture(heightCanvas);heightMap.colorSpace=THREE.NoColorSpace;heightMap.wrapS=THREE.RepeatWrapping;heightMap.wrapT=THREE.ClampToEdgeWrapping;heightMap.anisotropy=16;
 const sealHorizontalSeam=(target)=>{const w=target.width,h=target.height,ctx=target.getContext('2d'),img=ctx.getImageData(0,0,w,h),d=img.data;for(let y=0;y<h;y++){const a=(y*w)*4,b=(y*w+w-1)*4;for(let k=0;k<4;k++){const v=Math.round((d[a+k]+d[b+k])/2);d[a+k]=v;d[b+k]=v}}ctx.putImageData(img,0,0)};sealHorizontalSeam(canvas);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.ClampToEdgeWrapping;texture.anisotropy=16;
const planetGroup=new THREE.Group();
const terrainMaterial=new THREE.MeshStandardMaterial({map:texture,roughness:.96,metalness:0,bumpMap:heightMap,bumpScale:0,displacementMap:heightMap,displacementScale:0,displacementBias:0});
// Truncate both ends of the sphere into broad, flat polar caps so map cells and
// boundary lines terminate on a circular rim instead of converging to a point.
const POLAR_CUT=.20,makePolarGeometry=(radius=1,width=512,height=256)=>new THREE.SphereGeometry(radius,width,height,0,Math.PI*2,POLAR_CUT,Math.PI-POLAR_CUT);
const planet=new THREE.Mesh(makePolarGeometry(1,512,256),terrainMaterial);planetGroup.add(planet);
const capRadius=Math.sin(POLAR_CUT),capY=Math.cos(POLAR_CUT);
const addPolarCap=(north)=>{const cap=new THREE.Mesh(new THREE.CircleGeometry(capRadius,512),new THREE.MeshStandardMaterial({color:north?0x263e49:0x101f2a,roughness:.98,metalness:0,side:THREE.DoubleSide}));cap.rotation.x=north?-Math.PI/2:Math.PI/2;cap.position.y=north?capY:-capY;planetGroup.add(cap)};
addPolarCap(true);addPolarCap(false);
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let seaTerritories=[];
const handleGlobeClick=event=>{const rect=renderer.domElement.getBoundingClientRect();pointer.x=((event.clientX-rect.left)/rect.width)*2-1;pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObject(planet,false)[0];if(!hit||!hit.uv)return;const x=hit.uv.x*2048,y=(1-hit.uv.y)*1024;let nearest=null,best=Infinity;if(isLand(x,y)){territoryData.forEach(t=>{let dx=Math.abs(t.site[0]-x);dx=Math.min(dx,2048-dx);const dy=t.site[1]-y,d=dx*dx+dy*dy;if(d<best){best=d;nearest=t}})}else{seaTerritories.forEach(t=>{let dx=Math.abs(t.site[0]-x);dx=Math.min(dx,2048-dx);const dy=t.site[1]-y,d=dx*dx+dy*dy;if(d<best){best=d;nearest=t}})}if(nearest)select?.({...nearest,areaLabel:nearest.areaKm2.toLocaleString('en-US')+' km²'})};
renderer.domElement.addEventListener('click',handleGlobeClick);
// Administrative borders are independent transparent layers, revealed progressively as the player zooms in.
const makeBorderTexture=(draw)=>{const c=document.createElement('canvas');c.width=4096;c.height=2048;const g=c.getContext('2d');g.scale(2,2);draw(g);sealHorizontalSeam(c);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.anisotropy=renderer.capabilities.getMaxAnisotropy();t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;return t};
const drawEdges=(g,predicate,color,width)=>{g.save();g.beginPath();LAND_SHAPES.forEach(poly=>{g.moveTo(poly[0][0],poly[0][1]);poly.slice(1).forEach(([x,y])=>g.lineTo(x,y));g.closePath()});g.clip();g.beginPath();sharedEdges.forEach(edge=>{const owners=[...new Set(edge.sites)];if(owners.length!==2)return;const [a,b]=owners;if(!predicate(a,b))return;const [x1,y1]=edge.a,[x2,y2]=edge.b,dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1;const p=sites[a],q=sites[b],siteGap=Math.hypot(q[0]-p[0],q[1]-p[1]);if(len>Math.min(54,Math.max(26,siteGap*1.65)))return;const bend=Math.min(.9,len*.008);const sign=((Math.round(x1+x2+y1+y2)*17)%2)?1:-1;const mx=(x1+x2)/2-(dy/len)*bend*sign,my=(y1+y2)/2+(dx/len)*bend*sign;g.moveTo(x1,y1);g.quadraticCurveTo(mx,my,x2,y2)});g.strokeStyle=color;g.lineWidth=width;g.lineJoin='round';g.lineCap='round';g.stroke();g.restore()};
const landBorderTexture=makeBorderTexture(g=>drawEdges(g,()=>true,'rgba(20,28,27,.88)',.78));
const seaBorderTexture=makeBorderTexture(g=>{
 // Separate coastline overlay: crisp white lines mark the boundary between land and ocean.
 g.save();g.lineJoin='round';g.lineCap='round';
 LAND_SHAPES.forEach(poly=>{
  g.beginPath();poly.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();
  g.strokeStyle='rgba(255,255,255,.28)';g.lineWidth=3.2;g.stroke();
  g.strokeStyle='rgba(255,255,255,.96)';g.lineWidth=1.15;g.stroke();
 });
 g.restore();
});
 // 250 connected oceanographic lines. Each new curve branches from an existing
 // endpoint in the same sea region; all samples are checked to remain offshore.
 const seaLineRng=random(730252),seaLines=[];
 const pointSegmentDistance=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=THREE.MathUtils.clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)};
 const coastDistance=(p,poly)=>{let d=Infinity;for(let i=0;i<poly.length;i++)d=Math.min(d,pointSegmentDistance(p,poly[i],poly[(i+1)%poly.length]));return d};
 const seaNames=CONTINENTS.map(name=>name+' Sea');
 const nearestCoast=(p)=>{let nearest=0,distance=Infinity;for(let i=0;i<6;i++){const d=coastDistance(p,LAND_SHAPES[i]);if(d<distance){distance=d;nearest=i}}return nearest};
 const makeSeaCurve=(a,angle,len,bend)=>{const dx=Math.cos(angle)*len,dy=Math.sin(angle)*len, b=[a[0]+dx,a[1]+dy],control=[a[0]+dx*.5-Math.sin(angle)*bend,a[1]+dy*.5+Math.cos(angle)*bend],samples=[];for(let k=0;k<=10;k++){const t=k/10,u=1-t;samples.push([u*u*a[0]+2*u*t*control[0]+t*t*b[0],u*u*a[1]+2*u*t*control[1]+t*t*b[1]])}return {a,b,control,samples,mid:samples[5]}};
 const validSeaCurve=(curve,allowJoin)=>{if(curve.samples.some(([x,y])=>x<4||x>2044||y<4||y>1020||isLand(x,y)))return false;for(const old of seaLines){for(let k=allowJoin?2:0;k<curve.samples.length;k++){for(let j=0;j<old.samples.length;j++){if(Math.hypot(curve.samples[k][0]-old.samples[j][0],curve.samples[k][1]-old.samples[j][1])<7)return false}}}return true};
 const regionCounts=Array(6).fill(0);
 for(let region=0;region<6;region++){
  let seed=null;
  for(let attempt=0;attempt<30000&&!seed;attempt++){
   const x=seaLineRng()*2048,y=seaLineRng()*1024,p=[x,y];
   if(isLand(x,y)||nearestCoast(p)!==region)continue;
   const angle=seaLineRng()*Math.PI*2,curve=makeSeaCurve(p,angle,14+seaLineRng()*15,(seaLineRng()-.5)*5);
   if(validSeaCurve(curve,false))seed=curve;
  }
  if(seed){seed.nearest=region;seed.name=seaNames[region]+' 01';seaLines.push(seed);regionCounts[region]++}
 }
 let stalled=0;
 while(seaLines.length<250&&stalled<120000){
  const region=seaLineRng()*6|0,group=seaLines.filter(line=>line.nearest===region);
  if(!group.length){stalled++;continue}
  const parent=group[seaLineRng()*group.length|0],a=seaLineRng()<.5?parent.a:parent.b;
  const angle=seaLineRng()*Math.PI*2,len=12+seaLineRng()*22,curve=makeSeaCurve(a,angle,len,(seaLineRng()-.5)*len*.18);
  if(!validSeaCurve(curve,true)){stalled++;continue}
  curve.nearest=region;curve.name=seaNames[region]+' '+String(++regionCounts[region]).padStart(2,'0');seaLines.push(curve);stalled=0;
 }
 // 250 maritime territories: ocean-only Voronoi cells, clipped around every landmass.
 const seaTerritoryRng=random(250126),seaSites=[];
 for(let attempt=0;attempt<200000&&seaSites.length<250;attempt++){
  const p=[8+seaTerritoryRng()*2032,8+seaTerritoryRng()*1008];
  if(isLand(p[0],p[1]))continue;
  if(seaSites.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1])>22))seaSites.push(p);
 }
 const seaCellEdges=new Map(),seaCellAreas=[];
 const clipSeaHalfPlane=(poly,nx,ny,c)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=a[0]*nx+a[1]*ny-c,db=b[0]*nx+b[1]*ny-c,ina=da<=0,inb=db<=0;if(ina)out.push(a);if(ina!==inb){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}return out};
 seaSites.forEach((p,i)=>{
  let cell=[[0,0],[2048,0],[2048,1024],[0,1024]];
  seaSites.forEach((q,j)=>{if(!cell.length)return;for(const shift of [-2048,0,2048]){if(i===j&&shift===0)continue;const qx=q[0]+shift,nx=qx-p[0],ny=q[1]-p[1],c=(qx*qx+q[1]*q[1]-p[0]*p[0]-p[1]*p[1])/2;cell=clipSeaHalfPlane(cell,nx,ny,c);if(!cell.length)break}});
  let twice=0;for(let k=0;k<cell.length;k++){const a=cell[k],b=cell[(k+1)%cell.length];twice+=a[0]*b[1]-b[0]*a[1];const ax=Math.round(a[0]*10)/10,ay=Math.round(a[1]*10)/10,bx=Math.round(b[0]*10)/10,by=Math.round(b[1]*10)/10,ka=ax+','+ay,kb=bx+','+by,key=ka<kb?ka+'|'+kb:kb+'|'+ka;if(!seaCellEdges.has(key))seaCellEdges.set(key,{a,b,owners:[]});seaCellEdges.get(key).owners.push(i)}
  seaCellAreas[i]=Math.abs(twice)/2;
  seaTerritories.push({id:i+1,name:'Pelagic Sea '+String(i+1).padStart(3,'0'),site:p,shapeIndex:-1,territoryType:'Maritime territory',planarArea:seaCellAreas[i],areaKm2:0});
 });
 const totalSeaPlanarArea=seaCellAreas.reduce((a,b)=>a+b,0),estimatedSeaArea=4*Math.PI*6371*6371*(1-landShare);
 seaTerritories.forEach(t=>{t.areaKm2=Math.round(estimatedSeaArea*t.planarArea/Math.max(1,totalSeaPlanarArea))});
 const seaTerritoryTexture=makeBorderTexture(g=>{
  g.save();g.beginPath();g.rect(0,0,2048,1024);LAND_SHAPES.forEach(poly=>{g.moveTo(poly[0][0],poly[0][1]);poly.slice(1).forEach(([x,y])=>g.lineTo(x,y));g.closePath()});g.clip('evenodd');
  g.beginPath();seaCellEdges.forEach(edge=>{if(new Set(edge.owners).size!==2)return;const [x1,y1]=edge.a,[x2,y2]=edge.b,dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1;if(len>180)return;const bend=Math.min(1.4,len*.012),mx=(x1+x2)/2-(dy/len)*bend,my=(y1+y2)/2+(dx/len)*bend;g.moveTo(x1,y1);g.quadraticCurveTo(mx,my,x2,y2)});
  g.strokeStyle='rgba(151,218,230,.94)';g.lineWidth=1.55;g.lineJoin='round';g.lineCap='round';g.stroke();g.restore();
 });
 const seaLinesTexture=makeBorderTexture(g=>{
  g.save();g.lineCap='round';g.lineJoin='round';
  seaLines.forEach((line,i)=>{g.beginPath();g.moveTo(...line.a);g.quadraticCurveTo(...line.control,...line.b);g.strokeStyle='rgba(130,205,220,.58)';g.lineWidth=1.05;g.stroke()});
  g.restore();
 });
 const seaNamesTexture=makeBorderTexture(g=>{
  g.save();g.textAlign='center';g.textBaseline='middle';g.font='bold 6px Arial';g.fillStyle='rgba(210,235,239,.86)';g.shadowColor='rgba(4,18,25,.95)';g.shadowBlur=2;
  seaLines.forEach(line=>g.fillText(line.name,line.mid[0],line.mid[1]-5));
  g.restore();
 });
const borderLayers=[
 {distance:5.8,radius:1.001,texture:landBorderTexture},
 {distance:5.8,radius:1.0018,texture:seaBorderTexture},
 {distance:5.8,radius:1.0022,texture:seaLinesTexture},
 {distance:5.8,radius:1.0024,texture:seaTerritoryTexture},
 {distance:2.35,radius:1.0026,texture:seaNamesTexture}
].map(layer=>{const mesh=new THREE.Mesh(makePolarGeometry(layer.radius,512,256),new THREE.MeshBasicMaterial({map:layer.texture,transparent:true,opacity:1,depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:THREE.FrontSide}));mesh.visible=false;planetGroup.add(mesh);return {...layer,mesh}});
// Thin, sparse weather systems: high-altitude cloud wisps over a dry, cold atmosphere.
// Geographic data overlays: fictional district/resource/volcano coordinates on the same equirectangular atlas.
// A sparse cloud veil and thin atmospheric shell complete the new world.
const cloudCanvas=document.createElement('canvas');cloudCanvas.width=1024;cloudCanvas.height=512;const cctx=cloudCanvas.getContext('2d');cctx.clearRect(0,0,1024,512);for(let n=0;n<180;n++){const x=Math.random()*1024,y=Math.random()*512,grad=cctx.createRadialGradient(x,y,1,x,y,12+Math.random()*34);grad.addColorStop(0,'rgba(205,215,214,.18)');grad.addColorStop(1,'rgba(205,215,214,0)');cctx.fillStyle=grad;cctx.beginPath();cctx.ellipse(x,y,22+Math.random()*55,2+Math.random()*8,Math.random()*.3,0,Math.PI*2);cctx.fill()}sealHorizontalSeam(cloudCanvas);const cloudTexture=new THREE.CanvasTexture(cloudCanvas);cloudTexture.colorSpace=THREE.SRGBColorSpace;cloudTexture.wrapS=THREE.RepeatWrapping;cloudTexture.wrapT=THREE.ClampToEdgeWrapping;const clouds=new THREE.Mesh(makePolarGeometry(1.009,256,128),new THREE.MeshBasicMaterial({map:cloudTexture,transparent:true,opacity:.38,depthWrite:false}));planetGroup.add(clouds);
planetGroup.add(new THREE.Mesh(makePolarGeometry(1.028,96,96),new THREE.MeshBasicMaterial({color:0x8eb8c9,side:THREE.BackSide,transparent:true,opacity:.12})));scene.add(planetGroup);
const DAY_LENGTH_SECONDS=6*60*60,ANGULAR_SPEED=(Math.PI*2)/DAY_LENGTH_SECONDS;let lastTime=Date.now(),id;const animate=()=>{id=requestAnimationFrame(animate);const now=Date.now(),delta=Math.max(0,(now-lastTime)/1000);lastTime=now;planetGroup.rotation.y=(planetGroup.rotation.y+delta*ANGULAR_SPEED)%(Math.PI*2);clouds.rotation.y=(clouds.rotation.y+delta*ANGULAR_SPEED*1.18)%(Math.PI*2);controls.update();const zoomDistance=camera.position.distanceTo(controls.target);borderLayers.forEach(layer=>{layer.mesh.visible=zoomDistance<=layer.distance;layer.mesh.material.opacity=THREE.MathUtils.clamp((layer.distance-zoomDistance+.65)/.65,0,1)});renderer.render(scene,camera)};animate();const resize=new ResizeObserver(()=>{camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight)});resize.observe(el);return()=>{cancelAnimationFrame(id);resize.disconnect();renderer.domElement.removeEventListener('click',handleGlobeClick);controls.dispose();renderer.dispose();el.removeChild(renderer.domElement)}},[]);useEffect(()=>{if(controlsRef.current){controlsRef.current.camera.position.set(0,0,3.2);controlsRef.current.controls.reset()}},[reset]);return <div className="globe" ref={ref}><small>DRAG TO ROTATE · SCROLL TO ZOOM</small></div>}
export default function App(){
 const[reset,setReset]=useState(0);const[selected,setSelected]=useState(null);
 return <main>
  <header><div className="brand"><Globe2/><div><b>ETERNALTERA</b><small>THE NEWLY CHARTED WORLD</small></div></div><span className="status">● WORLD ATLAS · INITIAL CARTOGRAPHY</span></header>
  <section className="intro"><div><label><Compass size={14}/> A NEW WORLD BEGINS</label><h1>Discover <i>Eternaltera.</i></h1><p>A new world of six continents, scattered archipelagos, and one thousand land territories ready to be explored.</p></div><strong>06<small>CONTINENTS</small></strong></section>
  <section className="layout" style={{gridTemplateColumns:'minmax(0,1fr)'}}><section className="map">
   <div className="maptitle"><div><label>WORLD MAP</label><h2>First atlas · 1,000 land territories</h2></div><button onClick={()=>setReset(x=>x+1)}><RotateCcw size={14}/> RESET VIEW</button></div>
   <Globe reset={reset} layer="" select={setSelected}/>
   <footer>ONE WORLD · SIX CONTINENTS <span>1,000 LAND TERRITORIES</span> <span>250 MARITIME TERRITORIES</span> OCEANIC FRONTIERS · FIRST CARTOGRAPHY</footer>
  </section></section>
  {selected&&<section style={{marginTop:14,border:'1px solid #52636a',background:'#101a1f',padding:'18px 20px',color:'#d7dfe0',display:'flex',justifyContent:'space-between',gap:18,alignItems:'center',flexWrap:'wrap'}}>
   <div><small style={{color:'#91a7aa',letterSpacing:2}}>{selected.territoryType||'SELECTED LAND TERRITORY'} · #{String(selected.id).padStart(4,'0')}</small><h2 style={{margin:'7px 0',fontSize:23,color:'#e0c18c'}}>{selected.name}</h2><small style={{color:'#aebcbd'}}> {selected.territoryType|| (selected.shapeIndex>=0&&selected.shapeIndex<6?CONTINENTS[selected.shapeIndex]+' continent':'Island territory')} · Estimated area</small></div>
   <div style={{textAlign:'right'}}><small style={{color:'#91a7aa',letterSpacing:2}}>TERRITORY AREA</small><div style={{fontSize:25,fontWeight:700,marginTop:6}}>{selected.areaLabel}</div></div>
   <button onClick={()=>setSelected(null)} style={{background:'transparent',border:'1px solid #52636a',color:'#d7dfe0',padding:'9px 13px',cursor:'pointer'}}>CLOSE</button>
  </section>}
  <section style={{marginTop:22,display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))',gap:10,color:'#d7dfe0'}}>
   {CONTINENTS.map((name,i)=><div key={name} style={{border:'1px solid #34464b',background:'#101a1f',padding:15}}><small style={{color:'#8da3a7',letterSpacing:2}}>CONTINENT 0{i+1}</small><h2 style={{fontSize:18,margin:'8px 0',color:'#e0c18c'}}>{name}</h2><small style={{color:'#9fb0b1'}}>Part of the Eternaltera landmass system</small></div>)}
  </section>
  <footer className="bottom">ETERNALTERA · WORLD ATLAS <span>THE BEGINNING OF A NEW WORLD</span><span>FOUNDATION BUILD 1.0</span></footer>
 </main>
}