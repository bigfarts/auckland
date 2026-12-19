import * as T from '../../vendor/three/three.module.js'

// A visitor is drawn by the same smooth, vertex-coloured surface as street
// details. Trousers, sleeves and the neck share a single dynamic mesh.
const tau=Math.PI*2, {sin,cos,sqrt,abs,max,min}=Math
const clamp=(x,a,b)=>max(a,min(b,x))
const lerp=(a,b,t)=>a+(b-a)*t
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const round=(x,p)=>Math.sign(x)*Math.pow(abs(x),p)
const v3=(...p)=>new T.Vector3(...p)
const white=0xe8e3d8, rubber=0x202327, zipper=0x454849

// The first profile sample lies at the front (-Z). A rising stack of rings
// has outward winding. Patches use the same order, without the closing seam.
class Shape {
  constructor(){
    this.p=[];this.c=[];this.index=[]
    this.colours=new Map()
  }
  vertex(x,y,z,dye,light=1){
    let c=this.colours.get(dye)
    if(!c)this.colours.set(dye,c=new T.Color(dye))
    this.c.push(c.r*light,c.g*light,c.b*light)
    this.p.push(x,y,z)
  }
  grid(n,m,sample,loop=true,caps=loop){
    const start=this.p.length/3, stride=loop?n:n+1
    for(let j=0;j<=m;j++){
      for(let i=0;i<stride;i++){
        this.vertex(...sample(i/n,j/m,i,j))
        if(j&&i<n){
          const a=start+(j-1)*stride+i,b=a+stride,d=i===stride-1?1-stride:1
          this.index.push(a,b,b+d,a,b+d,a+d)
        }
      }
    }
    if(caps){
      const top=start+m*stride
      for(let i=1;i<n-1;i++)this.index.push(start,start+i,start+i+1,top,top+i+1,top+i)
    }
  }
  // [height, half width, depth, fore/aft offset, ambient shadow, lateral offset]
  loft(n,dye,rows,exponent=1){
    this.grid(n,rows.length-1,(u,v,i,j)=>{
      const [y,w,d,z=0,k=1,x=0]=rows[j],a=tau*u
      return [x+w*round(sin(a),exponent),y,z-d*round(cos(a),exponent),dye,k]
    })
  }
  ball(x,y,z,w,h,d,dye,n=10,m=6){
    this.grid(n,m,(u,v)=>{
      const a=u*tau,b=(v-.5)*2.83
      return [x+w*cos(b)*sin(a),y+h*sin(b),z-d*cos(b)*cos(a),dye,.78+.22*v]
    })
  }
  // Sweep narrow hems, straps, locks and digits using a transported frame.
  tube(dye,path,n=5){
    const p=path.map(q=>v3(q[0],q[1],q[2]))
    const right=v3(1,0,0),up=v3()
    this.grid(n,p.length-1,(u,v,i,j)=>{
      if(!i){
        const t=v3().subVectors(p[min(p.length-1,j+1)],p[max(0,j-1)]).normalize()
        right.addScaledVector(t,-right.dot(t))
        if(right.lengthSq()<.0001)right.crossVectors(t,v3(0,1,0))
        right.normalize()
        up.crossVectors(right,t)
      }
      const [x,y,z,r,k=1]=path[j],a=r*cos(tau*u),b=r*sin(tau*u)
      return [x+a*right.x+b*up.x,y+a*right.y+b*up.y,z+a*right.z+b*up.z,dye,k]
    })
  }
  finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    g.setIndex(this.index)
    g.computeVertexNormals()
    return g
  }
}

