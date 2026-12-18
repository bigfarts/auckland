import {bridgeU as mid,bridgeHalf as half,bridgeLevel as deck,flights,stairLevel} from './airport-access.js'
import {zinc,silver,steel,ink,white} from './airport-frame.js'

const cladding=0x97a4a9,rail=0x8e999c,paint=0xd4d4cb,glass=0x56778a
const cab=0x4c5c60
function canopy(f,a,z,y,h,w,thick=.186){
  const r=mid+w,l=mid-w
  f.face(paint,[l,h,z],[r,h,z],[r,y,a],[l,y,a],27)
  f.face(0xbfc7c6,[l,y-thick,a],[r,y-thick,a],[r,h-thick,z],[l,h-thick,z])
  for(const s of [-1,1]){
    const x=mid+s*w
    f.line([x,y-thick*.5,a],[x,h-thick*.5,z],thick+.05,cladding,.119)
  }
}
function sideGlass(f,d,y,h,x){
  const panels=Math.max(1,Math.round((h-y)/2.887))
  const point=(z,a)=>[x,a,z]
  const p=point(y,d+.917),q=point(h,d+.917),r=point(h,d+2.496),s=point(y,d+2.496)
  if(f.coarse){
    f.pane(glass,0,panels,1,p,q,r,s)
    return
  }
  f.b.face('screenGlass',glass,...[p,q,r,s].map(a=>f.top(...a)))
  for(let i=0;i<=panels;i++){
    const z=y+i*(h-y)/panels
    f.line(point(z,d+.809),point(z,d+2.647),.082,rail)
  }
  for(const a of [1.183,2.288])f.line(point(y,d+a),point(h,d+a),.038,silver)
}

function flight(f,q,northern){
  const run=(q.top-q.toe)/q.n
  const point=(i,h,d)=>[mid+d,stairLevel(q,i)+h,q.toe+run*i]
  const a=mid-half,b=mid+half
  const lower=q.grade
  // The soffit slopes with the stringers. Tread edges and the walking
  // function use exactly the same chainage.
  if(f.coarse)f.line(point(0,-.149,0),point(q.n,-.149,0),.358,rail,2*half)
  else{
    for(let j=1;j<=q.n;j++){
      const y=stairLevel(q,j),z=q.toe+run*(j-.5)
      f.box(mid,y-.233,z,half*2,.233,Math.abs(run)+.009,0x747974,0x9a9e99)
      f.cap(a,b,z-run*.409-.019,z-run*.409+.019,y+.004,j===1||j===q.n?0xd9a738:0xcacdc8,18)
    }
    const d=northern?1:-1
    f.face(silver,point(0,-.242,-d*half),point(0,-.242,d*half),
      point(q.n,-.242,d*half),point(q.n,-.242,-d*half))
    for(const s of [-1,1])f.line(point(0,.042,s*half),point(q.n,.042,s*half),.527,rail,.13)
  }
  for(const side of [-1,1]){
    const w=half*side
    const p=(i,h)=>point(i,h,w)
    f.face(cab,p(0,-.126),p(0,.894),p(q.n,.894),p(q.n,-.126))
    f.line(p(0,.967),p(q.n,.967),.096,steel,.146)
    if(f.coarse)continue
    for(let j=0;j<=q.n;j+=4)f.line(p(j,.676),p(j,1.062),.047,silver)
    f.line(p(0,1.091),p(q.n,1.091),.068,ink)
    if(!northern){
      f.b.face('screenGlass',glass,...[p(0,1.097),p(0,2.573),p(q.n,2.573),p(q.n,1.097)].map(a=>f.top(...a)))
      for(let j=0;j<=q.n;j+=8)f.line(p(j,.926),p(j,2.656),.084,paint)
    }
  }
  if(!northern)canopy(f,q.top,q.toe,deck+2.799,lower+2.799,half+.336)
  if(f.coarse)return
  for(let j=0;j<=q.n;j+=4)f.line(point(j,-.143,0),point(j,.958,0),.062,silver)
  f.line(point(0,.947,0),point(q.n,.947,0),.084,ink)
}

