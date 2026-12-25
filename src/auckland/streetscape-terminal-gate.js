// The private east gate at the port. The lane, crossing, fixture and
// signed roof all come from the same 1_-2 survey. Gate in its open
// position. The photographed cabinet and lamp sit inside the kerb.
import {annexSite} from './architecture-annex-plan.js'
import {terminalAccess} from './quay-terminal-entry.js'
import {groundAt} from './streetscape-height.js'
import {localEdge} from './streetscape-lot-lines.js'
import {meshSpan} from './streetscape-mesh-fence.js'

const axis=annexSite.axis,c=Math.cos(axis[2]),s=Math.sin(axis[2])
const point=annexSite.point
const run=point(16.25,-59.95),head=point(16.04,-57.18)
const steel=0x858e90,band=0x596366,pale=0xd4d4c4
function leaf(b){
  const [x,z]=run
  const e=localEdge(b,x,z,c,s)
  e.steel=band
  b.at(x,0,z,e.yaw,()=>{
    meshSpan(b,e,-4.02,4.02,1.73,false)
    if(b.level===2)return
    for(const t of [-3.96,-1.32,1.32,3.96]){
      const y=e.ground(t)
      b.box(t,y+.91,0,.097,1.817,.107,band,'metal')
      if(Math.abs(t)>3){
        b.pipe([t,y+.096,-.076],[t,y+.096,.076],.096,band,'metal',.096,8)
        b.box(t,y+.78,-.076,.152,.193,.063,0xcc612d,'paint')
      }
      if(t>0)continue
      b.line(t,y+.138,0,t+2.64,e.ground(t+2.64)+1.69,0,.048,.059,steel,'metal')
    }
    for(const d of [.22,1.79])b.line(-4.02,e.ground(-4.02)+d,0,4.02,e.ground(4.02)+d,0,.082,.095,steel,'metal')
  })
}

function equipment(b){
  const [x,z]=head
  const y=groundAt(b,x,z)+.132
  b.at(x,y,z,-axis[2],()=>{
    const mat=b.level===2?'far':'metal'
    // Nominal height and outreach from the pole shadow. The lamp
    // face and night optic use the same point in the streamed mesh.
    const h=9,angle=-axis[2]-.912
    b.pipe([0,-.24,0],[0,h-.47,0],.114,steel,mat,.067,b.level?5:9,false)
    b.hit(0,0,.25,.25)
    b.at(0,0,0,angle+axis[2],()=>{
      b.pipe([0,h-.55,0],[0,h+.082,1.61],.061,steel,mat,.045,6,false)
      b.box(0,h+.072,1.88,.37,.144,.764,band,mat)
      if(b.level===2)return
      b.box(0,h+.009,1.88,.283,.018,.533,0xf1efe1,'archLantern')
      const p=b.worldPoint(0,h,1.88)
      b.canopyLights??=[]
      b.canopyLights.push([p.x,p.z,p.y,h,angle,.94,9])
    })
    b.box(1.15,.825,-.262,.85,1.98,1.087,steel,mat)
    b.hit(1.15,-.262,.85,1.087)
    if(b.level===2)return
    b.box(1.15,1.834,-.262,.934,.081,1.145,pale,mat)
    b.box(1.15,.122,-.262,.982,.387,1.206,band,mat)
    if(b.level)return
    b.box(.714,1.018,-.262,.027,1.392,1.023,0xabb0a8,mat)
    b.box(.668,1.009,.086,.075,.155,.052,band,mat)
    b.pipe([0,-.109,0],[0,.264,0],.165,band,mat,.141,8)
  })
}

export function terminalGate(b){
  if(!b.covers(...run)&&!b.covers(...head))return
  const site=b.region.at(...run)
  if(!terminalAccess(site))return
  if(b.covers(...run))leaf(b)
  if(b.covers(...head)&&!site.p.some(([k,u,v])=>k===4&&
    Math.hypot(site.x+.1*u-head[0],site.z+.1*v-head[1])<3))equipment(b)
}
