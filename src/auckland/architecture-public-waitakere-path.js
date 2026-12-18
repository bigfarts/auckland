// Exterior walking surfaces between the forecourt and the lower end of
// Waitākere Lane. One surveyed edge drops 4 m beside the brick wall.
// End the timber balcony with a flight over the underlying grade.
import {shade} from '../mesh.js'
import {field} from './architecture-public-foyer.js'
import {groundAt} from './streetscape-height.js'
import {terrace as a,treading,treadLevel,bridgeAxis,bridgeTop} from './architecture-public-waitakere-lane.js'

const umber=0x705340,metal=0x70767a,glazing=0x5b717c,dark=0x30363a,pale=0xd0cbbb,oak=0xb78962
const kerb=0x989183
function safetyRail(b,x,y,u,h,v){
  const pipe=(l,r,t,radius)=>b.pipe([x+(u-x)*l,y+(h-y)*l+t,v],
    [x+(u-x)*r,y+(h-y)*r+t,v],radius,metal,'metal',radius,7,false)
  const steps=Math.ceil((u-x)/1.514)
  for(let i=0;i<=steps;i++){
    const s=i/steps,d=x+(u-x)*s,f=y+(h-y)*s
    b.box(d,f+.483,v,.046,1.112,.052,metal,'metal')
  }
  pipe(0,1,1.049,.031)
  if(b.level)return
  for(const h of [.214,.618,.961])pipe(0,1,h,.017)
}

export function woodDeck(b){
  const width=a.width-.036,r=a.end
  const low=treading(a.steps),deck=a.deck
  const wood=(l,r,h,i)=>{
    const w=r-l
    b.box((l+r)*.5,h-.135,width*.5,w,.259,width,umber,'paint',.692)
    if(b.level>1)return
    const n=Math.max(1,Math.round(w/(b.level?.435:.149)))
    for(let j=0;j<n;j++){
      const x=l+j*w/n
      const c=shade(oak,.952+.092*Math.sin(72.817*(j+i)))
      b.face('paint',c,[x,h,width],[x+w/n-.006,h,width],[x+w/n-.006,h,0],[x,h,0])
    }
  }
  wood(a.start,r,deck,1)
  for(let i=1;i<=a.steps;i++){
    const l=treading(i),h=treadLevel(i)
    wood(l,l+a.run,h,i)
    if(!b.level)b.box(l+.032,h+.003,width*.5,.026,.009,width-.142,metal)
  }
  field(b,a.start,r,8.117,deck-.127,a.width-.049,0x6b5443,'batten')
  b.line(low,treadLevel(a.steps)-.493,a.width-.096,a.start,deck-.493,a.width-.096,1.006,.151,umber)
  if(b.level>1)return
  b.box((a.start+r)*.5,deck+.027,a.width-.031,r-a.start,.091,.094,metal)
  const y=treadLevel(a.steps)-a.rise*.5,top=deck-a.rise*.5
  for(const z of [a.width-.042,.131])safetyRail(b,low,y,a.start,top,z)
  safetyRail(b,a.start,top,11.311,deck,a.width-.042)
  for(const u of [12.482,15.466,18.371,21.452]){
    b.box(u,deck+.157,a.width-.203,2.384,.326,.38,umber,'paint',.684)
    if(!b.level)for(let i=0;i<5;i++)b.box(u,deck+.362,a.width-.394+i*.09,2.382,.066,.077,oak)
  }
  for(let i=0;i<=12;i++){
    const u=11.274+i
    b.box(u,deck-.696,a.width-.124,.133,1.441,.133,umber)
  }
}

export function waitakereEdge(b){
  if(b.level>1)return
  // Use the same south kerb alignment as the 5.10 m-wide lane. With
  // the rise of the hill the southern planter edge follows that profile.
  const count=b.level?35:89
  const at=i=>{
    const x=-10446.04+34.08*i/count,z=2280.6-(x+10447.72)*11.1/48.7
    return [x,groundAt(b,x,z)+.088,z]
  }
  for(let i=0;i<count;i++){
    const [x,y,z]=at(i),[u,h,v]=at(i+1)
    b.line(x,y,z,u,h,v,.249,.207,kerb,'kerb')
  }
}

// The transparent passage between library and Unitec is pitched about
// 6% and sits 6–8 m above the lane. Use genuine side glass and opposite
// rails so the other façade can be seen through both layers.
export function libraryBridge(b){
  const first=5.563,last=21.967
  const A=bridgeAxis(first),B=bridgeAxis(last)
  const h1=bridgeTop(first),h2=bridgeTop(last)
  const length=Math.hypot(A-B,last-first)
  const angle=Math.atan2(A-B,last-first)
  const height=3.277,w=2.781
  b.at((A+B)*.5,(h1+h2)*.5,(first+last)*.5,Math.PI*.5-angle,()=>{
    const l=-length*.5,r=-l,deck=-height
    b.box(0,deck+.146,0,length,.283,w+.048,0x7a756d,'plaster')
    b.box(0,-.083,0,length,.177,w+.091,metal)
    if(b.level<2)for(let i=0;i<4;i++){
      b.box((i-1.5)*3.706,-.189,0,1.389,.042,.116,0xffe8c2,'archLantern')
    }
    for(const side of [-1,1])b.at(0,0,0,side===1?0:Math.PI,()=>{
      const d=w*.5
      for(const y of [deck+.228,-.174])b.box(0,y,d,length,.224,.141,dark)
      if(b.level>1){
        field(b,l,r,deck+.206,-.153,d,glazing)
        return
      }
      const n=11,step=length/n
      for(let j=0;j<=n;j++){
        const x=l+step*j
        b.box(x,(deck+.094)*.5,d,.064,height-.121,.093,dark)
        if(j===n)break
        field(b,x+.018,x+step-.018,deck+.303,-.245,d-.021,glazing,'balustrade')
      }
      for(const t of [.511,1.264])b.box(0,deck+t,d-.093,length,.041,.047,metal)
      if(!b.level){
        b.box(0,deck+.598,d,length,.042,.015,pale)
        for(const s of [-1,1]){
          const v=s*(r-1.151)
          b.box(v,-.166,d+.096,.041,.177,.168,metal)
        }
      }
    })
  },0,Math.atan2(h1-h2,length))
}