function wardrobe(index,coat){
  // Independent combinations. Remote clients need only the style and coat.
  let s=Math.imul(index>>>0,0x9e3779b1)^0x6a09e667
  const pick=items=>{
    s=Math.imul(s,1664525)+1013904223>>>0
    return items[Math.floor(s/4294967296*items.length)]
  }
  const skin=pick([0xbe8160,0xe1ab85,0xad7053,0x85533e,0xd89977,0xc68d6c,0x734637,0xe9b795])
  const hair=pick([0x312421,0x231d1c,0x625047,0x392b21,0x302b28,0x826044,0x524333])
  return {coat,skin,hair,beard:pick([false,false,true])&&index%2===0,cut:index%4,
    pack:pick([false,true]),specs:pick([false,false,false,true]),
    trim:pick([0x2b3137,0x414345,0x303840,0x3e3532]),shoe:pick([0x453d38,0x293442,0x383838,0x777772]),
    denim:pick([0x344358,0x2e3338,0x475261,0x675f50,0x324055]),
    build:pick([.956,1.04,1.01,.98,1.06]),phase:pick([.06,.72,.37,.54,.92])}
}
// Millimetres relative to the eyes. The nose, bridge, cheeks, sockets and
// chin are relief in a continuous skin. The lids and mouth follow that skin.
function head({skin,hair,cut,trim,specs,build,beard},eyes){
  const g=new Shape()
  const profile=[
    [-113,16,64,17],[-109,32,76,35],[-101,43,81,50],[-91,51,82,61],
    [-81,57,79,70],[-72,61,80,78],[-64,63,82,85],[-57,65,81,89],
    [-47,68,79,94],[-42,70,78,97],[-38,71,78,99],[-33,72,78,101],
    [-27,73,78,103],[-19,74,79,105],[-13,74,79,107],[-6,74,78,108],
    [1,74,77,109],[8,74,79,110],[15,74,82,110],[23,75,81,109],
    [36,76,81,108],[51,75,78,103],[65,72,72,96],[78,63,63,86],
    [89,52,50,76],[97,39,36,60],[103,23,18,40],[105,11,4,25]
  ]
  const width=.97+.4*(build-.94)-(cut===1?.035:0)
  for(const row of profile)row[1]*=width
  const bump=(x,y)=>Math.exp(-x*x-y*y)
  function relief(x,y){
    const a=abs(x)
    return 19*bump(x/10.4,(y+32)/12)+10*bump(x/8,(y+15)/23)
      +9*bump((a-11)/6.6,(y+38)/6.8)+4*bump((a-44)/18,(y+21)/15)
      -4*bump((a-32)/15,y/10)+3*bump((a-31)/21,(y-15)/7)
      +3*bump(x/20,(y+64)/10)
  }
  function section(y){
    let i=1
    while(i<profile.length-1&&profile[i][0]<y)i++
    const a=profile[i-1],b=profile[i],t=(y-a[0])/(b[0]-a[0])
    return [lerp(a[1],b[1],t),lerp(a[2],b[2],t),lerp(a[3],b[3],t)]
  }
  function surface(x,y){
    const [w,d]=section(y)
    return -(d*Math.pow(max(0,1-(x/w)**2),.38)+relief(x,y))
  }
  const shadow=new T.Color(skin).lerp(new T.Color(hair),.67)
  g.grid(56,profile.length-1,(u,v,i,j)=>{
    const a=u*tau-.48*sin(u*tau),c=cos(a)
    const [y,w,d,b]=profile[j],x=w*sin(a)
    const z=c<0?-b*c:-(d*Math.pow(c,.76)+relief(x,y)*ease(6*c))
    const ao=c<0?.91:1-.23*bump((abs(x)-32)/19,y/11)-.21*bump(x/17,(y+44)/5)
      -.095*bump(x/21,(y+75)/5)-.18*ease((-y-88)/24)-.1*ease((y-41)/18)
    const scalp=1-.2*ease((y-34)/42)
    const jaw=beard&&c>-.2?ease((-65+34*ease((abs(x)-21)/45)-y)/20):0
    return [x*scalp/1000,y/1000,z*scalp/1000,jaw?new T.Color(skin).lerp(shadow,jaw):skin,ao]
  })
  // Wrap a narrow strip around the front, left to right in model space.
  function line(dye,a,b,n,curve,part=g){
    part.grid(n,2,(u,v)=>{
      const x=lerp(a,b,u),[y,h,d,k=1]=curve(x,v*2-1)
      const h1=y+(v*2-1)*h
      return [x/1000,h1/1000,(surface(x,h1)-d)/1000,dye,k]
    },false)
  }
  for(const side of [-1,1]){
    const x0=side*31.8
    g.ball(.073*side,-.018,.009,.012,.031,.016,skin)
    g.ball(.081*side,-.015,.008,.005,.02,.011,new T.Color(skin).multiplyScalar(.61),8,4)
    g.tube(skin,[[.08*side,-.024,.001,.004],[.083*side,-.006,-.003,.004],
      [.082*side,.006,.006,.004],[.078*side,.004,.016,.003]],6)
    const arch=x=>max(.02,1-((x-x0)/14)**2)
    const cant=x=>(x-x0)*side*.057
    line(0xd8c6ac,x0-14,x0+14,12,(x,q)=>[cant(x),4.3*arch(x),2+1.4*arch(x)*(1-q*q),.66-.17*q],eyes)
    line(0x2d201b,x0-5.3,x0+5.3,10,(x,q)=>[cant(x),3.92*sqrt(max(.025,1-((x-x0)/5.4)**2)),4.4,.89-.53*q],eyes)
    line(0x130f0e,x0-2.7,x0+2.7,6,x=>[.3,2.68*sqrt(max(.02,1-((x-x0)/2.8)**2)),4.9],eyes)
    line(white,x0-.1,x0+1.5,3,()=>[1.7,.62,5.3,.69],eyes)
    line(hair,x0-14.7,x0+14.7,12,x=>[cant(x)+4.55*arch(x),.44+.57*arch(x),3.32,.82],eyes)
    line(skin,x0-14.5,x0+14.5,10,x=>[cant(x)-5.7*arch(x),.85*arch(x),1.65,.78],eyes)
    line(hair,x0-21,x0+22,12,x=>{
      const t=(x-x0)*side/22
      return [15+3.6*sin((t+.8)*2.1)-2*t*t,.61+2.15*max(0,1-(t+.16)**2),2.24,1.3]
    })
    line(skin,side*9-4,side*9+4,6,x=>[-41+.33*(abs(x)-9),.6+.9*(1-((abs(x)-9)/4)**2),1.55,.22])
    if(specs){
      const rim=[]
      for(let i=0;i<=14;i++){
        const a=tau*i/14,x=x0+22*round(cos(a),.74)
        rim.push([x/1000,(-1+15*round(sin(a),.75))/1000,(abs(x)*.16-99)/1000,.00165])
      }
      g.tube(rubber,rim)
      g.tube(rubber,[[.054*side,.004,-.09,.0017],[.073*side,.005,-.067,.002],[.078*side,.006,.009,.0019]])
    }
  }
  if(specs)g.tube(rubber,[[-.01,.004,-.098,.0017],[0,.006,-.101,.0019],[.01,.004,-.098,.0017]])
  if(beard)line(shadow,-22,22,14,x=>[-55+1.3*sin(x*.24),3.5-1.8*abs(x)/22,1.21,.84])
  const lip=new T.Color(skin).lerp(new T.Color(0xa1473d),.47)
  const mouth=x=>-64+3.84*(x/24)**2+.016*x
  line(lip,-24,24,16,(x,q)=>[mouth(x),.15+(1-(x/24)**2)*(4.3+bump((abs(x)-6)/4,0)),1.3,.89-.26*q])
  line(skin,-24,24,16,x=>[mouth(x)+.7*bump(x/4,0),1.08-.66*abs(x)/24,2,.22])
  hairline(g,hair,cut,trim,section)
  return g
}

