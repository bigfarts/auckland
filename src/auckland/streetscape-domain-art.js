// Ostend Domain, Waiheke. Measured stances and heights, approximate
// sculpted profiles. See scripts/auckland/domain-art.md.
import {V,TAU,rgb,shade} from '../mesh.js'
import {domainCourt,domainIsland} from './streetscape-domain-apron.js'
import {groundAt} from './streetscape-height.js'

const white=0xd9dcd7,ivory=0xdddcd2,black=0x15191d
const X=V(1),Y=V(0,1),Z=V(0,0,1)

// Sweep each section normal to the centreline, keeping a stable
// reference axis in its plane. The two radii can vary independently.
// Smooth only the long curves at eye level. Mid-sections interpolate
// the controls, so the fitted silhouette and crest remain stable.
function rounded(rows){
  const out=[rows[0]]
  for(let j=1;j<rows.length;j++){
    const a=rows[Math.max(0,j-2)],p=rows[j-1],q=rows[j],c=rows[Math.min(rows.length-1,j+1)]
    out.push([0,1,2,3,4].map(i=>(9*((p[i]??p[3])+(q[i]??q[3]))-(a[i]??a[3])-(c[i]??c[3]))/16),q)
  }
  return out
}

function cast(b,rows,tone=white,axis=Z,n=12){
  const plaster=b.level!==2&&tone!==black&&n>=9
  const finish=plaster?'plaster':'paint'
  if(!b.level&&(n>=12||n===9&&tone===black))rows=rounded(rows)
  const g=b.batch(b.level===2?'far':finish),start=g.p.length/3
  const m=b.level===2?5:b.level?Math.ceil(n*.66):n
  const centres=rows.map(([x,y,z])=>V(x,y,z))
  const prior=i=>Math.max(0,i-1),next=i=>Math.min(rows.length-1,i+1)
  const rings=centres.map((p,i)=>{
    const [,,,a,d=a]=rows[i]
    const path=V().subVectors(centres[next(i)],centres[prior(i)]).normalize()
    const u=V().crossVectors(path,axis).normalize(),v=V().crossVectors(u,path)
    return Array.from({length:m},(_,j)=>{
      const theta=j*TAU/m
      return p.clone().addScaledVector(u,a*Math.cos(theta)).addScaledVector(v,d*Math.sin(theta))
    })
  })
  // Calibrate the painted plaster scan to the same off-white body.
  const color=rgb(tone).clone()
  if(plaster)color.setRGB(color.r*1.18,color.g*1.31,color.b*1.36)
  const stride=m+(plaster?1:0)
  for(let i=0;i<rows.length;i++)for(let j=0;j<stride;j++){
    const k=(j+1)%m
    const tangent=V().subVectors(rings[i][k],rings[i][(j+m-1)%m])
    const normal=V().subVectors(rings[next(i)][j%m],rings[prior(i)][j%m]).cross(tangent).normalize()
    b.vert(g,rings[i][j%m],normal,color,j/m,i/rows.length,.94+.06*normal.y)
    if(!i||j===m)continue
    const a=start+i*stride,d=plaster?j+1:k
    g.i.push(a-stride+j,a+j,a+d,a-stride+j,a+d,a-stride+d)
  }
  for(const i of [0,rows.length-1]){
    const cap=g.p.length/3,ring=cap+1
    const N=V().subVectors(centres[i],centres[i?i-1:1]).normalize()
    b.vert(g,centres[i],N,color,0,0)
    for(const p of rings[i])b.vert(g,p,N,color,0,0)
    for(let j=0;j<m;j++){
      const a=ring+j,c=ring+(j+1)%m
      g.i.push(cap,i?c:a,i?a:c)
    }
  }
}

