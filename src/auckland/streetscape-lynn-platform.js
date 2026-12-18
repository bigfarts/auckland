import {platform,platformEnds,stairs,upperStair} from './streetscape-lynn-levels.js'
import {own} from './streetscape-lynn-structure.js'

const gunmetal=0x43494a,frame=0x555959,silver=0xadb2b1,white=0xe9e7dc
const concrete=0xcdc9bd,tactile=0xecbd38,sign=0x173448,glass=0x7f989b
const corners=[...platformEnds,-210.23].sort((a,b)=>a-b)
function island(b,l,r){
  const p=platform(l),q=platform(r),u=(l+r)*.5
  if(!own(b,u,(p.n+p.s)*.5))return
  const d=r-l
  const strip=(v,V,x,X,y,h,col,mat,lo=1,hi=lo)=>{
    const scale=mat==='kerb'?2.8:2.45
    b.face(mat,col,[l,p.y+y,-v],[r,q.y+y,-V],[r,q.y+h,-X],[l,p.y+h,-x],
      [l/scale,(v+y)/scale,r/scale,(V+y)/scale,r/scale,(X+h)/scale,l/scale,(x+h)/scale],[lo,lo,hi,hi])
  }
  strip(p.s,q.s,p.n,q.n,0,0,concrete,'kerb',.84,.91)
  for(const side of [-1,1]){
    const a=side>0?p.n:p.s,c=side>0?q.n:q.s
    const band=(start,end,y,h,col,mat='kerb',lo=1,hi=lo)=>
      strip(a-side*start,c-side*start,a-side*end,c-side*end,y,h,col,mat,lo,hi)
    band(.254,.254,-1.247,-.179,0xa7a398,'pierFace',.247,.558)
    band(.246,-.014,-.19,-.169,0x77756f)
    band(-.014,-.014,-.169,.008,white)
    band(side>0?.127:-.014,side>0?-.014:.127,.008,.008,white,'stripe')
    if(b.level===2)continue
    band(side>0?.877:.493,side>0?.493:.877,.006,.006,tactile,'stripe')
    band(side>0?.479:.441,side>0?.441:.479,.007,.007,0x444137,'stripe')
    if(!b.level){
      // Panel breaks on the edge and detectable warning surface.
      const n=Math.max(1,Math.round(d/.603))
      for(let i=1;i<=n;i++){
        const t=i/n
        const z=(a+t*(c-a))-.684*side
        b.box(l+t*d,p.y+t*(q.y-p.y)+.005,-z,.008,.007,.379,0x8e7840)
      }
    }
  }
  if(!b.level){
    b.line(l,p.y+.003,-p.n,l,p.y+.003,-p.s,.003,.012,0x928c7e)
    const n=3
    for(let i=1;i<n;i++)strip(p.s+(p.n-p.s)*i/n,q.s+(q.n-q.s)*i/n,
      p.s+(p.n-p.s)*i/n+.008,q.s+(q.n-q.s)*i/n+.008,.003,.003,0x999487,'stripe')
  }
}