function hairline(g,hair,cut,trim,section){
  const crew=cut===2,bun=cut===1,cap=cut===3
  function lock(a,v){
    const c=cos(a),s=sin(a)
    const y0=c<0?-13+52*c:lerp(-13,47,ease(c*1.65))+6*sin(a*4+.3)
    const y=cap?lerp(min(24,y0),34,v):lerp(y0,104,v)
    const [w,d,b]=section(y),frizz=sin(12*a+3*v)*sin(18*v-4*a)
    const tuft=cap?3:(crew?4.4:7)+(crew?1.4:2.6)*frizz
    return [(s*(w+tuft)+(bun?0:6)*v*v)/1000,(y+v*tuft*1.55)/1000,
      (c>0?-(d+tuft)*Math.pow(c,.76)-10*c*v*(crew||cap?0:1):-c*(b+tuft))/1000,hair,.8+.26*v+.14*frizz]
  }
  g.grid(40,cap?6:12,(u,v)=>lock(u*tau,v))
  if(!cap)for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const a=(.32+i*.236)*side
      const strand=[]
      for(let j=0;j<=5;j++){
        const v=j/5
        const [x,y,z]=lock(a+(bun?.4*side:-.22)*v,.011+v*.8)
        strand.push([x,y-.009*(1-v)**9,z,.001+.004*sin(v*2.97),1.09+i*.067])
      }
      g.tube(hair,strand)
    }
  }
  if(bun){
    g.ball(0,.011,.111,.051,.047,.045,hair,16,8)
    g.tube(trim,[[0,.012,.103,.042],[0,.012,.107,.042]],12)
  }
  if(cap){
    g.loft(24,trim,[[.023,.088,.11,.01,.74],[.036,.089,.112,.01],[.067,.081,.1,.012],[.094,.072,.087,.015],[.113,.049,.062,.015],[.12,.018,.022,.018]])
    g.ball(0,.121,.017,.009,.004,.009,trim)
    for(const side of [-1,1])g.grid(16,4,(u,v)=>{
      const x=(u*2-1)*side
      return [x*.081,.042-.006*x*x-.018*v-.002*side,
        -.032-.05*(1-x*x)-.077*v*sqrt(1-.97*x*x),trim,.89-.1*side]
    },false)
    const edge=[]
    for(let i=-8;i<=8;i++){
      const x=i/8
      edge.push([x*.081,.024-.006*x*x,-.032-.05*(1-x*x)-.077*sqrt(1-.97*x*x),.0021])
    }
    g.tube(trim,edge)
  }
}
function jacket({build,coat,trim,pack}){
  const g=new Shape()
  // Shape the windbreaker around chest and hips. Fine seams follow the
  // very same surface so they stay on the fabric on narrower builds.
  const rows=[
    [.845,.171,.117,.009,.68],[.854,.181,.126,.01,.84],[.871,.181,.126,.01,.87],
    [.876,.187,.132,.011,.78],[.891,.193,.138,.011,1.08],[.923,.189,.137,.009],
    [.968,.181,.128,.006],[.984,.18,.121,.004,.83],[1.006,.178,.131,.003,1.03],
    [1.053,.171,.124,0],[1.102,.167,.12,0],[1.186,.174,.122,0],
    [1.254,.19,.132,-.004],[1.319,.198,.143,0],[1.374,.201,.128,.006],
    [1.426,.206,.107,.006],[1.457,.192,.092,.009],[1.473,.155,.084,.009],
    [1.491,.104,.078,.008],[1.503,.082,.075,.008,.68]
  ]
  function panel(a,y,out=0){
    let i=1
    while(i<rows.length-1&&rows[i][0]<y)i++
    const l=rows[i-1],h=rows[i],f=(y-l[0])/(h[0]-l[0])
    const w=lerp(l[1],h[1],f)*build,d=lerp(l[2],h[2],f)
    const fold=sin(y*43+3*sin(a*3)+a)*sin(7*a)*(.4+.6*ease((1.3-y)*4))
    return [(w+out+.004*fold)*round(sin(a),.88),y+.008*fold+.071*ease((1.065-y)/.22),
      lerp(l[3],h[3],f)-(d+out+.004*fold)*round(cos(a),.88),coat,
      (1+.074*fold)*lerp(l[4]??1,h[4]??1,f)*(1-.17*sin(a)**8)]
  }
  g.grid(28,rows.length-1,(u,v,i,j)=>panel(u*tau,rows[j][0]))
  const seam=(dye,a,b,lo,hi,r)=>{
    const path=[]
    for(const [y] of rows){
      if(y>=lo&&y<=hi)path.push([...panel(lerp(a,b,(y-lo)/(hi-lo)),y,r*.28).slice(0,3),r])
    }
    g.tube(dye,path)
  }
  seam(trim,0,0,.845,1.503,.0055)
  seam(zipper,.008,.008,.854,1.503,.0041)
  for(const s of [-1,1]){
    seam(trim,s*.9,s*.48,.891,1.186,.0056)
    seam(coat,s*.21,s*.64,1.374,1.491,.003)
    g.tube(trim,[[s*.042,1.478,-.092,.0036],[s*.046,1.44,-.102,.0035],[s*.052,1.379,-.124,.0031]])
    g.tube(zipper,[[s*.052,1.379,-.124,.0037],[s*.052,1.364,-.132,.0039]])
  }
  g.tube(0xa6a49a,[[.004,1.471,-.081,.005],[.01,1.438,-.114,.0045]])
  // Knit lining and hood folded down over the back.
  g.loft(16,trim,[[1.456,.094,.093,.011,.71],[1.506,.084,.085,.009],[1.515,.074,.074,.012,.82]])
  g.grid(24,10,(u,q)=>{
    const a=u*tau,c=cos(a),v=min(1,1.25*q),f=sin(Math.PI*v),t=(1-c)*.5
    const r=.091+.041*f-.015*v+.009*t-.013*max(0,q-.8)*5
    const crease=sin(v*8+3*a)*t
    return [r*sin(a),1.455+.062*v-t*(.144-.144*v)+.011*sin(2*a)*t-.027*max(0,c)**3-.024*max(0,q-.8)*5,
      .02-r*c*(.86+.44*t)+.009*crease,coat,.8+.14*crease+.18*v]
  },true,false)
  if(pack){
    for(const s of [-1,1]){
      const strap=[[.147,1.233,-.088],[.128,1.306,-.129],[.117,1.374,-.117],
        [.122,1.442,-.09],[.121,1.488,-.041],[.127,1.502,.019],[.127,1.46,.122],[.094,1.368,.184]]
      const path=strap.map(([x,y,z])=>[x*s*build,y,z,.022])
      g.tube(trim,path,8)
      g.tube(trim,[[.15*s,1.24,-.088,.019],[.191*s,1.13,.01,.015],[.15*s,1.086,.146,.016]],6)
      g.tube(zipper,[[.143*s*build,1.27,-.112,.024],[.137*s*build,1.289,-.121,.024]],8)
    }
    g.loft(16,trim,[[.992,.13,.054,.147,.74],[1.02,.154,.08,.16],[1.29,.155,.084,.17],
      [1.365,.138,.08,.167],[1.395,.087,.059,.162]],.75)
    g.loft(16,zipper,[[1.027,.105,.034,.228,.65],[1.051,.127,.046,.23],[1.18,.128,.041,.227],[1.198,.115,.031,.228]],.69)
    g.tube(rubber,[[-.115,1.179,.26,.005],[0,1.184,.271,.005],[.115,1.179,.26,.005]])
    g.tube(white,[[.067,1.181,.272,.003],[.078,1.145,.277,.0029]])
  }
  return g
}

