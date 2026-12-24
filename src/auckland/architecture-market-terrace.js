// Terrace fittings at 103 Customs Street West. Table layout, pillar
// dimensions and rope sag are estimates from the Viaduct Harbour photo.
import {groundAt} from './streetscape-height.js'
import {awning} from './architecture-public-furniture.js'
import {terraceBearing,terracePots,soil} from './market-planters.js'

const iron=0x313330,oak=0x996038,edge=0x563b29,rope=0xb69364
const green=[0x4c6555,0x516a61,0x506659,0x415952]

// Front and back ranks leave a cross aisle at v=10. The central aisle
// and the last bay at the eastern end stay clear of both ranks.
const tables=[
  [-10.37,8.22,-.04],[-7.77,8.28,.025],[-5.21,8.21,-.055],[2.32,8.26,.019],
  [-10.21,11.72,.027],[-7.85,11.83,-.018],[-5.16,11.76,.035],[.64,11.77,-.017],[3.55,11.84,.048]
]

function foot(b,u,v){
  const p=b.worldPoint(u,0,v)
  return groundAt(b,p.x,p.z)-p.y
}

function chair(b,colour){
  // Painted slats over a steel frame. Give each foot its own grade.
  b.box(0,.451,0,.439,.042,.428,oak,'paint',.54)
  if(b.level){
    for(const k of [-1,1]){
      const z=.176*k
      b.face('paint',iron,[-k*.142,-.036,z],[k*.142,-.036,z],[k*.142,.43,z],[-k*.142,.43,z])
    }
    for(const s of [-1,1])b.face('paint',colour,[-s*.222,.453,-.197],[s*.222,.453,-.197],
      [s*.222,.887,-.263],[-s*.222,.887,-.263])
    return
  }
  for(const k of [-1,1]){
    const x=k*.209
    for(const j of [-1,1]){
      const z=j*.207
      b.pipe([x,foot(b,x,z)-.014,z],[k*.171,.438,j*.162],.017,colour,'metal',.018,4,false)
    }
    b.pipe([x,.427,-.181],[x,.904,-.258],.019,colour,'metal',.018,4,false)
    b.pipe([x,.417,-.203],[x,.417,.196],.017,iron,'metal',.017,4,false)
  }
  b.box(0,.88,-.257,.448,.051,.038,colour,'metal')
  for(let i=-2;i<=2;i++){
    const x=i*.072
    for(const s of [1,-1])b.face('paint',colour,[x-s*.022,.45,-.184],[x+s*.022,.45,-.184],
      [x+s*.022,.876,-.251],[x-s*.022,.876,-.251],null,[.51,.51,1,1])
  }
}

function diningTable(b,index){
  const height=.784
  b.box(0,height-.033,0,1.47,.066,.826,oak,'paint',.58)
  for(const k of [-1,1]){
    const x=k*.496,y=foot(b,x,0)
    b.box(x,(height+y-.055)*.5,0,.071,height-y-.055,.076,iron,'metal')
    b.box(x,y+.008,0,.287,.039,.56,iron,'metal')
    for(const j of [-1,1]){
      const offset=Math.sin(index*8.18+k*9.14+j)
      const u=k*.347,v=j*(.622+.031*offset)
      b.at(u,foot(b,u,v),v,(j>0?Math.PI:0)+.104*offset,()=>chair(b,green[(index+j+k)&3]))
    }
  }
  if(!b.level){
    for(let i=-1;i<=1;i++)b.box(0,height,i*.205,1.466,.002,.006,edge)
    if(index%3===1){
      b.box(-.44,height+.049,.113,.143,.099,.079,iron)
      b.box(-.44,height+.127,.113,.132,.142,.015,0xdccbad)
    }
  }
  if(index===2)awning(b,0xe6ddcc,2.367,true)
  b.hit(0,0,1.47,1.755)
}

// Share each cross section between neighbouring rope segments so
// the compact open tube still has a continuous outline in close views.
function tether(b,a,c,low,high,v){
  const sag=Math.min(.32,.177*(c-a)),n=b.level?3:7,sides=b.level?3:6
  const ring=t=>{
    const y=low+(high-low)*t-4*t*(1-t)*sag
    const slope=(high-low-4*sag*(1-2*t))/(c-a)
    return Array.from({length:sides},(_,i)=>{
      const q=2*Math.PI*i/sides,r=.031*Math.cos(q)/Math.hypot(1,slope)
      return [a+t*(c-a)-slope*r,y+r,v+.031*Math.sin(q)]
    })
  }
  let left=ring(0)
  for(let i=1;i<=n;i++){
    const right=ring(i/n)
    for(let j=0;j<sides;j++){
      const k=(j+1)%sides
      b.face('paint',rope,left[j],left[k],right[k],right[j])
    }
    left=right
  }
  if(!b.level)for(const [x,y] of [[a,low],[c,high]])b.box(x,y,v,.072,.097,.1,iron,'metal')
  b.hit((c+a)*.5,v,c-a,.062)
}

function stanchions(b,centres,v){
  const widths=.493,depth=.47
  const tops=centres.map(x=>foot(b,x,v)+1.024)
  for(let i=0;i<centres.length;i++){
    const x=centres[i],h=tops[i]
    const count=b.level?1:5
    for(let k=0;k<count;k++){
      const y=h-1.098+(k+.5)*1.098/count
      b.box(x,y,v,widths-.004*(k%2),1.098/count-.002,depth,k%2?0xdcd3bd:0xe3d9c6,'plaster',.92)
    }
    b.box(x,h+.048,v,.613,.106,.594,edge,'paint',.69)
    if(!b.level){
      b.box(x,h+.105,v,.589,.019,.570,oak)
      for(const k of [-1,1])b.box(x+k*.211,h+.047,v-depth*.626,.018,.069,.012,iron,'metal')
    }
    b.hit(x,v,widths,depth)
    if(!i)continue
    tether(b,centres[i-1]+widths*.5,x-widths*.5,tops[i-1]-.141,h-.141,v)
  }
}

export function marketTerrace(b){
  b.at(1128.3,0,-1480.8,-terraceBearing,()=>{
    stanchions(b,[-11.61,-8.93,-6.31,-3.47],6.69)
    // The two middle piers carry the timber rail beneath the letters.
    stanchions(b,[-.024,1.09,3.51,4.91],6.79)
    for(const [i,[u,v,yaw]] of tables.entries()){
      b.at(u,foot(b,u,v),v,yaw,()=>diningTable(b,i))
    }
    for(const [u,v] of terracePots){
      const y=foot(b,u,v),n=b.level?7:14
      b.pipe([u,y-.066,v],[u,y+soil+.037,v],.247,0x5d5953,'plaster',.321,n,false)
      b.pipe([u,y+soil+.006,v],[u,y+soil+.047,v],.327,iron,'metal',.327,n)
      b.disc(u,y+soil+.049,v,.302,0x403127,'aggregate',n)
      b.hit(u,v,.575,.575)
    }
  })
}
