// Repeated steel casements, stone reveals and shop bays along O’Connell.
// Physical reveals allow the light and silhouette to follow each opening.
// The pane coordinates select individual bays of the city room shader.
import {field,sill} from './architecture-public-foyer.js'
import {elevation} from './architecture-elevation.js'
import {cornice} from './architecture-public-vulcan.js'
import {stationStrip} from './night-lamps-strips.js'

const ivory=0xe5e1d6,chalk=0xe1ded3,grey=0xb5b2a8
const charcoal=0x35383b,ink=0x292a29,brass=0x957751

export function pavement(b,x,z=.082){
  const p=b.worldPoint(x,0,z)
  return b.ground(p.x,p.z)+.132
}
export function glassBay(b,l,r,y,h,z,salt,tint=grey,split=false){
  if(r<=l||h<=y)return
  const u=2048+(salt%83)+.203,v=(salt%993)*128+.216
  b.face('urbanGlass',tint,[l,y,z],[r,y,z],[r,h,z],[l,h,z],
    [u,v,u+.594,v,u+.594,v+.596,u,v+.596],[.769,.769,1,1])
  if(split&&b.level<2){
    const x=.5*(l+r)
    field(b,x-.022,x+.022,y,h,z+.017,ink)
    const a=h-.32*(h-y)
    field(b,l,r,a-.023,a+.023,z+.017,ink)
  }
}
export function surround(b,l,r,y,h,d,tint){
  if(b.level)return
  b.face('plaster',tint,[l,y,0],[l,y,d],[l,h,d],[l,h,0],null,[.67,.451,.718,.906])
  b.face('plaster',tint,[r,y,d],[r,y,0],[r,h,0],[r,h,d],null,[.48,.703,.928,.72])
  b.face('plaster',tint,[l,h,d],[r,h,d],[r,h,0],[l,h,0],null,[.564,.564,.84,.84])
  b.face('plaster',tint,[l,y,0],[r,y,0],[r,y,d],[l,y,d])
}
export function archway(b,x,w,y,rise,tint,body,z=.033,radial=false){
  const n=b.level?6:12,h=y+rise
  const arc=(a,k=0,g=z)=>[x-(w*.5+k)*Math.cos(a),y+(rise+k)*Math.sin(a),g]
  for(let i=0;i<n;i++){
    const a=i*Math.PI/n,c=(i+1)*Math.PI/n
    const l=arc(a),r=arc(c)
    b.face('plaster',body,l,r,[r[0],h+.004,z],[l[0],h+.004,z])
    b.face('paint',tint,arc(a,-.014,z+.018),arc(c,-.014,z+.018),arc(c,.079,z+.018),arc(a,.079,z+.018))
    if(!b.level){
      b.face('plaster',tint,arc(a,-.014,-.087),arc(c,-.014,-.087),arc(c,-.014,z+.017),arc(a,-.014,z+.017),
        null,[.597,.597,.801,.801])
      if(radial){
        const p=x-(w*.23)*Math.cos(a),u=y+(rise*.431)*Math.sin(a)
        const q=x-(w*.23)*Math.cos(c),v=y+(rise*.431)*Math.sin(c)
        b.face('paint',ink,[p,u-.018,z-.061],[q,v-.018,z-.061],[q,v+.024,z-.061],[p,u+.024,z-.061])
      }
    }
  }
  if(!radial||b.level)return
  for(const a of [.249,.5,.751]){
    const v=a*Math.PI
    const [p,q]=arc(v,-.022)
    b.beam(x-(w*.23)*Math.cos(v),y+(rise*.431)*Math.sin(v),p,q,z-.068,.036,.027,ink)
  }
}
export function casement(b,x,w,a,h,c,salt,frame=charcoal,rad=.0,n=1){
  const l=x-w*.5,r=l+w,y=h-rad,d=b.level?-.013:-.116
  glassBay(b,l,r,a,h,d,salt,c)
  if(rad>0)archway(b,x,w,y,rad,frame,c,.005)
  if(b.level){
    field(b,l,r,y-(y-a)*.284-.033,y-(y-a)*.284+.033,d+.016,frame)
    if(n>1)field(b,x-.031,x+.031,a,h,d+.019,frame)
    return
  }
  surround(b,l,r,a,h,d,c)
  const mullion=.041
  field(b,l,r,a,a+.057,d+.018,frame)
  field(b,l,r,h-.074,h,d+.018,frame)
  const transom=y-(y-a)*.284
  field(b,l,r,transom-.026,transom+.026,d+.021,frame)
  for(let i=0;i<=n;i++){
    const u=l+w*i/n
    field(b,u-mullion*.5,u+mullion*.5,a,h,d+.026,frame)
  }
  if(!b.level)b.box(x,a-.035,.007,w+.119,.085,.177,c,'plaster',.704)
}
export function trim(b,l,r,y,h,z,c,d=.137){
  if(r<=l||h<=y)return
  if(b.level)field(b,l,r,y,h,z,c)
  else b.box((l+r)*.5,(y+h)*.5,z-d*.5,r-l,h-y,d,c,'plaster',.811)
}
export function wall(b,w,a,h,c,material='plaster'){
  field(b,-w*.5,w*.5,a,h,-.356,c,material)
  for(const d of [-1,1]){
    const x=d*w*.5
    b.face(material,c,[x,a,0],[x,h,0],[x,h,-.357],[x,a,-.357])
  }
}