function hand({skin,trim},s){
  const g=new Shape()
  // Palms face inward. The fingers close progressively towards the little
  // finger with the thumb on the leading edge, in front of the index.
  const palm=(x,y,z)=>[s*x,y,z]
  g.loft(10,skin,[[-.102,.014,.032,-.001,.75],[-.086,.019,.041,-.004],
    [-.053,.021,.041,-.006],[-.026,.021,.032,-.003],[.014,.024,.032,0,.78]])
  for(let i=0;i<4;i++){
    const z=-.031+.019*i,l=[.069,.079,.071,.054][i]
    g.tube(skin,[[...palm(.003,-.085,z),.0108,.82],[...palm(.006,-.104,z),.0099],
      [...palm(-.001,-.093-.52*l,z),.0092],[...palm(-.014,-.092-.89*l,z-.004),.0085],
      [...palm(-.019,-.092-l,z-.005),.0068],[...palm(-.021,-.094-l,z-.006),.003,.78]],7)
  }
  g.tube(skin,[[...palm(-.004,-.039,-.027),.018,.84],[...palm(-.015,-.064,-.043),.014],
    [...palm(-.025,-.091,-.049),.011],[...palm(-.031,-.106,-.046),.009],
    [...palm(-.032,-.108,-.045),.005]],8)
  if(s<0){
    g.loft(12,trim,[[-.026,.025,.036,0],[-.007,.025,.036,0]])
    g.ball(-.025,-.016,0,.007,.017,.017,zipper)
    g.ball(-.03,-.016,0,.004,.014,.014,0x202736)
  }
  return g
}
// Contact points of the outsole relative to the ankle.
const toe=-.183,heel=.076,ankle=.088
function trainer({shoe,trim},side){
  const g=new Shape()
  const profile=[ // height, front, back, width, material, lighting
    [0,toe,heel,.046,rubber,.48],[.004,-.188,.079,.05,rubber,.9],
    [.011,-.189,.079,.05,rubber,.89],[.012,-.189,.079,.05,white,.6],
    [.026,-.19,.08,.051,white,.88],[.033,-.188,.078,.05,white],
    [.034,-.187,.077,.049,trim,.7],[.042,-.186,.076,.049,shoe,.87],
    [.057,-.178,.074,.048,shoe],[.064,-.147,.072,.046,shoe,.92],
    [.074,-.104,.069,.046,shoe],[.095,-.066,.066,.044,shoe],
    [.109,-.053,.064,.043,trim],[.113,-.046,.056,.041,trim,.62]
  ]
  g.grid(20,profile.length-1,(u,v,i,j)=>{
    const [y,a,b,r,dye,k]=profile[j],q=tau*u,t=.5-.5*round(cos(q),.78)
    const x=round(sin(q),.76)*r*(1+.15*cos(q))
    return [x-.009*side*ease((.48-t)*3),y,lerp(a,b,t),dye,k]
  })
  g.loft(12,trim,[[.083,.038,.044,0,.6],[.17,.041,.044,0]])
  g.tube(trim,[[0,.047,-.134,.019],[0,.067,-.079,.021],[0,.098,-.05,.02]],8)
  for(let i=0;i<4;i++){
    const y=.069+i*.011,z=-.117+i*.018
    g.tube(white,[[-.031,y-.01,z,.002],[0,y+.004,z+.003,.0023],[.031,y-.003,z+.011,.002]])
  }
  for(const s of [-1,1]){
    g.tube(trim,[[.05*s,.038,-.079,.005],[.047*s,.064,-.027,.006],[.042*s,.074,.018,.005]])
    g.tube(white,[[.047*s,.054,-.017,.002],[.045*s,.068,.022,.002]])
  }
  return g
}

