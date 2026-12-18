import {groundPoint} from './station-index.js'
import {lift} from './station-frames.js'

const bone=0xe3e1d9,silver=0xabb3b4,ink=0x252e37
const cord=0x8b908f,tube=0xd3d2cd

// A tensile membrane hangs between inclined steel bows. It curves
// down across each side and back up along each longitudinal seam.
export function membrane(b,s,from,to,w,bays,opts={}){
  const [l,a,y]=from,[r,c,h]=to
  const dx=r-l,dz=c-a,L=Math.hypot(dx,dz)
  const count=b.level===2?3:b.level===1?5:10
  const parts=b.level===2?1:b.level===1?2:4
  const bay=L/bays,tilt=opts.tilt??.531
  const edge=opts.eave??2.481,arch=opts.rise??.597
  const bow=opts.bow??.306
  const axis=(i,t)=>l+dx*(i+t)/bays
  const side=(i,t)=>a+dz*(i+t)/bays
  for(let i=0;i<bays;i++){
    const u=axis(i,.5),v=side(i,.5)
    if(!b.covers(...groundPoint(s,u,v)))continue
    b.at(u,y+(h-y)*(i+.5)/bays,v,Math.atan2(-dz,dx),()=>{
      const height=x=>edge+(h-y)*x/L
      const supportX=t=>(t-.5)*bay
      const pos=(t,k,d=0)=>{
        const x=supportX(t)+tilt*(1-k*k)
        return [x,height(x)+arch*(1-k*k)-bow*(4*t*(1-t))*(1-.56*k*k)-d,k*w*.5]
      }
      for(let j=0;j<count;j++){
        const k=j/count*2-1,e=k+2/count
        for(let n=0;n<parts;n++){
          const t=n/parts,q=t+1/parts
          const shade=.804+.146*Math.abs(k)
          b.face('stationSail',0xf2efe0,pos(t,k),pos(t,e),pos(q,e),pos(q,k),
            [t,k*.5,t,e*.5,q,e*.5,q,k*.5],[shade,shade,1,1])
        }
        if(b.level===2)continue
        for(const t of i===bays-1?[0,1]:[0]){
          b.line(...pos(t,k,.038),...pos(t,e,.038),.066,.061,tube,'metal')
          if(b.level===0)b.line(...pos(t,k,-.025),...pos(t,e,-.025),.029,.037,bone,'metal')
        }
      }
      for(const k of [-1,1]){
        const z=k*w*.5
        const base=-k*.126
        const x=-bay*.5
        const floor=(h-y)*x/L
        const mount=opts.mount??-.157
        for(let j=1;j<=parts;j++){
          b.line(...pos((j-1)/parts,k,.016),...pos(j/parts,k,.016),.051,.052,silver,'metal')
        }
        if(b.level===2)continue
        if(i===0||!opts.alternate||i%2===0){
          b.box(x,floor+(edge+mount)*.5,z+base,.092,edge-mount,.103,silver,'metal')
        }
        b.line(x,floor+mount,z+base,-.044,height(0)-bow*.43,z,.074,.076,bone,'metal')
        b.line(-x,height(-x)-edge+mount,z+base,.044,height(0)-bow*.43,z,.074,.076,bone,'metal')
        if(!b.level)b.line(...pos(0,k,.088),...pos(1,k,.088),.021,.026,cord,'metal')
        b.line(...pos(0,k*.821,.162),...pos(1,k*.821,.162),.061,.069,0xf9efd6,'stationLight')
      }
    })
  }
}

export function glazedLift(b,x,z,base,h,yaw,opts={}){
  const w=opts.w||2.753,d=opts.d||3.151,color=opts.color||0xdc9f21
  lift(b,x,z,base,h,yaw,{w,d,color,reverse:opts.reverse})
  b.at(x,base,z,yaw,()=>{
    const top=h-base+2.973
    for(let i=0;i<4;i++)b.at(0,0,0,i*Math.PI*.5,()=>{
      const a=i%2?d:w,v=(i%2?w:d)*.5+.087
      b.box(0,top+.252,v,a,.089,.084,ink,'metal')
      b.box(0,top+.649,v,a,.082,.084,ink,'metal')
      b.box(a*.5,top*.5+.369,v,.149,top+.74,.124,silver,'metal')
      if(b.level>1)return
      for(const [l,r] of [[2.386,h-base-.337],[h-base+2.228,top-.159]]){
        const n=Math.max(1,Math.ceil((r-l)/1.459))
        for(let j=0;j<n;j++){
          const y=l+(r-l)*(j+.5)/n
          const glass=j%3===0||r===top-.159
          b.box(0,y,v,a-.171,(r-l)/n-.022,.066,glass?0x263d4c:color,glass?'metal':'paint')
          b.box(0,y-(r-l)/n*.5,v+.037,a,.069,.062,ink,'metal')
          if(!b.level&&glass)b.box(0,y+.12,v+.043,a-.136,.041,.026,silver,'metal')
        }
      }
      for(let j of [-1,1])b.box(j*(a*.5-.182),top*.5,v+.085,.103,top+.03,.117,cord,'metal')
      if(i===1||i===3)b.box(0,(h-base)*.5,v+.038,.075,h-base,.067,silver,'metal')
    })
  })
}
