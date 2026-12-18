import {groundPoint,section,surface} from './station-index.js'
import {curtain} from './station-frames.js'

const charcoal=0x252d36,steel=0x555d61,aluminium=0xb4b9bb
export const owns=(b,s,u,v)=>b.covers(...groundPoint(s,u,v))
const mid=(a,c)=>(a+c)*.5
export function metroCover(b,s,l,r,options={}){
  const n=Math.max(1,Math.ceil((r-l)/(options.span||8.187)))
  const h=options.height||4.074
  function pair(u){
    const p=section(s,u)
    const a=p.a+(s.low?.354:-.614),c=p.b-(s.high?.354:-.614)
    const centre=mid(a,c)
    const depth=Math.min(c-a,options.width||9.348)
    return {u,v:centre,depth,y:surface(p,centre)+h}
  }
  const point=(p,f,dy=0)=>[p.u,p.y+dy,p.v+f*p.depth]
  for(let j=0;j<n;j++){
    const u=l+(r-l)*j/n,t=l+(r-l)*(j+1)/n
    const a=pair(u),c=pair(t),m=pair(mid(u,t))
    if(!owns(b,s,m.u,m.v))continue
    const w=options.edge||.362
    const L=point(a,-.5),R=point(c,-.5),F=point(c,.5),N=point(a,.5)
    const slab=options.finish||0x989997
    b.face('pierFace',slab,point(a,-.5,w),point(a,.5,w),point(c,.5,w),point(c,-.5,w))
    b.face('stationTimber',options.wood||0xb68862,L,R,F,N,[u,L[2],t,R[2],t,F[2],u,N[2]])
    for(let d of [-1,1]){
      b.line(...point(a,.5*d,w*.5),...point(c,.5*d,w*.5),w+.051,.186,charcoal,'metal')
      if(b.level<2){
        b.line(...point(a,.481*d,-.036),...point(c,.481*d,-.036),.134,.175,steel,'metal')
        b.line(...point(a,.41*d,-.058),...point(c,.41*d,-.058),.109,.119,charcoal,'metal')
        b.line(...point(a,.41*d,-.117),...point(c,.41*d,-.117),.017,.052,0xffebcb,'stationLight')
      }
    }
    b.box(u,a.y-.169,a.v,.221,.269,a.depth-.189,steel,'metal')
    if(!j)b.box(l,a.y+w*.5,a.v,.137,w+.139,a.depth+.15,charcoal,'metal')
    if(j===n-1)b.box(r,c.y+w*.5,c.v,.137,w+.139,c.depth+.15,charcoal,'metal')
    const v=options.support==='rear'?m.v+(s.low?1:-1)*(m.depth*.5-.601):m.v
    b.box(m.u,m.y-h*.5,v,.226,h,.239,steel,'metal',.691)
    b.box(m.u,m.y-.207,m.v,.351,.297,m.depth-.183,steel,'metal')
    if(b.level<2){
      for(let d of [-1,1]){
        const z=m.v+d*m.depth*.254
        b.line(m.u,m.y-1.035,v,m.u,m.y-.315,z,.142,.175,steel,'metal')
        b.box(m.u,m.y-.319,z,.382,.058,.293,aluminium,'metal')
      }
      b.box(m.u,m.y-h+.117,v,.476,.242,.531,0x8b8b84,'pierFace',.561)
    }
  }
}

export function skyLink(b,l,r,a,c,y,top,options={}){
  const x=mid(l,r),v=mid(a,c),w=r-l,d=c-a
  const panel=options.colour||charcoal
  const lengthwise=options.along!==false
  const fascia=(a,c,w,d)=>{
    b.box(a,y-.369,c,w,.729,d,panel,'metal')
    b.box(a,y+.119,c,w,.261,d,steel,'metal')
    b.box(a,top-.228,c,w,.547,d,panel,'metal')
    if(!b.level)b.box(a,top-.534,c,w,.052,d,aluminium,'metal')
  }
  b.box(x,y-.536,v,w+.274,.597,d+.268,0xb1b2ad,'pierFace',.672)
  b.box(x,top+.204,v,w+.426,.523,d+.417,0x757c7d,'metal')
  b.face('stationTimber',0xc49369,[l,top-.069,a],[r,top-.069,a],[r,top-.069,c],[l,top-.069,c],
    [l,a,r,a,r,c,l,c])
  for(const k of [-1,1]){
    const u=k<0?l:r,z=k<0?a:c
    const gate=k<0?options.negative:options.positive
    const wall=(i,j)=>{
      if(j-i<.174)return
      if(lengthwise)curtain(b,[i,z],[j,z],y+.119,top-.163,1.431,panel)
      else curtain(b,[u,i],[u,j],y+.119,top-.163,1.431,panel)
    }
    const L=lengthwise?l:a,R=lengthwise?r:c
    if(gate){
      wall(L,gate[0]);wall(gate[1],R)
    }else wall(L,R)
    if(lengthwise)fascia(x,z,w+.21,.242)
    else fascia(u,v,.249,d+.209)
    if(lengthwise){
      b.box(x,top-.173,v+k*d*.33,w-.544,.184,.217,panel,'metal')
      b.box(x,top-.278,v+k*d*.33,w-.617,.046,.063,0xffeddb,'stationLight')
    }else{
      b.box(x+k*w*.377,top-.171,v,.173,.181,d-.355,panel,'metal')
      b.box(x+k*w*.377,top-.276,v,.082,.045,d-.358,0xfff0df,'stationLight')
    }
  }
}