const hip=.941,thigh=.451,shin=.409,arm=.312,forearm=.261,shoulder=1.423
const sides=[-1,1]
function limbs({build,coat,trim,denim},g,side,armature){
  // Bind in the straight pose, with the origin at the shoulder or hip.
  // A short transition over each joint keeps the silhouette continuous.
  const start=g.p.length/3
  function section(rows,dye,crease,jeans=false){
    g.grid(14,rows.length-1,(u,v,i,j)=>{
      const [y,w,d,z,k]=rows[j],a=u*tau
      const fold=crease*min(1,1.45*sin(Math.PI*v))*sin(2*a+y*56*side)*sin(4*a+1)
      const x=(w+fold)*sin(a),b=z-(d+fold)*cos(a)
      if(jeans&&y>-.17){
        // Join both legs into a single curved seat. The innermost pair of
        // samples of each fourteen-sided section meet on the centre seam.
        const f=ease((y+.17)/.1),s=sin(a)*side
        const rim=(s+cos(Math.PI/14))*.5
        const px=side*(.174*rim-.091),pz=.007-.115*Math.sign(cos(a))*sqrt(1-rim*rim)
        return [lerp(x,px,f)*build,y+fold*(1-f),lerp(b,pz,f),dye,k+fold*19-.075*f*(1-rim)]
      }
      return [x*build,y+2*fold,b,dye,k+fold*25]
    })
  }
  section([
    [-.853,.053,.061,0,.65],[-.845,.058,.068,-.005,.9],[-.832,.055,.061,.002,.8],
    [-.814,.063,.069,.006,1.04],[-.803,.054,.06,.005,.84],[-.783,.056,.066,.005,1],
    [-.732,.058,.063,0,.96],[-.638,.065,.073,.009,1],[-.569,.066,.075,.013,1],
    [-.521,.061,.068,.007,.85],[-.499,.065,.075,0,1],[-.48,.064,.072,-.006,.91],
    [-.451,.066,.075,-.006,1.06],[-.426,.068,.072,-.003,1],[-.394,.069,.077,0,.97],
    [-.35,.071,.081,0,1],[-.235,.08,.097,.004,.96],[-.17,.083,.102,.005,.98],
    [-.136,.085,.105,.005,.95],[-.104,.086,.106,.006,.96],[-.07,.086,.103,.003,.91],
    [-.04,.082,.091,.003,.83],[.028,.068,.076,0,.64]
  ],denim,.003,true)
  const split=g.p.length/3
  g.loft(14,trim,[[-.57,.034,.039,0,.72],[-.524,.041,.045,0]])
  section([
    [-.552,.042,.046,0,.66],[-.541,.046,.049,0,.85],[-.525,.045,.047,0,.72],
    [-.516,.052,.053,0,1.06],[-.502,.049,.051,.002,.85],[-.461,.052,.054,.002,1],
    [-.399,.059,.064,.001,1],[-.362,.058,.061,.001,.86],[-.346,.063,.064,.002,1],
    [-.324,.057,.058,.007,.9],[-.307,.065,.067,.007,1.04],[-.285,.06,.063,.004,.97],
    [-.264,.063,.07,0,.91],[-.214,.068,.072,0,1],[-.144,.067,.077,0,.98],
    [-.072,.071,.083,0,.92],[0,.065,.076,0,1],[.03,.052,.06,0,1.02],
    [.044,.032,.042,0,1],[.047,.014,.023,0,.94]
  ],coat,.0037)

  function chain(first,end,length,range=.135){
    const weight=new Float32Array(end-first)
    for(let i=first;i<end;i++)weight[i-first]=ease(.5+(length+g.p[3*i+1])/range)
    return {first,end,weight,upper:new T.Matrix4(),lower:new T.Matrix4()}
  }
  const seam=split-6*14
  const leg=chain(start,seam,thigh),seat=chain(seam,split,.135,.133)
  seat.lower=leg.upper
  armature.push({side,leg,seat,sleeve:chain(split,g.p.length/3,arm)})
}

