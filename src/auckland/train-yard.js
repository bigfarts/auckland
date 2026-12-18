// Quay Street sidings. The three standing rakes in LINZ BA32_1000_3606
// are fitted to the service ways, running west to east. The fourth way
// remains free for shunting. Offsets are metres along each centreline
// from its intersection with the NZTM 1,758,460 m easting.
//
// Capital letters are 40 ft boxes, lowercase are 20 ft. An adjacent
// '-' is the unoccupied 10 ft end of a 50 ft wagon. The paired 20 ft
// loads have an open middle panel. A dot is a completely bare wagon.
// The colours follow roof samples. Markings and underframes are inferred.
// KiwiRail Freight Handling Code, section 12, wagon capabilities.
import {shade} from '../mesh.js'
import {trackIndex,trackPoint} from './streetscape-track-grade.js'
import {container} from './freight.js'
import {hash} from './world.js'

const sidings=[
  [87471623,172.34, 'B- L- tb gg tt tt gr or st bb tb tb bb go'],
  [977468545,-49.25,'dd rD dW ttb Lt Br wA -R -W -W -W -R -B A- -D -B -W W- R- rY wR R- Y- Y- S-'],
  [23907231,-35.55, 'gR wW -R -S bW oW rD W- Os -O B- -R -R -Y -R -R -R -O -A -D D- . . R- Sg']
]
const palette={b:0x346d9c,t:0x536a85,g:0x6e98be,l:0x838889,a:0x8aacaa,
  d:0x203956,r:0x94372b,s:0xa1584c,o:0xb45737,y:0xc4a35f,w:0xe1dfd5}
const signs=[-1,1]
const deck=.933,steel=0x463c34,black=0x2a2927,rim=0x665c52,brake=0xe5b02e
const longHalf=9.775,shortHalf=8.4

function trackAt(sections,id){
  const path=sections.filter(e=>e.id===id).sort((a,b)=>a.a.x-b.a.x)
  const anchor=path.find(e=>(e.a.x-2460)*(e.b.x-2460)<=0)
  if(!anchor)return null
  const first=anchor.a.u+anchor.len*(2460-anchor.a.x)/anchor.dx
  return d=>{
    const u=first+d*Math.sign(anchor.dx)
    const e=path.find(p=>p.a.u<=u&&p.b.u>=u)
    if(!e)return null
    return trackPoint(e,(u-e.a.u)/e.len)
  }
}

function boxes(code){
  if(code==='.')return []
  const items=[]
  const add=(k,x)=>{
    const name=k.toLowerCase()
    items.push({x,full:name!==k,col:palette[name],cold:name==='w'})
  }
  if(code.includes('-'))add(code.replace('-',''),code.startsWith('-')?1.524:-1.524)
  else if(code.length===3)for(let i=0;i<3;i++)add(code[i],(i-1)*6.134)
  else if(code.toLowerCase()===code){
    add(code[0],-4.591);add(code[1],4.591)
  }else{
    const first=code[0].toLowerCase()===code[0]
    add(code[0],first?-6.134:-3.067)
    add(code[1],first?3.067:6.134)
  }
  return items
}

let survey
export function yardWagons(){
  if(survey)return survey
  survey=[]
  const sheet=trackIndex({i:2,j:-1,x:2400,z:-1200})
  if(!sheet)return survey
  for(const [id,start,codes] of sidings){
    const at=trackAt(sheet.sections,id)
    if(!at)continue
    let u=start
    for(const code of codes.split(' ')){
      const cargo=boxes(code)
      const large=!cargo.length||cargo.length===3||cargo.length===2&&cargo.some(c=>c.full)
      const half=large?longHalf:shortHalf
      const bogie=half-2.29
      const a=at(u+half-bogie),b=at(u+half+bogie)
      u+=half*2
      if(!a||!b)continue
      // No level crossings on these sidings. Use the full 328 mm
      // railhead and the rise between axle groups to seat all wheels.
      const x=(a.x+b.x)*.5,y=(a.y+b.y)*.5+.328,z=(a.z+b.z)*.5
      const yaw=Math.atan2(a.z-b.z,b.x-a.x),grade=Math.atan2(b.y-a.y,bogie*2)
      survey.push({x,y,z,yaw,grade,half,bogie,cargo,id,key:hash(id,Math.round(u))})
    }
  }
  return survey
}
export function wagonAt(x,z){
  if(x<2399||x>2860||z< -1148||z> -960)return false
  for(const m of yardWagons()){
    const a=x-m.x,b=z-m.z
    if(Math.abs(a)>11||Math.abs(b)>5)continue
    const c=Math.cos(m.yaw),s=Math.sin(m.yaw)
    if(Math.abs(a*c-b*s)<m.half-.18&&Math.abs(a*s+b*c)<1.473)return true
  }
  return false
}