export function domesticLink(f){
  const a=flights[0].top,b=flights[1].top,m=(a+b)*.5,span=b-a
  const left=mid-half,right=mid+half
  f.box(mid,deck-.419,m,half*2,.419,span,steel,silver,true)
  canopy(f,a,b,deck+2.799,deck+2.799,half+.339)
  for(const side of [-1,1]){
    const x=mid+side*half
    f.box(x,deck-.431,m,.127,1.314,span,rail)
    f.box(x,deck+.823,m,.176,.116,span,paint)
    f.box(x,deck+2.446,m,.17,.254,span,silver)
    sideGlass(f,deck,a,b,x)
    if(!f.coarse){
      f.line([x-side*.124,deck+1.031,a],[x-side*.124,deck+1.031,b],.054,steel,.075)
      f.line([x-side*.247,deck+2.556,a],[x-side*.247,deck+2.556,b],.081,white)
    }
  }
  if(!f.far){
    // Long roof ties and a recessed luminaire on the centreline.
    for(let j=0;j<7;j++){
      const v=a+(j+.5)*span/7
      f.line([left,deck+2.498,v],[right,deck+2.498,v],.116,paint)
      const [x,y,z]=f.top(mid,deck+2.419,v)
      f.b.box(x,y,z,.264,.048,1.441,0xfee6c7,'archLantern')
      if(!f.coarse&&j%2===0){
        f.b.canopyLights??=[]
        f.b.canopyLights.push([x,z,y,2.412,.3111,.678])
      }
    }
  }
  for(const v of [405.97,420.243]){
    f.box(mid,10.411,v,5.316,.316,.736,rail)
    for(const s of [-1,1]){
      const x=mid+s*1.622
      f.post(x,v,4.24,10.572,.492,0xa2a4a3)
      if(!f.far)f.box(x,5.13,v,.681,1.431,.681,0x969994)
    }
  }
  flight(f,flights[0],true)
  flight(f,flights[1],false)
  // South canopy between the end of the stair and the terminal.
  const start=flights[1].toe
  canopy(f,start,445.7,8.248,8.879,3.988,.237)
  for(const s of [-1,1]){
    const x=mid+s*3.42
    for(let v=436;v<446;v+=4.55)f.post(x,v,4.29,8.051+.064*(v-436),.17,paint)
  }
  f.box(452.17,13.756,450.71,16.08,.417,10.962,cladding,white,true)
  for(const s of [-1,1]){
    const x=452.17+s*7.558
    f.post(x,446.904,4.1,13.756,.31,paint)
    f.line([x,8.389,446.904],[x-s*1.713,13.786,446.904],.207,paint)
  }
  // Lift core and landing above the public rental car floor.
  for(const s of [-1,1]){
    const x=mid+s*4.164
    f.box(x,5.211,400.98,3.764,15.646,6.617,0x7d898c,silver)
    f.glass([x-1.818,404.312],[x+1.818,404.312],6.238,20.41,glass,1,4,1.123)
  }
  f.box(mid,14.012,400.674,12.57,6.844,6.736,cladding,silver,true)
  f.box(mid,20.86,400.674,13.037,.733,7.044,zinc,white,true)
  if(!f.far){
    for(const [v,dir,label] of [[402.317,1,'Car park R'],[423.316,-1,'Domestic terminal']]){
      const y=deck+2.174
      f.box(mid,y-.222,v,3.341,.443,.137,ink)
      if(!f.coarse)f.place(mid,y,v+dir*.078,dir===1?0:Math.PI,()=>{
        f.b.label(label,0,0,0,3.124,.31,0xffcb28,ink,'shopfront')
      })
    }
  }
}