// Individual boxed-out bays avoid generic continuous canopies on the
// steep shared surface. Height is sampled separately for each entrance.
export function tenancy(b,l,r,h,salt,label,shadeDepth=0,trim=ink,door=1){
  const x=(r+l)*.5,w=r-l,p=pavement(b,x),base=Math.min(pavement(b,l),pavement(b,r))
  const a=base-.71
  const q=door===-1?l+Math.min(.712,w*.23):door===1?r-Math.min(.712,w*.23):x
  const d=door==null?0:Math.min(.578,w*.268)
  const floor=pavement(b,q)
  const top=Math.min(h-.323,floor+3.086)
  // Urban room shader inventory, with a bounded non-residential fallback
  // for unnamed units. Neighbouring panes belong to the same shop.
  const stock=label==='hotel DeBrett'?33:label==='STRANGELY NORMAL'?20:
    label==='CAHN’S'||label==='VIVACE'||label==='NO 8'?41:
    label==='SUMTHIN DUMPLIN'||label==='KAJIKEN'?18:[20,21,18,33,20,21][salt%6]
  field(b,l,r,a,top,-.284,trim)
  if(b.level){
    elevation(b,l+.052,p+.126,r-.052,top,-.029,stock,salt,0x868881,1,Math.max(1,Math.floor(w/1.223)))
    field(b,l,r,a,p+.126,.009,trim)
  }else{
    const inner=(a,c)=>{
      if(c-a<.276)return
      const y=p+.36
      const n=Math.max(1,Math.round((c-a)/1.417))
      elevation(b,a,y,c,top,-.121,stock,salt,0xb4ab99,1,n)
      field(b,a,c,base-.671,y,-.018,trim)
      b.box((a+c)*.5,y,-.019,c-a,.083,.236,trim,'metal')
      for(let i=0;i<=n;i++){
        const x=a+(c-a)*i/n
        sill(b,x,(y+top)*.5,.046,top-y,.147,trim,-.056)
      }
    }
    if(d){
      inner(l+.074,q-d)
      inner(q+d,r-.074)
      const h=Math.min(top,floor+2.347)
      field(b,q-d,q+d,floor,h,-.189,0x20231f)
      glassBay(b,q-d+.083,q+d-.083,floor+.212,h-.106,-.167,salt+53)
      for(const k of [-1,1]){
        const x=q+k*(d-.047)
        sill(b,x,(floor+top)*.5,.092,top-floor,.221,trim,-.059)
      }
      if(top>h+.107)glassBay(b,q-d+.059,q+d-.059,h,top,-.138,salt+669)
      sill(b,q,h,d*2,.079,.199,trim,-.081)
      b.box(q,floor-.058,-.071,d*2,.139,.287,grey,'kerb')
      if(!b.level){
        b.box(q+.256,floor+1.03,-.078,.024,.552,.027,brass,'metal')
        for(const z of [.808,1.256])b.box(q+.256,floor+z,-.109,.029,.029,.071,brass,'metal')
      }
    }else inner(l+.074,r-.074)
    for(const x of [l+.049,r-.049]){
      b.box(x,(a+top)*.5,-.016,.113,top-a,.268,trim,'paint',.672)
    }
  }
  field(b,l,r,top,h,-.032,trim)
  const f=Math.min(top+.184,floor+3.174)
  if(shadeDepth>.24){
    b.box(x,f,shadeDepth*.482,w,.102,shadeDepth+.119,trim,'metal')
    sill(b,x,f-.093,w,.206,.092,trim,shadeDepth-.043)
    if(b.level<2&&(label||shadeDepth>1.61)){
      const span=Math.min(w*.644,label?1.389:.54),z=shadeDepth*.473
      b.box(x,f-.063,z,span+.058,.034,.144,ink,'metal')
      stationStrip(b,x,f-.087,z,span,.018,.113,0xffeacc,p)
    }
    if(!b.level)for(const x of [l+.172,r-.172]){
      b.line(x,f+.51,.018,x,f+.026,shadeDepth-.046,.018,.018,trim,'metal')
      b.line(x,f-.147,.018,x,f-.073,shadeDepth-.049,.053,.029,trim,'metal')
    }
  }
  if(label&&b.level<2){
    const z=shadeDepth>.24?shadeDepth+.01:-.021
    const y=shadeDepth>.24?f-.067:(top+h)*.5
    b.label(label,x,y,z,Math.min(w-.233,.163*label.length+.147),shadeDepth>.24?.187:.248,
      0xf7efda,trim,'vinyl')
  }
}

