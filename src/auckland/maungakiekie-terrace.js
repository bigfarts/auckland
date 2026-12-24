import {obeliskSite,monumentPoint,summitFloor,grave,terrace,parapets} from './maungakiekie-plan.js'

const {x,z,yaw,top}=obeliskSite
const stone=0x777565
const basalt=[0x72746e,0x686c65,0x83857e,0x686963,0x73726d,0x605d56,0x76766f]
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
    b.face('basaltWall',b.level>1?0x70716a:0x55544f,...base,null,
      d<0?[.875,.875,.315,.315]:[.315,.315,.875,.875])
    if(b.level>1)return
    // Broken basalt masonry. Offset each course and vary the shoulders
    // and colour of its exposed blocks. Each wall still shares its plan
    // with the parapet collision, including on the sloped stairs.
    const run=j-i
    // Bend the bed joints through the same height field on both sides
    // of each course, while allowing a small recess for weathered mortar.
    const bed=(x,h)=>h+.031*Math.sin(x*6.53+seed+h*26)+.02*Math.sin(x*11.52+seed*22+h*37)
    for(let row=0;row<11;row++){
      const t=row*.301
      const n=Math.max(1,Math.round(run/(.397+.044*((row+seed)%3))))
      const step=run/n
      const start=(m,f)=>m===0||m===n?i+m*step:
        i+step*(m+.156*Math.sin(seed+row*11+m*17)+f*.147*Math.cos(m*13+row*7))
      for(let m=0;m<n;m++){
        const k=seed*61+m*101+row*73
        const gap=.006+.008*Math.abs(Math.cos(k*2))
        const left=start(m,-1)+gap,right=start(m+1,-1)-gap
        const l=start(m,1)+gap,r=start(m+1,1)-gap
        const depth=d+Math.sign(d)*(.021+.015*Math.cos(k*51))
        const upper=-.134-t,lower=upper-.283
        // Leave the structural wall intact. Only skip relief below
        // the walking surface, on the side facing that surface.
        if(upper<-.61){
          const below=x=>{
            const [u,,v]=a(x,depth+Math.sign(d)*.012,0)
            const y=summitFloor(...monumentPoint(u,v))
            return y!=null&&y>height(x)+upper+.078
          }
          if(below(left)&&below(right)&&below((left+right)*.5))continue
        }
        const color=basalt[k%basalt.length]
        const face=[high(l,depth,bed(l,lower)),high(r,depth,bed(r,lower)+.011*Math.sin(k)),
          high(right,depth,bed(right,upper)),high(left,depth,bed(left,upper)-.018*Math.sin(k+2))]
        if(d<0)face.reverse()
        const s=left*.936+seed*.365,v=t*.917+seed*.278
        b.face('basaltWall',color,...face,[s,v,s+step*.931,v,
          s+step*.931,v+.301,s,v+.301],
          d<0?[.973,.979,.709,.746]:[.746,.709,.973,.979])
      }
    }
  }
  stoneFace(-.033,len+.033,r)
  stoneFace(-.033,len+.033,-r)
  for(const i of [0,len]){
    const end=[a(i,-r,low),a(i,r,low),high(i,r),high(i,-r)]
    if(i===len)end.reverse()
    b.face('basaltWall',stone,...end)
  }
  const n=b.level>1?1:Math.max(1,Math.round(len/.464))
  for(let i=0;i<n;i++){
    const l=i*len/n-.014,u=(i+1)*len/n+.011
    const d=r+.03+.026*Math.sin(i*44+seed)
    const k=.038+.042*Math.cos(i*41+seed*39)
    const tone=basalt[(i+seed)%basalt.length]
    b.face('basaltWall',tone,high(l,-d,k),high(l,d,k+.022),high(u,d,k-.017),high(u,-d,k+.012))
    b.face('basaltWall',tone,high(l,-d,-.139),high(l,d,-.139),high(l,d,k+.022),high(l,-d,k))
    b.face('basaltWall',tone,high(u,d,-.143),high(u,-d,-.143),high(u,-d,k+.012),high(u,d,k-.017))
    for(const sign of [-1,1]){
      const v=d*sign
      const edge=[high(l,v,-.139),high(u,v,-.143),high(u,v,k+(sign<0?.012:-.017)),high(l,v,k+(sign<0?0:.022))]
      if(sign<0)edge.reverse()
      b.face('basaltWall',tone,...edge)
    }
  }
}

function enclosure(b){
  const [l,n,r,f]=grave
  const cx=(l+r)/2,cz=(n+f)/2,w=r-l,d=f-n
  const iron=0x292b2b
  const edge=0x343636
  b.box(cx,top+.026,cz,w,.056,d,0x896759,'aggregate')
  b.box(cx,top+.053,cz,w-.344,.037,d-.337,0xb59480,'aggregate')
  for(let i=0;i<4;i++){
    const len=i%2?d:w,half=(i%2?w:d)*.5
    b.at(cx,top,cz,i*Math.PI*.5,()=>{
      b.box(0,.47,half,len,.029,.033,edge,'metal')
      b.box(0,.291,half,len,.018,.024,iron,'metal')
      b.box(0,.063,half,len,.022,.021,iron,'metal')
      b.box(-len/2,.252,half,.043,.491,.043,iron,'metal')
      if(b.level>1)return
      // Flat wrought bands form open circles between the two upper
      // rails. Double-sided strips keep the wrought iron thin on edge.
      const num=Math.round(len/.172),width=len/num
      const pieces=b.level===0?12:8
      const ro=width*.506,ri=ro-.013
      const arc=(u,q,r)=>{
        const a=q*2*Math.PI/pieces
        return [u+r*Math.cos(a),.38+r*Math.sin(a),half]
      }
      for(let m=0;m<num;m++){
        const u=-len*.5+width*(m+.5)
        const x=u-width*.5
        if(m%6===0&&m)b.box(x,.252,half,.026,.456,.028,iron,'metal')
        b.face('lookoutRail',iron,[u-.008,.06,half],[u+.008,.06,half],[u+.008,.295,half],[u-.008,.295,half])
        for(let j=0;j<pieces;j++)
          b.face('lookoutRail',j%3?iron:edge,arc(u,j,ri),arc(u,j,ro),arc(u,j+1,ro),arc(u,j+1,ri))
      }
    })
  }
  b.box(cx,top+.086,cz,2.604,.079,1.329,0x82837b,'aggregate')
  b.box(cx,top+.145,cz,2.429,.112,1.168,0x9b9a8c,'aggregate')
  b.box(cx,top+.209,cz,2.162,.042,.942,0x68766d,'metal')
  if(b.level===0){
    b.box(cx,top+.231,cz,2.079,.013,.872,0x727969,'patina')
    b.at(cx,top+.24,cz,Math.PI,()=>{
      for(const [t,v,w,h] of [['SIR JOHN LOGAN CAMPBELL Kt.',-.25,1.884,.129],
        ['BORN   3rd   NOVEMBER   1817',-.064,1.27,.093],['DIED   22nd   JUNE   1912',.083,1.184,.093]])
        b.label(t,0,0,v,w,h,0x363932,0xa7aa97,'slab')
    })
    for(const side of [-1,1])for(const end of [-1,1])
      b.box(cx+.969*side,top+.241,cz+.38*end,.037,.016,.037,0x8e9882,'metal')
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
