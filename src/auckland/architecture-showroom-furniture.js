// Product families inferred from surveyed tenancy names. The furniture,
// not a claim about stock on any given day, follows the proportions and
// display arrangements in Bedpost's New Zealand showroom photographs.
// https://www.bedpost.co.nz/stores/detail/pukekohe
// https://www.bedpost.co.nz/stores/detail/hamilton
import {shade} from '../mesh.js'
import {contact,counter,panel,illuminated,enamel,ink,finishUV} from './architecture-showroom-room.js'

const cotton=[0xebe8df,0xe9e8da,0xc2ced1,0xe9e0d4,0xc1b9a7]
const timber=[0xba9168,0x49332a,0x997153,0xab8865,0x674833]
const throws=[0x7f8773,0x426279,0x4c5357,0x908375,0xc4976f]
const upholstery=[0x635347,0xa59987,0x4f5b60,0xa56f4b,0x4d514d,0x7b8785]

// A bevel catches the light along the top piping of each cushion. The
// contact face underneath is omitted as it rests on the lower carcass.
function cushion(b,x,y,z,w,h,d,c,finish=42){
  if(b.level)return counter(b,x,y+h*.5,z,w,h,d,c)
  const pad=Math.min(.063,h*.281,w*.139,d*.137)
  const bevel=Math.min(.065,d*.109,w*.14)
  const soft=finish===42&&h<.39
  const p=(t,u)=>{
    const l=x-w*.5+u,r=x+w*.5-u,a=z+d*.5-u,f=z-d*.5+u
    const q=Math.min(bevel,(r-l)*.25,(a-f)*.25)
    return [[l+q,t,a],[r-q,t,a],[r,t,a-q],[r,t,f+q],
      [r-q,t,f],[l+q,t,f],[l,t,f+q],[l,t,a-q]]
  }
  const low=p(y,soft?.031:0),mid=p(y+h-pad,0),high=p(y+h,pad)
  const centre=[x,y+h+(soft?.036:.005),z]
  const uv=points=>points.flatMap(([u,,v])=>[-128*finish-(u-x+w*.5),z+d*.5-v])
  for(let i=0;i<8;i++){
    const k=(i+1)&7
    const len=Math.hypot(mid[k][0]-mid[i][0],mid[k][2]-mid[i][2])
    const q=(i&1)?.917:1.
    b.face('archAisle',c,low[i],low[k],mid[k],mid[i],finishUV(finish,len,h),[.454,.454,.86*q,.86*q])
    b.face('archAisle',c,mid[i],mid[k],high[k],high[i],finishUV(finish,len,pad),[.86*q,.86*q,.94,.94])
    b.face('archAisle',c,high[i],high[k],centre,null,uv([high[i],high[k],centre]),[.931,.931,1.046])
  }
}

function nightstand(b,x,z,oak,h,lit){
  contact(b,x,z,.57,.482)
  counter(b,x,h*.5,z,.523,h,.438,oak)
  if(b.level)return
  counter(b,x,h,z,.572,.058,.466,shade(oak,1.283))
  for(let k=0;k<2;k++){
    const v=h*(.297+.433*k)
    panel(b,x,v,z+.221,.498,h*.402,shade(oak,1.107))
    panel(b,x,v+.052,z+.224,.128,.019,ink)
  }
  if(!lit)return
  counter(b,x,h+.128,z,.134,.237,.137,ink)
  b.pipe([x,h+.217,z],[x,h+.487,z],.197,0xeddfca,'archAisle',.158,8,true)
  illuminated(b,x,h+.237,z+.201,.281,.014,0xf1d1a7)
}

function throwEnd(b,x,z,w,y,c){
  // Tuck a ribbed cotton throw around the foot and the far edge.
  const left=x-w*.5,right=x+w*.5
  const n=b.level?1:12
  for(let j=0;j<n;j++){
    const a=left+w*j/n,t=left+w*(j+1)/n
    const u=i=>y+.013+Math.sin(i*2.165)*.009
    const k=i=>y-.156+Math.sin(i*.766)*.035
    const shadeM=shade(c,.943+.055*Math.cos(j*1.162))
    const s=-43*128-w*j/n,e=-43*128-w*(j+1)/n
    b.face('archAisle',shadeM,[a,u(j),z],[t,u(j+1),z],[t,y+.038,z-.511],[a,y+.038,z-.511],[s,0,e,0,e,.511,s,.511])
    b.face('archAisle',shadeM,[a,k(j),z+.028],[t,k(j+1),z+.028],[t,u(j+1),z],[a,u(j),z],
      [s,-.171,e,-.171,e,0,s,0],[.531,.531,.937,.937])
  }
}

