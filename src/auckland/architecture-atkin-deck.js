// The shared roof over the shops is a parking court. The inner wall
// and the descending surface continue around to the rear motor entrance.
import {
  atkinAxes,atkinPoint,shopline,edge,back,join,west,tail,lane,start,sweep,inner,radius,
  outer,apron,outerWall,terrace,rampStations,rampLip,riseAt,turnAt,westAt
} from './architecture-atkin-plan.js'

const pale=0xb7b4a8,stone=0x8a8375,cap=0xc3bbae,metal=0x62676d
const seal=0x505252,marking=0xc0c0b5,oldGold=0xce9c48

function pavement(b,f,points){
  if(f.far)f.face(seal,...points)
  else{
    const projected=points.map(([u,y,v])=>{
      const [x,z]=atkinPoint(u,v)
      return [x,y,z]
    })
    b.face('aggregate',0x69696a,...projected)
  }
}
function paving(b,f,left,right,a,d,h){
  pavement(b,f,[[left,h(left,a),a],[left,h(left,d),d],[right,h(right,d),d],[right,h(right,a),a]])
}
function wall(f,a,d,col=stone,low=1.456){
  f.face(col,[a[0],low,a[2]],[d[0],low,d[2]],d,a,22)
}
function rail(f,a,d,height){
  const high=q=>[q[0],q[1]+height,q[2]]
  f.line(high(a),high(d),.162,cap,.187)
  f.face(stone,a,d,high(d),high(a),22)
  f.face(stone,d,a,high(a),high(d),22)
}
function high(u,v,h=0){return [u,terrace(u,v)+h,v]}
function descent(b,f){
  // At v = sweep the straight retaining wall becomes a quarter circle.
  const levels=[start,35.35,37.162,sweep]
  const arcs=f.coarse?5:12
  for(let i=1;i<=arcs;i++)levels.push(sweep+radius*Math.sin(Math.PI*i/(2*arcs)))
  const mark=(x,z)=>[x,riseAt(x,z),z]
  const inside=v=>mark(turnAt(v),v)
  const outside=v=>mark(westAt(v),v)
  const up=v=>high(turnAt(v),v)
  for(let i=1;i<levels.length;i++){
    const a=levels[i-1],d=levels[i]
    const l=outside(a),r=outside(d),q=inside(a),p=inside(d)
    const cuts=f.coarse?2:6
    for(let j=0;j<cuts;j++){
      const at=(v,u)=>mark(westAt(v)+(turnAt(v)-westAt(v))*u/cuts,v)
      pavement(b,f,[at(a,j),at(d,j),at(d,j+1),at(a,j+1)])
    }
    wall(f,l,r)
    rail(f,l,r,.433)
    f.face(stone,q,p,up(d),up(a),22)
    f.face(stone,p,q,up(a),up(d),22)
    rail(f,up(a),up(d),.217)
    pavement(b,f,[up(a),up(d),high(tail,d),high(tail,a)])
  }
  // Ramp lip and stair wall at the inboard corner of the lower apron.
  for(let i=1;i<rampStations.length;i++){
    const [l,a]=rampStations[i-1],[r,d]=rampStations[i]
    pavement(b,f,[[l,a,lane],[l,a,outer],[r,d,outer],[r,d,lane]])
    const left=[l,a,outer],right=[r,d,outer]
    wall(f,left,right)
    rail(f,left,right,l>15?.113:.259)
  }
  const c=inner+radius
  for(const [a,d]of [[c,tail],[tail,apron-.304]]){
    const h=a===c?.218:.387
    if(a===c)wall(f,high(a,lane),high(d,lane))
    else wall(f,[a,rampLip(a),lane],[d,rampLip(d),lane])
    rail(f,a===c?high(a,lane):[a,rampLip(a),lane],a===c?high(d,lane):[d,rampLip(d),lane],h)
  }
  const lower=[outerWall,rampLip(outerWall),outer]
  wall(f,[outerWall,rampLip(outerWall),lane],lower)
  rail(f,[outerWall,rampLip(outerWall),lane],lower,.433)
  f.face(stone,[apron,rampLip(apron),lane],[apron,rampLip(apron),outer],[apron,1.71,outer],[apron,1.71,lane],22)
  if(f.coarse)return
  // A narrow zinc runnel under the retaining cap drains to Atkin Avenue.
  for(let j=0;j<2;j++){
    const z=j?outer-.147:lane+.166
    for(let i=1;i<rampStations.length;i++){
      const [l,a]=rampStations[i-1],[r,d]=rampStations[i]
      if(!j&&l<8)continue
      f.line([l,a+.005,z],[r,d+.005,z],.012,0x424341,.158)
    }
  }
}
function spaces(b,f){
  // Restored hatch and bay lines are projected onto the fall of the deck.
  function stripe(x,z,u,v,width=.078,col=marking){
    const y=terrace(x,z)+.014,h=terrace(u,v)+.014
    const k=width*.5/Math.hypot(x-u,z-v),a=(v-z)*k,d=(x-u)*k
    f.face(col,[x+a,y,z+d],[x-a,y,z-d],[u-a,h,v-d],[u+a,h,v+d])
  }
  for(let i=0;i<=7;i++){
    const v=15.868+i*2.514
    if(i<7)stripe(.955,v,5.18,v)
    stripe(13.061,v,18.621,v)
  }
  const [a,d,q,r]=[7.313,11.559,15.796,29.434]
  for(const u of [a,d])stripe(u,q,u,r,.066,oldGold)
  for(const v of [q,r])stripe(a,v,d,v,.066,oldGold)
  for(let v=q-2.6;v<r;v+=2.205){
    const s=Math.max(q-v,0),t=Math.min(d-a,r-v)
    stripe(a+s,v+s,a+t,v+t,.061,oldGold)
  }
  stripe(13.256,30.911,13.256,34.187)
  stripe(8.971,34.188,13.256,34.188)
  if(!b.level){
    for(let i=0;i<6;i++){
      const v=17.053+i*2.514
      const l=18.325
      f.line(high(l,v-.742,.078),high(l,v+.742,.078),.146,0xadac9d,.136)
      for(let k=-1;k<=1;k+=2)f.line(high(l-.081,v+k*.487-.067,.094),high(l-.081,v+k*.487+.067,.094),.071,0xdfb04d,.011)
    }
  }
  const [x,z]=atkinPoint(15.245,17.124)
  b.cars.push([425029476,1,x,terrace(15.245,17.124)-.004,z,Math.PI*.5-atkinAxes[2],-.0163,.0012])
}

