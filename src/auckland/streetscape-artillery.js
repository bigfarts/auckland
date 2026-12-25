// Albert Park, beside the Princes Street walk. Use the same surveyed
// stone, ironwork and mast sections at the skyline and walking scales.
// The memorial figure is a simplified anonymous uniformed silhouette.
// See scripts/auckland/monuments.md for attribution and survey limits.
import {V} from '../mesh.js'
import {monumentPoint} from './monument-sites.js'

const white=0xd2d1c8,marble=0xc7c9c6,grey=0xadafab,iron=0x2d2c2d,steel=0x919e9c
const dark=0x566360,edge=0xaab4b1,paving=0x94948d,stone='ashlar',metal='metal'

function frame(b,m){
  const point=p=>monumentPoint(m,...p)
  const normal=(x,y,z)=>V(m.c*x+m.s*z,y,m.c*z-m.s*x).normalize()
  function face(mat,col,a,c,d,f,normals,shade,uv){
    b.face(mat,col,point(a),point(c),point(d),f&&point(f),uv,shade,normals)
  }
  function bar(a,c,w,d,col){
    b.line(...point(a),...point(c),w,d,col,metal)
  }
  // The first and last rings may be closed with a flat lid. The
  // intermediate steps include tapered stone and offset cloth sections.
  function loft(mat,col,n,rings,caps=false,shape){
    // Packed heights snap to a 31 mm grid. Merge the narrow folds
    // that would collapse to a single row of vertices at distance.
    if(b.level===3&&mat===stone&&n>4&&rings.length>3){
      const keep=[rings[0]]
      for(const row of rings.slice(1,-1))
        if(row[1]-keep.at(-1)[1]>.062&&rings.at(-1)[1]-row[1]>.044)keep.push(row)
      rings=[...keep,rings.at(-1)]
      shape=null
    }
    let prev,last
    const square=n===4,smooth=!square&&b.level<3
    for(let k=0;k<rings.length;k++){
      const [x,y,z,w,d=w,c=col]=rings[k],p=[]
      for(let i=0;i<n;i++){
        const a=(2*i-(shape?0:1))*Math.PI/n,q=square?Math.SQRT2:1
        const v=[x+q*w*Math.sin(a),y,z+q*d*Math.cos(a)]
        if(shape)shape(v,k,a)
        p.push(v)
      }
      // Use the derivative along the profile as well as around the
      // circumference. Retain hard edges at square masonry corners.
      const normals=[]
      if(smooth){
        const [a,e,f,r,t=r]=rings[Math.max(0,k-1)]
        const [g,h,l,u,v=u]=rings[Math.min(rings.length-1,k+1)]
        for(let i=0;i<n;i++){
          const angle=(2*i-(shape?0:1))*Math.PI/n,s=Math.sin(angle),q=Math.cos(angle)
          const dx=g-a+(u-r)*s,dz=l-f+(v-t)*q
          normals.push(normal(d*s*(h-e),-d*s*dx-w*q*dz,w*q*(h-e)))
        }
      }
      for(let i=0;i<n;i++){
        const j=(i+1)%n
        if(prev)face(mat,c,prev[i],prev[j],p[j],p[i],
          smooth?[last[i],last[j],normals[j],normals[i]]:null)
        if(!caps||square)continue
        if(!k)face(mat,c,[x,y,z],p[j],p[i])
        if(k===rings.length-1)face(mat,c,[x,y,z],p[i],p[j])
      }
      if(caps&&square){
        if(!k)face(mat,c,...p.slice().reverse())
        if(k===rings.length-1)face(mat,c,...p)
      }
      prev=p
      last=normals
    }
  }
  function box(x,y,z,w,h,d,col,mat=metal){
    loft(mat,col,4,[[x,y-h/2,z,w/2,d/2],[x,y+h/2,z,w/2,d/2]],true)
  }
  return {point,face,loft,bar,box,normal}
}

