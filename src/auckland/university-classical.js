// Painted plaster mouldings, columns and sash windows for the historic
// Princes Street houses. All pieces sit in a local facade frame. A
// reduced cross-section keeps fine rails legible in the mid distance.
import {bay} from './university-clock-plan.js'
import {pane} from './university-clock-window.js'

export const plaster=0xe2ddce,white=0xf1eddf,cut=0xc5bfaf,shade=0x8b857b
export const black=0x292b2b,mahogany=0x623526,bronze=0xa78046,slate=0x5b6061
const pi=Math.PI

export function ledge(f,a,h,u,v,z,w,d,col=plaster){
  if(f.far)return
  f.string(a,h,u,v,z,col,z-d,w)
}

export function sash(f,x,w,a,h,z=0,opt={}){
  const {colour=white,bars=0,hood=true,border=.084,light=0,split=.476,mirror=false}=opt
  const l=x-w*.5,r=x+w*.5,mid=a+(h-a)*split
  const seed=light||Math.abs(Math.round(f.u*12+f.v*4+a*62+x*21))%67
  if(f.far){f.insert(x,.5*(a+h),w,h-a,z+.092,0x4a5052);return}
  f.insert(x,(a+h)*.5,w+.082,h-a+.081,z+.022,shade)
  pane(f,x,w,a,h,z+.039,seed)
  for(const side of [-1,1]){
    const p=x+side*(w*.5+border*.5)
    f.post(p,a-border,h+.071,border,z+.158,colour,z)
    if(!f.coarse)f.post(p-side*border*.667,a,h,.032,z+.093,cut,z+.032)
  }
  f.string(l-border,r+border,h,h+.078,z+.132,colour,z)
  f.string(l-border*1.41,r+border*1.41,a-.09,a,z+.214,colour,z,true)
  if(split>0)f.string(l,r,mid-.032,mid+.028,z+.091,colour,z+.043)
  if(f.coarse)return
  for(let j=1;j<=bars;j++){
    const u=l+w*j/(bars+1)
    f.post(u,a,h,.033,z+.065,colour,z+.049)
  }
  if(hood){
    const e=border+.167
    f.string(l-e,r+e,h+.113,h+.188,z+.231,colour,z-.01,true)
    f.string(l-e+.074,r+e-.074,h+.078,h+.113,z+.158,cut,z)
    if(f.detail)for(const s of [-1,1]){
      const q=x+s*(w*.5+.062)
      f.post(q,h-.134,h+.083,.112,z+.181,colour,z+.09)
      f.string(q-.087,q+.087,h-.038,h+.027,z+.208,colour,z+.035)
    }
  }
  if(!mirror&&split>0&&f.detail){
    f.string(l,r,mid-.072,mid-.033,z+.063,0x514e43,z+.041)
    f.insert(x,mid+.042,.09,.039,z+.117,bronze)
    f.string(l,r,a,a+.049,z+.098,colour,z+.041)
  }
}

// Solid arch with a recessed intrados. Passing head builds the masonry
// between the curve and the beam. Leaving it out gives a free hood mould.
export function roundArch(f,x,y,w,rise,z,r,thick,col=plaster,head=null){
  const n=f.far?4:f.coarse?7:f.detail?18:11
  const p=(i,t,z0)=>{
    const a=pi*(1-i/n)
    return [x+(.5*w+t)*Math.cos(a),y+(rise+t)*Math.sin(a),z0]
  }
  let a=p(0,0,z),b=p(0,r,z)
  for(let k=1;k<=n;k++){
    const c=p(k,0,z),d=p(k,r,z)
    f.face(col,a,c,d,b)
    if(head!==null){
      const e=[b[0],b[1],z-.038],g=[d[0],d[1],z-.038]
      f.face(plaster,e,g,[g[0],head,z-.038],[e[0],head,z-.038])
    }
    if(!f.coarse&&thick>0){
      const l=p(k-1,0,z-thick),h=p(k,0,z-thick)
      f.face(cut,l,h,c,a)
      if(f.detail&&r>.064){
        const u=p(k,r*.642,z+.044),v=p(k-1,r*.642,z+.044)
        f.face(white,v,u,d,b)
      }
    }
    a=c;b=d
  }
  if(f.coarse)return
  f.stone(col,[[x-.066,y+rise-.036],[x+.066,y+rise-.036],[x+.113,y+rise+r+.094],[x-.113,y+rise+r+.094]],z+.071)
}

