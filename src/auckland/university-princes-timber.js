// Detail shared by the original timber and rendered Princes St houses.
// Fit the cladding to each returned wall, with the same lapped profile,
// UV direction and board length as residential weatherboards elsewhere.
import {shade as tint} from '../mesh.js'
import {sash,roundArch,returned,dentils,white,plaster,cut,shade} from './university-classical.js'

export const sandstone=0xc1baa8,cream=0xe6decc,pine=0xf0ebdb,brick=0x955243,putty=0xafa28d
export const brown=0x644b39,umber=0x776e63,iron=0x544d47,slate=0x69665f,red=0xa64f3d

function boards(f,w,y,t,colour){
  let n=Math.round((t-y)/.162),h=(t-y)/n
  if(!f.detail){f.plane(f.far?colour:tint(colour,.917),-w,w,y,t,.018);return}
  for(let i=0;i<n;i++){
    const at=y+i*h,edge=at+h
    const u=i/21,v=(i+1)/21,a=(i*.381966)%1,s=a+2*w/2.4
    const c=tint(colour,.98+.023*Math.sin(4.7*i))
    f.b.face('siding',c,f.xyz(-w,at,.032),f.xyz(w,at,.032),f.xyz(w,edge,.004),f.xyz(-w,edge,.004),
      [u,a,u,s,v,s,v,a],[.955,.955,.84,.84])
    f.face(tint(colour,.55),[-w,at,-.003],[w,at,-.003],[w,at,.032],[-w,at,.032])
  }
}
export function body(f,bounds,floor,eaves,colour,wood=true,foot=3,foundation=sandstone,gable=null){
  const [l,z,r,d]=bounds,span=r-l,depth=d-z
  f.box(.5*(l+r),floor-foot,.5*(z+d),span,foot+.015,depth,foundation)
  const ring=[[l,d],[r,d],[r,z],[l,z]]
  const walls=[]
  for(let i=0;i<4;i++){
    const [g,w]=returned(f,...ring[i],...ring[(i+1)%4])
    if(wood)boards(g,w,floor,eaves,colour)
    else g.plane(colour,-w,w,floor,eaves,0)
    if(!g.far){
      for(let s of [-1,1])g.post(s*(w-.067),floor,eaves,.167,.077,wood?cream:cut,-.008)
      g.string(-w-.021,w+.021,floor-.081,floor+.102,.088,cream,-.031)
      if(gable===null||i%2!==gable){
        g.string(-w-.147,w+.147,eaves-.119,eaves+.085,.178,pine,-.137,true)
        if(!g.coarse)g.string(-w,w,eaves-.225,eaves-.129,.073,putty)
      }
    }
    walls.push([g,w])
  }
  f.face(shade,[l,eaves,d],[r,eaves,d],[r,eaves,z],[l,eaves,z])
  return walls
}
export function hip(f,bounds,y,t,colour,plateau=0,projection=.243){
  // Both ridge ends sit on the centre of the short edges. A plate at the
  // top represents the broad flat lead roof visible over Sonoma's slopes.
  const [l,z,r,d]=bounds
  const p=projection,top=Math.min((r-l)*.5,(d-z)*.5)-plateau
  const e=[[l-p,y,d+p],[r+p,y,d+p],[r+p,y,z-p],[l-p,y,z-p]]
  const h=[[l+top,t,d-top],[r-top,t,d-top],[r-top,t,z+top],[l+top,t,z+top]]
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    const a=e[i],b=e[j],u=h[i],v=h[j]
    const ridge=Math.hypot(u[0]-v[0],u[2]-v[2])
    f.face(colour,a,b,v,ridge>.01?u:null,27)
    if(!f.far){
      f.line(a,u,.093,tint(colour,1.044),.055)
      f.line(a,b,.119,cream,.129)
      if(ridge>.01&&(plateau>0||i<2))f.line(u,v,.154,colour,.083)
      if(!f.coarse){
        const gutter=a=>[a[0],a[1]+.056,a[2]]
        f.line(gutter(a),gutter(b),.162,tint(colour,.644),.108)
        const in0=[a[0]+Math.sign((l+r)*.5-a[0])*.371,y-.053,a[2]+Math.sign((z+d)*.5-a[2])*.371]
        const in1=[b[0]+Math.sign((l+r)*.5-b[0])*.371,y-.053,b[2]+Math.sign((z+d)*.5-b[2])*.371]
        f.face(sandstone,b,a,in0,in1)
      }
    }
  }
  if(plateau>0)f.face(colour,h[0],h[1],h[2],h[3],27)
}