function flagstaff(b,m){
  const {loft,bar}=frame(b,m)
  const far=b.level===3
  loft(stone,grey,4,[[0,-.33,0,m.foot],[0,.134,0,m.foot],[0,.171,0,.189]],true)
  loft(metal,white,far?6:10,[[0,.143,0,.187],[0,10.261,-.192,.144],
    [0,13.243,-.274,.119],[0,19.429,-.361,.097],[0,m.top,-.452,.069]],true)
  for(const [h,u,v,w] of [[10.239,6.87,-.437,.212],[13.246,1.82,-.141,.152]]){
    bar([-u,h,v],[u,h,v],w,w,white)
    if(far)continue
    for(const s of [-1,1]){
      bar([s*u,h,v],[0,h+(u>3?6.73:3.09),v],.013,.013,dark)
      bar([s*u,h,v],[0,h-(u>3?5.41:2.72),v],.012,.012,dark)
      bar([s*u*.989,h,v],[s*u*.978,h,v],w+.027,w+.027,steel)
    }
  }
  if(far)return
  for(const h of [1.89,5.261,10.239,13.246,19.443,25.456]){
    const v=-.018*h,r=.203-h*.0044
    loft(metal,steel,6,[[0,h-.04,v,r],[0,h+.04,v,r]])
  }
  if(!b.level)for(const s of [-1,1]){
    bar([.17*s,1.33,.072],[.627*s,10.24,-.458],.01,.01,dark)
    bar([.18*s,1.33,.076],[.084*s,m.top-.2,-.45],.012,.012,dark)
  }
}

function carriage(b,m){
  const {loft,face,bar,box,normal}=frame(b,m)
  const far=b.level===3
  // Sloping ground disappears into the haunch of the concrete base.
  // The four iron rollers rest on short tracks at the same height.
  const t=m.slab,rail=far?t:t+.037,axle=rail+.246
  loft('aggregate',paving,4,[[0,-.443,0,m.w,m.d],[0,t-.023,0,m.w,m.d],
    [0,t,0,m.w-.023,m.d-.023]],true)
  const n=[12,10,8,6][b.level]
  const angle=i=>2*i*Math.PI/n
  const wheel=i=>normal(0,-Math.cos(angle(i)),Math.sin(angle(i)))
  const finish=b.level<2?'patina':metal
  for(const s of [-1,1]){
    const x=.482*s
    bar([x,.832,-2.021],[x,.832,2.017],.263,.178,steel)
    if(!far){
      for(const y of [.706,.958])bar([x,y,-2.045],[x,y,2.039],.039,.237,edge)
      if(s>0)for(const v of [-.986,1.491])bar([-x,.824,v],[x,.824,v],.131,.121,dark)
    }
    for(const t of [-1,1]){
      const v=1.717*t
      if(!far)bar([x,m.slab+.0185,v-.426],[x,m.slab+.0185,v+.426],.037,.245,dark)
      const p=(j,i)=>[x+.107*j,axle-.246*Math.cos(angle(i)),v+.246*Math.sin(angle(i))]
      for(let i=0;i<n;i++){
        const j=i+1
        face(finish,dark,p(-1,i),p(1,i),p(1,j),p(-1,j),[wheel(i),wheel(i),wheel(j),wheel(j)])
        for(const a of [-1,1]){
          const k=a<0?i:j
          face(finish,steel,[x+.107*a,axle,v],p(a,k),p(a,k-a),null,null,[.52,.918,.918],
            [.25,.25,.25-.246*Math.cos(angle(k)),.25+.246*Math.sin(angle(k)),
              .25-.246*Math.cos(angle(k-a)),.25+.246*Math.sin(angle(k-a))])
        }
      }
      if(!far){
        box(x,.688+axle*.164,v,.336,.108,.401,steel)
        bar([x-.177,axle,v],[x+.177,axle,v],.099,.099,dark)
        bar([x+s*.128,axle,v],[x+s*.128,.757,v],.149,.067,edge)
        if(!b.level)bar([x+s*.159,axle,v],[x+s*.186,axle,v],.055,.055,steel)
      }
    }
    const u=s*.342
    // Tapered side plates of the static display stand.
    const profile=[[.951,.781],[1.965,.544],[2.111,.291],[2.026,-.053],[1.168,-1.154],[.951,-1.213]]
    const p=(j,i)=>[u+j*.064,...profile[i]]
    for(let i=0;i<profile.length;i++){
      const j=(i+1)%profile.length
      face(metal,steel,p(-1,i),p(1,i),p(1,j),p(-1,j))
      for(const a of [-1,1]){
        const t=a<0?i:j
        const next=(t+profile.length-a)%profile.length
        const uv=k=>profile[k]
        face(finish,edge,[u+a*.064,1.367,.061],p(a,t),p(a,next),null,null,[.883,.719,.771],
          [1.367,.061,...uv(t),...uv(next)])
      }
    }
    if(!b.level){
      bar([u,.992,-1.227],[u,.992,.827],.084,.226,edge)
      bar([u,1.188,-1.162],[u,1.024,-1.273],.092,.164,steel)
      for(let i=0;i<9;i++){
        const y=1.059+i*.096
        const p=(h,v)=>[u+s*.067,y+h,.408+s*v]
        face(metal,dark,p(-.015,0),p(0,-.015),p(.015,0),p(0,.015))
      }
    }
  }
  // Turned silhouette. The end of the museum piece is sealed.
  const tube=(v,r,i)=>[r*Math.sin(i*2*Math.PI/n),1.967+.078*v+r*Math.cos(i*2*Math.PI/n),v]
  const bands=[[-1.104,.158],[-.975,.285],[.257,.315],[.412,.302],[.494,.223],[1.015,.219],[1.092,.164],[2.046,.15]]
  for(let k=1;k<bands.length;k++){
    const [a,c]=bands[k-1],[d,e]=bands[k]
    for(let i=0;i<n;i++){
      const j=i+1
      const radial=t=>normal(Math.sin(angle(t)),Math.cos(angle(t)),(c-e)/(d-a)-.078*Math.cos(angle(t)))
      face(finish,k%2?steel:edge,tube(a,c,j),tube(a,c,i),tube(d,e,i),tube(d,e,j),
        [radial(j),radial(i),radial(i),radial(j)],[.878,.866,.947,.954],
        [angle(j)*c,a,angle(i)*c,a,angle(i)*e,d,angle(j)*e,d])
      if(k===1)face(metal,steel,tube(a,0,0),tube(a,c,i),tube(a,c,j))
      if(k===bands.length-1)face(metal,dark,tube(d,0,0),tube(d,e,j),tube(d,e,i))
    }
  }
  if(!far)b.at(m.x,m.y,m.z,m.yaw,()=>{
    b.pipe([-.471,1.993,.232],[.471,1.993,.232],.121,edge,metal,.121,8)
    for(const s of [-1,1])b.pipe([s*.455,1.993,.232],[s*.487,1.993,.232],.089,steel,metal,.089,8)
  })
}