export function british(b,p,w){
  const tall=p.name==='insurance',n=tall?3:5,rows=tall?3:2
  const edge=.298,pitch=(w-edge*2)/n,c=tall?0xcecac4:0xbab6b1
  const head=tall?15.729:15.588,top=p.rim-1.008
  wall(b,w,9.758,p.rim,c)
  const store=tall?[.0,.183,.611,1]:[0,.326,.672,1]
  const labels=tall?['23','PANACEA','SOPHIA']:[null,'STRANGELY NORMAL',null]
  for(let i=0;i<3;i++){
    const l=w*(store[i]-.5),r=w*(store[i+1]-.5)
    tenancy(b,l,r,head,43+i*7,labels[i],tall&&i===0?0:1.091,tall?0x393835:0x44413e,tall&&i===0?0:1)
  }
  field(b,-w*.5,w*.5,head,p.rim,-.193,c)
  const rise=(top-head)/rows
  for(let i=0;i<=n;i++){
    const x=-w*.5+edge+i*pitch
    const base=head+(tall?.313:.454),end=p.rim+.217
    trim(b,x-.158,x+.158,base,end,.231,ivory,.437)
    if(!b.level)for(const k of [-1,1]){
      field(b,x+k*.057-.014,x+k*.057+.014,base+.082,end-.11,.233,0x8a8782)
      sill(b,x+k*.124,.5*(base+end),.065,end-base,.118,c,.231)
    }
    if(i===n)continue
    const dx=x+pitch*.5,span=tall&&i===1?1.419:tall?1.105:1.038
    const side=(pitch-span)*.5
    field(b,x,x+side,head,p.rim,.001,c)
    field(b,x+pitch-side,x+pitch,head,p.rim,.001,c)
    let low=head
    for(let j=0;j<rows;j++){
      const y=head+rise*j+.741,h=head+rise*(j+1)-.421
      field(b,dx-span*.5,dx+span*.5,low,y,0,c)
      casement(b,dx,span,y,h,c,37+i+j*13,ivory,tall&&i!==1?.062:.499,2)
      low=h
    }
    field(b,dx-span*.5,dx+span*.5,low,p.rim,0,c)
  }
  trim(b,-w*.5,w*.5,head,head+.534,.131,chalk,.234)
  trim(b,-w*.5,w*.5,p.rim-.165,p.rim,.154,chalk,.347)
  if(!b.level){
    if(tall){
      for(let i=0;i<26;i++){
        const x=w*((i+.5)/26-.5)
        b.box(x,p.rim-.508,.068,.078,.676,.123,grey)
      }
    }else{
      for(const y of [p.rim-.421,p.rim-.722])b.box(0,y,.026,w,.066,.079,ivory)
      b.label('BRITISH  TRADERS’  INSURANCE  CO.',0,head+.279,.14,8.65,.359,0x6b6861,ivory,'vinyl')
      b.at(-w*.5+1.024,19.69,.707,-Math.PI*.5,()=>{
        b.box(0,0,0,1.03,5.606,.131,ivory)
        b.label('Strangely Normal',0,0,.074,5.291,.693,ink,ivory,'vertical')
      })
    }
  }
}
export function norfolk(b,w){
  const c=0xcdc9bf,cap=28.854
  wall(b,w,8.725,cap,c)
  field(b,-w*.5,w*.5,10.316,cap,-.165,c)
  field(b,-w*.5,w*.5,14.258,cap,-.128,0xbdb9ae)
  for(let i=0;i<3;i++){
    const l=(i/3-.5)*w,r=l+w/3,x=.5*(l+r)
    field(b,l,r,9.284,14.276,0,c)
    for(let k=0;k<4;k++){
      const y=14.731+3.332*k
      const a=y+.12,h=y+2.024
      field(b,l,r,y-.518,a,0,c)
      field(b,l,x-.512,a,h,0,c)
      field(b,x+.512,r,a,h,0,c)
      casement(b,x,1.024,a,h,c,314+i+k*3,grey,.107)
      field(b,l,r,h,y+2.826,0,c)
    }
  }
  trim(b,-w*.5,w*.5,13.487,13.806,.197,ivory,.349)
  trim(b,-w*.5,w*.5,27.151,cap,.119,c,.313)
  cornice(b,w,cap,ivory,.247)
  if(b.level<2)for(const d of [-1,1]){
    const x=d*w*.433
    b.pipe([x,10.043,.079],[x,28.771,.079],.058,ink,'metal',.058,7,false)
    const a=pavement(b,x)
    b.box(x,a+1.266,.091,.967,2.617,.232,0x79766f,'paint')
    b.box(x,a+1.139,.214,.77,2.251,.034,0x474846,'paint')
    for(let i=0;i<7;i++)field(b,x-.342,x+.342,a+.109+i*.095,a+.15+i*.095,.241,0x63625d)
  }
}
