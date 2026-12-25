// Folded sheet canopies beside the two pitches at Lloyd Elsmore Park.
// The walking, intermediate and skyline surfaces share every section.
import {dugoutPlan} from './architecture-dugout-plan.js'
import {frame} from './architecture-frame.js'
import {shade} from '../mesh.js'

const rail=0x343943,metal=0x626973,liner=0x777d82,backing=0xbab9b2
const section=[[0,-.14],[.085,-.077],[.23,-.033],[.48,0],[1.52,-.01],
  [2.23,-.026],[2.51,-.06],[2.68,-.15],[2.86,-.33],[3.06,-.4]]

function canopy(b,f,q){
  const {axis:[x,z,angle],half:l,tone,crown:y,depth:d}=q
  const c=Math.cos(angle),s=Math.sin(angle)
  const pos=([u,h,v])=>[x+c*u-s*v,h,z+s*u+c*v]
  const light=shade(tone,.77)
  let offset=0
  for(let i=1;i<section.length;i++){
    const [v0,h0]=section[i-1],[v1,h1]=section[i]
    const a=v0*d/3.06,bay=v1*d/3.06
    const p=[-l,y+h0,a],r=[-l,y+h1,bay],t=[l,y+h1,bay],w=[l,y+h0,a]
    // Continuous rib coordinates around the rolled front and rear.
    if(f.far)f.face(light,p,r,t,w,27)
    else{
      const end=offset+Math.hypot(h1-h0,bay-a)/.615,width=2*l/.615
      b.face('roof',light,pos(p),pos(r),pos(t),pos(w),[offset,0,end,0,end,width,offset,width])
      offset=end
    }
    f.face(liner,...[p,w,t,r].map(([u,h,v])=>[u,h-.048,v]),25)
    for(const u of [-l,l]){
      const side=[[u,y+h0,a],[u,y+h0-.048,a],[u,y+h1-.048,bay],[u,y+h1,bay]]
      if(u>0)side.reverse()
      f.face(metal,...side,25)
    }
  }
  f.box(0,y-.198,.018,2*l,.063,.04,metal)
  f.box(0,y-.448,d-.018,2*l,.048,.04,rail)
}

export function dugout(b,r){
  const q=dugoutPlan(r)
  if(!q)return false
  const {axis:[x,z,a],half:l,back:v,crown:y,panel}=q
  const c=Math.cos(a),s=Math.sin(a),f=frame(b,q.axis,0)
  const hit=(u,t,w,d)=>{
    if(!f.far)b.hit(x+c*u-s*t,z+s*u+c*t,w,d,-a)
  }
  canopy(b,f,q)
  // The projected lip remains open. Low rebound boards face the
  // pitch. Entry is through the sides, clear of the path behind.
  const foot=10.13,top=y-.745,bay=l-.106
  f.box(0,foot,v,2*bay,top-foot+.6,.053,backing)
  hit(0,v,2*bay+.11,.14)
  const count=l>2?2:1
  for(let j=0;j<=count;j++){
    const u=bay*(2*j/count-1)
    f.box(u,foot,v-.048,.066,y-foot-.169,.084,rail)
    f.box(u,y-.196,(v+.31)/2,.065,.146,v-.31,rail)
    if(!f.coarse)f.line([u,y-.49,v-.05],[u,y-.147,v-.43],.041,metal)
  }
  f.box(0,foot,.096,2*l-.17,11.22-foot,.069,panel[1])
  hit(0,.096,2*l-.12,.104)
  if(panel[0]!==panel[1])f.box(-bay*.5,foot,.056,bay,11.22-foot,.021,panel[0])
  f.box(0,11.207,.098,2*l-.125,.043,.089,metal)
  if(!f.coarse){
    f.box(0,y-.154,.306,2*l-.064,.098,.071,rail)
    f.box(0,y-.137,1.43,2*l-.064,.082,.062,rail)
    f.box(0,11.32,v-.05,2*bay,.061,.075,rail)
    f.box(0,11.35,v+.053,2*bay,.056,.059,metal)
    for(const u of [-bay,bay])f.box(u,foot,.146,.063,11.244-foot,.057,rail)
    const n=Math.max(2,Math.round(2*bay/.23))
    for(let i=1;i<n;i++){
      const u=bay*(2*i/n-1)
      f.face(0x939598,[u,foot,v-.028],[u,top+.59,v-.028],
        [u+.026,top+.59,v-.028],[u+.026,foot,v-.028],25)
    }
  }
  return true
}
