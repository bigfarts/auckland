import {obeliskSite,grave,terrace,parapets} from './maungakiekie-plan.js'

const {x,z,yaw,top}=obeliskSite
const stone=0x777565
const basalt=[0x737568,0x666860,0x898a78,0x696b5d,0x727265,0x66655e,0x7b7b6e]
function surfaces(b){
  for(const {points:p,y,stair} of terrace){
    const [a,d,m,c]=p
    const face=p.map(([u,v])=>[u,y,v])
    const up=(d[1]-a[1])*(c[0]-a[0])-(d[0]-a[0])*(c[1]-a[1])
    if(up<0)face.reverse()
    if(stair){
      // Face the uphill side slightly darker where it meets the riser.
      b.face('aggregate',0xa0998e,...face,null,up>0?[.95,.95,.728,.728]:[.728,.728,.95,.95])
      for(const [l,r]of [[a,d],[d,m],[c,a]]){
        const u=.236
        const q=[[l[0],y,l[1]],[r[0],y,r[1]],[r[0],y-u,r[1]],[l[0],y-u,l[1]]]
        if(up>0)q.reverse()
        b.face('aggregate',0x77766d,...q,null,up<0?[.94,.94,.662,.662]:[.662,.662,.94,.94])
      }
    }else{
      // The rear terrace turns through a half circle, with the same
      // aggregate scale and projection across each radial section.
      if(p[0][0]===0&&p[0][1]===4.585)face.splice(up<0?1:2,1)
      b.face('aggregate',y===top?0x9e756c:0xb8aea0,face[0],face[1],face[2],face[3],
        face.flatMap(([x,,z])=>[x*.476,-z*.476]))
    }
  }
}

function wall(b,{p,q,y,h,w,len,tx,tz},seed){
  const a=(i,v,H)=>[p[0]+tx*i-tz*v,H,p[1]+tz*i+tx*v]
  const height=i=>y+(h-y)*i/len
  const low=Math.min(y,h)-4.665,r=w/2
  const high=(i,d,v=0)=>a(i,d,height(i)+v)
  const stoneFace=(i,j,d)=>{
    const base=[a(i,d,low),a(j,d,low),high(j,d),high(i,d)]
    if(d<0)base.reverse()
    b.face('aggregate',b.level>1?0x70716a:0x494846,...base,null,
      d<0?[.875,.875,.315,.315]:[.315,.315,.875,.875])
    if(b.level>1)return
    // Broken basalt masonry. Offset each course and vary the shoulders
    // and colour of its exposed blocks. Each wall still shares its plan
    // with the parapet collision, including on the sloped stairs.
    const run=j-i
    for(let row=0;row<10;row++){
      const t=row*.34
      const n=Math.max(1,Math.round(run/(.533+.047*((row+seed)%3))))
      const step=run/n
      let u=i
      for(let m=0;m<n;m++){
        const k=seed*61+m*101+row*73
        const v=m===n-1?j:i+step*(m+1+.173*Math.sin(k))
        const gap=.007+Math.abs(.009*Math.sin(k*13))
        const left=u+gap,right=v-gap
        const depth=d+Math.sign(d)*(.022+.012*Math.cos(k*51))
        const up=-.139-t,down=up-.327
        const dl=.018+.041*Math.cos(k*14),dr=.018+.027*Math.cos(k*4)
        const color=basalt[k%basalt.length]
        const face=[high(left,depth,down+dl),high(right,depth,down+dr),
          high(right-.035,depth,up),high(left+.027,depth,up)]
        if(d<0)face.reverse()
        b.face('aggregate',color,...face,[left*.936,t*.811,right*.936,t*.811,
          right*.936,t*.811+.314,left*.936,t*.811+.314],
          d<0?[.973,.979,.709,.746]:[.746,.709,.973,.979])
        u=v
      }
    }
  }
  stoneFace(-.033,len+.033,r)
  stoneFace(-.033,len+.033,-r)
  for(const i of [0,len]){
    const end=[a(i,-r,low),a(i,r,low),high(i,r),high(i,-r)]
    if(i===len)end.reverse()
    b.face('aggregate',stone,...end)
  }
  const n=b.level>1?1:Math.max(1,Math.round(len/.464))
  for(let i=0;i<n;i++){
    const l=i*len/n-.014,u=(i+1)*len/n+.011
    const d=r+.025+.017*Math.sin(i*44+seed)
    const k=.031+.024*Math.cos(i*41+seed*39)
    const tone=basalt[(i+seed)%basalt.length]
    b.face('aggregate',tone,high(l,-d,k),high(l,d,k+.007),high(u,d,k-.009),high(u,-d,k+.012))
    b.face('aggregate',tone,high(l,-d,-.139),high(l,d,-.139),high(l,d,k+.007),high(l,-d,k))
    b.face('aggregate',tone,high(u,d,-.143),high(u,-d,-.143),high(u,-d,k+.012),high(u,d,k-.009))
    for(const sign of [-1,1]){
      const v=d*sign
      const edge=[high(l,v,-.139),high(u,v,-.143),high(u,v,k+(sign<0?.012:-.009)),high(l,v,k+(sign<0?0:.007))]
      if(sign<0)edge.reverse()
      b.face('aggregate',tone,...edge)
    }
  }
}