function rail(b,m,{loft,bar,face}){
  const w=m.w-.04,d=m.d-.04
  for(const s of [-1,1])for(const t of [-1,1]){
    const x=w*s,z=d*t
    bar([x,.084,z],[x,1.139,z],.056,.056,iron)

  }
  for(const s of [-1,1])for(const side of [false,true]){
    const p=(x,h)=>side?[s*w,h,x]:[x,h,s*d],l=side?d:w
    for(const y of [.181,.957])bar(p(-l,y),p(l,y),b.level===3?.064:.032,b.level===3?.057:.021,iron)
    if(b.level===3)continue
    const n=[17,14,8][b.level]
    for(let i=1;i<n;i++){
      const a=(2*i/n-1)*l
      const [x,,z]=p(a,.121)
      loft(metal,iron,3,[[x,.157,z,.014],[x,1.071,z,.014]])
      if(b.level)continue
      // Tapered spearheads at the top of the iron palings.
      const low=p(a,1.017),high=p(a,1.137),left=p(a-.032,1.067),right=p(a+.032,1.067)
      for(const q of [-1,1]){
        const mid=side?[x+.017*q,1.067,z]:[x,1.067,z+.017*q]
        const [a,c]=q*(side?-1:1)>0?[left,right]:[right,left]
        face(metal,iron,a,low,mid)
        face(metal,iron,mid,low,c)
        face(metal,iron,a,mid,high)
        face(metal,iron,mid,c,high)
      }
    }
  }
}

