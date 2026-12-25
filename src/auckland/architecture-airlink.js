// One plan supplies the registered roof, interior walk and underside.
// Return flanges close the small gaps to independently surveyed hosts.
import {ShapeUtils,Vector2} from '../../vendor/three/three.core.js'
import {edges} from './roofs.js'
import {airlink,galleryLevel} from './architecture-airlink-plan.js'

const steel=0x657075,rim=0xa6aaa7,frame=0x394447,ceiling=0xd6d4cc
const concrete=0xa6a49c,glass=0x6d868d,deck=0x85847c

function horizontal(b,outline,site){
  const ids=ShapeUtils.triangulateShape(outline.map(([x,z])=>new Vector2(x,z)),[])
  const level=galleryLevel(site),top=site.top
  const point=(i,y)=>[outline[i][0],y,outline[i][1]]
  for(const [a,c,d] of ids){
    // Earcut returns positive signed area in x,z. The outward face
    // points down, so reverse it for the deck and the upper skin.
    b.face('paint',steel,point(a,site.soffit),point(c,site.soffit),point(d,site.soffit))
    b.face('roof',site.row[5],point(a,top),point(d,top),point(c,top))
    if(b.level>=3)continue
    b.face('plaster',deck,point(a,level),point(d,level),point(c,level))
    b.face('paint',ceiling,point(a,top-.193),point(c,top-.193),point(d,top-.193))
  }
}

function side(b,e,site,end){
  const {w,x,z,u,v,nx,nz}=e,{soffit,top,skin}=site
  const floor=galleryLevel(site),bright=skin==='glass',plain=skin==='enclosed'
  const curb=bright?floor+.102:Math.min(floor+.837,top-1.4)
  const high=top-(bright?.271:skin==='covered'?.547:.466)
  const trim=bright?rim:skin==='covered'?0xd6dad6:0x666c6d
  const panel=(lo,hi,tone,mat='paint',reverse=false)=>{
    const a=[x,lo,z],c=[u,lo,v],d=[u,hi,v],f=[x,hi,z]
    if(reverse)b.face(mat,tone,c,a,f,d)
    else b.face(mat,tone,a,c,d,f)
  }
  if(end){
    if(b.level>=3){
      panel(soffit,top,frame)
      return
    }
    const reach=end[1]+.083
    b.at(e.cx,0,e.cz,e.yaw,()=>{
      b.box(0,(top+soffit)*.5,reach*.5-.057,w+.056,top-soffit,reach,frame,'metal')
      const h=top-floor-.277
      b.box(0,floor+h*.5,-.072,w-.08,h,.038,trim)
      if(b.level>1||!site.walk)return
      const leaf=Math.min(1.034,w*.5-.156)
      for(const sign of [-1,1]){
        const a=(leaf*.5+.012)*sign
        b.box(a,floor+1.121,-.106,leaf,2.242,.048,frame,'metal')
        b.box(a,floor+1.201,-.136,leaf-.122,1.907,.019,0x4a6266)
        b.box(a,floor+.969,-.167,leaf-.127,.111,.05,trim)
        b.box(a*.36,floor+1.098,-.202,.041,.41,.062,rim,'metal')
      }
    })
    return
  }
  panel(soffit,floor,steel)
  if(plain||w<2.4){
    panel(floor,top,plain?site.row[5]:trim)
    if(b.level<3)panel(floor,top-.193,ceiling,'paint',true)
    return
  }
  panel(floor,curb,trim)
  panel(high,top,trim)
  if(b.level>=3){
    panel(curb,high,0x495d61)
    return
  }
  panel(floor,curb,0xbebfb7,'paint',true)
  panel(high,top-.193,ceiling,'paint',true)
  panel(curb,high,glass,'balustrade')
  const n=Math.max(2,Math.round(w/(bright?1.522:skin==='beam'?1.837:1.324))),bay=w/n
  // Long runs use continuous weather rails. Keep the glass as a
  // single transparent plane, including on the inside of each return.
  b.at(e.cx,0,e.cz,e.yaw,()=>{
    b.box(0,curb,.007,w,.074,.152,frame,'metal')
    b.box(0,high,.007,w,.092,.161,frame,'metal')
    b.box(0,top-.069,.012,w,.127,.176,rim,'metal')
    b.box(0,soffit+.088,.037,w,.168,.162,frame,'metal')
    b.box(0,floor+1.029,-.151,w,.057,.075,rim,'metal')
    for(let i=0;i<=n;i++){
      const t=bay*i-w*.5
      const column=i%4===0||i===n
      if(b.level>1&&!column)continue
      b.box(t,(curb+high)*.5,.005,column?.121:.056,high-curb+.018,column?.227:.116,
        column?trim:frame,'metal')
      if(b.level)continue
      b.box(t,floor+1.005,-.093,.043,.093,.143,frame,'metal')
      if(column){
        b.box(t,(floor+soffit)*.5,.015,.097,floor-soffit,.142,rim,'metal')
        if(i<n&&site.walk){
          const a=t+bay*.58
          b.box(a,top-.206,-.772,bay,.032,.154,rim,'metal')
          b.box(a,top-.228,-.772,bay-.064,.018,.115,0xf2e6cd,'archLantern')
        }
      }
    }
    if(b.level||bright)return
    for(let i=1;i<n;i++){
      const t=bay*i-w*.5
      b.box(t,(floor+curb)*.5,.013,.018,curb-floor,.029,steel)
      b.box(t,(top+high)*.5,.013,.018,top-high,.029,steel)
    }
  })
}

function support(b,site,post){
  const [x,z,yaw,ground]=post,top=site.soffit
  if(b.level>=3){
    b.line(x,ground-.15,z,x,top,z,.494,.494,concrete)
    return
  }
  const region=b.region
  if(region.blocked(x,z,.61)||region.roadAt(x,z,.75,r=>!(r.flags&6)&&r.k<=14))return
  const low=b.ground(x,z)-.173
  b.at(x,0,z,yaw,()=>{
    b.box(0,(top+low)*.5,0,.494,top-low,.494,concrete,'plaster')
    b.hit(0,0,.514,.514)
    b.box(0,top-.177,0,2.982,.36,.396,steel,'metal')
    if(b.level<2){
      b.box(0,low+.39,0,.709,.727,.709,0x92928c,'plaster')
      for(const sign of [-1,1])b.line(.13*sign,top-1.227,0,1.24*sign,top-.266,0,.173,.236,rim,'metal')
    }
  })
}

export function airlinkShell(b,r,outline,lines){
  const site=airlink(r)
  if(!site)return false
  horizontal(b,outline,site)
  const sides=lines||edges(outline)
  for(let i=0;i<sides.length;i++)side(b,sides[i],site,site.ends.find(a=>a[0]===i))
  for(const post of site.piers||[])support(b,site,post)
  return true
}