function bed(b,x,z,w,seed,rear=false){
  const i=seed%5
  const oak=timber[i],blanket=cotton[(seed+2)%5],throwColour=throws[(seed+1)%5]
  const headHeight=.981+.093*(i%4),head=seed%3===1?oak:upholstery[i]
  const h=.631+.037*(i%3)
  contact(b,x,z,w+.151,2.176)
  counter(b,x,.233,z,w-.093,.341,2.013,oak,.412)
  counter(b,x,headHeight*.5,z-1,w+.049,headHeight,.129,head,.439)
  if(!b.level&&!rear)for(const sign of [-1,1])counter(b,x+sign*(w*.5-.151),.052,z+.931,.064,.104,.071,ink)
  if(b.level||rear){
    counter(b,x,(.388+h)*.5,z,w,h-.388,2.033,blanket)
    counter(b,x,h+.091,z-.724,w*.804,.181,.401,enamel)
    panel(b,x,h-.081,z+1.019,w,.167,throwColour)
    return
  }
  if(head!==oak){
    const n=5+(seed&3)
    for(let j=1;j<n;j++)panel(b,x+w*(j/n-.5),.5*(headHeight+h),z-.934,.009,headHeight-h-.018,shade(head,.71))
  }
  cushion(b,x,.387,z,w,h-.388,2.05,blanket,41)
  panel(b,x,.411,z+1.027,w-.009,.017,cotton[i])
  for(const s of [-1,1]){
    const a=x+s*w*.222
    cushion(b,a,h-.016,z-.675,w*.436,.181,.423,enamel)
    if(i%3===1)continue
    b.at(a,h+.185,z-.571,.087*s,()=>{
      cushion(b,0,-.135,0,w*.272,.276,.177,cotton[(seed+1)%5])
    },-.224)
  }
  throwEnd(b,x,z+1.039,w+.019,h,throwColour)
  const card=x+w*.277
  panel(b,card,.295,z+1.063,.184,.089,enamel)
  panel(b,card,.308,z+1.067,.11,.021,ink)
}

function sofa(b,x,z,w,seed,rear=false){
  const body=upholstery[seed%upholstery.length]
  const arms=.161,seatWidth=w-2*arms
  contact(b,x,z,w+.08,1.086)
  counter(b,x,.221,z,w,.261,.911,shade(body,.801))
  counter(b,x,.531,z-.383,w,.694,.236,body)
  if(b.level||rear){
    counter(b,x,.385,z+.093,w-.226,.168,.722,shade(body,1.222))
    return
  }
  const count=w>1.763?3:2,pitch=seatWidth/count
  for(let j=0;j<count;j++){
    const u=x-seatWidth*.5+(j+.5)*pitch
    cushion(b,u,.326,z+.112,pitch-.016,.153,.714,shade(body,1.096))
    b.at(u,.657,z-.194,0,()=>{
      cushion(b,0,-.215,0,pitch-.011,.447,.217,body)
    },-.18)
  }
  for(const side of [-1,1]){
    const u=x+(w-arms)*side*.5
    cushion(b,u,.284,z+.049,arms,.364,.838,body)
    b.at(u-side*.251,.638,z+.017,-side*.224,()=>{
      cushion(b,0,-.161,0,.327,.354,.146,throws[(seed+side+5)%5])
    },-.273,-.245*side)
  }
}

function wall(b,s){
  const {l,r,d,h,seed}=s
  const dz=-d+.032
  const n=Math.max(1,Math.round((r-l)/4.721))
  const step=(r-l)/n
  for(let j=0;j<n;j++){
    const x=l+step*(j+.5)
    const i=(seed+j)%5,oak=timber[i]
    if((j+seed)%3===2){
      counter(b,x,.762,dz+.238,2.065,1.521,.466,oak)
      if(!b.level){
        for(let k=0;k<4;k++){
          const u=x+(k-1.5)*.498
          panel(b,u,.79,dz+.474,.482,1.379,shade(oak,1.157))
          panel(b,u+(k%2?-.18:.18),.814,dz+.483,.018,.215,ink)
        }
        counter(b,x,1.546,dz+.231,2.121,.067,.503,shade(oak,1.336))
      }
      continue
    }
    const w=Math.min(step-.139,i===1?2.361:1.443),v=Math.min(h-.52,1.931)
    panel(b,x,v,dz,w,.742,oak)
    panel(b,x,v,dz+.012,w-.062,.681,enamel)
    panel(b,x,v,dz+.017,w-.183,.573,0x73939d)
    if(!b.level)for(let k=0;k<2;k++){
      const col=k?0x2f4746:0xa7b6a4,N=7
      const point=(n,top)=>[x+(w-.183)*(n/N-.5),v+(top?.021+.083*Math.sin(n*.716+i+2*k)-k*.127:-.287),dz+.025+.009*k]
      for(let n=0;n<N;n++)b.face('archAisle',col,point(n),point(n+1),point(n+1,1),point(n,1))
    }
  }
}

export function upholstered(b,s,rows){
  const beds=s.kind==='beds'
  const {d,seed}=s
  wall(b,s)
  for(const [side,[a,r]]of rows.entries()){
    const w=r-a
    if(w<1.212)continue
    const count=Math.max(1,Math.round(w/(beds?2.822:3.047)))
    const span=w/count
    for(let j=0;j<count;j++){
      const i=((seed>>>11)+j+side*5)%47
      const x=a+span*(j+.5)
      const width=Math.min(span-.219,beds?1.537+.132*(i%3):1.791+.164*(i%3))
      const z=beds?-2.036:-1.476
      const build=beds?bed:sofa
      build(b,x,z,width,i)
      if(span-width>1.118)nightstand(b,x+.5*(width+.631),beds?z-.697:z-.259,timber[i%5],.617,i%3!==1)
      if(d>5.41)build(b,x,beds?-d+1.698:-d+1.126,width*.951,i+4,true)
    }
  }
}
