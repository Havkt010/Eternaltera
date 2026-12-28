import React,{useEffect,useState,useRef} from 'react';
import {ArrowRight,Globe2,Layers3,LogOut,ShieldCheck,Sparkles,Orbit,ChevronDown,Compass,Users,Swords,FlaskConical,Coins,Radio,Search,Bell,Menu,X,Rocket,Zap,Map as MapIcon,Crown,Building2,CircleDot,Plus,Minus,ArrowUpRight,Activity} from 'lucide-react';
const planets=[
{id:'ET-01',name:'Eternaltera Prime',type:'Temperate terrestrial',status:'Colonized',pop:'8.42B',owner:'United Terran Accord',color:'blue',regions:1240,climate:'Temperate',resources:['Titanium','Water','Silicate'],worlds:[['Aurelia','Inner terrestrial','0.42 AU'],['Eternal','Habitable terrestrial','1.00 AU'],['Cyris','Cold super-earth','1.84 AU'],['Valkor','Gas giant','5.20 AU'],['Neris','Ice giant','9.60 AU']],desc:'The cradle of civilization and political center of the known system.'},
{id:'ET-02',name:'Veyra',type:'Arid super-earth',status:'Frontier',pop:'820M',owner:'Veyran Directorate',color:'ochre',regions:860,climate:'Arid',resources:['Rare earth','Helium-3','Iron'],worlds:[['Sahra','Hot desert world','0.31 AU'],['Veyra','Arid super-earth','0.78 AU'],['Khepri','Rocky world','1.42 AU'],['Orryx','Gas giant','3.90 AU']],desc:'A vast desert world where orbital trade routes converge.'},
{id:'ET-03',name:'Nymora',type:'Oceanic world',status:'Contested',pop:'214M',owner:'Disputed territory',color:'teal',regions:540,climate:'Oceanic',resources:['Deuterium','Biomass','Cobalt'],worlds:[['Thalassa','Oceanic world','0.55 AU'],['Nymora','Ocean planet','1.00 AU'],['Pelagos','Water-rich super-earth','1.73 AU'],['Abyss','Ice giant','4.80 AU']],desc:'An ocean planet of archipelagos, deep trenches and strategic ports.'},
{id:'ET-04',name:'Kharon',type:'Frozen rocky planet',status:'Unclaimed',pop:'12M',owner:'No sovereign authority',color:'ice',regions:390,climate:'Subarctic',resources:['Cryolite','Uranium','Methane'],worlds:[['Skeld','Frozen terrestrial','0.38 AU'],['Kharon','Ice-covered rocky world','0.91 AU'],['Boreas','Ice giant','2.70 AU'],['Niflheim','Dwarf planet','6.10 AU']],desc:'A remote frontier rich in strategic minerals.'},
{id:'ET-05',name:'Solenne',type:'Lush terrestrial',status:'Colonized',pop:'1.16B',owner:'Solenne Compact',color:'green',regions:720,climate:'Subtropical',resources:['Agriculture','Rare earth','Water'],worlds:[['Eden','Temperate terrestrial','0.62 AU'],['Solenne','Lush terrestrial','1.00 AU'],['Myr','Garden world','1.64 AU'],['Aster','Gas giant','4.30 AU']],desc:'A fertile world with dense biospheres and independent city-states.'},
{id:'ET-06',name:'Dravosk',type:'Volcanic planet',status:'Frontier',pop:'48M',owner:'Dravosk Mining Combine',color:'ember',regions:460,climate:'Volcanic',resources:['Obsidian','Geothermal','Platinum'],worlds:[['Cindra','Lava world','0.28 AU'],['Dravosk','Volcanic terrestrial','0.74 AU'],['Ferrum','Metal-rich rocky world','1.31 AU'],['Pyraxis','Gas giant','3.60 AU']],desc:'An unstable volcanic world powering heavy industry.'}
,
{id:'SOL',name:'Sol',type:'G-type main-sequence star system',status:'Colonized',pop:'8.2B',owner:'United Terran Accord',color:'ochre',regions:1,climate:'Multiple planetary climates',resources:['Hydrogen','Helium','Water','Silicate'],worlds:[['Mercury','Terrestrial','0.39 AU'],['Venus','Terrestrial','0.72 AU'],['Earth','Terrestrial · habitable','1.00 AU'],['Mars','Terrestrial','1.52 AU'],['Jupiter','Gas giant','5.20 AU'],['Saturn','Gas giant','9.58 AU'],['Uranus','Ice giant','19.2 AU'],['Neptune','Ice giant','30.1 AU']],desc:'The Solar System, home to Earth and the birthplace of human civilization.'},
{id:'AC-01',name:'Alpha Centauri',type:'Triple-star system',status:'Frontier',pop:'0',owner:'No sovereign authority',color:'ice',regions:0,climate:'Multiple planetary environments',resources:['Stellar energy','Potential exoplanetary resources'],worlds:[['Proxima Centauri b','Confirmed exoplanet','0.05 AU'],['Proxima Centauri d','Candidate / under study','0.03 AU']],desc:'The nearest stellar system to Sol, containing Alpha Centauri A, Alpha Centauri B and Proxima Centauri.'}
];
const mapHash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7+91.7)*43758.5453;return n-Math.floor(n)};
const plateDot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const plateUnit=a=>{const n=Math.hypot(a.x,a.y,a.z)||1;return {x:a.x/n,y:a.y/n,z:a.z/n}};
const tectonicPlateSpecs=[
{name:'Asterian Plate',continent:'Asteria',crust:'Continental',landmassScale:'major',lat:18,lon:-140,drift:[.72,.28],speed:.018},
{name:'Borealis Plate',continent:'Borealis',crust:'Continental',landmassScale:'major',lat:34,lon:-28,drift:[-.38,.82],speed:.014},
{name:'Solaran Plate',continent:'Solara',crust:'Continental',landmassScale:'major',lat:-24,lon:122,drift:[.62,-.42],speed:.015},
{name:'Nemerian Plate',continent:'Nemeris',crust:'Continental',landmassScale:'minor',lat:-49,lon:82,drift:[-.62,-.28],speed:.013},
{name:'Pelagic Plate',basin:'Pacific Ocean',crust:'Oceanic',lat:-6,lon:-175,drift:[-.58,-.52],speed:.019},
{name:'Thalassic Plate',basin:'Pacific Ocean',crust:'Oceanic',lat:0,lon:-98,drift:[-.56,.36],speed:.017},
{name:'Abyssal Plate',basin:'Southern Ocean',crust:'Oceanic',lat:-62,lon:-18,drift:[.68,.16],speed:.014},
{name:'Meridian Plate',basin:'Indian Ocean',crust:'Oceanic',lat:2,lon:96,drift:[-.14,.82],speed:.018},
{name:'Nereid Plate',basin:'Indian Ocean',crust:'Oceanic',lat:-54,lon:72,drift:[-.62,-.28],speed:.013},
{name:'Arctic Plate',basin:'Arctic Ocean',crust:'Oceanic',lat:76,lon:-8,drift:[.2,.52],speed:.011},
{name:'Eos Plate',basin:'Pacific Ocean',crust:'Oceanic',lat:-10,lon:174,drift:[.66,-.52],speed:.016},
{name:'Pax Plate',basin:'Atlantic Ocean',crust:'Oceanic',lat:34,lon:0,drift:[-.52,-.48],speed:.012}
];
const tectonicPlates=tectonicPlateSpecs.map(spec=>{
  const lat=spec.lat*Math.PI/180,lon=spec.lon*Math.PI/180,cosLat=Math.cos(lat),sinLat=Math.sin(lat),sinLon=Math.sin(lon),cosLon=Math.cos(lon);
  const seed={x:cosLat*cosLon,y:sinLat,z:cosLat*sinLon};
  const east={x:-sinLon,y:0,z:cosLon},north={x:-sinLat*cosLon,y:cosLat,z:-sinLat*sinLon};
  const motion={x:(east.x*spec.drift[0]+north.x*spec.drift[1])*spec.speed,y:(east.y*spec.drift[0]+north.y*spec.drift[1])*spec.speed,z:(east.z*spec.drift[0]+north.z*spec.drift[1])*spec.speed};
  return {...spec,seed,motion};
});
const islandArcCatalog={
  'Abyssal Plate|Nereid Plate':{name:'Abyssal–Nereid Chain',centers:[-155,-130,-105,-80,-55,-30]},
  'Arctic Plate|Meridian Plate':{name:'Arctic–Meridian Chain',centers:[68,88,108,125]},
  'Asterian Plate|Thalassic Plate':{name:'Thalassic–Asterian Isles',centers:[130,150,170,-170]},
  'Borealis Plate|Pax Plate':{name:'Borealis–Pax Chain',centers:[128,148,168,-176]},
  'Eos Plate|Pelagic Plate':{name:'Eos–Pelagic Chain',centers:[-170,-145,-120,-60,-25,10,35,155,175]}
};
const archipelagoCorridors=[
  {name:'Hawaiian Island Chain',oceanBasin:'Pacific Ocean',points:[[18,-155],[19.5,-160],[21,-165],[22.5,-170],[24,-176],[25,178]]},
  {name:'Indonesian Equatorial Archipelago',oceanBasin:'Indian Ocean',points:[[6,95],[1,101],[-5,107],[-8,114],[-8,122],[-5,130],[1,137],[5,132]]},
  {name:'Japanese Island Arc',oceanBasin:'Pacific Ocean',points:[[30,129],[33,133],[36,137],[39,141],[42,145],[45,150]]},
  {name:'British Isles Archipelago',oceanBasin:'Atlantic Ocean',points:[[49,-11],[51,-10],[53,-8],[55,-7],[57,-6],[59,-5],[61,-2]]},
  {name:'Caribbean Island Arc',oceanBasin:'Atlantic Ocean',points:[[24,-86],[20,-81],[16,-76],[13,-71],[11,-65],[10,-59]]},
  {name:'Aleutian Island Arc',oceanBasin:'Pacific Ocean',points:[[52,-170],[54,-178],[53,174],[51,166],[49,158],[47,151]]},
  {name:'South Pacific Island Chain',oceanBasin:'Pacific Ocean',points:[[-17,-176],[-21,-163],[-25,-150],[-29,-137],[-33,-124],[-36,-111]]},
  {name:'Indian Ocean Ridge Archipelago',oceanBasin:'Indian Ocean',points:[[8,54],[2,62],[-5,70],[-12,78],[-19,86],[-26,94]]},
  {name:'North Atlantic Island Chain',oceanBasin:'Atlantic Ocean',points:[[42,-47],[46,-39],[50,-31],[54,-23],[58,-15],[61,-7]]},
  {name:'Coral Sea Archipelago',oceanBasin:'Pacific Ocean',points:[[-9,145],[-14,151],[-19,157],[-24,163],[-28,169]]},
  {name:'East African Island Arc',oceanBasin:'Indian Ocean',points:[[-11,39],[-17,46],[-23,53],[-29,60],[-34,67]]},
  {name:'South Atlantic Island Chain',oceanBasin:'Atlantic Ocean',points:[[-16,-37],[-24,-31],[-32,-25],[-40,-18],[-48,-10]]},
  {name:'Scotia Island Arc',oceanBasin:'Southern Ocean',points:[[-53,-76],[-57,-63],[-59,-49],[-59,-35],[-56,-21]]},
  {name:'Arctic Island Chain',oceanBasin:'Arctic Ocean',points:[[68,-48],[70,-30],[72,-12],[73,7],[72,26],[69,44]]},
  {name:'Central Pacific Archipelago',oceanBasin:'Pacific Ocean',points:[[8,-132],[2,-141],[-5,-150],[-12,-159],[-18,-168],[-23,-177]]},
  {name:'Western Pacific Island Arc',oceanBasin:'Pacific Ocean',points:[[7,151],[1,157],[-5,163],[-11,169],[-17,175],[-22,-179]]}
];
const archipelagoVector=([lat,lon])=>{
  const latitude=lat*Math.PI/180,longitude=lon*Math.PI/180,cosine=Math.cos(latitude);
  return {x:cosine*Math.cos(longitude),y:Math.sin(latitude),z:cosine*Math.sin(longitude)};
};
const archipelagoDot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const archipelagoCross=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const archipelagoUnit=a=>{
  const length=Math.hypot(a.x,a.y,a.z)||1;
  return {x:a.x/length,y:a.y/length,z:a.z/length};
};
const archipelagoAngle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,archipelagoDot(a,b))));
const measureArchipelagoCorridor=(point,points)=>{
  let bestDistance=Infinity,bestProgress=0,totalLength=0;
  const segments=points.slice(0,-1).map((entry,index)=>{
    const start=archipelagoVector(entry),end=archipelagoVector(points[index+1]),length=archipelagoAngle(start,end);
    totalLength+=length;
    return {start,end,length};
  });
  let travelled=0;
  segments.forEach(({start,end,length})=>{
    const normal=archipelagoUnit(archipelagoCross(start,end));
    const projection=archipelagoUnit({
      x:point.x-archipelagoDot(point,normal)*normal.x,
      y:point.y-archipelagoDot(point,normal)*normal.y,
      z:point.z-archipelagoDot(point,normal)*normal.z
    });
    const candidates=[projection,{x:-projection.x,y:-projection.y,z:-projection.z}];
    let segmentPoint=null,along=0;
    for(const candidate of candidates){
      const fromStart=archipelagoAngle(start,candidate),toEnd=archipelagoAngle(candidate,end);
      if(fromStart+toEnd<=length+.002){
        segmentPoint=candidate;along=fromStart;break;
      }
    }
    if(segmentPoint){
      const distance=archipelagoAngle(point,segmentPoint);
      if(distance<bestDistance){bestDistance=distance;bestProgress=(travelled+along)/Math.max(.0001,totalLength)}
    }else{
      const startDistance=archipelagoAngle(point,start),endDistance=archipelagoAngle(point,end);
      if(startDistance<bestDistance){bestDistance=startDistance;bestProgress=travelled/Math.max(.0001,totalLength)}
      if(endDistance<bestDistance){bestDistance=endDistance;bestProgress=(travelled+length)/Math.max(.0001,totalLength)}
    }
    travelled+=length;
  });
  return {distance:bestDistance,progress:bestProgress};
};
const scoreArchipelagoWorld=({x,y,z},sampleId)=>{
  let best={score:-Infinity,corridor:null,progress:0,distance:Infinity,islandWave:0,index:-1};
  archipelagoCorridors.forEach((corridor,index)=>{
    const metrics=measureArchipelagoCorridor({x,y,z},corridor.points);
    const phase=Math.cos(2*Math.PI*(metrics.progress*4.2+index*.137));
    const islandWave=Math.pow(Math.max(0,phase),1.55);
    const coastVariation=(mapHash(sampleId+index*73,index*19+41)-.5)*.025;
    const score=islandWave*.215-metrics.distance*.78+coastVariation;
    if(score>best.score)best={score,corridor,progress:metrics.progress,distance:metrics.distance,islandWave,index};
  });
  return best;
};
const earthPolygonScore=(lat,lon,points)=>{
  const path=[];
  let previousLongitude=points[0][1];
  points.forEach(([pointLat,pointLon],index)=>{
    let unwrappedLongitude=pointLon;
    if(index>0){
      while(unwrappedLongitude-previousLongitude>180)unwrappedLongitude-=360;
      while(unwrappedLongitude-previousLongitude< -180)unwrappedLongitude+=360;
    }
    path.push([pointLat,unwrappedLongitude]);
    previousLongitude=unwrappedLongitude;
  });
  const meanLongitude=path.reduce((sum,point)=>sum+point[1],0)/path.length;
  const alignedLongitude=lon+360*Math.round((meanLongitude-lon)/360);
  const longitudeScale=Math.max(.2,Math.cos(lat*Math.PI/180));
  const projected=path.map(([pointLat,pointLon])=>({
    x:(pointLon-alignedLongitude)*longitudeScale,
    y:pointLat-lat
  }));
  let inside=false,minimumDistance=Infinity;
  for(let index=0;index<projected.length;index++){
    const a=projected[index],b=projected[(index+1)%projected.length];
    if((a.y>0)!==(b.y>0)){
      const crossingX=a.x+(b.x-a.x)*(-a.y)/(b.y-a.y);
      if(crossingX>0)inside=!inside;
    }
    const dx=b.x-a.x,dy=b.y-a.y,lengthSquared=dx*dx+dy*dy;
    const fraction=lengthSquared>1e-9?Math.max(0,Math.min(1,-(a.x*dx+a.y*dy)/lengthSquared)):0;
    minimumDistance=Math.min(minimumDistance,Math.hypot(a.x+dx*fraction,a.y+dy*fraction));
  }
  return inside
    ? 0.22+Math.min(12,minimumDistance)*0.012
    : -Math.min(180,minimumDistance)*0.018;
};
const earthContinentPolygons=[
  {name:'North America',rings:[
    [[72,-168],[69,-151],[65,-140],[60,-137],[55,-130],[51,-126],[48,-124],[43,-124],[38,-123],[33,-117],[28,-112],[24,-108],[19,-105],[16,-98],[13,-91],[9,-84],[7,-78],[13,-75],[19,-77],[24,-81],[28,-81],[31,-80],[35,-76],[39,-72],[44,-66],[49,-56],[54,-58],[59,-63],[64,-69],[69,-79],[73,-92],[76,-110],[75,-133]]
  ]},
  {name:'North America',rings:[
    [[83,-73],[82,-25],[77,-18],[70,-22],[65,-34],[59,-44],[62,-53],[70,-59],[77,-64]]
  ]},
  {name:'South America',rings:[
    [[12,-72],[10,-62],[7,-51],[1,-48],[-5,-35],[-15,-38],[-25,-44],[-35,-52],[-54,-67],[-51,-75],[-39,-74],[-25,-71],[-12,-77],[1,-80],[8,-77]]
  ]},
  {name:'Europe',rings:[
    [[71,-10],[70,8],[68,25],[64,34],[60,31],[57,42],[53,40],[49,36],[45,43],[41,39],[36,29],[36,17],[39,7],[42,-9],[48,-7],[53,-11],[58,-9],[64,-18],[68,-18]]
  ]},
  {name:'Africa',rings:[
    [[37,-17],[36,-5],[33,10],[31,30],[23,43],[14,51],[5,43],[-6,42],[-17,36],[-28,32],[-35,21],[-34,15],[-24,11],[-12,11],[-1,8],[10,-5],[19,-17],[29,-16]]
  ]},
  {name:'Asia',rings:[
    [[77,42],[78,95],[75,130],[69,165],[62,178],[56,160],[50,147],[44,140],[38,132],[31,126],[24,120],[18,110],[8,100],[8,84],[17,70],[25,54],[31,44],[40,43],[49,49],[57,39],[65,29],[72,31]]
  ]},
  {name:'Australia',rings:[
    [[-10,130],[-12,137],[-17,146],[-25,154],[-35,151],[-39,145],[-44,135],[-38,116],[-28,113],[-20,114],[-14,121]]
  ]}
];
const earthContinentShape=(lat,lon,sampleId)=>{
  const scores=earthContinentPolygons.map(region=>({
    name:region.name,
    score:Math.max(...region.rings.map(ring=>earthPolygonScore(lat,lon,ring)))
  }));
  const antarctica=lat< -65
    ? 0.22+Math.min(25,-lat-65)*0.01
    : -Math.max(0,lat+65)*0.018;
  scores.push({name:'Antarctica',score:antarctica});
  const ranked=scores.sort((a,b)=>b.score-a.score);
  const coastNoise=(mapHash(sampleId+701,Math.floor(lat*7)+19)-.5)*.085
    +(mapHash(sampleId+1709,Math.floor(lon*5)+43)-.5)*.055;
  return {continent:ranked[0].name,shapeScore:ranked[0].score+coastNoise};
};
const earthOceanBasin=(latitude,longitude)=>{
  const lon=((longitude+540)%360)-180;
  if(latitude>=66)return 'Arctic Ocean';
  if(latitude<=-60)return 'Southern Ocean';
  if(lon>=20&&lon<=147&&latitude<30)return 'Indian Ocean';
  if(lon>=-100&&lon<20)return 'Atlantic Ocean';
  return 'Pacific Ocean';
};
const sampleTectonics=(px,py,pz,x,y,lat,lon,sampleId)=>{
  let first=null,second=null;
  for(const plate of tectonicPlates){
    const score=px*plate.seed.x+py*plate.seed.y+pz*plate.seed.z;
    const candidate={plate,score};
    if(!first||score>first.score){second=first;first=candidate}
    else if(!second||score>second.score)second=candidate;
  }
  const a=first.plate,b=second.plate,gap=Math.max(0,first.score-second.score);
  const normal=plateUnit({x:b.seed.x-a.seed.x,y:b.seed.y-a.seed.y,z:b.seed.z-a.seed.z});
  const relative={x:a.motion.x-b.motion.x,y:a.motion.y-b.motion.y,z:a.motion.z-b.motion.z};
  const convergence=plateDot(relative,normal);
  const boundaryInfluence=Math.exp(-gap*30);
  const nearBoundary=boundaryInfluence>.2;
  const bothContinental=a.crust==='Continental'&&b.crust==='Continental';
  const mixedCrust=a.crust!==b.crust;
  let tectonicSetting='Plate interior';
  if(nearBoundary){
    if(convergence>.0012)tectonicSetting=bothContinental?'Continental collision':mixedCrust?'Ocean-continent subduction':'Oceanic subduction';
    else if(convergence<-.0012)tectonicSetting='Divergent boundary';
    else tectonicSetting='Transform fault';
  }
  const collisionScale=bothContinental?255000:mixedCrust?185000:125000;
  const tectonicRelief=Math.min(6100,Math.max(0,convergence)*boundaryInfluence*collisionScale);
  const ridgeRelief=Math.min(1750,Math.max(0,-convergence)*boundaryInfluence*72000);
  const trenchRelief=(!bothContinental&&convergence>.0012&&a.crust==='Oceanic')?Math.min(2200,convergence*boundaryInfluence*82000):0;
  const climateNoise=mapHash(Math.floor(x*17)+41,Math.floor(y*17)+83);
  const terrainNoise=mapHash(Math.floor(x*31)+17,Math.floor(y*31)+59);
  const isContinental=a.crust==='Continental';
  const islandArcKey=[a.name,b.name].sort().join('|');
  const islandArcSpec=!isContinental?islandArcCatalog[islandArcKey]||null:null;
  const islandArcName=islandArcSpec?.name||null;
  const arcNormal=plateUnit({x:b.seed.x-a.seed.x,y:b.seed.y-a.seed.y,z:b.seed.z-a.seed.z});
  const arcReference=Math.abs(arcNormal.y)>.88?{x:1,y:0,z:0}:{x:0,y:1,z:0};
  const arcU=plateUnit({x:arcReference.y*arcNormal.z-arcReference.z*arcNormal.y,y:arcReference.z*arcNormal.x-arcReference.x*arcNormal.z,z:arcReference.x*arcNormal.y-arcReference.y*arcNormal.x});
  const arcV=plateUnit({x:arcNormal.y*arcU.z-arcNormal.z*arcU.y,y:arcNormal.z*arcU.x-arcNormal.x*arcU.z,z:arcNormal.x*arcU.y-arcNormal.y*arcU.x});
  const islandArcAngle=islandArcSpec?Math.atan2(px*arcV.x+py*arcV.y+pz*arcV.z,px*arcU.x+py*arcU.y+pz*arcU.z):null;
  const oceanBasin=earthOceanBasin(lat*180/Math.PI,lon*180/Math.PI);
  const volcanicArcRelief=islandArcName&&convergence>.0012
    ?Math.min(5200,Math.max(0,convergence)*boundaryInfluence*(mixedCrust?230000:185000))
    :0;
  const islandArcScore=volcanicArcRelief>0?volcanicArcRelief+boundaryInfluence*120:-Infinity;
  const islandArcElevationMeters=volcanicArcRelief>0
    ?Math.round(1850+terrainNoise*1150+Math.min(2400,volcanicArcRelief*.5))
    :0;
  const elevationMeters=isContinental
    ?Math.max(70,Math.round(180+terrainNoise*1150+tectonicRelief))
    :Math.round(-4320+terrainNoise*850+ridgeRelief-trenchRelief);
  let adjacentContinent=null,adjacentScore=-Infinity;
  for(const plate of tectonicPlates){
    if(plate.crust!=='Continental')continue;
    const score=px*plate.seed.x+py*plate.seed.y+pz*plate.seed.z;
    if(score>adjacentScore){adjacentScore=score;adjacentContinent=plate.continent}
  }
  const smallLandmassDistance=Math.acos(Math.max(-1,Math.min(1,plateDot({x:px,y:py,z:pz},a.seed))));
  const earthShape=earthContinentShape(lat*180/Math.PI,lon*180/Math.PI,sampleId);
  const landScore=earthShape.shapeScore+tectonicRelief/150000+climateNoise*.025-gap*.008;
  return {sampleId,x,y,sphereX:px,sphereY:py,sphereZ:pz,lat,lon,score:landScore,continent:earthShape.continent,oceanBasin,adjacentContinent,plateName:a.name,adjacentPlate:b.name,crustType:a.crust,tectonicSetting,boundaryInfluence,convergence,tectonicRelief,elevationMeters,islandArcKey,islandArcName,islandArcScore,islandArcElevationMeters,islandArcAngle,climateNoise};
};
const surfaceSamples=Array.from({length:20000},(_,i)=>{
  const py=1-2*(i+.5)/20000,r=Math.sqrt(1-py*py),angle=i*2.399963229728653,px=r*Math.cos(angle),pz=r*Math.sin(angle),lat=Math.asin(py),lon=Math.atan2(pz,px),x=(lon+Math.PI)/(2*Math.PI)*40,y=(Math.PI/2-lat)/Math.PI*20;
  return sampleTectonics(px,py,pz,x,y,lat,lon,i);
});
const rankedSurface=[...surfaceSamples].sort((a,b)=>b.score-a.score);
const mainlandSurfacePercentage=25;
const archipelagoSurfacePercentage=5;
const landSurfacePercentage=mainlandSurfacePercentage+archipelagoSurfacePercentage;
const mainlandSampleCount=Math.round(surfaceSamples.length*mainlandSurfacePercentage/100);
const archipelagoSampleCount=Math.round(surfaceSamples.length*archipelagoSurfacePercentage/100);
const selectSurfaceSites=(pool,count,salt)=>{const candidates=[...pool].sort((a,b)=>a.sampleId-b.sampleId),selected=[],minDistance=new Float64Array(candidates.length);minDistance.fill(Infinity);let chosen=Math.floor(mapHash(salt,salt*13)*candidates.length);for(let step=0;step<count;step++){const site=candidates[chosen];selected.push(site);let farthest=-1,next=-1;for(let i=0;i<candidates.length;i++){const p=candidates[i],dx=p.sphereX-site.sphereX,dy=p.sphereY-site.sphereY,dz=p.sphereZ-site.sphereZ,dist=dx*dx+dy*dy+dz*dz;if(dist<minDistance[i])minDistance[i]=dist;if(minDistance[i]>farthest){farthest=minDistance[i];next=i}}chosen=next}return selected.sort((a,b)=>a.sampleId-b.sampleId)};
const relaxSurfaceSites=(pool,initialSites,iterations=8)=>{let sites=initialSites.map(site=>({...site}));const count=sites.length,target=pool.length/count;for(let round=0;round<iterations;round++){const sumX=new Float64Array(count),sumY=new Float64Array(count),sumZ=new Float64Array(count),assigned=new Uint32Array(count);for(const sample of pool){let nearest=0,best=-Infinity;for(let j=0;j<count;j++){const site=sites[j],score=sample.sphereX*site.sphereX+sample.sphereY*site.sphereY+sample.sphereZ*site.sphereZ;if(score>best){best=score;nearest=j}}assigned[nearest]++;sumX[nearest]+=sample.sphereX;sumY[nearest]+=sample.sphereY;sumZ[nearest]+=sample.sphereZ}sites=sites.map((site,j)=>{if(!assigned[j])return site;const magnitude=Math.hypot(sumX[j],sumY[j],sumZ[j])||1,cx=sumX[j]/magnitude,cy=sumY[j]/magnitude,cz=sumZ[j]/magnitude,error=assigned[j]/target-1,blend=Math.max(.34,Math.min(.74,.54+error*.12)),nx=site.sphereX+(cx-site.sphereX)*blend,ny=site.sphereY+(cy-site.sphereY)*blend,nz=site.sphereZ+(cz-site.sphereZ)*blend,norm=Math.hypot(nx,ny,nz)||1,sphereX=nx/norm,sphereY=ny/norm,sphereZ=nz/norm,lat=Math.asin(Math.max(-1,Math.min(1,sphereY))),lon=Math.atan2(sphereZ,sphereX);return {...site,sphereX,sphereY,sphereZ,lat,lon,x:(lon+Math.PI)/(2*Math.PI)*40,y:(Math.PI/2-lat)/Math.PI*20}})}return sites};