function shelter(b,l,r,i){
  const a=platform(l),q=platform(r),u=(l+r)*.5,d=r-l
  const pos=p=>(p.n+p.s)*.5,v=pos(platform(u))
  if(!own(b,u,v))return
  const y=a.y+3.659,h=q.y+3.659,half=3.36
  const end=(left,s,t)=>left?[l,y+t,-pos(a)+s]:[r,h+t,-pos(q)+s]
  const outer=(s,t,k,w,col,mat='metal')=>b.line(...end(true,s,t),...end(false,s,t),k,w,col,mat)
  for(const side of [-1,1]){
    const z=side*half
    if(b.level<2){
      b.face('screenGlass',glass,end(true,z,-.248),end(false,z,-.248),end(false,0,.108),end(true,0,.108))
      for(let j=1;j<4;j++)outer(z*j*.25,.081-.351*j*.25,.041,.044,silver)
      outer(z,-.281,.173,.106,frame)
      outer(z*.56,-.226,.081,.082,silver)
      if(!b.level){
        const n=Math.ceil(d/1.3)
        for(let j=0;j<n;j++){
          const t=j/n,k=l+t*d,m=pos(a)+t*(pos(q)-pos(a)),H=y+t*(h-y)
          b.line(k,H+.119,-m,k,H-.259,-m+z,.054,.07,silver,'metal')
          if(j%2===0)b.line(k,H+.03,-m,k,H-.362,-m+z,.111,.072,frame,'metal')
        }
      }
    }else{
      b.face('kerb',0x788286,end(true,z,-.248),end(false,z,-.248),end(false,0,.108),end(true,0,.108))
    }
  }
  outer(0,.08,.157,.152,frame)
  if(b.level===2)return
  outer(0,-.345,.12,.26,gunmetal)
  b.box(u,(h+y)*.5-.42,-v,d*.618,.046,.138,white,'fluoro')
  const base=platform(u).y
  b.box(u,base+1.64,-v,.243,3.28,.257,frame,'metal',.68)
  b.box(u,base+.118,-v,.479,.236,.47,0xa39e91,'kerb',.624)
  for(const s of [-1,1]){
    b.line(u,base+2.592,-v,u,base+3.356,-v+s*2.98,.107,.094,frame,'metal')
    if(i%3===0){
      b.at(u,base+2.527,-v+s*1.99,s===1?0:Math.PI,()=>{
        b.box(0,0,0,2.98,.433,.09,sign,'metal')
        b.label('New Lynn',0,0,.051,2.795,.391,0xf7f7f0,sign,'station')
        for(const f of [-.786,.786])b.box(f,.393,-.01,.033,.419,.051,frame,'metal')
      })
    }
    if(i%3===1){
      b.at(u,base,-v+s*.367,s===1?0:Math.PI,()=>{
        b.box(0,.448,0,2.174,.079,.439,silver,'metal')
        b.box(0,.716,-.182,2.158,.41,.066,0x6f797e,'metal')
        for(const x of [-.75,.75])b.box(x,.224,.008,.096,.454,.19,gunmetal,'metal')
        if(!b.level)for(const x of [-1.04,-.354,.352,1.04])
          b.line(x,.46,.147,x,.619,-.179,.05,.048,frame,'metal')
      })
    }
  }
}

function stairFlight(b,st){
  const {l,r,v,half,treads,pitch,top,y,east}=st
  if(!own(b,(l+r)*.5,v))return
  if(b.level===2){
    b.line(l,y-.16,-v,r,top-.16,-v,.33,half*2,concrete,'kerb')
    return
  }
  for(const [i,step] of treads.entries()){
    const layer=i%10===0?.92:1
    const d=step.r-step.l,u=(step.l+step.r)*.5
    b.box(u,step.y-.106,-v,d+.001,.212,half*2,concrete,'kerb',.687*layer)
    b.box(step.l+.031,step.y+.003,-v,.061,.006,half*2-.024,0x43423c)
    b.box(step.l+.075,step.y+.003,-v,.022,.007,half*2-.025,tactile)
    if(i%10===9||i===0){
      const x=step.r-(i===0?.132:.39)
      b.box(x,step.y+.005,-v,i===0?.218:.48,.009,half*2-.121,tactile)
    }
  }
  for(let i=0;i<4;i++){
    const first=treads[i*10],last=treads[i*10+9]
    const end=last.l+.354
    const start=first.l,y0=first.y-pitch,y1=last.y
    b.line(start,y0-.164,-v,end,y1-.164,-v,.296,half*2+.016,0x979288,'pierFace')
    if(i<3)b.box((end+last.r)*.5,y1-.21,-v,last.r-end,.34,half*2+.016,0x979288,'pierFace')
    for(const side of [-1,0,1]){
      const z=-v+side*half
      const width=side?.087:.114
      b.line(start,y0+.015,z,end,y1+.015,z,.318,width,frame,'metal')
      if(i<3)b.line(end,y1+.015,z,last.r,y1+.015,z,.318,width,frame,'metal')
      for(const h of [.821,1.081]){
        const col=h>1?gunmetal:silver
        b.pipe([start,y0+h,z],[end,y1+h,z],.036,col,'metal',.036,6,false)
        if(i<3)b.pipe([end,y1+h,z],[last.r,y1+h,z],.036,col,'metal',.036,6,false)
      }
      for(const [x,h] of [[start,y0],[(start+end)*.5,(y0+y1)*.5],[end,y1]]){
        b.box(x,h+.569,z,.051,1.025,.056,frame,'metal')
      }
      b.face('screenGlass',glass,[start,y0+.073,z],[end,y1+.073,z],[end,y1+1.06,z],[start,y0+1.06,z])
      if(i<3)b.face('screenGlass',glass,[end,y1+.073,z],[last.r,y1+.073,z],[last.r,y1+1.06,z],[end,y1+1.06,z])
    }
  }
  if(east)return
  // Screen the sides and the closed end of the opening at concourse
  // level. The open top is a continuous, step-free joint onto the hall.
  for(const side of [-1,1]){
    const z=-v+side*(half+.041)
    b.box((l+r)*.5,top+1.099,z,r-l,.091,.107,gunmetal,'metal')
    b.face('screenGlass',glass,[l,top-.234,z],[r,top-.234,z],[r,top+1.076,z],[l,top+1.076,z])
    for(let i=0;i<=11;i++)b.box(l+(r-l)*i/11,top+.493,z,.054,1.214,.074,frame,'metal')
  }
  b.box(l-.053,top+1.099,-v,.093,.091,half*2+.14,gunmetal,'metal')
  b.face('screenGlass',glass,[l,top-.214,-v-half],[l,top-.214,-v+half],[l,top+1.076,-v+half],[l,top+1.076,-v-half])
}

