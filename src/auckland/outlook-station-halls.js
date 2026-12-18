// Distant station halls use the same measured shell coordinates, folds
// and page boundaries as the pedestrian meshes. The small interior
// frames and lights remain with the walkable version.
import {panmureShell,puhinuiShell} from './station-shells.js'
import {panTop} from './station-eastern.js'
import {puhinuiHall} from './station-transfer.js'
import {newmarketHall} from './station-routes.js'
import {westernHall} from './station-maungawhau-access.js'
import {metroCover} from './station-metro-kit.js'

const mid=(a,b)=>(a+b)*.5
const glass=0x43575d
function panmure(g){
  const {x0,z0,level,arc,outer,radius,bottom,lip,cuts,panels}=panmureShell
  for(let i=1;i<cuts.length;i++){
    const l=cuts[i-1],r=cuts[i],a=arc(l,radius),c=arc(r,radius)
    const p=outer(l),q=outer(r)
    if(!g.owns((x0*2+p[0]+q[0])*.25,(z0*2+p[1]+q[1])*.25))continue
    g.panel(0x595857,lip(a),lip(c),lip(q),lip(p))
    g.panel(0x664531,bottom(p),lip(p),lip(q),bottom(q))
    const x=bottom(a,1.388),y=bottom(c,1.388)
    g.panel(0x764327,lip(a),lip(c),y,x)
    g.panel(0x647e88,x,[x0,33.179,z0],y)
  }
  for(const [[u,v],[x,z]] of panels)if(g.owns(mid(u,x),mid(v,z))){
    g.panel(0x39585e,[u,panTop,v],[x,panTop,z],[x,level(x,z),z],[u,level(u,v),v])
  }
}

function puhinui(g){
  const {facet,folds,eave}=puhinuiShell
  for(let i=0;i<6;i++){
    const {n,a,d,profile}=facet(i)
    for(let j=0;j<n;j++){
      const [p,q,r,t]=profile(j,.416)
      if(!g.owns(mid(p[0],r[0]),mid(a,d)))continue
      g.panel(0x41484e,p,t,r,q)
      if(i===0||i===5||j===0||j===n-1){
        const [l,u,v,w]=profile(j,0)
        if(i===0)g.panel(0x2a3034,l,p,q,u)
        if(i===5)g.panel(0x2a3034,v,r,t,w)
        if(j===0)g.panel(0x2a3034,l,w,t,p)
        if(j===n-1)g.panel(0x2a3034,v,u,q,r)
      }
    }
  }
  if(g.owns(-89.138,-.429)){
    const x=-93.836
    for(let k=0;k<6;k++){
      const a=folds[k],b=folds[k+1]
      g.panel(glass,[x,puhinuiHall,a],[x,puhinuiHall,b],[x,eave(x,k+1),b],[x,eave(x,k),a])
    }
    g.box(-90.538,puhinuiHall-.553,0,6.905,.638,38.713,0x838481)
    for(const v of [-11.381,11.381])
      g.block(-89.158,18.896,v,2.262,8.369,1.951,0x747779)
  }
  for(const k of [0,6]){
    const z=k?19.8:-19.8,x=-84.619,r=k?-55.783:-54.214
    for(let j=0;j<12;j++){
      const a=x+(r-x)*j/12,b=x+(r-x)*(j+1)/12
      if(!g.owns(mid(a,b),z))continue
      const base=i=>26.883-4.083*puhinuiShell.ease((i/12-.112)*1.13)
      g.panel(0x353e49,[a,base(j),z],[b,base(j+1),z],[b,eave(b,k),z],[a,eave(a,k),z])
    }
    if(g.owns(x,z))g.panel(glass,[-93.93,puhinuiHall,z],[x,puhinuiHall,z],
      [x,eave(x,k),z],[-93.93,eave(-93.93,k),z])
  }
}

function newmarket(g){
  const centre=-5.298,y=66.235,w=(90.182-14.62)/16
  for(let j=0;j<16;j++){
    const u=14.62+(j+.5)*w
    if(!g.owns(u,-5.55))continue
    const l=u-w*.5,r=u+w*.5
    for(const d of [-1,1]){
      const v=d<0?-17.862:6.508
      const floor=d>0&&Math.abs(u-73.04)<4.28?newmarketHall+3.115:52.892
      g.line(l,y+.192,centre+d*7.246,r,y+.192,centre+d*7.246,.394,10.682,0x83847e)
      g.panel(glass,[l,floor,v],[r,floor,v],[r,y,v],[l,y,v])
      if(floor<newmarketHall)g.panel(0x243665,[l,newmarketHall-.68,v+d*.076],
        [r,newmarketHall-.68,v+d*.076],[r,newmarketHall,v+d*.076],[l,newmarketHall,v+d*.076])
    }
    const a=centre-1.977,b=centre+1.977
    g.panel(0x5a7078,[l,y+.168,a],[l,y+.168,b],[r,y+.168,b],[r,y+.168,a])
  }
}

export function stationHall(g,s){
  if(s.name==='Maungawhau'&&s.order===1){
    metroCover(g,s,-89.383,-70.43,{width:9.121})
    metroCover(g,s,-24.669,10.191,{width:9.837})
    if(g.owns(-47.651,-2.333)){
      g.block(-47.664,westernHall,-2.467,19.215,80.757-westernHall,8.498,glass,0x636769)
      g.block(-43.782,69.709,-.795,2.664,westernHall-69.709,2.717,0x777d7e)
    }
  }
  if(s.order)return
  if(s.name==='Panmure')panmure(g)
  if(s.name==='Puhinui')puhinui(g)
  if(s.name==='Newmarket')newmarket(g)
}
