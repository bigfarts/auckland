import {hash,jitterSeed} from './world.js'
import {pohutukawa} from './airport-landscape.js'
import {airportPoint} from './airport-plan.js'

const rows=[
  [-68.648,70.678,2.517,1.258,-.983],[-56.92,75.64,2.214,1.309,-.816],
  [-62.63,91.849,3.882,1.488,.438],[-83.392,53.784,3.581,1.726,.476],
  [-100.46,63.209,4.214,1.872,.438],[-93.01,27.284,4.792,1.882,.293],
  [-31.15,32.849,4.063,2.728,1.703],[-31.552,12.838,7.91,2.284,1.61],
  [-31.231,-9.45,8.13,2.134,1.472],[-31.16,-29.725,6.78,2.12,1.636],
  [-5.11,76.842,3.791,2.043,.107],[.92,108.13,3.718,1.503,.813],
  [8.891,96.437,4.617,2.426,.122],[40.154,96.119,5.938,2.711,.047],
  [115.718,95.613,7.438,2.614,.036],[149.122,94.287,6.324,2.71,.051],
  [182.441,94.673,8.19,2.073,-.187],[223.686,-29.493,3.214,1.742,1.69]
]
const green=[.91,1.114,.901],flax=[1.313,1.12,.742],gold=[1.39,1.193,.934]
const fern=[.87,1.046,1.094]
const forms=[
  ['karamu',.673,.561,green],['sedge',.539,.468,flax],['flax',.874,.557,green],
  ['astelia',.576,.459,fern],['fescue',.418,.36,gold],['korari',1.171,.489,flax],
  ['kawakawa',.666,.47,fern],['pukio',.478,.437,gold]
]
const tau=2*Math.PI,basalt=0x79756b,rail=0x46474a
function planter(f,u,v,a,b,angle,tree){
  const c=Math.cos(angle),s=Math.sin(angle),block=f.b
  const key=hash(u,v,5176),rnd=jitterSeed(key)
  const centre=f.floor(u,v,.132)
  const h=centre+.117
  const at=(t,d,y=h)=>{
    const p=d*(1+.071*Math.cos(3*t+key*.081)+.052*Math.cos(5*t-1.51))
    const l=a*Math.cos(t)*p,r=b*Math.sin(t)*p
    return [u+c*l-s*r,y,v+s*l+c*r]
  }
  const q=(...p)=>f.top(...at(...p))
  const N=block.level?16:28
  const seat=tree?key%3!==0:a<3.267
  const begin=seat?Math.floor(N*(.52+.09*rnd(0,1))):0
  const end=seat?begin+Math.ceil(N*.287):0
  const centrePt=f.top(u,h,v)
  const rim=1-.113/Math.min(a,b)
  for(let i=0;i<N;i++){
    const t=tau*i/N,r=tau*(i+1)/N
    block.face('earth',0xb3a39a,centrePt,q(r,rim),q(t,rim),null,
      [0,0,a*Math.cos(r)*.5,b*Math.sin(r)*.5,a*Math.cos(t)*.5,b*Math.sin(t)*.5])
    const y=h+.046
    block.face('rock',basalt,q(r,1,h-.497),q(t,1,h-.497),q(t,1,y),q(r,1,y))
    block.face('rock',0x989388,q(t,rim,y),q(r,rim,y),q(r,1,y),q(t,1,y))
    if(i<begin||i>=end||f.coarse)continue
    const p=1.02+.21/Math.min(a,b)
    const height=centre+.478
    const seatA=at(t,p,height-.076),seatB=at(r,p,height-.076)
    f.line(seatA,seatB,.127,0x615044,.49)
    const grain=(i-begin)*.581
    block.face('stationTimber',i%4?0xab7448:0xb27d54,q(t,p-.253/b,height),q(r,p-.253/b,height),
      q(r,p+.253/b,height),q(t,p+.253/b,height),[grain,0,grain+.581,0,grain+.581,.504,grain,.504])
    if(i===begin||i===end-1||i%3===1){
      const m=r+(t-r)*.43,[x,,z]=at(m,p)
      f.post(x,z,centre-.19,height-.116,.096,rail)
      if(!block.level)f.box(x,height-.091,z,.264,.061,.169,rail)
    }
  }
  if(f.coarse)return
  f.place(u,h,v,angle,()=>block.hit(0,0,a*1.66,b*1.612))
  const base=h-.113
  const add=(i,t,d,form,height,r,hue)=>{
    const [X,,Z]=q(t,d)
    block.crowns.push({x:X-block.ox,z:Z-block.oz,y:base,form,h:height,rx:r,rz:r*rnd(.794,1.086),
      dx:0,dz:0,key:key+i+1,light:rnd(8.14,12.36),hue,deck:true,pitch:0,roll:0})
  }
  const count=Math.round(Math.min(54,Math.max(14,3.799*a*b))*(block.level?.554:1))
  for(let i=0;i<count;i++){
    const t=i*2.39996+rnd(-.103,.103),d=Math.sqrt((i+.47)/count)*.927
    if(tree&&d<.186)continue
    const [form,height,r,hue]=forms[(i%5===1?key+1:key+(i+i%3))%forms.length]
    const gain=rnd(.647,1.216)*(1.109-d*.211)
    add(i,t,d,form,height*gain,r*gain,hue)
  }
  if(tree||block.level)return
  if(v<42&&u< -26){
    add(count,1.961,.223,'ti',rnd(3.437,5.26),1.186,fern)
    add(count+1,.74,.21,'ti',rnd(2.486,3.572),.862,green)
  }
  for(let i=0;i<4;i++)add(count+3+i,1.31+i*.239,.71,'basalt',rnd(.235,.66),rnd(.33,.649),green)
}

// Short runs of boardwalk follow the path along the Novotel. Timber
// boards cross the direction of travel and the edge has a steel kerb.
function promenade(f,t){
  const l=-41.647,r=-37.773
  const at=(x,z,h=0)=>f.top(x,f.floor(x,z,.162+h),z)
  for(let j=0;j<12;j++){
    const a=t+j,z=a+1
    f.b.face('stationTimber',0x946443,at(l,z),at(r,z),at(r,a),at(l,a),
      [0,z,r-l,z,r-l,a,0,a])
  }
  for(const x of [l,r]){
    for(let j=0;j<4;j++){
      const a=t+j*3
      f.b.line(...at(x,a,.028),...at(x,a+3,.028),.071,.064,rail)
    }
  }
}

export function plazaGardens(b,frame){
  if(Math.abs(b.cx-2792)>b.size*.5+216||Math.abs(b.cz-16402)>b.size*.5+149)return
  for(const [u,v,,span] of pohutukawa){
    if(!b.covers(...airportPoint(u,v)))continue
    const a=span*.862,r=span*.547
    const angle=hash(u,v,491)%7*.16-.48
    planter(frame(),u,v,a,r,angle,true)
  }
  for(const p of rows){
    if(b.covers(...airportPoint(p[0],p[1])))planter(frame(),...p,false)
  }
  for(let v=-42;v<30;v+=12)if(b.covers(...airportPoint(-39,v+6)))promenade(frame(),v)
}