// One common silhouette and shadow for each wagon, fine running gear
// only on the near quay layer. The clear gaps in the deck are real.
function underframe(b,w,iron){
  const end=w.half-.465
  b.box(0,.579,0,end*2,.454,.574,steel,'paint',.537)
  for(const s of signs){
    b.box(0,.766,s*1.138,end*2,.263,.124,iron,'paint',.38)
    b.box((end-.128)*s,.698,0,.256,.386,2.472,iron,'paint',.57)
    b.box((end+.158)*s,.652,0,.626,.165,.18,steel)
    b.box((w.half-.133)*s,.65,.045*s,.268,.215,.288,black)
    b.box(w.bogie*s,.598,0,.873,.405,1.563,black)
    b.box(w.bogie*s,.82,0,2.98,.076,2.425,steel)
    for(const q of signs){
      const x=w.bogie*s+q*.825
      for(const t of signs){
        b.pipe([x,.355,t*.506],[x,.355,t*.631],.355,black,'paint',.355,8)
      }
    }
  }
  for(let j=-2;j<=2;j++)b.box(j*2.056,.716,0,.212,.342,2.175,steel,'paint',.58)
  for(const c of w.cargo){
    const high=c.cold||c.full&&!!(w.key&8)
    const tint=shade(c.col,.901+(w.key%17)*.012)
    container(b,c.x,deck,0,c.full,tint,1,0,(high?8:0)|(c.cold?4:0),w.key)
    b.box(c.x,deck-.022,0,c.full?12.159:6.012,.037,2.396,black)
  }
}

function bogie(b,z,x){
  const t=Math.sign(z)
  b.box(x,.429,z,2.126,.239,.18,steel,'paint',.47)
  b.box(x,.571,z,.681,.226,.224,black)
  for(const side of signs){
    const a=x+side*.825
    b.pipe([a,.355,0],[a,.355,z],.068,steel,'paint',.068,7,false)
    b.pipe([a,.355,.48*t],[a,.355,.514*t],.379,steel,'paint',.379,12,false)
    b.pipe([a,.355,.619*t],[a,.355,.64*t],.301,rim,'paint',.301,12)
    b.pipe([a,.355,.638*t],[a,.355,.647*t],.239,black,'paint',.213,10)
    b.box(a,.378,z,.298,.298,.233,black)
    b.pipe([a,.355,z],[a,.355,z+.155*t],.121,rim,'paint',.121,8)
    b.pipe([a,.355,z+.156*t],[a,.355,z+.18*t],.071,steel,'paint',.071,7)
    b.beam(a,.564,x+side*.27,.683,z,.094,.126,steel)
    b.beam(a,.321,x+side*.238,.239,z,.085,.099,steel)
    const spring=x+side*.099
    b.pipe([spring,.292,z+t*.112],[spring,.506,z+t*.112],.081,black,'paint',.081,6,false)
    for(let k=0;k<4;k++){
      const u=spring-.078,v=.313+k*.05
      b.beam(u,v,u+.156,v+.018,z+t*.172,.029,.042,rim)
    }
  }
}

function details(b,w,iron){
  const edge=shade(iron,1.296),end=w.half-.465
  for(const s of signs){
    bogie(b,s*.786,w.bogie)
    bogie(b,s*.786,-w.bogie)
    b.box(0,.888,s*1.154,end*2,.027,.199,edge)
    b.box(0,.649,s*1.134,end*2,.031,.164,steel)
    b.box((end-.028)*s,.891,0,.081,.061,2.472,edge)
    for(let k=-3;k<=3;k++){
      const x=k*(end-.212)/3
      b.box(x,.765,s*1.208,.104,.231,.051,edge)
      if(k%2===0)b.box(x+.174,.792,s*1.21,.172,.056,.022,brake)
    }
    for(const c of w.cargo)for(const q of signs){
      const x=c.x+(c.full?6.001:2.94)*q
      b.box(x,.899,s*1.137,.234,.089,.254,iron)
      b.box(x,.87,s*1.269,.13,.078,.052,brake)
    }
    // Compressed-air tanks under the deck. The angle cock and
    // flexible air line hang clear of the knuckle at both ends.
    b.pipe([-1.471,.488,s*.553],[-.328,.488,s*.553],.158,steel,'paint',.158,7)
    b.pipe([s*(end-.025),.701,.443],[s*(end+.194),.346,.41],.031,black,'paint',.034,5)
    b.box(s*(end+.053),.675,.45,.103,.109,.102,brake)
  }
  // Handbrake wheel at the end opposite the identification plates.
  const x=-end+.774,y=.524,z=1.251
  b.box(x,.648,z-.126,.224,.386,.206,steel)
  b.pipe([x,y,z-.103],[x,y,z+.032],.055,brake)
  const point=a=>[x+.235*Math.cos(a),y+.235*Math.sin(a),z]
  for(let i=0;i<12;i++){
    const a=point(i*Math.PI/6),c=point((i+1)*Math.PI/6)
    b.pipe(a,c,.017,brake,'paint',.017,5,false)
    if(i%3===0)b.pipe([x,y,z],a,.013,brake,'paint',.013,5,false)
  }
}

export function wagon(b,w){
  const iron=[0x766052,0x713b2e,0x65523f,0x5c4e45,0x694434][w.key%5]
  b.at(w.x,w.y,w.z,w.yaw,()=>{
    if(b.level)underframe(b,w,iron)
    else details(b,w,iron)
  },0,w.grade)
}