function ram(b){
  const id=b.level===2?'far':'outcrop'
  // The boulder falls towards the hind hooves. Give it a low,
  // irregular skirt to meet both versions of the grass bank.
  const layers=[[-.2,.89,.695],[.123,.849,.681],[.26,.763,.613],
    [.512,.717,.557],[.684,.663,.527],[.799,.613,.461],[.936,.564,.389]]
  const m=b.level>0?10:24
  const rock=layers.map(([y,w,d],i)=>Array.from({length:m},(_,j)=>{
    const angle=(j+.171*Math.cos(i*7.49+j*4.76))*TAU/m
    const r=1+(i===6?.041:.116)*Math.sin(j*6.82+i*2.58)
    const x=w*Math.cos(angle)*r,z=d*Math.sin(angle)*r
    return [x,y-(i?.191*x+.116*z:0)+(i===6||!i?0:.044*Math.cos(i+j*3.7)),z]
  }))
  for(let j=0;j<m;j++){
    const k=(j+1)%m
    const col=shade(0xccb5a9,.937+.163*Math.cos(j*5.22))
    for(let i=1;i<rock.length;i++){
      const prev=rock[i-1],row=rock[i]
      const low=i<3?.48:.85,high=i<3?.83:1
      b.face(id,col,prev[j],row[j],row[k],prev[k],null,[low,high,high,low])
    }
    b.face(id,0xc4b0a3,[0,.936,0],rock[6][k],rock[6][j])
  }
  if(!b.level){
    b.at(.285,.72,.402,.429,()=>b.box(0,0,0,.174,.146,.065,0x465357,'metal'),-.454)
    // Planting visible on the bank. Each clump is near a low return
    // at the foot of the rock. Species and exact spread are uncertain.
    const points=[[.59,.54,.264],[.2,.755,.221],[-.38,.572,.298],[-.14,-.774,.337]]
    points.forEach(([u,v,h],i)=>{
      const p=b.worldPoint(u,0,v)
      b.crowns.push({x:p.x-b.ox,z:p.z-b.oz,y:groundAt(b,p.x,p.z)+.084,
        key:3147328+i,form:i%2?'fescue':'sedge',deck:true,h,rx:.272,rz:.243,
        dx:0,dz:0,light:7.432,hue:[1.173,1.026,.817]})
    })
  }
  b.hit(0,0,1.44,1.124)
  // Torso and upswept neck.
  cast(b,[[.663,1.48,0,.023],[.578,1.502,0,.204],[.406,1.5,0,.264,.256],
    [.145,1.504,0,.285,.284],[-.118,1.56,0,.306,.278],[-.265,1.642,0,.293,.28],
    [-.381,1.756,0,.241,.242],[-.436,1.893,0,.196],[-.45,2.075,0,.162],
    [-.449,2.18,0,.128]],ivory,Z,16)
  for(const s of [-1,1]){
    // Front and rear leg pairs stand at different elevations.
    for(const back of [false,true]){
      const x=back?.415+.061*s:-.4+.054*s,z=s*.165,h=.936-.191*x-.116*z
      cast(b,[[x,h-.057,z,.034,.04],[x,h+.025,z,.051,.055],
        [x+.018,h+.077,z,.042,.046]],black,Z,8)
      const leg=back?[[x+.018,h+.062,z,.039,.043],[x+.057,h+.185,z,.044,.048],
        [x+.068,1.137,z,.06],[x+.016,1.314,z,.093,.075],[x-.037,1.493,z,.153,.111]]:
        [[x+.018,h+.061,z,.04],[x+.02,1.151,z,.054,.042],
          [x+.006,1.255,z,.05],[x-.016,1.471,z,.084],[x+.044,1.675,z,.143,.121]]
      cast(b,leg,ivory,Z,9)
    }
    if(!b.level)for(const [y,tone] of [[1.977,0x204b40],[2.036,0x652438]]){
      const w=.181-(y-1.977)*.23
      cast(b,[[-.626,y-.111,.024*s,.015],[-.604,y-.081,.124*s,.016],
        [-.49,y+.013,w*s,.017],[-.39,y+.026,w*s,.017],[-.34,y-.016,.121*s,.012]],
        tone,Y,6)
    }
  }
  b.at(-.444,2.187,.033,.529,()=>{
    cast(b,[[0,.004,-.146,.061],[0,.02,-.072,.154,.158],[0,.007,.045,.159,.15],
      [0,-.041,.137,.132,.102],[0,-.102,.211,.104,.079],
      [0,-.138,.267,.072,.065],[0,-.15,.288,.047,.049]],ivory,X,13)
    for(const s of [-1,1]){
      cast(b,[[.077*s,.056,-.074,.075],[.149*s,.107,-.088,.083],
        [.241*s,.145,-.066,.059],[.299*s,.121,.004,.052],[.326*s,.043,.044,.046],
        [.313*s,-.014,.077,.04],[.257*s,-.039,.097,.033],
        [.219*s,-.011,.113,.024],[.229*s,.026,.101,.007]],black,Z,9)
      if(b.level===2)continue
      cast(b,[[.111*s,.012,-.033,.042],[.188*s,-.031,-.019,.047,.031],
        [.234*s,-.018,-.004,.01]],ivory,Z,7)
      cast(b,[[.092*s,.009,.111,.024],[.127*s,.015,.123,.019],[.131*s,.016,.125,.012]],black,Z,7)
      if(!b.level)cast(b,[[.006*s,-.139,.28,.022],[.038*s,-.124,.276,.024],
        [.068*s,-.115,.253,.014]],black,Z,7)
    }
    if(!b.level)cast(b,[[-.076,-.155,.233,.007],[0,-.177,.286,.009],[.076,-.155,.233,.007]],black,Z,6)
  })
}