export function column(f,x,y,z,h,w,col=white,leaf=true){
  const foot=h*.092,head=h*(leaf?.112:.054),a=y+foot,c=y+h-head
  if(f.far){f.post(x,y,y+h,w,z+w*.5,col);return}
  const cube=(height,span,base,tone)=>f.box(x,base,z,span,height,span,tone)
  function shaft(at,end,r,R,tone,count){
    f.b.pipe(f.xyz(x,at,z),f.xyz(x,end,z),r,tone,'paint',R,count,true)
  }
  if(f.coarse){
    f.post(x,y,y+h,w,z+w*.5,col,z-w*.5)
    f.string(x-w*.862,x+w*.862,c,y+h,z+w*.762,col,z-w*.762)
    return
  }
  const radius=w*.5
  shaft(a-.016,c+.029,radius*1.134,radius*.883,col,f.detail?11:7)
  cube(foot*.857,w*1.339,y,plaster)
  cube(head*.315,w*1.731,y+h-head*.315,col)
  shaft(c,c+head*.781,radius*1.001,radius*1.51,plaster,8)
  shaft(a-foot*.221,a,radius*1.542,radius*1.346,col,8)
  if(!f.detail)return
  shaft(a,a+.041,radius*1.348,radius*1.203,col,8)
  shaft(c-.053,c+.011,radius*1.095,radius*1.199,col,8)
  if(!leaf)return
  for(let k=0;k<8;k++){
    const phi=k*pi/4
    const p=(r,t,q)=>[x+w*(r*Math.cos(phi)-t*Math.sin(phi)),c+q*head,z+w*(r*Math.sin(phi)+t*Math.cos(phi))]
    const a=p(.632,-.21,.26),b=p(.632,.21,.26),tip=p(1.,0,.627)
    f.face(col,a,p(.829,-.177,.618),tip)
    f.face(col,tip,p(.829,.177,.618),b)
    f.face(cut,b,a,tip)
  }
}

// Short urn balusters share the same feet and coping as the terrace.
// The narrower silhouette is cut directly into the rail, with side
// returns only at close range where the gaps can be seen in profile.
export function parapet(f,l,r,y,h,z,tone=white,spacing=.311){
  const span=r-l
  if(span<.116)return
  if(f.far){f.string(l,r,y,y+h,z,tone);return}
  const low=y+h*.135,high=y+h*.849
  f.string(l,r,y,low,z+.138,plaster,z-.116,true)
  f.string(l,r,high,y+h,z+.149,tone,z-.14,true)
  const count=Math.max(1,Math.round(span/spacing)),w=span/count
  const list=f.coarse?[[0,.39],[.411,.14],[1,.304]]:
    [[0,.354],[.137,.27],[.248,.333],[.459,.243],[.572,.162],[.854,.163],[1,.368]]
  for(let i=0;i<count;i++){
    const x=l+w*(i+.5)
    for(let j=1;j<list.length;j++){
      const [t,c]=list[j-1],[k,d]=list[j]
      const a=low+(high-low)*t,b=low+(high-low)*k
      const L=x-w*c,R=x+w*c,U=x-w*d,V=x+w*d
      const q=z+w*c*.786,v=z+w*d*.786
      f.face(tone,[L,a,q],[R,a,q],[V,b,v],[U,b,v])
      if(f.detail){
        f.face(plaster,[x,a,z-w*c],[L,a,q],[U,b,v],[x,b,z-w*d])
        f.face(plaster,[R,a,q],[x,a,z-w*c],[x,b,z-w*d],[V,b,v])
      }
    }
  }
}

