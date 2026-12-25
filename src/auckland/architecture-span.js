import {villageWings,villageTerrace} from './architecture-village.js'
import {spanSite} from './architecture-span-plan.js'
import {courtWings} from './architecture-court-wings.js'
import {civicGarden} from './architecture-civic-garden.js'
export {spanSite}
import {surfaceFacets,drawSurveyRoof} from './architecture-roof-survey.js'
import {facade} from './architecture-survey-wall.js'
import {corners,edges} from './roofs.js'

const glass=0x56686e,frame=0x323d42,rim=0xe3e5e2

// A curved head cannot use one rectangular UV range on each roof
// chord. Keep the floor lines horizontal across all of the strips.
function curtain(b,w,base,q,left,right,bays,storey){
  const {a,b:c}=q
  const A=w.pos(a,base),B=w.pos(c,base),C=w.pos(c,right),D=w.pos(a,left)
  const l=a/bays,r=c/bays,u=(right-base)/storey,v=(left-base)/storey
  if(b.level===3){
    const i=b.vertices
    b.vertex(A,glass,0,l,0)
    b.vertex(B,glass,0,r,0)
    b.vertex(C,glass,0,r,u)
    b.vertex(D,glass,0,l,v)
    b.tri.push(i,i+1,i+2,i,i+2,i+3)
  }else{
    const y=128*49
    b.face('urbanGlass',glass,A,B,C,D,[l,y,r,y,r,y+u,l,y+v],[.79,.79,.98,.98])
  }
}

function entry(w,base,x){
  const [u,,v]=w.pos(x,base)
  const foot=Math.max(base-.27,w.b.ground(u,v))
  const top=foot+2.64
  const a=x-1.34,b=x+1.34
  w.band(a,b,foot-.066,foot+.072,.132,-.013,0x959791)
  w.band(a,b,top,top+.113,.149,0,frame)
  for(const j of [a,x,b])w.bar(j,foot,j,top+.08,.081,.078,frame)
  if(w.b.level)return
  for(const j of [x-.118,x+.118]){
    w.bar(j,foot+.92,j,foot+1.53,.157,.026,0xb9babb)
    for(const v of [.96,1.47])w.band(j-.017,j+.017,foot+v,foot+v+.031,.153,0,frame)
  }
}

function arcWall(b,roof,e,base,levels,peak){
  const w=facade(b,e,{base,material:'plaster',body:0xbabbb6})
  const glazed=e.w>100
  const bands=roof.runs(e)
  const low=base-.06
  const width=e.w/Math.max(1,Math.round(e.w/(glazed?1.522:2.61)))
  const storey=(peak-.486)/levels
  w.fill(0,e.w,base-3,low,0,0x8f908a)
  for(const q of bands){
    const {a,b:c,y0,y1}=q
    const l=y0-.486,r=y1-.486
    if(glazed)curtain(b,w,low,q,l,r,width,storey)
    else w.poly([[a,low],[c,low],[c,r],[a,l]])
    w.poly([[a,l],[c,r],[c,y1],[a,y0]],rim,0,'paint')
    if(b.level>=2)continue
    w.bar(a,l+.01,c,r+.01,.026,.076,frame)
    w.bar(a,y0-.027,c,y1-.027,.024,.06,0xe9e8e4)
  }
  if(b.level>=2)return
  if(glazed){
    for(let i=1;i<levels;i++){
      const y=low+i*storey
      for(const {a,b:c,y0,y1} of bands){
        const l=y0-.555-y,r=y1-.555-y
        if(Math.max(l,r)<=0)continue
        const j=l*r<0?a+(c-a)*l/(l-r):l===0?a:c
        w.bar(l<0?j:a,y,r<0?j:c,y,.019,.067,frame)
      }
    }
    w.band(0,e.w,base-.074,base+.074,.065,0,frame,false)
    // Existing approaches meet both long sides near the atrium.
    entry(w,base,e.w*.5)
  }
  for(let i=0;i*width<e.w-.001;i++){
    const u=i*width
    const q=bands.find(v=>v.a<=u+.001&&v.b>=u-.001)
    if(!q||glazed&&Math.abs(u-e.w*.5)<1.5)continue
    const y=q.y0+(q.y1-q.y0)*(u-q.a)/(q.b-q.a)-.49
    const major=glazed&&i%4===0
    w.bar(u,low,u,y,major?.064:.016,glazed?(major?.139:.047):.026,glazed?frame:0x777c79)
  }
}

function atrium(b,arc,s,top){
  const {axis:[c,t],centre:[x,z]}=arc
  const pos=(u,v,y)=>[s.x+x+u*c-v*t,top+y,s.z+z+u*t+v*c]
  const side=1.53,end=12.55
  const corners=[[-side,-end],[-side,end],[side,end],[side,-end]]
  b.face('metal',0x435b62,...corners.map(([u,v])=>pos(u,v,.075)))
  for(let i=0;i<4;i++){
    const a=corners[i],d=corners[(i+1)%4]
    b.face('paint',frame,pos(...a,-.035),pos(...d,-.035),pos(...d,.075),pos(...a,.075))
    if(b.level<2)b.line(...pos(...a,.084),...pos(...d,.084),.048,.082,0xbfc2c1)
  }
  if(b.level>=2)return
  for(let i=1;i<16;i++){
    const v=(i/8-1)*end
    b.line(...pos(-side,v,.084),...pos(side,v,.084),.05,.043,frame)
  }
  b.line(...pos(0,-end,.093),...pos(0,end,.093),.064,.047,0x98a3a3)
}

export function spanShell(b,m,outline,lines){
  const {r,s}=m,site=spanSite(r)
  if(site?.terrace)return villageTerrace(b,m,site.terrace,lines??edges(outline??corners(r[1],s)))
  if(site?.village)return villageWings(b,m,site.village,lines??edges(outline??corners(r[1],s)))
  if(site?.courts)return courtWings(b,m,site.courts,lines??edges(outline??corners(r[1],s)))
  if(site?.garden)return civicGarden(b,m,site.garden,outline??corners(r[1],s))
  if(!site?.arc)return false
  const {vertices,faces,axis:[c,t]}=site.arc
  const roof=surfaceFacets(s,vertices,faces,-t,c)
  const base=r[2]*.1,peak=site.peak*.1
  for(const e of lines??edges(outline??corners(r[1],s)))arcWall(b,roof,e,base,site.levels,peak)
  const finish={cover:'iron',across:Math.atan2(c,-t)}
  drawSurveyRoof(b,roof,{colour:r[5],finish:()=>finish})
  atrium(b,site.arc,s,Math.max(...roof.points.map(q=>q[1])))
  return true
}