function neck(g,skin){
  const first=g.p.length/3
  g.loft(18,skin,[[1.466,.063,.065,-.001,.46],[1.504,.051,.057,-.001,.58],
    [1.528,.049,.056,.001,.64],[1.548,.05,.054,.001,.68],
    [1.57,.05,.052,.001,.57],[1.589,.049,.051,.003,.53],[1.608,.043,.046,.008,.46]])
  const end=g.p.length/3
  const weight=new Float32Array(end-first)
  for(let i=first;i<end;i++)weight[i-first]=ease((g.p[3*i+1]-1.501)/.082)
  return {first,end,weight,upper:new T.Matrix4(),lower:new T.Matrix4()}
}

function fabric(geometry,armature,collar){
  const {position,normal}=geometry.attributes
  const p=position.array.slice(),n=normal.array.slice()
  position.setUsage(T.DynamicDrawUsage)
  normal.setUsage(T.DynamicDrawUsage)
  geometry.boundingSphere=new T.Sphere(v3(0,.825,0),1.16)
  function bend({first,end,weight,upper,lower}){
    const a=upper.elements,b=lower.elements
    for(let i=first;i<end;i++){
      const u=weight[i-first],v=1-u,k=i*3,x=p[k],y=p[k+1],z=p[k+2]
      const nx=n[k],ny=n[k+1],nz=n[k+2]
      for(let j=0;j<3;j++){
        const m=u*a[j]+v*b[j],r=u*a[j+4]+v*b[j+4],s=u*a[j+8]+v*b[j+8]
        position.array[k+j]=m*x+r*y+s*z+u*a[j+12]+v*b[j+12]
        normal.array[k+j]=m*nx+r*ny+s*nz
      }
    }
  }
  return ()=>{
    for(const pair of armature){
      bend(pair.leg)
      bend(pair.seat)
      bend(pair.sleeve)
    }
    bend(collar)
    position.needsUpdate=true
    normal.needsUpdate=true
  }
}
export function createVisitor(styleIndex,coatRGB,material){
  const style=wardrobe(styleIndex,coatRGB)
  const root=new T.Group(),parts=[],pairs=[]
  root.name='Walking visitor'
  // The host supplies mat.detail, already wired to the regional light field.
  const surface=material??new T.MeshLambertMaterial({vertexColors:true})
  function mount(name,shape){
    const mesh=new T.Mesh(shape.finish(),surface)
    mesh.name=name
    // Keep a moving character out of the cached landscape sun maps.
    // The traffic scene can include it in its live depth pass.
    mesh.castShadow=false
    mesh.receiveShadow=true
    root.add(mesh)
    parts.push(mesh)
    return mesh
  }
  const eyes=new Shape(),suit=new Shape()
  const torso=mount('Jacket',jacket(style)),face=mount('Head',head(style,eyes))
  const lids=mount('Eyes',eyes)
  for(const side of sides)limbs(style,suit,side,pairs)
  const collar=neck(suit,style.skin)
  const update=fabric(mount('Sleeves and trousers',suit).geometry,pairs,collar)
  for(const pair of pairs){
    const name=pair.side===1?'Right':'Left'
    pair.shoe=mount(name+' shoe',trainer(style,pair.side))
    pair.hand=mount(name+' hand',hand(style,pair.side))
    pair.ankle=v3()
  }
  const pivot=v3(),delta=v3(),work=v3(),euler=new T.Euler()
  let phase=style.phase,pace=0,clock=tau*phase,jump=0,disposed=false

  // Two connected bones, sharing the same vertex coordinates at rest.
  function pose(chain,origin,length,roll,a,b){
    const {upper,lower}=chain
    upper.makeRotationFromEuler(euler.set(a,0,roll,'ZXY')).setPosition(origin)
    lower.makeRotationFromEuler(euler.set(b,0,roll,'ZXY'))
    work.set(0,-length,0).applyMatrix4(upper)
    work.addScaledVector(delta.setFromMatrixColumn(lower,1),length)
    lower.setPosition(work)
  }
  function animate(dt,speed,pitch,airborne=false,plane=null){
    if(disposed)return
    dt=clamp(dt||0,0,.25)
    pitch=clamp(pitch||0,-1.25,1.25)
    pace+=(clamp(speed||0,0,4.8)-pace)*(1-Math.exp(-dt*13))
    jump+=((airborne?1:0)-jump)*(1-Math.exp(-dt*18))
    const move=ease(pace/.72),run=ease((pace-1.88)/1.82)
    const duty=.56-.241*run
    // Aim for a natural step rate, shortening stance as the walk
    // becomes a run. Limit both grounded reach and total stride.
    const cadence=max((.74+.19*min(pace,2)+.42*run)*min(1,sqrt(pace/.54)),pace*duty/.793,pace/2.64,.001)
    const stride=pace/cadence
    phase=(phase+dt*cadence*(1-.89*jump))%1
    clock=(clock+dt*1.61)%tau
    const step=tau*(phase-.033),reach=move*cos(step),sway=move*sin(tau*(phase-.02))
    const x=.031*sway+.003*sin(clock*.5),twist=reach*.128
    let y=hip+.004*(1-move)-move*(.025+.022*cos(2*step))-run*(.013+.018*cos(2*step-.43))-.032*jump

    // At steady pace the planted sole tracks the ground. During
    // swing a Hermite curve matches that speed at release and landing.
    for(const pair of pairs){
      const {side,shoe,ankle:target}=pair,t=(phase+(side<0?.5:0))%1
      let z,tilt,lift=0
      if(t<duty){
        const k=t/duty
        z=stride*(t-.5*duty)
        tilt=.24*(1-ease(k/.19))-.59*ease((k-.54)/.46)
      }else{
        const u=(t-duty)/(1-duty),arc=sin(Math.PI*u)
        z=stride*(duty*(.5-ease(u))+(1-duty)*u*(1-u)*(1-2*u)**9)
        tilt=lerp(-.59,.24,ease(u))-.34*run*arc*arc
        lift=move*arc*arc*(.068+.194*run*(1.35-u))
      }
      tilt=lerp(tilt*move,-.38,jump)
      // Rotate about the actual toe or heel instead of the ankle.
      const end=tilt>0?heel:toe
      shoe.rotation.set(tilt,0,0)
      pair.heelRise=lift+(end-heel)*sin(tilt)
      pair.toeRise=lift+(end-toe)*sin(tilt)
      shoe.position.set(side*lerp(.111,.078,move),end*sin(tilt)+lift+(airborne?.078+.04*side*reach:0),
        z+end*(1-cos(tilt))+side*.024*(1-move)+move*(.056-.014*run))
      if(plane){
        shoe.quaternion.premultiply(plane.rotation)
        // Vertical clearance projects onto the inclined surface normal.
        shoe.position.y*=plane.rise
        shoe.position.y+=shoe.position.x*plane.across+shoe.position.z*plane.along
      }
      target.set(0,ankle,0).applyQuaternion(shoe.quaternion).add(shoe.position)
      const dx=x+side*.091*style.build*cos(twist)-target.x,dz=-side*.091*style.build*sin(twist)-target.z
      // Bring the pelvis down to the reachable workspace of the ankle.
      y=min(y,target.y+sqrt(max(0,(thigh+shin-.0017-.002*move)**2-dx*dx-dz*dz)))
    }
    pivot.set(x,y,0)
    torso.rotation.set(.082*pitch-.044*move-.13*run,-.141*reach,.028*sway,'YXZ')
    torso.position.copy(pivot).sub(work.set(0,hip,0).applyQuaternion(torso.quaternion))
    torso.position.y+=.003*sin(clock)
    face.rotation.set(.76*pitch-.03*move,-.03*reach+.017*sin(clock),.011*sway,'YXZ')
    face.position.set(0,1.558,.004).applyQuaternion(torso.quaternion).add(torso.position)
    face.position.add(work.set(0,.092,-.026).applyQuaternion(face.quaternion))
    lids.position.copy(face.position)
    lids.quaternion.copy(face.quaternion)
    lids.scale.y=1-.92*ease(1-abs(clock-3.63)/.153)
    collar.lower.makeRotationFromQuaternion(torso.quaternion).setPosition(torso.position)
    work.set(0,-1.65,.022).applyQuaternion(face.quaternion).add(face.position)
    collar.upper.makeRotationFromQuaternion(face.quaternion).setPosition(work)

    // Solve the knee in the hip-to-ankle plane. Bending towards -Z
    // fixes the forward solution and gives the trousers a stable fold.
    for(const {side,leg,seat,sleeve,hand,ankle:target} of pairs){
      const origin=pivot.set(x+side*.091*style.build*cos(twist),y,-side*.091*style.build*sin(twist))
      seat.upper.makeRotationY(twist).setPosition(origin)
      const dx=target.x-origin.x,dy=origin.y-target.y,dz=target.z-origin.z
      const d=sqrt(dx*dx+dy*dy+dz*dz),aim=Math.atan2(-dz,sqrt(dx*dx+dy*dy))
      const beta=Math.acos(clamp((d*d+thigh*thigh-shin*shin)/(2*d*thigh),-1,1))
      const gamma=Math.acos(clamp((d*d+shin*shin-thigh*thigh)/(2*d*shin),-1,1))
      pose(leg,origin,thigh,Math.atan2(dx,dy),aim+beta,aim-gamma)
      origin.set(side*.186*style.build,shoulder,.005).applyQuaternion(torso.quaternion).add(torso.position)
      const swing=-side*reach*(.395+.27*run)
      const a=swing-.153-.47*run-.32*jump+.013*sin(clock)
      const b=a+.35+.19*move+.84*run+.51*jump
      pose(sleeve,origin,arm,side*(.094+.068*move+.22*jump),a,b)
      hand.position.set(0,-arm-forearm,0).applyMatrix4(sleeve.lower)
      hand.quaternion.setFromRotationMatrix(sleeve.lower)
    }
    update()
  }
  animate(0,0,0)
  function dispose(){
    if(disposed)return
    disposed=true
    for(const part of parts)part.geometry.dispose()
    if(!material)surface.dispose()
  }
  return {root,animate,dispose,feet:pairs,
    get settling(){return pace>.006||jump>.002&&jump<.998}
  }
}
