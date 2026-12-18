// The Library forecourt and the northeast door of 119. Site-specific
// layout from BA32_1000_3604 and LINZ 2024-25 imagery, including the
// clipped bed, five young trees, and the curved edges of the new apron.
// Hardware is reconstructed from public entrance photographs.
import {groundAt} from './streetscape-height.js'
import {library,eastWing} from './streetscape-campus-paving.js'
import {seat,relativeGround} from './streetscape-seat.js'

const limestone=0xc6c3b4,zinc=0x919697,bronze=0x393f43,steel=0x535759
const dark=0x1c3b34,brass=0xc4aa68,soil=0x5d412f

export function campusLayout(b,[x,z,a]){
  const c=Math.cos(a),s=Math.sin(a)
  const point=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
  const floor=(u,v)=>groundAt(b,...point(u,v))+.132
  const place=(u,v,t,fn)=>{
    const [px,pz]=point(u,v)
    if(b.covers(px,pz))b.at(px,floor(u,v),pz,-a-t,fn)
  }
  return {point,floor,place}
}

function bollard(b){
  const n=b.level?6:12
  const post=(y,h,d,r,col)=>b.pipe([0,y,0],[0,y+h,0],d,col,'metal',r,n)
  post(-.08,.109,.097,.09,steel)
  post(.026,.904,.061,.057,dark)
  if(!b.level){
    for(const y of [.045,.713,.78])post(y,.036,.067,.066,dark)
    post(.757,.02,.059,.059,brass)
    post(.931,.032,.067,.053,dark)
    post(.963,.018,.053,.019,dark)
    for(const d of [-1,1])for(const s of [-1,1])
      b.pipe([d*.049,.029,s*.05],[d*.049,.042,s*.05],.009,zinc,'metal',.009,6)
  }
  b.hit(0,0,.134,.134)
}

// Paired metal bins have an open black corbel under the tilted hood,
// a fitted dark liner, and a rolled lip on the perforated steel skin.
export function campusLitter(b,blue=false){
  const rim=blue?0x215c84:0x26302f
  const n=b.level?8:18
  const shell=(lo,hi,r,d,col)=>b.pipe([0,lo,0],[0,hi,0],r,col,'metal',d,n)
  shell(-.104,.189,.169,.164,rim)
  shell(.15,.814,.246,.271,0xa0a2a0)
  shell(.797,.862,.283,.283,rim)
  shell(.857,.872,.251,.242,0x1b2121)
  shell(1.016,1.062,.301,.301,rim)
  shell(1.062,1.107,.301,.19,rim)
  b.box(0,.918,-.244,.118,.273,.049,steel,'metal')
  if(!b.level){
    shell(.113,.176,.249,.251,steel)
    shell(.666,.696,.269,.272,rim)
    shell(.72,.753,.274,.273,rim)
    shell(1.033,1.049,.304,.304,zinc)
    for(let j=0;j<24;j++)b.at(0,0,0,j*Math.PI/12,()=>{
      for(const y of [.212,.259,.58,.627])
        b.box(0,y,.24+.038*y,.021,.019,.006,0x363a37)
    })
    for(const a of [0,Math.PI])b.at(0,0,0,a,()=>{
      b.box(0,.424,.26,.19,.098,.015,rim)
      b.label(blue?'Recycling':'Landfill',0,.426,.271,.176,.045,0xfcfcf1,rim,'shop')
    })
  }
  b.hit(0,0,.555,.555)
}

function treeWell(b,grill=false,w=1.77){
  const r=w*.5,p=r-.097
  const grade=(x,z)=>relativeGround(b,x,z)
  const surface=(x,z)=>[x,grade(x,z)+.09,z]
  const A=surface(-r,r),B=surface(r,r),C=surface(r,-r),D=surface(-r,-r)
  b.face('aggregate',grill?0x292924:soil,A,B,C,D)
  for(const [a,c] of [[A,B],[B,C],[C,D],[D,A]]){
    b.line(a[0],a[1]-.074,a[2],c[0],c[1]-.074,c[2],.218,.109,limestone,'kerb')
    if(!b.level)b.line(a[0],a[1]+.031,a[2],c[0],c[1]+.031,c[2],.014,.119,0xd4d0c2,'aggregate')
  }
  if(!grill||b.level)return
  for(const side of [-1,1])for(const t of [0,Math.PI*.5]){
    b.at(0,0,0,t,()=>{
      const bar=(u,v,x,z,d=.021)=>b.line(u,grade(u,v)+.113,v,x,grade(x,z)+.113,z,.028,d,steel,'metal')
      bar(-p,side*p,p,side*p,.036)
      bar(-.268,.262*side,.268,.262*side,.036)
      bar(side*.264,side*.262,side*p,side*p,.039)
      const m=Math.ceil(p/.056)
      for(let j=1-m;j<m;j++){
        const x=j*p/m
        bar(x,Math.max(.261,Math.abs(x))*side,x,p*side)
      }
    })
  }
}