function enclosure(b){
  const [l,n,r,f]=grave
  const cx=(l+r)/2,cz=(n+f)/2,w=r-l,d=f-n
  const iron=0x393d3b
  b.box(cx,top+.026,cz,w,.056,d,0x765d50,'aggregate')
  b.box(cx,top+.053,cz,w-.344,.037,d-.337,0xb2907d,'aggregate')
  for(let i=0;i<4;i++){
    const len=i%2?d:w,half=(i%2?w:d)*.5
    b.at(cx,top,cz,i*Math.PI*.5,()=>{
      b.box(0,.425,half,len,.051,.043,iron,'metal')
      b.box(0,.144,half,len,.022,.021,iron,'metal')
      b.box(-len/2,.245,half,.061,.438,.061,iron,'metal')
      if(b.level>1)return
      const num=Math.round(len/.206),width=len/num
      for(let m=0;m<num;m++){
        const u=-len*.5+width*(m+.5)
        b.box(u,.206,half,.018,.357,.017,iron,'metal')
        if(b.level===0){
          b.line(u-width*.5,.389,half,u,.222,half,.014,.011,iron,'metal')
          b.line(u+width*.5,.389,half,u,.222,half,.014,.011,iron,'metal')
        }
      }
    })
  }
  b.box(cx,top+.082,cz,2.516,.095,1.166,0x969795,'tidalConcrete')
  b.box(cx,top+.128,cz,1.992,.042,.789,0x706c58,'metal')
  if(b.level===0)for(let j=0;j<4;j++){
    b.box(cx,top+.151,cz-.252+j*.153,j===1?1.251:.817,.008,.029,0x918f77,'metal')
  }
}

function plinths(b){
  for(const [u,v,r]of [[0,-6.394,0],[-5.75,.033,Math.PI*.5],[5.75,.033,-Math.PI*.5],[0,10.053,Math.PI]]){
    b.at(u,top,v,r,()=>{
      b.box(0,.178,0,.997,.371,.901,0x77746b,'aggregate',.644)
      b.box(0,.399,0,.941,.084,.841,0x98998c,'aggregate')
      b.box(0,.446,0,.829,.034,.671,0x656660,'metal')
    })
  }
}

export function monumentTerrace(b){
  b.at(x,0,z,yaw-Math.PI,()=>{
    surfaces(b)
    for(let i=0;i<parapets.length;i++)wall(b,parapets[i],i+1)
    enclosure(b)
    plinths(b)
  })
}