function stairShelter(b){
  const {l,r,v,half,y}=upperStair
  const a=platformEnds.at(-1),end=r+11.75
  if(!own(b,(a+end)*.5,v))return
  b.box((l+a)*.5,y-.151,-v,l-a,.304,half*2,concrete,'pierFace')
  const height=u=>u<l?y:u>r?upperStair.top:y+(u-l)/(r-l)*(upperStair.top-y)
  for(const side of [-1,1]){
    const z=-v+side*half
    b.box((l+a)*.5,y+.965,z,l-a,.069,.088,silver,'metal')
    b.face('screenGlass',glass,[a,y,z],[l,y,z],[l,y+.941,z],[a,y+.941,z])
    const n=22
    for(let i=0;i<n;i++){
      const u=a+i*(end-a)/n,c=a+(i+1)*(end-a)/n
      const roof=x=>Math.min(upperStair.top+3.047,Math.max(y+3.484,height(x)+3.003))
      const lo=height(u)-.243,hi=height(c)-.243
      const h=roof(u),k=roof(c)
      b.face('screenGlass',glass,[u,h,-v],[c,k,-v],[c,k-.083,z],[u,h-.083,z])
      b.line(u,h-.083,z,c,k-.083,z,.114,.13,gunmetal,'metal')
      b.line(u,h,-v,c,k,-v,.163,.136,frame,'metal')
      if(u>l){
        b.face('screenGlass',glass,[u,lo,z+.12*side],[c,hi,z+.12*side],[c,k-.083,z],[u,h-.083,z])
        b.line(u,lo,z+.12*side,u,h-.083,z,.113,.079,frame,'metal')
      }
      if(b.level===2)continue
      b.line(u,h,-v,u,h-.083,z,.113,.093,frame,'metal')
      if(!b.level&&i%3===1)b.line(u,h-.163,-v,u,h-.218,z-.79*side,.041,.055,white,'fluoro')
    }
    if(b.level!==2)b.box(end,upperStair.top+1.476,z,.15,3.113,.179,gunmetal,'metal')
  }
  b.at(end,upperStair.top,-v,Math.PI*.5,()=>{
    b.box(0,2.713,0,half*2+.31,.533,.269,gunmetal,'metal')
    b.label('New Lynn Station',0,2.705,.141,3.671,.442,white,sign,'station')
    for(const d of [-1,1]){
      b.box(d*2.194,1.206,0,.484,2.472,.357,frame,'metal')
      b.box(d*2.194,1.943,.192,.369,.368,.056,0x307a93)
    }
  })
}

export function facilities(b){
  for(let i=1;i<corners.length;i++){
    const l=corners[i-1],r=corners[i],n=Math.ceil((r-l)/3.553)
    for(let k=0;k<n;k++)island(b,l+(r-l)*k/n,l+(r-l)*(k+1)/n)
  }
  for(let i=0;i<12;i++){
    const u=-125.965+i*9.594
    shelter(b,u-4.797,u+4.797,i)
  }
  for(const st of stairs)stairFlight(b,st)
  stairShelter(b)
}