function trooper(b,m,{loft,bar,box,face}){
  const n=[10,8,6,5][b.level],far=b.level===3
  const dress=(...rings)=>loft(stone,marble,n,rings)
  // The support sits behind the straight leg. The other boot rests
  // on the broken barrel above the base of the figure.
  loft(stone,grey,4,[[.082,1.724,-.091,.109],[.082,2.407,-.091,.083],[.082,2.479,-.091,.109]],true)
  if(far)bar([-.115,1.812,-.171],[-.115,1.812,.307],.138,.136,marble)
  else b.at(m.x,m.y,m.z,m.yaw,()=>{
    b.pipe([-.115,1.819,-.195],[-.115,1.819,.309],.077,grey,stone,.064,n)
    b.pipe([-.115,1.819,.307],[-.115,1.819,.314],.044,0x686b69,stone,.044,n)
  })
  dress([.115,1.744,.118,.065,.123],[.113,1.78,.127,.064,.121],[.119,1.806,.082,.061,.085],
    [.116,1.957,.046,.049,.056],[.13,2.126,.051,.076,.09],
    [.118,2.226,.054,.076,.077],[.094,2.55,.022,.117,.124],
    [.079,2.68,.018,.116,.133])
  dress([-.121,1.878,.176,.062,.141],[-.122,1.902,.183,.068,.135],[-.13,1.929,.134,.061,.081],
    [-.15,2.037,.132,.047,.052],[-.18,2.188,.193,.068,.075],
    [-.202,2.292,.247,.077,.089],[-.181,2.371,.197,.093,.137],
    [-.106,2.603,.009,.126,.134],[-.085,2.698,.012,.112,.139])
  // Belt, coat, collar and slouched hat. The head is a generic study.
  loft(stone,marble,n,[[0,2.548,.027,.211,.161],[0,2.631,.031,.182,.146],
    [0,2.721,.021,.169,.141],[0,2.788,.018,.16,.127],[0,2.83,.02,.175,.131],
    [0,2.996,.022,.211,.143],[0,3.127,.018,.19,.128],[0,3.19,.023,.084,.081]],false,(p,k,a)=>{
    p[2]+=.008*Math.cos(5*a+.32*k)
    if(!k)p[1]+=.016*Math.sin(4*a+.5)
  })
  for(const s of [-1,1]){
    const bent=s>0
    const x=bent?.213:-.223,y=bent?2.755:2.557,z=bent?.187:.147
    dress([x,y-.071,z,far?.046:.024,far?.046:.029],[x,y-.036,z+.012,.049,.047],[x,y+.022,z,.045,.044],
      [s*.241,y+.052,z-.025,.062,.061],[s*.252,bent?2.898:2.816,bent?.008:.057,.064,.076],
      [s*.184,3.12,.023,.073,.088],[s*.169,3.164,.016,.054,.051])
  }
  loft(stone,marble,n,[[0,3.168,.03,.074,.066],[0,3.239,.043,.071,.083],
    [-.013,3.262,.073,.073,.089],[-.013,3.292,.066,.084,.095],
    [-.014,3.319,.061,.089,.098],[-.019,3.344,.046,.092,.105],
    [-.017,3.37,.047,.098,.113],[-.014,3.422,.039,.099,.108]],false,(p,k,a)=>{
    if(!a&&k>1)p[2]+=[0,0,.007,.008,.034,.011,.016,0][k]
    p[2]+=.18*p[0]
  })
  loft(stone,white,n,[[-.003,3.375,.059,.167,.179],[-.007,3.397,.051,.17,.184],
    [0,3.407,.038,.113,.112],[0,3.456,.036,.115,.12],[0,3.526,.036,.097,.102],
    [0,m.top,.032,.068,.077]],true,(p,k,a)=>{
    if(k<2)p[1]+=.08*Math.max(0,Math.sin(a))**2-.021*Math.cos(a)
  })
  if(b.level>=2)return
  loft(stone,grey,n,[[0,2.752,.018,.178,.134],[0,2.802,.016,.171,.138]])
  loft(stone,white,n,[[0,3.15,.021,.104,.09],[0,3.218,.033,.083,.079]])
  for(const side of [-1,1]){
    const x=side*.126
    loft(stone,grey,6,[[x,2.717,.132,.031,.02],[x,2.755,.138,.063,.034],
      [x,2.817,.141,.058,.028]],true)
    box(x,3.139,.021,.126,.031,.167,white,stone)
  }
  if(!b.level){
    box(.018,2.774,.159,.046,.051,.031,white,stone)
    // A folded front seam, scalloped shoulder strap, tunic buttons
    // and the guard below the hand on the right of the photograph.
    for(const [x,y,z,a,h,v] of [[0,2.583,.195,0,2.755,.164],[0,2.802,.156,0,2.99,.167],
      [0,2.99,.167,0,3.145,.138],[-.147,3.133,.113,-.089,3.016,.151],
      [-.089,3.016,.151,.013,2.952,.171],[.013,2.952,.171,.116,3.087,.131],
      [.2,2.711,.185,.201,2.595,.209],[.201,2.595,.209,.192,2.555,.183]]){
      bar([x,y,z],[a,h,v],.013,.016,grey)
    }
    for(let i=0;i<4;i++){
      const y=2.865+i*.071,z=[.166,.172,.172,.161][i]
      const ring=[[0,y+.011,z],[-.012,y,z],[0,y-.011,z],[.012,y,z]]
      for(let j=0;j<4;j++)face(stone,white,ring[j],ring[(j+1)%4],[0,y,z+.012])
    }
  }
}