const countryLandAreaKm2=[16378410,9326410,9147593,9093507,8460415,7682300,2973190,2736690,2699700,2381741,2267048,2149690,1943945,1811569,1759540,1731671,1553556,1531595,1279996,1266700,1259200,1246700,1220190,1214470,1096570,1083300,1038700,1025520,995450,910768,885800,882050,856690,823290,786380,769632,743812,743398,653508,652230,644329,640427,627337,622984,581540,579300,569140,566730,527968,510890,498980,472710,469930,452860,446300,437367,425400,407284,397302,386847,365957,364485,349390,341500,329613,318000,311888,310070,309500,303815,298170,295717,276841,273800,262443,257670,245717,241930,231291,230800,227533,202900,197100,196850,192530,191800,183630,176520,175015,156000,155360,143686,141510,130170,128900,120538,119990,112760,111890,108489,107160,103800,101000,100830,99909,96320,94080,91260,91119,88794,88384,83600,82650,82520,77187,74340,71620,69490,68883,62732,62610,62230,55974,54385,51200,51060,48320,48105,42434,42388,39997,38140,33893,32891,30360,30280,28470,28120,28051,27986,27560,27400,25680,25433,24668,23180,22810,21497,20720,20151,18272,17820,17200,14874,13452,12189,11586,10830,10230,10120,10010,9241,6000,5270,5128,4033,2821,2574,2030,1861,964,811,778,750,717,716,702,606,468,459,455,442,431,389,340,316,298,261,181,160,61,26,21,2,0];
const minimumCountryVisualAreaKm2=150000;
const countryAreaAssignments=countryLandAreaKm2.map((area,index)=>({
  referenceAreaKm2:area,
  visualAreaWeightKm2:Math.max(minimumCountryVisualAreaKm2,area),
  shuffleKey:mapHash(index+714,Math.floor(area/100)+195)
})).sort((a,b)=>a.shuffleKey-b.shuffleKey);
const averageCountryVisualAreaKm2=countryAreaAssignments.reduce((sum,entry)=>sum+entry.visualAreaWeightKm2,0)/countryAreaAssignments.length;
const averageCountrySizeFactor=countryAreaAssignments.reduce((sum,entry)=>sum+Math.pow(entry.visualAreaWeightKm2/averageCountryVisualAreaKm2,.72),0)/countryAreaAssignments.length;
const countryCellWeight=area=>{
  const factor=Math.pow(area/averageCountryVisualAreaKm2,.72);
  return .05+Math.max(-.004,Math.min(.025,(factor-averageCountrySizeFactor)*.0031));
};
const landCandidates=relaxSurfaceSites(landSamplePool,selectSurfaceSites(landSamplePool,195,714),8).map((site,index)=>({
  ...site,
  countryAreaKm2:countryAreaAssignments[index].referenceAreaKm2,
  countryTileAreaWeightKm2:countryAreaAssignments[index].visualAreaWeightKm2,
  cellWeight:countryCellWeight(countryAreaAssignments[index].visualAreaWeightKm2)
}));
const seaRegionPlans=[
  {basin:'Pacific Ocean',labels:['Pacific Ocean I','Pacific Ocean II'],salt:1108},
  {basin:'Atlantic Ocean',labels:['Atlantic Ocean I','Atlantic Ocean II'],salt:1179},
  {basin:'Indian Ocean',labels:['Indian Ocean'],salt:1250},
  {basin:'Southern Ocean',labels:['Southern Ocean'],salt:1321},
  {basin:'Arctic Ocean',labels:['Arctic Ocean'],salt:1392}
];
const seaCandidates=seaRegionPlans.flatMap(plan=>{
  const basinPool=seaSamplePool.filter(sample=>sample.oceanBasin===plan.basin);
  return selectSurfaceSites(basinPool,plan.labels.length,plan.salt).map((site,index)=>({
    ...site,
    seaRegionName:plan.labels[index],
    cellWeight:.05
  }));
});
if(landCandidates.length!==195||seaCandidates.length!==7)throw new Error('Eternaltera Earth territory allocation integrity check failed');
const mainlandSamplePool=rankedSurface.slice(0,mainlandSampleCount);
const oceanSamplePool=rankedSurface.slice(mainlandSampleCount);
const usedArchipelagoSamples=new Set();
const archipelagoArcGroups=archipelagoCorridors.map((corridor,index)=>{
  const corridorSampleCount=Math.floor(archipelagoSampleCount/archipelagoCorridors.length)+(index<archipelagoSampleCount%archipelagoCorridors.length?1:0);
  const candidates=oceanSamplePool.filter(sample=>!usedArchipelagoSamples.has(sample.sampleId)).map(sample=>{
    const metrics=measureArchipelagoCorridor({x:sample.sphereX,y:sample.sphereY,z:sample.sphereZ},corridor.points);
    return {...sample,archipelagoDistance:metrics.distance,archipelagoProgress:metrics.progress};
  }).sort((a,b)=>a.archipelagoDistance-b.archipelagoDistance);
  const samples=candidates.slice(0,corridorSampleCount).map(sample=>{
    const taper=Math.pow(Math.max(0,Math.sin(Math.PI*sample.archipelagoProgress)),.68);
    return {
      ...sample,
      continent:corridor.name,
      oceanBasin:corridor.oceanBasin,
      islandArcName:corridor.name,
      islandArcKey:'earth-island-arc-'+index,
      islandArcScore:-sample.archipelagoDistance,
      archipelagoCorridor:corridor.name,
      isFractalIsland:true,
      isOceanBasinIsland:true,
      tectonicSetting:'Oceanic volcanic island arc',
      elevationMeters:Math.round(120+taper*2800+mapHash(sample.sampleId,index+31)*520)
    };
  });
  samples.forEach(sample=>usedArchipelagoSamples.add(sample.sampleId));
  return {key:'earth-island-arc-'+index,name:corridor.name,index,oceanBasin:corridor.oceanBasin,points:corridor.points,samples};
});
const archipelagoSamplePool=archipelagoArcGroups.flatMap(group=>group.samples);
if(archipelagoSamplePool.length!==archipelagoSampleCount)throw new Error('Eternaltera Earth island allocation integrity check failed');
const seaSamplePool=oceanSamplePool.filter(sample=>!usedArchipelagoSamples.has(sample.sampleId));
const landSamplePool=[...mainlandSamplePool,...archipelagoSamplePool];
const landCandidates=relaxSurfaceSites(landSamplePool,selectSurfaceSites(landSamplePool,500,714),8);
const seaCandidates=relaxSurfaceSites(seaSamplePool,selectSurfaceSites(seaSamplePool,100,1108),8);
const biomeNames=['Tropical rainforest','Temperate forest','Grassland','Desert','Tundra','Alpine','Savanna','Wetlands'];
const seaBiomeNames=['Pacific ocean','Atlantic ocean','Indian ocean','Southern ocean','Arctic ocean'];
const biomeColors={'Tropical rainforest':'#286347','Temperate forest':'#47764a','Grassland':'#91a65e','Desert':'#c1a16c','Tundra':'#9aa99d','Alpine':'#d0d4c7','Savanna':'#b49a5b','Wetlands':'#4d7763','Pelagic ocean':'#1c5270','Pacific ocean':'#205675','Atlantic ocean':'#1b526d','Indian ocean':'#245f76','Southern ocean':'#163d58','Arctic ocean':'#426d83','Coral reef':'#398d8b','Kelp forest':'#376b59','Polar ocean':'#83aebe','Hydrothermal vents':'#80695e','Ocean trench':'#17344f'};
const oceanBasinColors={'Pacific Ocean':'#205675','Atlantic Ocean':'#1b526d','Indian Ocean':'#245f76','Southern Ocean':'#163d58','Arctic Ocean':'#426d83'};
const clampValue=(value,min,max)=>Math.max(min,Math.min(max,value));
const makeBiomeComposition=(tile,kind,elevation)=>{
  const latitude=Math.abs(tile.lat)/(Math.PI/2),noise=mapHash(Math.floor(tile.x*13)+71,Math.floor(tile.y*13)+13),secondaryNoise=mapHash(Math.floor(tile.x*23)+31,Math.floor(tile.y*23)+97);
  if(kind==='Open sea')return [{name:(tile.oceanBasin||'Pacific Ocean').toLowerCase(),percentage:100}];
  const temperature=30-latitude*52-Math.max(0,elevation)*.0062;
  const subtropicalDryBelt=Math.exp(-Math.pow((latitude-.53)/.15,2))*.34;
  const equatorialRainBelt=Math.exp(-Math.pow(latitude/.22,2))*.17;
  const moisture=clampValue(.34+noise*.42+secondaryNoise*.12+equatorialRainBelt-subtropicalDryBelt-Math.max(0,elevation)/26000,0,1);
  let primary;
  if(elevation>=3300)primary='Alpine';
  else if(temperature< -4)primary='Tundra';
  else if(moisture<.22&&temperature>5)primary='Desert';
  else if(temperature>21&&moisture>.66)primary='Tropical rainforest';
  else if(temperature>19&&moisture>.39)primary='Savanna';
  else if(moisture>.78)primary='Wetlands';
  else if(moisture>.51)primary='Temperate forest';
  else primary='Grassland';
  const transitions={'Tropical rainforest':['Wetlands','Savanna'],'Temperate forest':['Grassland','Wetlands'],'Grassland':['Savanna','Temperate forest'],'Desert':['Grassland','Savanna'],'Tundra':['Alpine','Grassland'],'Alpine':['Tundra','Temperate forest'],'Savanna':['Grassland','Desert'],'Wetlands':['Temperate forest','Grassland']};
  const [secondary,tertiary]=transitions[primary];
  const secondPct=16+Math.floor(noise*18),thirdPct=6+Math.floor(secondaryNoise*11);
  return [{name:primary,percentage:100-secondPct-thirdPct},{name:secondary,percentage:secondPct},{name:tertiary,percentage:thirdPct}];
};
const terrainName=(kind,elevation,setting)=>{
  if(kind==='Open sea'){
    if(setting==='Divergent boundary')return 'Mid-ocean ridge';
    if((setting==='Oceanic subduction'||setting==='Ocean-continent subduction')&&elevation< -4800)return 'Subduction trench';
    if(elevation< -4000)return 'Abyssal plain';
    if(elevation< -2200)return 'Deep ocean basin';
    return 'Seamount field';
  }
  if(elevation>=4800)return 'Major mountain range';
  if(elevation>=3200)return 'High mountain range';
  if(elevation>=1800)return 'Mountain highlands';
  if(elevation>=900)return 'Upland plateau';
  if(elevation>=350)return 'Rolling hills';
  return 'Lowland plain';
};
const makeTerrainTile=(tile,id,kind)=>{
  const noise=mapHash(Math.floor(tile.x*29)+id.length,Math.floor(tile.y*29)+id.charCodeAt(id.length-1));
  let elevation=Number.isFinite(tile.elevationMeters)?tile.elevationMeters:(kind==='Land'?500:-4200);
  if(kind==='Land'&&elevation<70)elevation=Math.round(220+noise*750+Math.max(0,tile.tectonicRelief||0)*.22);
  if(kind==='Open sea'&&elevation> -900)elevation=-1400-Math.round(noise*1800);
  elevation=Math.round(elevation);
  const composition=makeBiomeComposition(tile,kind,elevation);
  return {...tile,id,kind,continent:kind==='Land'&&tile.continent==='Open Ocean'?(tile.adjacentContinent||'Island Arc'):tile.continent,biomeComposition:composition,biome:composition[0].name,elevationMeters:elevation,terrain:terrainName(kind,elevation,tile.tectonicSetting)};
};
const landTerritories=landCandidates.map((t,i)=>makeTerrainTile(t,'EP-L'+String(i+1).padStart(3,'0'),'Land'));
const seaTerritories=seaCandidates.map((t,i)=>makeTerrainTile({...t,continent:t.seaRegionName},'EP-S'+String(i+1).padStart(3,'0'),'Open sea'));
const dot3=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const norm3=a=>{const n=Math.hypot(a.x,a.y,a.z)||1;return {x:a.x/n,y:a.y/n,z:a.z/n}};
const territoryTotals={land:landTerritories.length,sea:seaTerritories.length,total:landTerritories.length+seaTerritories.length};
const territoryMap=[...landTerritories,...seaTerritories];
const totalLandRegionCount=landTerritories.length;
const globeSites=territoryMap;
const biomeGradientStops=composition=>{
  const parts=(composition||[]).slice(0,3);
  if(!parts.length)return [<stop key="fallback" offset="0%" stopColor="#718795"/>];
  const primary=parts[0],secondary=parts[1]||primary,tertiary=parts[2]||secondary;
  const primaryColor=biomeColors[primary.name]||'#718795';
  const secondaryColor=biomeColors[secondary.name]||primaryColor;
  const tertiaryColor=biomeColors[tertiary.name]||secondaryColor;
  const total=Math.max(1,parts.reduce((sum,part)=>sum+part.percentage,0));
  const firstShare=primary.percentage/total;
  const secondShare=(primary.percentage+secondary.percentage)/total;
  // Convert area shares to radii so each curved band occupies a balanced surface area.
  const firstRadius=Math.sqrt(firstShare)*100;
  const secondRadius=Math.sqrt(secondShare)*100;
  const firstFeather=Math.min(10,Math.max(5,(100-firstRadius)*.36));
  const secondFeather=Math.min(9,Math.max(4,(100-secondRadius)*.4));
  return [
    <stop key="primary-core" offset="0%" stopColor={primaryColor}/>,
    <stop key="primary-inner" offset={Math.max(0,firstRadius-firstFeather)+'%'} stopColor={primaryColor}/>,
    <stop key="secondary-outer" offset={Math.min(100,firstRadius+firstFeather)+'%'} stopColor={secondaryColor}/>,
    <stop key="secondary-inner" offset={Math.max(firstRadius+firstFeather,secondRadius-secondFeather)+'%'} stopColor={secondaryColor}/>,
    <stop key="tertiary-edge" offset="100%" stopColor={tertiaryColor}/>
  ];
};
const hexPoints=(x,y)=>{const cx=17+x*29+(y%2)*14.5,cy=15+y*26;return Array.from({length:6},(_,i)=>(cx+15.5*Math.cos(Math.PI/3*i)).toFixed(1)+','+(cy+14*Math.sin(Math.PI/3*i)).toFixed(1)).join(' ')};
const clipGlobePlane=(poly,a,b,c)=>{if(!poly.length)return poly;const out=[];for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],fp=a+b*p[0]+c*p[1],fq=a+b*q[0]+c*q[1],pin=fp>=-1e-10,qin=fq>=-1e-10;if(pin)out.push(p);if(pin!==qin){const t=fp/(fp-fq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return out};
const globeCellVertices=t=>{
  const p={x:t.sphereX,y:t.sphereY,z:t.sphereZ};
  const ref=Math.abs(p.y)>.88?{x:1,y:0,z:0}:{x:0,y:1,z:0};
  const u=norm3(cross3(ref,p)),v=norm3(cross3(p,u));
  let poly=[[-1.25,-1.25],[1.25,-1.25],[1.25,1.25],[-1.25,1.25]];
  for(const q of globeSites){
    if(q.id===t.id)continue;
    const other={x:q.sphereX,y:q.sphereY,z:q.sphereZ};
    const d={x:p.x-other.x,y:p.y-other.y,z:p.z-other.z};
    poly=clipGlobePlane(poly,dot3(d,p)+(t.cellWeight||0)-(q.cellWeight||0),dot3(d,u),dot3(d,v));
    if(!poly.length)break;
  }
  const base=poly.map(([x,y])=>norm3({x:p.x+x*u.x+y*v.x,y:p.y+x*u.y+y*v.y,z:p.z+x*u.z+y*v.z}));
  if(base.length<3)return base;
  const nearestEdge= Math.min(...base.map(vertex=>Math.acos(clampValue(dot3(p,vertex),-1,1))));
  t.globeCellRadius=nearestEdge;
  const shaped=[];
  const pointKey=point=>[point.x,point.y,point.z].map(value=>Math.round(value*1e7)).join(',');
  const idSeed=id=>[...id].reduce((sum,char,index)=>sum+char.charCodeAt(0)*(index+1),0);
  for(let index=0;index<base.length;index++){
    const a=base[index],b=base[(index+1)%base.length];
    shaped.push(a);
    const midpoint=norm3({x:a.x+b.x,y:a.y+b.y,z:a.z+b.z});
    let neighbor=null,bestDifference=Infinity;
    for(const candidate of globeSites){
      if(candidate.id===t.id)continue;
      const other={x:candidate.sphereX,y:candidate.sphereY,z:candidate.sphereZ};
      const difference=Math.abs(dot3(midpoint,p)-dot3(midpoint,other));
      if(difference<bestDifference){bestDifference=difference;neighbor=candidate}
    }
    if(!neighbor||bestDifference>.0018||!(t.kind==='Land'||neighbor.kind==='Land'))continue;
    const lowerId=t.id<neighbor.id?t.id:neighbor.id;
    const higherId=t.id<neighbor.id?neighbor.id:t.id;
    const pairSeed=idSeed(lowerId+'|'+higherId);
    const variation=mapHash(pairSeed,pairSeed*.731);
    const isFractalIslandEdge=Boolean(t.isFractalIsland||neighbor.isFractalIsland);
    const frequency=(isFractalIslandEdge?3:1)+Math.floor(mapHash(pairSeed+17,pairSeed*.193)*(isFractalIslandEdge?7:4));
    const requestedAmplitude=isFractalIslandEdge?.018+variation*.034:(t.kind==='Land'&&neighbor.kind==='Land'?.009:.012)+variation*(t.kind==='Land'&&neighbor.kind==='Land'?.027:.030);
    const lowCenter=t.id===lowerId?p:{x:neighbor.sphereX,y:neighbor.sphereY,z:neighbor.sphereZ};
    const highCenter=t.id===higherId?p:{x:neighbor.sphereX,y:neighbor.sphereY,z:neighbor.sphereZ};
    const rawNormal={x:lowCenter.x-highCenter.x,y:lowCenter.y-highCenter.y,z:lowCenter.z-highCenter.z};
    const normal=norm3({x:rawNormal.x-dot3(rawNormal,midpoint)*midpoint.x,y:rawNormal.y-dot3(rawNormal,midpoint)*midpoint.y,z:rawNormal.z-dot3(rawNormal,midpoint)*midpoint.z});
    const forward=pointKey(a)<=pointKey(b);
    const start=forward?a:b,end=forward?b:a;
    const arc=Math.acos(clampValue(dot3(start,end),-1,1));
    const amplitude=Math.min(requestedAmplitude,Math.max(.002,arc*.18));
    const sine=Math.sin(arc);
    const segments=isFractalIslandEdge?36:14;
    for(let step=1;step<segments;step++){
      const fraction=step/segments;
      const progress=forward?fraction:1-fraction;
      const centerline=sine>1e-8
        ?norm3({x:(Math.sin((1-progress)*arc)*start.x+Math.sin(progress*arc)*end.x)/sine,y:(Math.sin((1-progress)*arc)*start.y+Math.sin(progress*arc)*end.y)/sine,z:(Math.sin((1-progress)*arc)*start.z+Math.sin(progress*arc)*end.z)/sine})
        :norm3({x:start.x*(1-progress)+end.x*progress,y:start.y*(1-progress)+end.y*progress,z:start.z*(1-progress)+end.z*progress});
      const wave=Math.sin(Math.PI*progress)*(isFractalIslandEdge
        ?.34*Math.cos(2*Math.PI*frequency*progress)+.27*Math.sin(4*Math.PI*frequency*progress+variation*Math.PI*2)+.21*Math.cos(8*Math.PI*frequency*progress)+.12*Math.sin(16*Math.PI*frequency*progress+variation*3)
        :.48*Math.cos(2*Math.PI*frequency*progress)+.30*Math.cos(4*Math.PI*frequency*progress)+.22*Math.cos(2*Math.PI*(frequency+1)*progress));
      const offset=amplitude*wave;
      shaped.push(norm3({x:centerline.x*Math.cos(offset)+normal.x*Math.sin(offset),y:centerline.y*Math.cos(offset)+normal.y*Math.sin(offset),z:centerline.z*Math.cos(offset)+normal.z*Math.sin(offset)}));
    }
  }
  return shaped;
};
territoryMap.forEach(t=>{t.globeVertices=globeCellVertices(t)});
const biomeParentRegions=(()=>{
  const land=territoryMap.filter(tile=>tile.kind==='Land');
  const parent=land.map((_,index)=>index);
  const find=index=>{while(parent[index]!==index){parent[index]=parent[parent[index]];index=parent[index]}return index};
  const join=(a,b)=>{const rootA=find(a),rootB=find(b);if(rootA!==rootB)parent[rootB]=rootA};
  const nearby=land.map((tile,index)=>land.map((other,otherIndex)=>({otherIndex,distance:2-2*clampValue(dot3({x:tile.sphereX,y:tile.sphereY,z:tile.sphereZ},{x:other.sphereX,y:other.sphereY,z:other.sphereZ}),-1,1)})).filter(entry=>entry.otherIndex!==index).sort((a,b)=>a.distance-b.distance).slice(0,6));
  nearby.forEach((neighbors,index)=>neighbors.forEach(({otherIndex})=>{
    if(land[index].biomeComposition[0].name===land[otherIndex].biomeComposition[0].name)join(index,otherIndex);
  }));
  const groups=new Map();
  land.forEach((tile,index)=>{const root=find(index);if(!groups.has(root))groups.set(root,[]);groups.get(root).push(tile)});
  const ordered=[...groups.values()].sort((a,b)=>{
    const biomeA=a[0].biomeComposition[0].name,biomeB=b[0].biomeComposition[0].name;
    return biomeA.localeCompare(biomeB)||a[0].id.localeCompare(b[0].id);
  });
  return ordered.map((members,index)=>{
    const centerSum=members.reduce((sum,tile)=>({x:sum.x+tile.sphereX,y:sum.y+tile.sphereY,z:sum.z+tile.sphereZ}),{x:0,y:0,z:0});
    const centerMagnitude=Math.hypot(centerSum.x,centerSum.y,centerSum.z);
    const center=centerMagnitude<.12?{x:members[0].sphereX,y:members[0].sphereY,z:members[0].sphereZ}:norm3(centerSum);
    const totals=new Map();
    members.forEach(tile=>(tile.biomeComposition||[]).forEach(part=>totals.set(part.name,(totals.get(part.name)||0)+part.percentage)));
    const primary=members[0].biomeComposition[0].name;
    const otherNames=[...totals.keys()].filter(name=>name!==primary).sort((a,b)=>totals.get(b)-totals.get(a));
    const names=[primary,...otherNames.slice(0,2)];
    const selectedTotal=names.reduce((sum,name)=>sum+(totals.get(name)||0),0)||1;
    const percentages=names.map(name=>Math.round((totals.get(name)||0)/selectedTotal*100));
    percentages[percentages.length-1]+=100-percentages.reduce((sum,value)=>sum+value,0);
    const composition=names.map((name,i)=>({name,percentage:percentages[i]}));
    let radius=0;
    members.forEach(tile=>(tile.globeVertices||[]).forEach(vertex=>{
      radius=Math.max(radius,Math.acos(clampValue(dot3(center,vertex),-1,1)));
    }));
    const region={id:'BR-'+String(index+1).padStart(3,'0'),center,radiusRadians:Math.max(.035,radius*1.08),members,primary,composition};
    members.forEach(tile=>{tile.biomeRegionId=region.id});
    return region;
  });
})();
const biomeGradientGeometry=(region,yaw,pitch)=>{
  const p=region.center,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const x=cy*p.x+sy*p.z,z0=-sy*p.x+cy*p.z,y=cp*p.y-sp*z0;
  return {cx:310+238*x,cy:270-238*y,r:Math.max(12,238*region.radiusRadians)};
};
const globeHexPoints=(t,yaw,pitch)=>{const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),points=t.globeVertices.map(p=>{const x=cy*p.x+sy*p.z,z0=-sy*p.x+cy*p.z;return {x,y:cp*p.y-sp*z0,z:sp*p.y+cp*z0}}),visible=[];for(let i=0;i<points.length;i++){const p=points[i],q=points[(i+1)%points.length],pin=p.z>=-1e-9,qin=q.z>=-1e-9;if(pin)visible.push(p);if(pin!==qin){const f=p.z/(p.z-q.z);visible.push(norm3({x:p.x+(q.x-p.x)*f,y:p.y+(q.y-p.y)*f,z:0}))}}return visible.length>=3?visible.map(p=>(310+238*p.x).toFixed(2)+','+(270-238*p.y).toFixed(2)).join(' '):null};
const globeMountainConeGeometry=(tile,yaw,pitch)=>{
  if(!tile.globeVertices?.length)return null;
  const center={x:tile.sphereX,y:tile.sphereY,z:tile.sphereZ};
  const reference=Math.abs(center.y)>.88?{x:1,y:0,z:0}:{x:0,y:1,z:0};
  const tangentU=norm3(cross3(reference,center));
  const tangentV=norm3(cross3(center,tangentU));
  const nearestVertex=tile.globeCellRadius||Math.min(...tile.globeVertices.map(vertex=>Math.acos(clampValue(dot3(center,vertex),-1,1))));
  const baseRadius=Math.max(.004,nearestVertex*.29);
  const height=clampValue(.015+(tile.elevationMeters-1800)/7000*.022,.015,.037);
  const count=8;
  const baseLocal=Array.from({length:count},(_,index)=>{
    const angle=2*Math.PI*index/count;
    const tangent={x:tangentU.x*Math.cos(angle)+tangentV.x*Math.sin(angle),y:tangentU.y*Math.cos(angle)+tangentV.y*Math.sin(angle),z:tangentU.z*Math.cos(angle)+tangentV.z*Math.sin(angle)};
    return norm3({x:center.x*Math.cos(baseRadius)+tangent.x*Math.sin(baseRadius),y:center.y*Math.cos(baseRadius)+tangent.y*Math.sin(baseRadius),z:center.z*Math.cos(baseRadius)+tangent.z*Math.sin(baseRadius)});
  });
  const apexLocal={x:center.x*(1+height),y:center.y*(1+height),z:center.z*(1+height)};
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const rotate=point=>{
    const x=cy*point.x+sy*point.z,z0=-sy*point.x+cy*point.z;
    return {x,y:cp*point.y-sp*z0,z:sp*point.y+cp*z0};
  };
  const project=point=>(310+238*point.x).toFixed(2)+','+(270-238*point.y).toFixed(2);
  const clipVisible=polygon=>{
    const visible=[];
    for(let index=0;index<polygon.length;index++){
      const point=polygon[index],next=polygon[(index+1)%polygon.length];
      const pointInside=point.z>=-1e-9,nextInside=next.z>=-1e-9;
      if(pointInside)visible.push(point);
      if(pointInside!==nextInside){
        const factor=point.z/(point.z-next.z);
        visible.push({x:point.x+(next.x-point.x)*factor,y:point.y+(next.y-point.y)*factor,z:0});
      }
    }
    return visible;
  };
  const apex=rotate(apexLocal);
  const base=baseLocal.map(rotate);
  const baseVisible=clipVisible(base);
  const basePoints=baseVisible.length>=3?baseVisible.map(project).join(' '):null;
  const palette=['#536b68','#6f857c','#8fa092','#b5bea9','#d6d8c5'];
  const faces=[];
  for(let index=0;index<count;index++){
    const localA=baseLocal[index],localB=baseLocal[(index+1)%count];
    const edgeA={x:localA.x-apexLocal.x,y:localA.y-apexLocal.y,z:localA.z-apexLocal.z};
    const edgeB={x:localB.x-apexLocal.x,y:localB.y-apexLocal.y,z:localB.z-apexLocal.z};
    const normal=norm3(cross3(edgeA,edgeB));
    const illumination=clampValue(.52-normal.x*.42+normal.y*.48+normal.z*.20,.08,.98);
    const color=palette[Math.min(palette.length-1,Math.floor(illumination*palette.length))];
    const clipped=clipVisible([apex,base[index],base[(index+1)%count]]);
    if(clipped.length>=3)faces.push({points:clipped.map(project).join(' '),color,key:index});
  }
  return {basePoints,faces,tip:project(apex),height,baseRadius};
};
const globePolarCapPoints=(pole,yaw,pitch)=>{
  const capLatitude=74*Math.PI/180,ringRadius=Math.cos(capLatitude),ringY=pole*Math.sin(capLatitude);
  const source=[{x:0,y:pole,z:0},...Array.from({length:96},(_,i)=>{
    const angle=2*Math.PI*i/96;
    return {x:ringRadius*Math.cos(angle),y:ringY,z:ringRadius*Math.sin(angle)};
  })];
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const points=source.map(point=>{
    const x=cy*point.x+sy*point.z,z0=-sy*point.x+cy*point.z;
    return {x,y:cp*point.y-sp*z0,z:sp*point.y+cp*z0};
  });
  const visible=[];
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length],pin=p.z>=-1e-9,qin=q.z>=-1e-9;
    if(pin)visible.push(p);
    if(pin!==qin){
      const factor=p.z/(p.z-q.z);
      visible.push({x:p.x+(q.x-p.x)*factor,y:p.y+(q.y-p.y)*factor,z:0});
    }
  }
  return visible.length>=3?visible.map(point=>(310+238*point.x).toFixed(2)+','+(270-238*point.y).toFixed(2)).join(' '):null;
};
const nav=[{id:'overview',label:'Command',icon:Compass},{id:'planets',label:'Star systems',icon:Orbit},{id:'territories',label:'Territories',icon:MapIcon},{id:'diplomacy',label:'Diplomacy',icon:Users},{id:'factions',label:'Factions',icon:Crown},{id:'fleet',label:'Fleet command',icon:Rocket},{id:'research',label:'Research',icon:FlaskConical}];
function PlanetArt({planet,large=false}){return <div className={'planet-art planet-'+planet.color+(large?' planet-large':'')}><div className="planet-surface"/><div className="planet-shade"/><div className="planet-atmosphere"/></div>}
export default function App(){
const territoryScrollRef=useRef(null),territoryDragRef=useRef(null);
const globeInteractionRef=useRef({drag:null,moved:false});
const [globeRotation,setGlobeRotation]=useState({yaw:0,pitch:0});
const [mode,setMode]=useState('login'),[user,setUser]=useState(null),[checking,setChecking]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('');
const [form,setForm]=useState({username:'',email:'',password:'',confirm:''}),[section,setSection]=useState('overview'),[activePlanet,setActivePlanet]=useState(planets[0]),[sidebar,setSidebar]=useState(false),[notice,setNotice]=useState(''),[selectedTerritory,setSelectedTerritory]=useState(landTerritories[0]),[biomeFilter,setBiomeFilter]=useState('All');
useEffect(()=>{fetch('/api/auth/me',{credentials:'same-origin'}).then(async r=>r.ok?r.json():null).then(d=>{if(d&&d.user)setUser(d.user)}).catch(()=>{}).finally(()=>setChecking(false))},[]);
const update=k=>e=>setForm(v=>({...v,[k]:e.target.value}));
const switchMode=m=>{setMode(m);setError('');setForm({username:'',email:'',password:'',confirm:''})};
const submit=async e=>{e.preventDefault();setError('');if(mode==='register'&&form.password!==form.confirm){setError('Your passwords do not match.');return}setBusy(true);try{const r=await fetch('/api/auth/'+mode,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({name:form.username,email:form.email,password:form.password})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Something went wrong.');setUser(d.user)}catch(err){setError(err.message||'Unable to connect. Please try again.')}finally{setBusy(false)}};
const logout=async()=>{await fetch('/api/auth/logout',{method:'POST',credentials:'same-origin'});setUser(null);switchMode('login')};
const announce=m=>{setNotice(m);window.clearTimeout(window.__etToast);window.__etToast=window.setTimeout(()=>setNotice(''),3200)};
useEffect(()=>{if(section==='territories'&&territoryScrollRef.current){territoryScrollRef.current.scrollLeft=1180}},[section]);
const recenterTerritoryMap=()=>{const el=territoryScrollRef.current;if(!el)return;if(el.scrollLeft<80)el.scrollLeft+=1180;else if(el.scrollLeft>2280)el.scrollLeft-=1180};
const startTerritoryDrag=e=>{if(e.button!==0)return;const el=territoryScrollRef.current;if(!el)return;territoryDragRef.current={x:e.clientX,left:el.scrollLeft};el.setPointerCapture?.(e.pointerId)};
const moveTerritoryDrag=e=>{const drag=territoryDragRef.current,el=territoryScrollRef.current;if(drag&&el)el.scrollLeft=drag.left-(e.clientX-drag.x)};
const endTerritoryDrag=()=>{territoryDragRef.current=null};
const startGlobePointer=e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  const ref=globeInteractionRef.current;
  ref.moved=false;
  ref.rotation={yaw:globeRotation.yaw,pitch:globeRotation.pitch};
  ref.drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:globeRotation.yaw,pitch:globeRotation.pitch};
  e.currentTarget.setPointerCapture?.(e.pointerId);
};
const moveGlobePointer=e=>{
  const ref=globeInteractionRef.current,drag=ref.drag;
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)>6)ref.moved=true;
  const rotation={yaw:drag.yaw+dx*.008,pitch:Math.max(-1.48,Math.min(1.48,drag.pitch-dy*.008))};
  ref.rotation=rotation;
  setGlobeRotation(rotation);
};
const pointInGlobePolygon=(point,vertices)=>{
  let inside=false;
  for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){
    const a=vertices[i],b=vertices[j];
    const crosses=(a.y>point.y)!==(b.y>point.y);
    if(crosses&&point.x<(b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
  }
  return inside;
};
const endGlobePointer=e=>{
  const ref=globeInteractionRef.current,drag=ref.drag;
  if(!drag||drag.id!==e.pointerId)return;
  if(!ref.moved&&e.button===0){
    const svg=e.currentTarget.querySelector('.territory-globe');
    const rect=svg?.getBoundingClientRect();
    if(rect&&rect.width>0&&rect.height>0){
      const point={x:(e.clientX-rect.left)*620/rect.width,y:(e.clientY-rect.top)*540/rect.height};
      if(point.x>=0&&point.x<=620&&point.y>=0&&point.y<=540){
        let selected=null;
        for(const tile of territoryMap){
          const polygon=globeHexPoints(tile,ref.rotation.yaw,ref.rotation.pitch);
          if(!polygon)continue;
          const vertices=polygon.split(' ').map(pair=>{
            const [x,y]=pair.split(',').map(Number);
            return {x,y};
          });
          if(vertices.length>=3&&pointInGlobePolygon(point,vertices)){selected=tile;break}
        }
        if(selected)setSelectedTerritory(selected);
      }
    }
  }
  ref.drag=null;
  ref.moved=false;
};

if(checking)return <div className="loading-screen"><div className="brand-mark"><Globe2 size={23}/></div><span>INITIALIZING ETERNALTERA</span></div>;
if(!user)return <main className="auth-shell"><div className="ambient ambient-one"/><div className="ambient ambient-two"/><header className="topbar"><a className="wordmark" href="/"><span className="brand-mark"><Globe2 size={21}/></span><span>ETERNALTERA<small>THE WORLD, REIMAGINED</small></span></a><div className="secure-label"><ShieldCheck size={14}/> SECURE ACCESS</div></header><section className="auth-layout"><div className="intro-panel"><div className="eyebrow"><span className="eyebrow-line"/> A NEW CIVILIZATION AWAITS</div><h1>Shape the fate<br/>of <em>entire worlds.</em></h1><p>Enter a persistent, multi-planet universe. Build a civilization, command territories and shape the balance of power across the stars.</p><div className="feature-stack"><div className="feature"><span><Orbit size={17}/></span><div><b>A living interplanetary world</b><small>Explore planets, regions and frontier systems.</small></div></div><div className="feature"><span><Users size={17}/></span><div><b>Geopolitics without borders</b><small>Found factions, negotiate and compete.</small></div></div><div className="feature"><span><ShieldCheck size={17}/></span><div><b>Your empire, persistent</b><small>Your account is protected by secure sign-in.</small></div></div></div><div className="orbit-art" aria-hidden="true"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="orbit-core"><Orbit size={48}/></div></div></div><div className="auth-card"><div className="card-kicker"><Sparkles size={14}/> ENTER THE KNOWN SYSTEM</div><h2>{mode==='login'?'Welcome back.':'Create your account.'}</h2><p className="card-subtitle">{mode==='login'?'Sign in to continue your campaign.':'Create an account and establish your presence.'}</p><div className="mode-tabs"><button className={mode==='login'?'active':''} onClick={()=>switchMode('login')}>Sign in</button><button className={mode==='register'?'active':''} onClick={()=>switchMode('register')}>Create account</button></div><form onSubmit={submit}>{mode==='register'&&<label>USERNAME<input autoComplete="username" value={form.username} onChange={update('username')} placeholder="Choose a username" required minLength={2} maxLength={60}/></label>}<label>EMAIL ADDRESS<input type="email" autoComplete="email" value={form.email} onChange={update('email')} placeholder="you@example.com" required maxLength={254}/></label><label>PASSWORD<input type="password" autoComplete={mode==='login'?'current-password':'new-password'} value={form.password} onChange={update('password')} placeholder={mode==='login'?'Enter your password':'At least 10 characters'} required minLength={10} maxLength={72}/></label>{mode==='register'&&<label>CONFIRM PASSWORD<input type="password" autoComplete="new-password" value={form.confirm} onChange={update('confirm')} placeholder="Enter your password again" required minLength={10} maxLength={72}/></label>}{error&&<div className="form-error" role="alert">{error}</div>}<button className="submit-button" type="submit" disabled={busy}>{busy?'PLEASE WAIT…':mode==='login'?'ENTER ETERNALTERA':'CREATE ACCOUNT'}<ArrowRight size={16}/></button></form><div className="form-foot"><ShieldCheck size={13}/> Your credentials are encrypted and stored securely.</div><p className="switch-copy">{mode==='login'?'New to Eternaltera?':'Already have an account?'} <button onClick={()=>switchMode(mode==='login'?'register':'login')}>{mode==='login'?'Create an account':'Sign in'}</button></p></div></section><footer className="auth-footer"><span>© 2026 ETERNALTERA</span><span>MULTI-PLANET GEOPOLITICAL MMO</span><span>ACCOUNT ACCESS</span></footer></main>;
const activeNav=nav.find(n=>n.id===section);
return <main className="game-shell"><header className="game-topbar"><button className="mobile-menu" onClick={()=>setSidebar(!sidebar)}>{sidebar?<X size={19}/>:<Menu size={19}/>}</button><a className="game-brand" href="#"><span className="brand-mark"><Orbit size={20}/></span><span>ETERNALTERA<small>INTERSTELLAR STRATEGIC NETWORK</small></span></a><div className="topbar-center"><span className="season-chip"><Activity size={13}/> SEASON 01 · THE AWAKENING</span><span className="server-live"><i/> UNIVERSE ONLINE</span></div><div className="game-user"><button className="icon-button" onClick={()=>announce('No new intelligence reports.')}><Bell size={17}/></button><div className="user-avatar">{(user.name||'P').slice(0,1).toUpperCase()}</div><div className="user-meta"><b>{user.name}</b><small>PLAYER COMMANDER</small></div><button className="icon-button" onClick={logout} title="Sign out"><LogOut size={16}/></button></div></header>
<div className="game-layout"><aside className={'game-sidebar '+(sidebar?'sidebar-open':'')}><div className="sidebar-label">COMMAND CENTER</div>{nav.map(item=><button key={item.id} className={'nav-item '+(section===item.id?'selected':'')} onClick={()=>{setSection(item.id);setSidebar(false)}}><item.icon size={17}/><span>{item.label}</span>{item.id==='diplomacy'&&<i className="nav-count">2</i>}</button>)}<div className="sidebar-divider"/><div className="sidebar-label">YOUR PLANETS <button onClick={()=>setSection('planets')}><Plus size={13}/></button></div>{planets.slice(0,4).map(p=><button key={p.id} className={'planet-nav '+(activePlanet.id===p.id?'active':'')} onClick={()=>{setActivePlanet(p);setSection('planets');setSidebar(false)}}><span className={'planet-mini mini-'+p.color}/><span>{p.name}</span><small>{p.id}</small></button>)}<div className="sidebar-bottom"><div className="commander-card"><div className="commander-symbol"><ShieldCheck size={18}/></div><div><b>COMMANDER PROFILE</b><small>Establish your legacy.</small></div></div><div className="sidebar-version">ETERNALTERA BUILD 0.2.0</div></div></aside>
<section className="game-main"><div className="breadcrumb"><span>ETERNALTERA</span><span>/</span><b>{activeNav.label.toUpperCase()}</b><span className="breadcrumb-right">GALACTIC STANDARD TIME · CYCLE 001</span></div>
{section==='overview'&&<><div className="hero-heading"><div><div className="section-kicker"><span/> THE INTERSTELLAR AGE BEGINS</div><h1>Command your <em>destiny.</em></h1><p>Six known worlds. Countless frontiers. One universe shaped by its players.</p></div><div className="hero-coordinates"><span>KNOWN SYSTEMS</span><b>08</b><small>DISCOVERED STAR SYSTEMS</small></div></div><div className="stat-grid"><div className="stat-card"><span><Orbit size={16}/> STAR SYSTEMS</span><b>08</b><small>Across the known universe</small></div><div className="stat-card"><span><MapIcon size={16}/> TERRITORIES</span><b>4,210</b><small>Mapped planetary regions</small></div><div className="stat-card"><span><Users size={16}/> POPULATION</span><b>10.67B</b><small>Across inhabited worlds</small></div><div className="stat-card"><span><Radio size={16}/> FACTIONS</span><b>04</b><small>Recognized powers</small></div></div><div className="content-heading"><div><span className="section-kicker">EXPLORE THE UNIVERSE</span><h2>Star systems</h2></div><button className="text-action" onClick={()=>setSection('planets')}>VIEW ALL SYSTEMS <ArrowUpRight size={14}/></button></div><div className="planet-grid">{planets.slice(0,3).map(p=><button key={p.id} className="planet-card" onClick={()=>{setActivePlanet(p);setSection('planets')}}><div className="planet-card-art"><span className="planet-id">{p.id}</span><PlanetArt planet={p}/><span className={'planet-status status-'+p.status.toLowerCase()}>{p.status}</span></div><div className="planet-card-info"><div><h3>{p.name}</h3><p>{p.type}</p></div><ArrowUpRight size={16}/></div><div className="planet-card-meta"><span><Users size={12}/> {p.pop}</span><span>{p.regions.toLocaleString()} REGIONS</span></div></button>)}</div><div className="lower-grid"><div className="intel-panel"><div className="panel-heading"><span><Activity size={15}/> GALACTIC INTELLIGENCE</span><small>LIVE FEED</small></div><div className="intel-item"><i className="intel-blue"/><div><b>New frontier survey initiated</b><small>Uncharted region detected beyond Kharon · 12 min ago</small></div></div><div className="intel-item"><i className="intel-gold"/><div><b>Trade corridor activity increased</b><small>Veyra orbital exchange · 38 min ago</small></div></div><div className="intel-item"><i className="intel-red"/><div><b>Diplomatic tensions rising</b><small>Nymora maritime claims · 1 hr ago</small></div></div></div><div className="objective-panel"><div className="panel-heading"><span><Zap size={15}/> FIRST DIRECTIVES</span><small>START HERE</small></div><p>Establish your presence in the interstellar community.</p><button onClick={()=>setSection('planets')}>Survey a planet <ArrowRight size={14}/></button><button onClick={()=>setSection('factions')}>Explore factions <ArrowRight size={14}/></button></div></div></>}
{section==='planets'&&<><div className="page-heading"><div><div className="section-kicker">STELLAR ATLAS</div><h1>Planetary <em>systems.</em></h1><p>Inspect each star system, its orbital arrangement and planetary profiles.</p></div><div className="atlas-count"><b>08</b><span>KNOWN STAR SYSTEMS</span></div></div><div className="planet-browser"><div className="planet-list">{planets.map(p=><button key={p.id} className={activePlanet.id===p.id?'chosen':''} onClick={()=>setActivePlanet(p)}><span className={'planet-mini mini-'+p.color}/><span><b>{p.name}</b><small>{p.id} · {p.type}</small></span><ChevronDown size={15}/></button>)}</div><div className="planet-detail"><div className="detail-art"><span className="detail-coordinate">{activePlanet.id} / STELLAR SYSTEM SURVEY</span><PlanetArt planet={activePlanet} large/><div className="detail-orbit orbit-one"/><div className="detail-orbit orbit-two"/></div><div className="detail-info"><div className="detail-title"><div><span className={'planet-status status-'+activePlanet.status.toLowerCase()}>{activePlanet.status}</span><h2>{activePlanet.name}</h2><p>{activePlanet.type}</p></div><span className="detail-regions">{activePlanet.regions.toLocaleString()}<small>REGIONS</small></span></div><p className="detail-description">{activePlanet.desc}</p><div className="detail-stats"><div><small>POPULATION</small><b>{activePlanet.pop}</b></div><div><small>CLIMATE</small><b>{activePlanet.climate}</b></div><div><small>CONTROL</small><b>{activePlanet.owner}</b></div></div><div className="resource-row"><small>KNOWN RESOURCES</small><div>{activePlanet.resources.map(x=><span key={x}>{x}</span>)}</div></div></div></div><div className="atlas-note"><ShieldCheck size={15}/> Planetary profiles are part of the expanding universe atlas. Sovereignty and territorial control will evolve with player activity.</div></div></>}
{section==='territories'&&<><div className="page-heading territory-heading"><div><div className="section-kicker">ETERNALTERA PRIME · PLANETARY CARTOGRAPHY</div><h1>Territory <em>map.</em></h1><p>{territoryTotals.land} land regions and {territoryTotals.sea} open-sea regions across a balanced spherical tessellation.</p></div><div className="atlas-count"><b>{territoryTotals.total}</b><span>MAPPED TERRITORIES</span></div></div><div className="territory-stats"><div><b>{territoryTotals.land}</b><span>LAND TERRITORIES</span></div><div><b>{territoryTotals.sea}</b><span>OCEAN TERRITORIES</span></div><div><b>{mainlandSurfacePercentage}%</b><span>CONTINENTAL SURFACE</span></div><div><b>{archipelagoSurfacePercentage}%</b><span>ISLAND SURFACE</span></div><div><b>{100-landSurfacePercentage}%</b><span>OCEAN SURFACE</span></div></div><div className="territory-workspace"><div className="territory-map-panel"><div className="territory-map-head"><div><small>EP-01 / SURFACE CARTOGRAPHY</small><b>Globehexagon · tectonic surface model</b></div><span>12 TECTONIC PLATES · 7 CONTINENTS + ISLAND CHAINS · {totalLandRegionCount} LAND TERRITORIES · 7 SEA TILES · 5 OCEAN BASINS · {territoryTotals.land} LAND / {territoryTotals.sea} SEA</span></div><div className="territory-globe-stage"><div className="territory-globe-viewport" onPointerDown={startGlobePointer} onPointerMove={moveGlobePointer} onPointerUp={endGlobePointer} onPointerCancel={endGlobePointer}><svg className="territory-globe" viewBox="0 0 620 540" role="img" aria-label="Interactive Earthlike Globehexagon of Eternaltera Prime with Earthlike continents, five ocean basins split into seven sea territories, island chains and 195 individually selectable land territories"><defs><clipPath id="planetClip"><circle cx="310" cy="270" r="238"/></clipPath><radialGradient id="planetOcean" cx="34%" cy="27%" r="78%"><stop offset="0%" stopColor="#4a8390"/><stop offset="22%" stopColor="#286477"/><stop offset="63%" stopColor="#153e55"/><stop offset="100%" stopColor="#061522"/></radialGradient><radialGradient id="planetShade" cx="31%" cy="27%" r="79%"><stop offset="42%" stopColor="#020b12" stopOpacity="0"/><stop offset="75%" stopColor="#020b12" stopOpacity=".13"/><stop offset="100%" stopColor="#01070e" stopOpacity=".78"/></radialGradient><linearGradient id="planetLight" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#e5f4e6" stopOpacity=".19"/><stop offset="38%" stopColor="#b5d9d8" stopOpacity=".035"/><stop offset="100%" stopColor="#010811" stopOpacity=".22"/></linearGradient><radialGradient id="planetAtmosphere" cx="50%" cy="50%" r="50%"><stop offset="88%" stopColor="#65b4cc" stopOpacity="0"/><stop offset="96%" stopColor="#78c4d8" stopOpacity=".06"/><stop offset="100%" stopColor="#8bd4e4" stopOpacity=".45"/></radialGradient><pattern id="planetTexture" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="3" cy="4" r=".65" fill="#d6e8dd" opacity=".27"/><circle cx="13" cy="11" r=".45" fill="#020b11" opacity=".32"/><path d="M0 16L5 14" stroke="#b9d4cf" strokeWidth=".35" opacity=".15"/></pattern><pattern id="mountainRelief" width="18" height="15" patternUnits="userSpaceOnUse"><path d="M-2 14L4 5L9 14M6 14L12 3L19 14" fill="none" stroke="#edf0d8" strokeWidth="1.05" strokeLinejoin="round" opacity=".8"/><path d="M2.7 7L4.3 9L6 7.5M10.8 5.5L12.1 7.8L13.7 6.3" fill="none" stroke="#2b443d" strokeWidth=".7" opacity=".8"/></pattern><radialGradient id="polarIceFill" cx="50%" cy="43%" r="76%"><stop offset="0%" stopColor="#f7fcfa" stopOpacity=".98"/><stop offset="62%" stopColor="#dceff1" stopOpacity=".95"/><stop offset="88%" stopColor="#b9e0e9" stopOpacity=".90"/><stop offset="100%" stopColor="#8dc9db" stopOpacity=".78"/></radialGradient><filter id="globeShadow" x="-30%" y="-30%" width="160%" height="180%"><feGaussianBlur stdDeviation="13"/></filter>{biomeParentRegions.map(region=>{const gradient=biomeGradientGeometry(region,globeRotation.yaw,globeRotation.pitch);return <radialGradient key={region.id} id={'biome-region-'+region.id} cx={gradient.cx} cy={gradient.cy} r={gradient.r} gradientUnits="userSpaceOnUse" spreadMethod="pad">{biomeGradientStops(region.composition)}</radialGradient>})}</defs><ellipse cx="315" cy="503" rx="180" ry="13" fill="#000914" opacity=".56" filter="url(#globeShadow)"/><circle cx="310" cy="270" r="238" fill="url(#planetOcean)" stroke="#7cabb6" strokeWidth="1.2"/><g clipPath="url(#planetClip)">{territoryMap.map(t=>{const points=globeHexPoints(t,globeRotation.yaw,globeRotation.pitch),mountain=t.kind==='Land'&&t.elevationMeters>=1800,cone=mountain?globeMountainConeGeometry(t,globeRotation.yaw,globeRotation.pitch):null;return points?<g key={t.id}><polygon points={points} fill={t.kind==='Open sea'?(oceanBasinColors[t.oceanBasin]||biomeColors['Pelagic ocean']):'url(#biome-region-'+t.biomeRegionId+')'} className={'biome-polygon'+(biomeFilter!=='All'&&!t.biomeComposition.some(b=>b.name===biomeFilter)?' territory-muted':'')} pointerEvents="none"/>{cone?<g className="mountain-cone-3d" pointerEvents="none" aria-hidden="true">{cone.basePoints?<polygon points={cone.basePoints} fill="#435b56" fillOpacity=".78" stroke="#243d3b" strokeOpacity=".72" strokeWidth=".65" vectorEffect="non-scaling-stroke"/>:null}{cone.faces.map(face=><polygon key={face.key} points={face.points} fill={face.color} stroke="#344d49" strokeOpacity=".58" strokeWidth=".48" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>)}<circle cx={cone.tip.split(',')[0]} cy={cone.tip.split(',')[1]} r="1.05" fill={t.elevationMeters>=4200?'#edf1e1':'#c9d2c2'} opacity=".9"/></g>:null}<polygon data-territory-id={t.id} data-elevation-m={t.elevationMeters} aria-label={`Select ${t.id}, ${t.kind}, ${t.biome}`} points={points} fill="transparent" className={'territory-polygon'+(selectedTerritory.id===t.id?' territory-selected':'')}/><title>{t.id} · {t.kind} · {t.biomeComposition.map(b=>b.name+' '+b.percentage+'%').join(', ')} · {t.elevationMeters} m · {mountain?'3D anchored mountain relief':''}</title></g>:null})}<g className="polar-ice-layer" pointerEvents="none">{[1,-1].map(pole=>{const points=globePolarCapPoints(pole,globeRotation.yaw,globeRotation.pitch);return points?<polygon key={pole} points={points} fill="url(#polarIceFill)" opacity=".90" stroke="#e4f5f7" strokeOpacity=".58" strokeWidth=".7" vectorEffect="non-scaling-stroke"/>:null})}</g><g pointerEvents="none"><circle cx="310" cy="270" r="238" fill="url(#planetTexture)" opacity=".27"/><ellipse cx="310" cy="270" rx="238" ry="78" fill="none" stroke="#a7d2d4" strokeOpacity=".10" strokeWidth=".8"/><ellipse cx="310" cy="270" rx="238" ry="158" fill="none" stroke="#a7d2d4" strokeOpacity=".075" strokeWidth=".8"/><ellipse cx="310" cy="270" rx="82" ry="238" fill="none" stroke="#a7d2d4" strokeOpacity=".07" strokeWidth=".8"/><ellipse cx="310" cy="270" rx="166" ry="238" fill="none" stroke="#a7d2d4" strokeOpacity=".06" strokeWidth=".8"/><circle cx="310" cy="270" r="238" fill="url(#planetLight)"/><circle cx="310" cy="270" r="238" fill="url(#planetShade)"/></g></g><circle cx="310" cy="270" r="238" fill="url(#planetAtmosphere)" stroke="#9bd8e6" strokeOpacity=".58" strokeWidth="1.7"/><circle cx="310" cy="270" r="240.5" fill="none" stroke="#77b8cb" strokeOpacity=".34" strokeWidth="4"/><circle cx="310" cy="270" r="243.5" fill="none" stroke="#a8dce5" strokeOpacity=".12" strokeWidth="1"/></svg></div><div className="globe-caption"><span>EP-01 · ETERNALTERA PRIME</span><span>LEFT CLICK TO SELECT · DRAG TO ROTATE</span></div></div><div className="cartography-layer-key"><span><i className="layer-key-biome"/>BIOME REGIONS · CURVED RADIAL BLENDS</span><span><i className="layer-key-border"/>TERRITORY POLYGON · OUTER BORDER</span></div><div className="territory-legend"><span><i style={{background:biomeColors['Tropical rainforest']}}/>Tropical</span><span><i style={{background:biomeColors['Temperate forest']}}/>Temperate</span><span><i style={{background:biomeColors['Grassland']}}/>Grassland</span><span><i style={{background:biomeColors['Desert']}}/>Desert</span><span><i style={{background:biomeColors['Tundra']}}/>Tundra</span><span><i style={{background:biomeColors['Alpine']}}/>Alpine</span><span><i style={{background:biomeColors['Savanna']}}/>Savanna</span><span><i style={{background:biomeColors['Wetlands']}}/>Wetlands</span><span><i style={{background:oceanBasinColors['Pacific Ocean']}}/>Pacific Ocean</span><span><i style={{background:oceanBasinColors['Atlantic Ocean']}}/>Atlantic Ocean</span><span><i style={{background:oceanBasinColors['Indian Ocean']}}/>Indian Ocean</span><span><i style={{background:oceanBasinColors['Southern Ocean']}}/>Southern Ocean</span><span><i style={{background:oceanBasinColors['Arctic Ocean']}}/>Arctic Ocean</span><span><i style={{background:'#dceff1',border:'1px solid #8dc9db'}}/>Polar ice caps</span></div></div><aside className="territory-inspector"><div className="inspector-top"><small>SELECTED TILE</small><span>{selectedTerritory.id}</span></div><div className="inspector-type">{selectedTerritory.kind==='Land'?'LAND REGION':'MARITIME REGION'}</div><h2>{selectedTerritory.continent}</h2><p>{selectedTerritory.biome}</p><div className="inspector-rows"><div><span>ELEVATION / DEPTH</span><b>{selectedTerritory.elevationMeters>=0?"+":""}{selectedTerritory.elevationMeters.toLocaleString()} m</b></div>{selectedTerritory.kind==="Land"&&<div><span>COUNTRY-SCALE AREA WEIGHT</span><b>{selectedTerritory.countryTileAreaWeightKm2.toLocaleString()} km²</b></div>}<div><span>TERRAIN</span><b>{selectedTerritory.terrain}</b></div><div><span>TECTONIC SETTING</span><b>{selectedTerritory.tectonicSetting}</b></div><div><span>TECTONIC PLATE</span><b>{selectedTerritory.plateName}</b></div><div><span>ADJACENT PLATE</span><b>{selectedTerritory.adjacentPlate}</b></div><div><span>CRUST</span><b>{selectedTerritory.crustType}</b></div><div><span>CLASSIFICATION</span><b>{selectedTerritory.kind}</b></div><div><span>PLANET</span><b>Eternaltera Prime</b></div></div><div className="biome-composition"><div className="biome-composition-head"><span>BIOME COMPOSITION</span><small>AREA DISTRIBUTION</small></div><div className="biome-composition-bar">{selectedTerritory.biomeComposition.map(part=><i key={part.name} style={{width:part.percentage+"%",background:biomeColors[part.name]}} title={part.name+" "+part.percentage+"%"}/>)}</div><div className="biome-composition-list">{selectedTerritory.biomeComposition.map(part=><div key={part.name}><span><i style={{background:biomeColors[part.name]}}/>{part.name}</span><b>{part.percentage}%</b></div>)}</div></div><label className="biome-filter-label">FILTER BIOME<select value={biomeFilter} onChange={e=>setBiomeFilter(e.target.value)}><option>All</option>{[...biomeNames,...seaBiomeNames].map(b=><option key={b}>{b}</option>)}</select></label><div className="inspector-foot">SELECT A POLYGON ON THE GLOBE TO INSPECT ITS REGION.</div></aside></div><div className="territory-note"><ShieldCheck size={15}/> Surface allocation: 25% continental land and 5% islands, for 30% total land and 70% ocean. The globe follows Earthlike continental geography across North America, South America, Europe, Africa, Asia, Australia and Antarctica, with Greenland and discontinuous island chains. The land is divided into 195 selectable country-scale territories whose relative tile weights follow World Bank land-area data, with a visual minimum for very small countries. The oceans are grouped into exactly 7 selectable sea tiles across the five named ocean basins.</div></>}{section!=='overview'&&section!=='planets'&&section!=='territories'&&<div className="placeholder-section"><div className="placeholder-icon">{React.createElement(activeNav.icon,{size:28})}</div><div className="section-kicker">STRATEGIC OPERATIONS</div><h1>{activeNav.label} <em>division.</em></h1><p>This command division is being prepared for the Eternaltera universe. Its systems will connect to the shared interplanetary world.</p><div className="placeholder-stats"><span><b>06</b> STAR SYSTEMS</span><span><b>04</b> KNOWN FACTIONS</span><span><b>4,210</b> MAPPED REGIONS</span></div><button className="primary-action" onClick={()=>setSection('planets')}>RETURN TO STELLAR ATLAS <ArrowRight size={15}/></button></div>}
<footer className="game-footer"><span>ETERNALTERA · A PERSISTENT MULTI-PLANET UNIVERSE</span><span>ALL SYSTEMS NOMINAL <i/></span></footer></section></div>{notice&&<div className="game-toast"><CircleDot size={15}/>{notice}</div>}</main>
}