function pod(b){
  const id=b.level===2?'far':'aggregate'
  b.box(0,-.006,0,2.34,.294,1.664,0xd9d7d1,id)
  b.hit(0,0,2.32,1.626)
  // The wave is a single continuous pedestal below the calf.
  cast(b,[[0,.13,0,1.082,.815],[0,.23,0,1.002,.793],[0,.448,0,.938,.76],
    [0,.722,0,.944,.612],[0,.898,0,.778,.522],[0,.976,0,.587,.363],
    [0,1.052,0,.309,.273]],0xcacac1,Z,18)
  for(const s of [-1,1]){
    cast(b,[[.641*s,.318,0,.237,.421],[.771*s,.708,0,.235,.359],
      [.856*s,.968,0,.179,.288],[.89*s,1.227,0,.111,.194],
      [.893*s,1.494,0,.152,.227],[.921*s,1.82,0,.196,.273],
      [.939*s,2.124,0,.251,.303],[.898*s,2.358,0,.279,.334],
      [.786*s,2.626,0,.267,.304],[.627*s,2.855,0,.208,.241],
      [.522*s,2.944,0,.138,.169],[.472*s,2.98,0,.103,.135],
      [.382*s,3.067,0,.075,.103],[.266*s,3.154,0,.05,.062],
      [.228*s,3.17,0,.022,.037]],white,Z,16)
    // Outer dorsal and paired pectoral fins
    cast(b,[[1.029*s,2.307,0,.147,.067],[1.2*s,2.328,0,.126,.05],
      [1.323*s,2.284,0,.065,.032],[1.431*s,2.207,0,.009,.01]],white,Z,9)
    for(const d of [-1,1]){
      cast(b,[[.809*s,2.544,.176*d,.096,.101],[.797*s,2.465,.316*d,.079,.096],
        [.758*s,2.321,.405*d,.047,.064],[.704*s,2.235,.445*d,.006,.009]],white,X,8)
      if(b.level===2)continue
      cast(b,[[.844*s,1.274,.054*d,.061],[.919*s,1.067,.171*d,.068,.041],
        [1.057*s,.856,.214*d,.013]],white,Z,7)
      // A narrow turning lip in relief on the wave.
      cast(b,[[-.04*s,.543,.651*d,.139,.115],[.254*s,.69,.62*d,.172,.147],
        [.476*s,.852,.489*d,.189,.138],[.673*s,1.066,.338*d,.174,.148],
        [.797*s,1.317,.241*d,.116,.131],[.816*s,1.557,.236*d,.069],
        [.743*s,1.663,.236*d,.038],[.682*s,1.632,.272*d,.014]],ivory,Z,8)
    }
  }
  // The calf breaks forward, towards the west approach.
  cast(b,[[0,.918,-.352,.088],[0,1.017,-.133,.136],[0,1.139,.131,.164],
    [0,1.235,.431,.208],[0,1.282,.607,.188],[0,1.271,.734,.137,.16],
    [0,1.251,.758,.066,.087],[0,1.248,.867,.05,.069],[0,1.248,.891,.018,.034]],white,X)
  cast(b,[[0,1.341,.342,.048,.098],[0,1.461,.361,.037,.072],
    [0,1.564,.294,.009]],white,Z,7)
  if(b.level!==2)for(const s of [-1,1])cast(b,[[.084*s,1.274,.546,.036,.057],
    [.174*s,1.228,.591,.041,.054],[.287*s,1.174,.58,.009]],white,Z,7)
  const radius=.234,count=b.level===2?8:b.level?12:22
  const at=i=>[radius*Math.cos(TAU*i/count),3.176,radius*Math.sin(TAU*i/count)]
  for(let i=0;i<count;i++)b.pipe(at(i),at(i+1),.011,0x503731,b.level===2?'far':'metal',.011,5,false)
}