// The upper pair of wells share a continuous narrow planted bed.
// Cast the masonry edges on the same grade as the five tree bases.
function centralBed(b){
  const u=72.77,v=-18.35,du=2.48,dv=8.6
  const L=Math.hypot(du,dv),a=Math.atan2(dv,du)
  const f=campusLayout(b,library),c=du/L,s=dv/L
  const place=(t,h,d,draw)=>f.place(u+t*c-h*s,v+t*s+h*c,a+d,draw)
  place(0,0,0,()=>treeWell(b))
  place(L,0,0,()=>treeWell(b))
  const n=5,d=(L-1.82)/n,r=.428
  for(let i=0;i<n;i++)place(.91+d*(i+.5),0,0,()=>{
    const p=(x,z)=>[x,relativeGround(b,x,z)+.095,z]
    const h=d*.5+.012
    b.face('aggregate',soil,p(-h,r),p(h,r),p(h,-r),p(-h,-r))
    for(const side of [-1,1]){
      const z=side*r
      b.line(-d*.5,relativeGround(b,-d*.5,z)+.008,z,d*.5,
        relativeGround(b,d*.5,z)+.008,z,.218,.105,limestone,'kerb')
    }
    b.hit(0,0,d,2*r)
  })
  if(!b.level){
    for(let i=0;i<4;i++)place(1.819+i*1.786,.86,0,()=>seat(b,1.627))
    place(L+.22,1.354,.019,()=>seat(b,1.656))
  }
}

function libraryCourt(b){
  const {place}=campusLayout(b,library)
  centralBed(b)
  for(const [u,v,w] of [[78.26,-20.83,1.747],[81.69,-14.97,1.618],[71,-8.856,1.437]])
    place(u,v,1.292,()=>treeWell(b,true,w))
  if(!b.level){
    for(const [u,v,a] of [[79.92,-18.833,1.16],[80.749,-17.087,1.114],[85.143,-13.76,.984]])
      place(u,v,a,()=>seat(b,1.691))
  }
  for(const [u,v,blue] of [[71.244,-20.19],[69.38,-9.351],[86.543,-15.596,1],
    [87.217,-15.935],[61.57,-23.753],[61.463,-.857]])
    place(u,v,1.26,()=>campusLitter(b,blue))
  // Cast heritage-green bollards at even intervals along the boundary
  // of the frontage. Keep the main cross-walk and door centre clear.
  for(let j=0;j<8;j++)place(60.697+j*1.533,-2.916-j*.494,0,()=>bollard(b))
}

function locator(b){
  for(const side of [-1,1]){
    b.box(side*.359,1.174,0,.049,2.539,.067,bronze,'metal')
    if(!b.level){
      b.box(side*.359,2.449,0,.055,.037,.077,zinc,'metal')
      b.box(side*.359,.091,0,.099,.36,.115,steel,'metal')
    }
  }
  b.box(0,1.585,0,.703,1.485,.059,0x50535a,'metal')
  b.box(0,2.039,0,.669,.015,.072,zinc)
  if(!b.level)for(const a of [0,Math.PI])b.at(0,0,0,a,()=>{
    const background=0x373b42,col=0xecebe1
    b.box(0,1.598,.026,.679,1.421,.016,background)
    b.label('119',0,2.159,.038,.52,.184,col,background,'shop')
    b.label('ClockTower East',0,1.956,.038,.619,.079,col,background,'shop')
    const labels=['Old Arts','ClockTower','Alfred Nathan House','General Library']
    for(const [i,s] of labels.entries()){
      const h=1.692-i*.181
      b.box(0,h+.079,.036,.693,.009,.008,zinc,'metal')
      b.label(s,0,h,.04,.573,.062,col,background,'shop')
    }
    for(const x of [-.301,.301])for(const y of [.927,2.279])
      b.pipe([x,y,.033],[x,y,.047],.012,zinc,'metal',.011,6)
  })
  b.hit(0,0,.754,.103)
}

function towerApron(b){
  const {place}=campusLayout(b,eastWing)
  for(const [l,r,sign] of [[12.89,18.44,1],[27.35,33.09,-1]]){
    const radius=.551
    const width=r-l,mid=(r+l)*.5
    place(mid,-3.075,0,()=>{
      const point=(x,z)=>{
        const t=sign*(x-width*.5)
        return [t,relativeGround(b,t,z),z]
      }
      const rim=(p,q)=>b.line(p[0],p[1]-.002,p[2],q[0],q[1]-.002,q[2],.204,.132,limestone,'kerb')
      const n=Math.ceil(width),length=width-radius
      const fill=(a,c,d,e)=>{
        if(sign>0)b.face('aggregate',soil,a,c,d,e)
        else if(e)b.face('aggregate',soil,c,a,e,d)
        else b.face('aggregate',soil,c,a,d)
      }
      const top=p=>[p[0],p[1]+.082,p[2]]
      for(let i=0;i<n;i++){
        const x=length*i/n,y=length*(i+1)/n
        const A=point(x,radius),B=point(y,radius),C=point(y,-radius),D=point(x,-radius)
        fill(top(A),top(B),top(C),top(D))
        rim(A,B)
        rim(C,D)
        if(!i)rim(A,D)
      }
      const count=b.level?5:11
      const joint=i=>point(length+Math.sin(Math.PI*i/count)*radius,Math.cos(Math.PI*i/count)*radius)
      for(let i=0;i<count;i++){
        const p=joint(i),q=joint(i+1)
        rim(p,q)
        fill(top(p),top(q),top(point(length,0)))
      }
    })
  }
  place(29.754,-3.238,Math.PI,()=>locator(b))
}

export function campusStreet(b){
  const r=b.size*.5
  if(b.cx<1665-r||b.cx>1870+r||b.cz< -713-r||b.cz> -453+r||b.level>1)return
  libraryCourt(b)
  towerApron(b)
}