// The fountain has a foliate grotesque above its bowl. Give the
// high spots and deep sockets their own continuous normals. The
// carving fades directly into the inclined front of the pedestal.
function spout(b,{normal,face}){
  const n=b.level===2?8:16
  const points=[]
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const u=2*i/n-1,v=2*j/n-1,x=Math.abs(u),r=Math.hypot(x,v)
    const hill=(a,c,s,t)=>Math.exp(-(((x-a)/s)**2+((v-c)/t)**2))
    const furrow=hill(.27,.161,.153,.092)
    const brow=hill(.31,.32+.256*(x-.24),.253,.112)
    const spout=hill(0,-.436,.134,.159)
    const side=Math.cos(12*Math.atan2(v,x)+5*r)
    const fringe=Math.exp(-(((r-.704)/(.153+.066*side))**2))
    const d=.078*Math.exp(-((r/.651)**4))+.039*brow-.026*furrow
      +.052*hill(0,-.061,.147,.223)+.033*hill(.269,-.161,.171,.228)
      +.034*hill(.177,-.291,.129,.113)-.047*spout+.039*hill(0,-.653,.211,.141)
      +(.037+.013*side)*fringe-.006
    const y=1.196+v*.195
    points.push({p:[u*.18,y,.337-(y-.848)*.044/.699+d],ao:.932-.681*furrow-.698*spout-.082*fringe*(1-side)})
  }
  for(const [i,p] of points.entries()){
    const x=i%(n+1),k=points.length-n-1
    const depth=j=>points[j].p[2]
    const du=depth(x===n?i:i+1)-depth(!x?i:i-1)
    const dv=depth(i>=k?i:i+n+1)-depth(i<=n?i:i-n-1)
    p.normal=normal(-du*n/.72,-dv*n/.78,1)
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=j*(n+1)+i,q=[points[k],points[k+1],points[k+n+2],points[k+n+1]]
    face(stone,marble,...q.map(t=>t.p),q.map(t=>t.normal),q.map(t=>t.ao),q.flatMap(t=>t.p.slice(0,2)))
  }
}

function fountain(b,m){
  const q=frame(b,m),{loft}=q
  loft('aggregate',paving,4,[[0,-.334,0,m.w,m.d],[0,m.slab,0,m.w,m.d]],true)
  loft(stone,marble,4,[[0,m.slab-.003,0,.486],[0,.397,0,.486,.486,0x474443],
    [0,.397,0,.421,.421,dark],[0,.786,0,.421],[0,.848,0,.337,.337,white],
    [0,1.547,0,.293],[0,1.634,0,.246,.246,white],[0,1.747,0,.246]],true)
  rail(b,m,q)
  if(b.level<3){
    const n=[12,8,6][b.level]
    loft(stone,marble,n,[[0,.432,.433,.09],[0,.539,.433,.172],
      [0,.666,.433,.196],[0,.688,.433,.178,.178,white],[0,.641,.433,.145,.145,grey]])
    loft(stone,dark,n,[[0,.632,.433,.15],[0,.641,.433,.15]],true)
    spout(b,q)
    b.at(m.x,m.y,m.z,m.yaw,()=>{
      b.pipe([0,1.114,.335],[0,1.105,.398],.029,grey,stone,.019,8,false)
      b.pipe([0,1.108,.389],[0,1.104,.401],.021,iron,stone,.016,8)
      if(b.level===2)return
      b.label('ERECTED BY THE MEMBERS OF THE N.Z. BATTERY R.A.',0,1.454,.313,.574,.152,iron,marble,'arched')
      b.label('IN MEMORY OF THEIR COMRADES',0,1.431,.317,.371,.119,iron,marble,'arched')
      b.label('1900–1',0,.891,.343,.103,.032,iron,marble,'incised')
    })
  }
  trooper(b,m,q)
}

export function albertPark(b,m){
  flagstaff(b,m)
  for(const site of m.carriages)carriage(b,site)
  fountain(b,m.fountain)
}