export function chimney(f,x,d,bottom,top,w=.803,colour=brick){
  f.box(x,bottom,d,w,top-bottom-.107,.664,colour)
  f.box(x,top-.204,d,w+.187,.179,.838,colour,cut)
  if(f.far)return
  f.box(x,top-.389,d,w+.095,.098,.761,sandstone)
  if(f.detail){
    for(let h=top-.47;h>bottom;h-=.086)f.insert(x,h,w,.007,d+.336,0xb89c85)
    for(let s of [-1,1]){
      const u=x+s*w*.247
      f.b.pipe(f.xyz(u,top-.046,d),f.xyz(u,top+.257,d),.125,0xa55842,'paint',.091,8,true)
      f.b.pipe(f.xyz(u,top+.228,d),f.xyz(u,top+.297,d),.105,0x934935,'paint',.109,8,true)
    }
  }
}
export function elevation(panel,floor,sill,spacing,colour=pine,spread=2.79,w=1.01){
  const [g,h]=panel
  const n=Math.max(1,Math.floor(h*2/spread))
  for(let i=0;i<n;i++){
    const x=-h+(i+.5)*h*2/n
    sash(g,x,w,floor+.813,floor+spacing-.627,.033,{colour,hood:false})
    if(sill)sash(g,x,w,floor+spacing+.783,sill-.631,.033,{colour,hood:false})
  }
  if(!g.coarse){
    g.string(-h,h,floor+spacing-.083,floor+spacing+.037,.13,colour)
    g.line([-h+.293,floor-.084,.161],[-h+.293,sill||floor+spacing,.161],.082,colour)
  }
}

export function hood(f,x,w,top,d,col=cream,leaves=false){
  f.string(x-w*.5-.127,x+w*.5+.127,top,top+.137,d+.216,col,d-.032,true)
  if(f.coarse)return
  f.string(x-w*.5-.16,x+w*.5+.16,top+.093,top+.173,d+.243,col,d-.061,true)
  for(let s of [-1,1]){
    const a=x+s*w*.5
    f.post(a,top-.243,top+.021,.106,d+.173,col,d-.021)
    f.string(a-.092,a+.092,top-.108,top-.065,d+.199,cut,d)
  }
  if(leaves)dentils(f,x-w*.5,x+w*.5,top-.121,d+.153,.262)
}
export function bowWindow(f,x,width,y,h,d,tone=white,alto=false){
  const rise=alto?width*.297:Math.min(.279,width*.234)
  const t=h-rise
  sash(f,x,width,y,t,d,{hood:false,colour:tone,split:.506})
  if(f.far)return
  const n=f.coarse?4:8
  let last=[x-width*.5,t+.015]
  for(let i=1;i<=n;i++){
    const a=Math.PI*(1-i/n),p=[x+width*.5*Math.cos(a),t+rise*Math.sin(a)]
    f.stone(0x394044,[[x,t-.017],p,last],d+.072)
    last=p
  }
  roundArch(f,x,t,width,rise,d+.169,.098,.13,tone)
}

export function curvedLace(f,l,r,y,h,d,colour=cream){
  const w=r-l,low=y+h
  f.string(l,r,low-.059,low+.043,d+.093,colour,d-.108,true)
  if(f.far)return
  const t=low-Math.min(1.058,w*.367)
  roundArch(f,(l+r)*.5,t,w-.09,low-t-.153,d+.052,.073,.091,colour)
  for(let s of [l,r]){
    f.post(s,t-.189,t+.04,.119,d+.075,colour,d-.081)
    if(!f.coarse)f.string(s-.109,s+.109,t-.074,t+.046,d+.099,colour,d-.074)
  }
  if(!f.detail)return
  for(let i=1;i<18;i++){
    const a=i/18,b=2*a-1
    const x=l+w*a,q=t+(low-t-.141)*Math.sqrt(1-b*b)
    if(low-q<.131)continue
    f.insert(x,(q+low)*.5,.027,low-q,d+.018,colour)
  }
}