export function atkinDeck(b,f){
  const w=[west,tail,edge]
  for(let j=1;j<w.length;j++)paving(b,f,w[j-1],w[j],join,start,terrace)
  paving(b,f,tail,edge,start,back,terrace)
  descent(b,f)
  wall(f,high(west,join),high(west,start))
  rail(f,high(west,join),high(west,start),.421)
  wall(f,high(tail,lane),high(tail,back))
  rail(f,high(tail,lane),high(tail,back),.931)
  const runs=[[shopline,join,shopline,back],[shopline,back,tail,back]]
  for(const [x,z,u,v] of runs){
    const q=[x,5.263,z],r=[u,5.263,v]
    f.face(pale,q,r,high(u,v),high(x,z),22)
  }
  // Soffit over the colonnade and the tall scalloped plaster parapet.
  const underside=5.218
  f.face(0x98938b,[shopline,underside,join],[edge,underside,join],[edge,underside,back],[shopline,underside,back])
  const steps=[[join,6.784],[15.186,6.784],[17.394,6.598],[28.712,6.598],[29.217,6.856],[31.237,6.856],[31.645,7.271],[33.773,7.271],[34.185,6.913],[back,6.913]]
  for(let i=1;i<steps.length;i++){
    const [a,y]=steps[i-1],[d,h]=steps[i]
    const point=[edge,y,a],next=[edge,h,d]
    wall(f,next,point,0x817869,underside)
    f.face(0x9f9689,high(edge-.169,a),high(edge-.169,d),[edge-.169,h,d],[edge-.169,y,a],22)
    f.line([edge-.069,y+.02,a],[edge-.069,h+.02,d],.085,0x968e81,.239)
  }
  wall(f,[tail,6.913,back],[edge,6.913,back],0x857a6a,underside)
  f.face(0x938875,high(edge,back-.164),high(tail,back-.164),[tail,6.913,back-.164],[edge,6.913,back-.164],22)
  f.face(pale,[tail,5.217,back-.243],[edge,5.217,back-.243],[edge,5.217,back],[tail,5.217,back])
  f.face(pale,[tail,6.913,back],[tail,6.913,back-.165],[edge,6.913,back-.165],[edge,6.913,back])
  f.line([edge,6.932,back],[tail,6.932,back],.096,0x989183,.234)
  if(!f.far)spaces(b,f)
  // Four exhaust stacks pass through the outer kerb rather than an
  // occupied bay. White zinc cowls protrude above the rear row of signs.
  for(const [v,h,w] of [[15.026,7.566,.284],[23.836,7.118,.224],[27.532,7.654,.269],[28.248,8.41,.482]]){
    f.box(18.805,5.896,v,w,h-5.896,w,metal)
    f.box(18.805,h-.047,v,w*1.411,.084,w*1.411,0xadb2b2)
    if(f.coarse)continue
    f.box(18.805,h,v,w*1.32,.341,w*1.32,0x383e3d)
    f.box(18.805,h+.32,v,w*1.627,.046,w*1.627,0xb8bcbc)
    for(let j=0;j<3;j++)f.box(18.805,h+.07*j,v,w*1.448,.023,w*1.448,metal)
  }
}