export function ironFence(f,l,r,y,h,z){
  const surf=y+h
  if(f.coarse){f.insert((l+r)*.5,y+.48*h,r-l,h*.892,z,0x454849);return}
  const n=Math.ceil((r-l)/.107)
  for(const t of [y+.091,surf-.213,surf-.107])
    f.string(l,r,t-.016,t+.014,z+.042,black,z-.014)
  const count=f.detail?n:Math.ceil(n*.5)
  for(let i=0;i<count;i++){
    const u=l+(i+.5)*(r-l)/count
    const low=i%2?.063:.018
    f.insert(u,y+.485*h,f.detail?.019:.037,h*.97,z+.026,black)
    const top=surf+low
    f.stone(black,[[u,top-.169],[u+.041,top-.089],[u,top],[u-.041,top-.089]],z+.027)
    if(f.detail){
      f.insert(u,surf-.249,.048,.026,z+.029,black)
      f.insert(u,y+.218,.046,.03,z+.029,black)
    }
  }
}

export function timberDoor(f,x,width,base,h,z,colour=mahogany,pair=true){
  const side=width*.5,l=x-side,r=x+side
  const a=base,top=a+h
  f.insert(x,a+h*.5,width+.137,h+.079,z,0x211b17)
  if(f.far)return
  const transom=top-.41
  const num=pair?2:1,w=width/num
  for(let i=0;i<num;i++){
    const centre=l+w*(i+.5),s=i%2?1:-1
    f.insert(centre,(transom+a)*.5,w-.014,transom-a,z+.013,colour)
    pane(f,centre,w-.224,a+.894,transom-.15,z+.042,22)
    f.insert(centre,a+.414,w-.23,.555,z+.053,0x533328)
    if(f.coarse)continue
    for(const u of [-1,1])f.post(centre+u*(w*.5-.052),a+.029,transom,.094,z+.062,colour,z+.016)
    f.string(centre-w*.5,centre+w*.5,a+.781,a+.834,z+.069,colour,z+.018)
    const latch=centre+s*(-w*.5+.078)
    f.post(latch,a+.838,a+1.143,.046,z+.091,bronze,z+.038)
    if(f.detail){
      for(const d of [a+.861,a+1.124])f.box(latch,d,z+.113,.031,.029,.098,bronze)
      f.box(latch,a+.847,z+.155,.027,.302,.03,bronze)
    }
  }
  pane(f,x,width-.163,transom+.018,top-.058,z+.052,9,true)
  for(const s of [-1,1])f.post(x+side*s,base,top,.117,z+.093,colour,z)
  for(const m of [transom,top])f.string(l,r,m-.049,m+.035,z+.094,colour,z)
}

export function dentils(f,l,r,y,z,gap=.318){
  if(f.coarse)return
  const n=Math.floor((r-l)/gap)
  for(let i=0;i<n;i++){
    const x=l+(i+.5)*(r-l)/n
    if(f.detail)f.box(x,y,z-.116,.112,.157,.242,white,white,true)
    else f.insert(x,y+.079,.106,.155,z,plaster)
  }
}

// Rotate another facade to face out through an angled oriel, arched
// entrance or corner. Internal coordinates go right and outwards.
export function returned(f,x0,z0,x1,z1){
  const angle=Math.atan2(z1-z0,x1-x0),w=Math.hypot(x1-x0,z1-z0)
  const x=.5*(x0+x1),z=.5*(z0+z1),a=f.yaw-.36765
  return [bay(f.b,f.u+Math.cos(a)*x-Math.sin(a)*z,f.v+Math.sin(a)*x+Math.cos(a)*z,a+angle),w*.5]
}