function rim(b){
  // Follow the same traced boundary as the pale aggregate in the
  // ground masks. Stone count, facets and individual sizes are estimated.
  const p=domainIsland
  // A few centimetres of pale chip sit over the paving mask. Project
  // common UVs across the gravel so there are no seams between wedges.
  const chip=rgb(0xffffff).clone().setRGB(2.07,2.26,2.59)
  const vertex=(u,v,t)=>{
    const x=26035.2+.075*(278+(u-278)*t),z=-6086.4+.075*(759+(v-759)*t)
    return [x,groundAt(b,x,z)+.162,z]
  }
  const uv=(...q)=>q.flatMap(([x,,z])=>[(x-26056)/1.17,(z+6030)/1.17])
  for(let i=0;i<p.length;i+=2){
    const x=p[i],z=p[i+1],u=p[(i+2)%p.length]-x,v=p[(i+3)%p.length]-z
    const d=Math.hypot(u,v)*.075,n=Math.ceil(d/.548)
    const a=vertex(x,z,1),c=vertex(x+u,z+v,1),j=vertex(x,z,.537),l=vertex(x+u,z+v,.537),o=vertex(x,z,0)
    b.face('aggregate',chip,j,l,c,a,uv(j,l,c,a),[1,1,.743,.765])
    b.face('aggregate',chip,j,o,l,null,uv(j,o,l))
    for(let j=0;j<n;j++){
      const k=i+3.188*j,t=(j+.5)/n
      const a=26035.2+.075*(x+u*t),c=-6086.4+.075*(z+v*t)
      const w=.617*d/n,r=.188+.055*Math.sin(8*k),h=.131+.043*Math.cos(6*k)
      const y=groundAt(b,a,c)+.132
      const tone=shade(0xf7d1ab,1.241+.554*Math.cos(k*4.19))
      b.at(a,y,c,Math.atan2(-v,u),()=>{
        const m=b.level?4:6
        const base=[],mid=[],top=[]
        for(let l=0;l<m;l++){
          const f=TAU*(l+.14*Math.sin(5*k+l*17))/m,e=w*Math.cos(f),g=r*Math.sin(f)
          base.push([e,-.103,g])
          mid.push([e,.067+.034*Math.cos(k+l*4.14),g])
          top.push([e*.688+.042*Math.sin(k),h+.027*Math.sin(2*l+k),g*.727])
        }
        for(let l=0;l<m;l++){
          const next=(l+1)%m
          if(b.level)b.face('outcrop',tone,base[l],top[l],top[next],base[next])
          else{
            b.face('outcrop',tone,base[l],mid[l],mid[next],base[next],null,[.4,.811,.873,.4])
            b.face('outcrop',tone,mid[l],top[l],top[next],mid[next])
          }
          b.face('outcrop',tone,[0,h+.069,0],top[next],top[l])
        }
      })
    }
  }
}

export function domainArt(b){
  if(!b.covers(26032.01,-6037.84)&&!b.covers(26056.62,-6029.28))return
  const s=b.region.at(26052,-6050)
  if(!domainCourt(s))return
  function place(px,pz,dx,dz,yaw,build){
    if(!s.p?.some(([k,u,v,h,name])=>k===49&&u===px&&v===pz&&!h&&!name))return
    const x=s.x+px*.1+dx,z=s.z+pz*.1+dz
    if(!b.covers(x,z)||b.region.blocked(x,z,.42))return
    b.at(x,groundAt(b,x,z)+.132,z,yaw,()=>build(b))
    if(build===pod&&b.level!==2)rim(b)
  }
  place(8316,11623,.41,-.14,.98,ram)
  place(8566,11706,.02,.12,-Math.PI/2,pod)
}
