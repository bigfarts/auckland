import {newLynn} from './streetscape-lynn-station.js'
import {winterGarden} from './vegetation-glasshouse.js'
import {rotundaID} from './vegetation-rotunda-plan.js'
import {bandstand} from './vegetation-rotunda.js'
import {stationRoof} from './station-plans.js'
import {portStructure} from './architecture-port.js'
import {airportBuilding} from './airport-build.js'
import {kohimaramaClub} from './coastal-kohi-club.js'
import {ferryBuilding} from './ferry-architecture.js'
import {universityBuilding} from './university.js'
import {publicBuilding} from './architecture-public.js'
import {glenfield} from './architecture-glenfield.js'
import {westernShops} from './architecture-kroad-west.js'
import {easternShops} from './architecture-kroad-east.js'
import {saintMary} from './architecture-mary.js'
import {holyTrinity,selwynChapel,chapterHall} from './architecture-trinity.js'
import {churchSite} from './architecture-cathedral-shell.js'
import {saintPatrick} from './architecture-patrick.js'
import {edenPark} from './architecture-eden.js'
import {dominion} from './architecture-dominion.js'
import {museum} from './architecture-museum.js'
import {roof} from './roofs.js'
import {landmark} from './architecture-landmarks.js'
import {signature,obeliskSite,steps} from './architecture-signature.js'

const tau=Math.PI*2
const basalt=0x70716e,ash=0xbab9ac,bronze=0x495247

// This is a deliberately small symbolic figure. The model contains neither
// portrait geometry nor copies of the bronze or its memorial tablets.
function figure(b){
  const turned=(a,c,r,s=r,col=bronze)=>b.pipe(a,c,r,col,'metal',s,8)
  b.at(0,2.657,3.366,0,()=>{
    b.box(0,.062,0,1.056,.153,.707,bronze)
    turned([0,.794,0],[0,1.701,0],.262,.368)
    turned([0,1.666,0],[0,1.871,0],.335,.127)
    turned([0,1.882,.053],[0,2.148,.051],.153,.184,0x46473e)
    turned([0,2.131,.031],[0,2.307,.016],.192,.092,0x30312c)
    turned([0,2.028,-.068],[.04,2.259,-.16],.124,.044)
    for(const side of [-1,1]){
      const z=side<0?.153:-.111
      const foot=[side*.203,.206,z],knee=[side*.134,.611,z+.047]
      turned(foot,knee,.063,.113)
      turned(knee,[side*.122,1.096,0],.116,.135)
      turned([side*.195,.179,z-.065],[side*.195,.167,z+.174],.085,.063)
      const elbow=[side*.43,1.326,.09]
      turned([side*.269,1.722,.056],elbow,.123,.081)
      turned(elbow,[side*.29,side<0?1.146:1.623,.319],.083,.064)
    }
    turned([-.472,.854,.327],[-.219,1.299,.37],.123,.037)
    turned([0,.709,-.03],[0,1.197,-.042],.401,.293)
    for(let j=0;j<10;j++){
      const a=tau*j/20
      turned([.45*Math.cos(a),.716,-.397*Math.sin(a)-.09],[.34*Math.cos(a),1.779,-.259*Math.sin(a)-.068],.101,.069,0x465448)
    }
  })
}

function memorialSide(b,front){
  // The basalt face is inclined with the plinth. Narrow recessed courses
  // interrupt the face while the corner buttresses butt into the smooth shaft.
  const half=y=>3.195-.1162*y
  for(let j=0;j<11;j++){
    const y=.73+j*.459,top=y+.444
    const a=half(y)+.039,c=half(top)+.039
    b.face('rock',j%3===0?0x777773:0x85837d,[-a,y,a],[a,y,a],[c,top,c],[-c,top,c],null,[.756,.756,.966,.966])
    if(b.level<2)b.line(-a+.11,y+.019,a+.021,a-.11,y+.019,a+.021,.045,.041,0x535454)
  }
  b.box(0,6.08,2.731,5.48,.479,.19,0x807e77,'rock',.764)
  if(!front){
    b.at(0,3.662,2.862,0,()=>{
      b.box(0,0,.018,2.217,2.989,.106,0x54544a,'metal')
      b.box(0,0,.081,2.025,2.801,.046,0x433f33,'metal')
      if(b.level===2)return
      for(let i=0;i<17;i++){
        const w=i%7===0?.824:1.777-i%5*.08
        b.box(0,1.121-i*.138,.118,w,.026,.012,0x817455)
      }
    },-.116)
  }else{
    b.box(0,1.258,3.031,1.912,2.553,1.546,basalt,'rock',.633)
    for(let j=0;j<3;j++)b.box(0,2.26+j*.159,3.062,1.93+j*.147,.179,1.57+j*.092,0x817d74)
    if(b.level<2)figure(b)
  }
  if(b.level<2){
    const a=1.754,c=.921
    for(const side of [-1,1]){
      b.line(side*(a-.071),7.605,a,side*(c-.071),29.438,c,.038,.025,0x797a75)
      for(let i=1;i<15;i++){
        const y=7.6+21.85*i/15
        const d=1.755-.835*i/15
        b.line(0,y,d,side*d,y,d,.02,.02,0x979893)
      }
    }
  }
}

