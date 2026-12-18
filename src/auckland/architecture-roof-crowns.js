import {clamp} from './world.js'
import {edges} from './roofs.js'
import {facade} from './architecture-survey-wall.js'
import {cupolas} from './architecture-roof-crowns-data.js'
import {structureStamp} from './architecture-plan-stamp.js'

// A tower is a stack of measured sections, followed by a surface of
// revolution. Corners are cut back only as far as the oblique width
// allows. Scan outliers and ordinary pitched hips are rejected offline.
export function crownProfiles(r){
  const pack=cupolas[r[0]]
  return pack&&pack[0]===structureStamp(r)?pack.slice(1):null
}

function section(x,z,c,s,w,d,cut){
  const a=w*.5,h=d*.5,n=clamp(a+h-cut*Math.SQRT1_2,0,Math.min(a,h)*.722)
  const corner=n>.089?n:0
  const q=corner?[[a,h-corner],[a,-h+corner],[a-corner,-h],[-a+corner,-h],[-a,-h+corner],
    [-a,h-corner],[-a+corner,h],[a-corner,h]]:[[a,h],[a,-h],[-a,-h],[-a,h]]
  return q.map(([u,v])=>[x+c*u-s*v,z+s*u+c*v])
}

function tower(b,p,x,z,row,floor,ceiling){
  const height=ceiling-floor
  if(height<=.01)return
  for(const e of edges(row)){
    const {w}=e,hanger=height>.97&&w>1.026
    const wall=facade(b,e,p)
    if(!hanger)wall.fill(0,w,floor,ceiling)
    else{
      const width=Math.min(height*.432,w*.398,1.328)
      const l=(w-width)*.5,r=l+width
      wall.fill(0,l,floor,ceiling)
      wall.fill(r,w,floor,ceiling)
      const sill=floor+height*.18,head=ceiling-height*.157
      wall.window(l,r,floor,head,{top:ceiling,sill,rise:width*.493,depth:Math.min(width*.41,.41),alcove:true,edge:.063})
      if(!b.level&&height>1.6){
        for(const u of [.33,.66])wall.fill(l,r,sill+u*(head-sill)-.024,sill+u*(head-sill)+.024,-Math.min(width*.38,.376),0x57544a,'paint')
      }
    }
    const lip=Math.min(.193,height*.157)
    wall.band(-lip*.7,w+lip*.7,ceiling-lip,ceiling+.026,lip,-lip,p.trim,false,!wall.far)
    if(!b.level)wall.band(-.045,w+.045,ceiling-lip-.096,ceiling-lip,lip*.58,-.04,p.body,false)
    b.face('paint',p.trim,[x,ceiling,z],[e.x,ceiling,e.z],[e.u,ceiling,e.v])
  }
}

function cap(b,q,p,copper){
  const [x,z,angle,,,,shoulder,tip,profile,mast]=q
  const n=[24,16,12,8][b.level]??16
  // A small ring on the physical ridge catches the horizon light. Keep
  // the last measured maximum separate from a mast or other thin feature.
  const band=profile.filter(([y,r])=>y<tip&&r>.04)
  const dome=(tip-shoulder)/q[3]<1.25
  const bead=dome&&band.at(-1)[1]<q[3]*.23
  const last=band.at(-1)
  if(bead)band.push([last[0]+(tip-last[0])*.31,Math.max(.077,last[1]*.45)])
  band.push([tip,0])
  function pt(i,j,h=0){
    const [y,r]=band[j],a=angle-i*2*Math.PI/n
    return [x+Math.cos(a)*(r+h),y,z+Math.sin(a)*(r+h)]
  }
  for(let j=1;j<band.length;j++)for(let i=0;i<n;i++){
    const a=pt(i,j-1),c=pt(i+1,j-1),d=pt(i+1,j),f=pt(i,j)
    const colour=bead&&j===band.length-1?0x6c5d44:copper
    b.face('metal',colour,a,c,d,j===band.length-1?null:f,null,[.72,.72,1,1])
    if(b.level<2&&i%2===0&&j<band.length-1){
      b.line(...pt(i,j-1,.01),...pt(i,j,.01),.031,.038,0x4e5853,'metal')
    }
  }
  if(mast)b.line(x,tip-.21,z,...mast,b.level===3?.092:.059,.061,0x858076,'metal')
}

// Avoid a second copy on roofs that already represent a cupola in full.
// Skin takes true NZTM-relative coordinates, including on an elevated wing.
export function drawCrowns(b,m,skin,p,parts=crownProfiles(m.r)){
  if(!parts)return
  p={base:m.r[2]*.1,material:'plaster',trim:0xe6ded1,...p}
  for(const q of parts){
    const [x,z,angle,w,d,ledge,rim,,,,bands]=q
    const c=Math.cos(angle),s=Math.sin(angle),base=bands[0]??[ledge,w,d,w+d]
    const lead=section(x,z,c,s,base[1],base[2],base[3])
    const sample=[[x,z],...lead].map(([u,v])=>skin(u,v)).filter(Number.isFinite)
    if(sample.length<4)continue
    let low=Math.min(...sample)-.072
    if(low>rim-.18)continue
    // The rim itself is an independent sample. A short skirt bridges
    // the depth between a planar fit and the first high-density return.
    for(const [y,a,h,k] of [...bands,[rim,w,d,Math.max(w,d)*1.222]]){
      if(y<low+.024)continue
      tower(b,p,x,z,section(x,z,c,s,a*.965,h*.965,k*.965),low,y)
      low=y
    }
    cap(b,q,p,p.copper??0x646962)
  }
}
