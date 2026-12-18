// Auckland Transport TDM, Footpaths and the public realm, table 6.
// Hardwood boards have an eased arris, oak end grain, and a separate
// metal bearer. Each shoe meets its own supporting triangle on a grade.
import {shade} from '../mesh.js'
import {groundAt} from './streetscape-height.js'
import {hash,noise} from './world.js'
const iron=0x373f40,steel=0x929694,lead=0x485151
const wood=[0xa37b54,0x946648,0x986d4b,0x956649,0x996c47,0xaa8058]

export function relativeGround(b,x,z){
  const p=b.worldPoint(x,0,z)
  return groundAt(b,p.x,p.z)+.132-p.y
}
export function plinth(b,x,z,w,d,col=0x87847b,min=.016){
  const a=w*.5,c=d*.5
  const heights=[relativeGround(b,x,z),relativeGround(b,x-a,z-c),relativeGround(b,x-a,z+c),
    relativeGround(b,x+a,z-c),relativeGround(b,x+a,z+c)]
  const low=Math.min(...heights)-.092,top=Math.max(...heights)+min
  b.box(x,(low+top)*.5,z,w,top-low,d,col,'kerb',.491)
  return top
}

// Grain along the whole board, including both fillets. V is the fibre
// direction shared with the timber finish on front gates.
function slat(b,w,h,d,col,key){
  const t=h*.5,v=d*.5,l=-w*.5,r=-l,c=.0057
  const ring=[[-t,v],[t-c,v],[t,v-c],[t,-v+c],[t-c,-v],[-t,-v]]
  const u=2.5+Math.abs(key)%211
  const y=776.084+noise(w,key,117)*.719
  for(let i=0;i<6;i++){
    const [ay,az]=ring[i],[by,bz]=ring[(i+1)%6]
    const f=u-Math.hypot(ay-by,az-bz)/.298
    const g=2*u-f
    b.face('paling',col,[l,ay,az],[r,ay,az],[r,by,bz],[l,by,bz],
      [f,y,f,y+w,g,y+w,g,y],i===5?[.52,.52,.68,.68]:null)
  }
  for(const a of [-1,1]){
    const x=-r*a
    const colour=shade(col,.77)
    b.face('paint',colour,[x,-t,v*a],[x,t-c,v*a],[x,t-c,-v*a],[x,-t,-v*a])
    b.face('paint',colour,[x,t-c,v*a],[x,t,(v-c)*a],[x,t,(-v+c)*a],[x,t-c,-v*a])
  }
}
function bolt(b,x,y,z,r,colour){
  b.pipe([x,y-.004,z],[x,y+.004,z],r,colour,'metal',r*.84,5)
}

export function seat(b,w=1.731,back=true){
  const point=b.worldPoint(0,0,0),key=hash(point.x,point.z,916)
  const hue=.882+noise(point.x,point.z,77)*.214
  const finish=back&&key%5===0?0x525d5f:iron
  const count=b.level?1:5
  const board=(index,y,z,w,h,d,a)=>{
    const col=shade(wood[(index+key)%wood.length],hue)
    b.at(0,y,z,0,()=>{
      if(b.level)b.box(0,0,0,w,h,d,col)
      else{
        slat(b,w,h,d,col,key+index*511)
        for(const s of [-1,1])bolt(b,s*w*.384,h*.5,0,.0069,steel)
      }
    },a)
  }
  for(let i=0;i<count;i++){
    const pitch=.469/count,z=(i+.5)*pitch-.226
    const rise=.423+.041*z+.082*z*z
    board(i,rise,z,w,.044,pitch-.008,-.041-.164*z)
  }
  const n=b.level?1:4
  if(back)for(let j=0;j<n;j++){
    const h=.358/n,v=(j+.5)*h
    board(j+5,.536+v,-.191-v*.165,w,.038,h-.011,Math.PI*.5-.164)
  }
  for(const sign of [-1,1]){
    const x=sign*w*.384
    const pad=plinth(b,x,0,.21,.318)
    b.box(x,pad+.013,0,.159,.032,.27,finish,'metal')
    b.line(x,.344,-.215,x,.364,.238,.084,.069,finish,'metal')
    if(b.level){
      b.box(x,(pad+.36)*.5,0,.115,.36-pad,.136,finish,'metal')
    }else{
      for(const side of [-1,1]){
        b.line(x,pad+.026,.057*side,x,.35,.152*side,.069,.071,finish,'metal')
        for(const a of [-1,1])bolt(b,x+a*.053,pad+.035,.099*side,.011,steel)
      }
      b.box(x,.287,0,.063,.04,.219,finish,'metal')
      if(back){
        // Round-ended arm returns sit just inside the hardwood ends.
        const path=[[.409,.167],[.602,.143],[.651,.122],[.681,.08],[.691,.028],
          [.693,-.167],[.678,-.215],[.651,-.232]]
        const a=sign*(w*.5-.098)
        for(let i=1;i<path.length;i++)
          b.pipe([a,...path[i-1]],[a,...path[i]],.022,lead,'metal',.022,7,false)
        b.box((x+a)*.5,.391,.167,Math.abs(x-a)+.048,.052,.063,finish,'metal')
        b.box((x+a)*.5,.649,-.237,Math.abs(x-a)+.048,.049,.053,finish,'metal')
      }
    }
    if(back)b.line(x,.355,-.18,x,.878,-.277,.058,.056,finish,'metal')
  }
  b.hit(0,-.019,w,.55)
}

export function receptacle(b,key,recycling=false){
  const body=key%3===0?0x313c40:0x333b3c,trim=recycling?0x2c779c:lead
  const pad=plinth(b,0,0,.476,.452,0x6d6e65)
  const lid=.942
  b.box(0,pad*.5+.099,0,.457,.208-pad,.436,iron,'metal',.534)
  b.box(0,.454,0,.461,.615,.424,body,'metal',.61)
  for(const sign of [-1,1]){
    b.box(.22*sign,.851,0,.055,.199,.443,body,'metal')
    b.box(0,.839,.094*sign,.42,.196,.019,0x182121)
  }
  b.box(0,.152,0,.542,.061,.512,iron,'metal')
  b.box(0,.743,0,.534,.057,.511,trim,'metal')
  b.box(0,lid,0,.558,.037,.532,trim,'metal')
  b.box(0,lid+.022,0,.54,.009,.513,steel,'metal')
  for(let i=0;i<4;i++){
    const angle=Math.PI*.5*i
    const side=i%2===0,d=side?.231:.249,w=side?.498:.443
    b.at(0,0,0,angle,()=>{
      const n=6,step=w/n
      for(let j=0;j<n;j++){
        const col=wood[(j+key+i*3)%wood.length]
        b.at((j+.5)*step-w*.5,.451,d,0,()=>slat(b,.551,step-.009,.032,col,key+i*47+j*131),
          0,Math.PI*.5)
      }
      if(side){
        b.box(0,.768,.213,.391,.012,.088,lead,'metal')
        b.box(0,.756,.262,.462,.017,.011,steel,'metal')
        b.box(0,.924,.202,.419,.024,.102,0x232c2d,'metal')
        b.box(0,.147,.26,.105,.042,.007,steel,'metal')
        b.box(0,.147,.267,.036,.018,.006,iron)
      }
    })
  }
  b.hit(0,0,.552,.521)
}