function buttress(b){
  for(let i=0;i<6;i++){
    const d=5.121-i*.203,y=i*.997
    const w=1.683-i*.066
    const tone=i%2?0x888781:0x77756d
    b.box(0,y+.48,d-.772,w,.98,1.586,tone,'rock',.716)
    b.box(0,y+.936,d-.79,w+.086,.113,1.681,tone)
  }
}
function obelisk(b,m,outline,lines,base){
  const top=base+.9
  const {x,z,yaw}=obeliskSite
  roof(b,outline,[],lines,top,top,0,0xbab7ab,true,'path')
  for(const e of lines)b.at(e.cx,top,e.cz,e.yaw,()=>{
    const h=Math.max(1.671,top-b.ground(e.cx,e.cz)+.442)
    const half=e.w*.5
    b.face('rock',0x777974,[-half,-h,.491],[half,-h,.491],[half,0,0],[-half,0,0],null,[.411,.411,.949,.949])
    const wall=(u,w)=>{
      b.box(u,.277,-.172,w,.58,.431,basalt,'rock',.62)
      b.box(u,.581,-.192,w+.029,.115,.526,0x94908a)
    }
    if(e.cz>4859.5){wall(0,e.w+.044);return}
    wall(0,7.68)
    for(const side of [-1,1]){
      wall(side*(half-.721),1.471)
      const {x,w,h,n,d}=steps(side)
      for(let i=0;i<n;i++)b.box(x,-(i+n)*h*.5/n-.06,(i+.5)*d,w,h*(n-i)/n+.12,d+.018,ash,'plaster')
    }
  })
  signature(b,landmark(m.x,m.z,m.id),base)
  for(let i=0;i<4;i++){
    b.at(x,top,z,yaw+i*tau*.25,()=>memorialSide(b,i===0))
    b.at(x,top,z,yaw+(i+.5)*tau*.25,()=>buttress(b))
  }
}
export function civic(b,m,outline,lines,base){
  if(stationRoof(m.id))return true
  if(winterGarden(b,m))return true
  if(m.id===rotundaID){bandstand(b);return true}
  if(newLynn(b,m))return true
  if(portStructure(b,m,base))return true
  if(airportBuilding(b,m))return true
  if(ferryBuilding(b,m))return true
  if(m.id===3948189){kohimaramaClub(b);return true}
  if(universityBuilding(b,m))return true
  if(glenfield(b,m))return true
  if(m.id===3973441||m.id===3928810||m.id===3928808){
    const mark=landmark(m.x,m.z,m.id)
    const [x,z,angle]=churchSite[mark.special]
    signature(b,mark,base,[],true)
    b.at(x,base,z,-angle,()=>{
      if(mark.special==='patrick')saintPatrick(b)
      if(mark.special==='trinity')holyTrinity(b)
      if(mark.special==='mary')saintMary(b)
    })
  }
  else if(m.id===3928809)selwynChapel(b,base)
  else if(m.id===-166256927287)chapterHall(b,base)
  else if(m.id===3969914)obelisk(b,m,outline,lines,base)
  else if(m.id===4015017||m.id===4014979||m.id===4014975) museum(b,m,outline,lines,base)
  else if(m.id===3951360||m.id===3951925||m.id===3951926) edenPark(b,m)
  else if(m.x>341&&m.x<528&&m.z>136&&m.z<298)return westernShops(b,m,lines,base)
  else if(m.x>560&&m.x<675&&m.z>78&&m.z<244)return easternShops(b,m,lines,base)
  else if(m.id!==3967772&&m.x> -310&&m.x< -70&&m.z>2700&&m.z<3250)return dominion(b,m,outline,lines,base)
  else return publicBuilding(b,m,outline,lines,base)
  return true
}
