// Science Centre 302, Architectus. Surveyed tower, curtain and plant decks.
// Visual references for the contracted scoria cores, folded metal shades,
// exposed transfer braces and the glazed wedge around the corner lobby:
// https://cdn.architecturenow.co.nz/articles/social-pathways-university-of-auckland-science-centre-architectus/
// https://www.auckland.ac.nz/en/science/about-the-faculty/our-faculty/locations-and-maps.html
import {elevation,rectangle,walls,roof,entrance,stack,duct,glass,black,zinc,slate,silver,steel,red,ivory} from './university-science-parts.js'

const edge=u=>15.51+.298*u
const corner=[1.21,edge(1.21)]
const west=[-45.72,edge(-45.72)]
const south=[west,corner,[1.21,-37.85],[-45.72,-37.85]]
const ribs=0x252c34,cap=0x1f2631,copper=0x8d685f,rose=0x966a58,oxide=0x7c493c
const lightBlue=0x6e8c95
const top=70.985,foot=49.595
const seat=46.407
const wedge=[[-12.57,edge(-12.57)-.84],[-1.05,5.97]]
const atDoor=u=>wedge[0][1]+(wedge[1][1]-wedge[0][1])*(u-wedge[0][0])/(wedge[1][0]-wedge[0][0])
const landing=-11.75
const stair=i=>seat-.152*i

export function labInside(u,v,r){
  if(v< -42.55-r||v>edge(u)+r)return false
  if(u< -44.69-r)return false
  if(u>=wedge[0][0]-r&&v>atDoor(u)+r)return false
  return u< -1.05+r
}
export function labFloor(u,v){
  if(u<landing||u>-.16||v<atDoor(u)-.02)return null
  const d=edge(u)-v
  if(d<.1)return null
  // The treads taper into the higher Symonds Street pavement.
  const n=Math.max(0,6-Math.floor((d-.1)/.339))
  if(u> -1.44-.889*n)return null
  return stair(n)
}

function stairwell(f){
  const lips=[]
  for(let i=0;i<=6;i++){
    const y=stair(i),r=-1.44-i*.889
    const a=edge(landing)-.1-.339*(6-i)
    const z=edge(r)-.1-.339*(6-i)
    const strip=[[landing,a],[r,z],[r,5.4],[landing,5.4]]
    roof(f,strip,y,0xaba9a3)
    for(const e of walls(f,strip).slice(0,2))e.panel(0,e.w,44.63,y,0,0x9d9b94,22)
    lips.push([[landing,y,a],[r,y,z]])
  }
  if(!f.coarse){
    for(const [a,b] of lips)f.line(a,b,.029,0xc7c7c0,.051)
    for(const u of [-10.921,-10.848]){
      const front=edge(u),a=[u,seat+.936,front-3.15],p=[u,seat+.936,front-2.14],q=[u,stair(6)+1.013,front-.046]
      f.line(a,p,.043,steel)
      f.line(p,q,.043,steel)
      for(const h of [a,q])f.line(h,[h[0],h[1]-1.022,h[2]],.049,steel)
    }
    f.light(-8.61,49.373,10.64,1.33,.087,seat)
    f.light(-2.709,49.373,9.74,1.33,.087,seat)
    f.light(-1.138,49.373,13.544,1.33,.087,seat)
  }
}

function entry(f){
  const wall=elevation(f,...wedge)
  const front=elevation(f,[-44.69,edge(-44.69)-.84],wedge[0])
  const side=elevation(f,wedge[1],[-1.05,-38])
  const trim=0x303438
  front.panel(0,front.w,38.77,45.71,0,0x71483e,22)
  front.pane(0,front.w,45.71,foot,-.021,glass,19,1,0,39)
  wall.panel(0,wall.w,43.03,seat,-.048,slate)
  entrance(f,wall,4.336,8.852,seat,foot,'Science Centre  302')
  for(const [a,b] of [[0,4.336],[8.852,wall.w]]){
    wall.pane(a,b,seat,foot,0,glass,3,1,24,62)
    if(!f.coarse)wall.posts(a,b,seat,foot,3,.03,.058,black)
  }
  side.panel(0,side.w,41.4,45.679,-.032,slate)
  const n=26
  side.pane(0,side.w,45.679,foot,0,glass,n,1,24,35)
  if(!f.coarse){
    side.posts(0,side.w,45.69,foot,n,.062,.072,trim)
    side.bar(0,46.781,side.w,46.781,.046,.109,silver)
    front.posts(0,front.w,45.71,foot,19,.04,.083,black)
    for(const u of [6.285,14.173,22.385,30.065,38.965]){
      const h=u<25?46.19:45.496
      f.box(-.826,h,u*-1+5.97,.416,foot-h,.39,red)
      if(u<23)f.line([-.903,h+.093,6.21-u],[-.903,foot,3.898-u],.312,red,.271)
      f.light(.134,49.386,3.06-u,.089,1.254,h)
    }
    side.sign(40.04,48.537,.165,3.888,.425,'Faculty of Science')
  }
  // Recessed light panels behind the glass return and steel portal.
  f.box(-1,46.226,5.964,.356,3.367,.369,oxide)
  f.box(-12.328,45.221,11.121,.366,4.364,.383,trim)
  f.box(-.926,45.425,-37.679,.38,4.169,.416,oxide)
  stairwell(f)
}

// Each folded blade winds back and forth along a sawtooth. Its inside
// edge is anchored to a glazing jamb. Clip every fold at the rising
// structural beam to leave one continuous clear window at the corner.
function curtain(f,e,right){
  const w=e.w,span=right?31.58:35.15
  const end=right?0:w
  const sense=right?1:-1
  const s0=right?0:w-span,s1=s0+span
  const at=u=>end+sense*u
  const depth=.956
  const a=right?3.842:4.113,joint=right?28.271:31.714
  const lower=s=>foot+10.367*Math.max(0,Math.min(1,(joint-s)/(joint-a)))
  e.pane(s0,s1,foot,top,-depth,0x2a4957,right?17:19,5,1,31)
  if(!right)e.pane(0,s0,foot,top,-depth,0x2a4957,8,5,1,38)
  // The unshaded triangular lobby is glazed independently. The folded
  // structure behind is cut back to the same mitred diagonal.
  const cornerY=lower(0)
  const front=right?[at(0),at(a),at(joint)]:[at(joint),at(a),at(0)]
  const points=front.map(s=>e.at(s,lower(Math.abs(end-s)),.006))
  const left=e.at(front[0],foot,.006),last=e.at(front[2],foot,.006)
  if(right){
    f.glass(lightBlue,0,2,3,left,e.at(front[1],foot,.006),points[1],points[0],12)
    f.glass(lightBlue,0,12,3,e.at(front[1],foot,.006),last,e.at(front[2],foot+.001,.006),points[1],12)
  }else{
    f.glass(lightBlue,0,14,3,left,e.at(front[1],foot,.006),points[1],e.at(front[0],foot+.001,.006),12)
    f.glass(lightBlue,0,2,3,e.at(front[1],foot,.006),last,points[2],points[1],12)
  }
  const n=right?18:27,start=right?0:(w-span)
  const width=right?span:w
  const tint=0x141921
  for(const [l,r] of [[0,a],[a,joint],[joint,width]]){
    const u=at(l),v=at(r),y=lower(l),t=lower(r)
    e.bar(u,y,v,t,.113,.423,ribs,.318)
    const [p,q]=[e.at(u,y,.008),e.at(v,t,.008)]
    if(right)f.face(tint,q,p,e.at(u,y,-depth),e.at(v,t,-depth))
    else f.face(tint,p,q,e.at(v,t,-depth),e.at(u,y,-depth))
  }
  e.bar(0,foot,w,foot,.098,.177,black,.223)
  e.bar(0,top,w,top,.048,.212,steel,.173)
  e.bar(end,foot,end,cornerY,.068,.094,black,.128)
  if(f.far){
    for(let j=0;j<n;j++){
      const k=(j+.5)*width/n
      const u=at(k),y=lower(k)
      e.panel(u-.21,u+.21,y,top,.077,ribs)
    }
    return
  }
  if(!f.coarse){
    for(let j=1;j<Math.floor(joint/1.764)+1;j++){
      const k=j*1.764
      e.bar(at(k),foot,at(k),lower(k),.045,.041,black)
    }
    for(const y of [foot+3.451,foot+6.902]){
      const u=joint-(joint-a)*(y-foot)/10.367
      e.bar(end,y,at(u),y,.048,.047,black)
    }
  }
  // Keep the silhouette and the correct direction of every crease on
  // both façades. A distant panel drops the narrow individual edge caps.
  for(let j=0;j<=n;j++){
    const k=width*j/n
    const pts=[[k,top-.077]]
    const shift=j>0&&j<n?.809:0
    for(let i=0;i<5;i++){
      const y=top-2.925-i*4.177
      pts.push([k,y],[k+shift,y-.787],[k+shift,y-2.11],[k,y-2.897])
    }
    pts.push([k,foot-.08])
    for(let i=1;i<pts.length;i++){
      const [p,y]=pts[i-1]
      let [q,z]=pts[i]
      const start=y-lower(p),stop=z-lower(q)
      if(start<=0)break
      if(stop<0){
        const t=start/(start-stop)
        q=p+(q-p)*t
        z=y+(z-y)*t
      }
      const x=at(p),u=at(q)
      const A=e.at(x,y,.157),B=e.at(u,z,.157),C=e.at(u,z,-depth),D=e.at(x,y,-depth)
      f.face(ribs,A,B,C,D)
      f.face(i%4===2?0x475663:0x222c34,D,C,B,A)
      if(!f.coarse)f.strip(A,B,.089,steel,e.n,25)
      if(stop<0)break
    }
  }
}

function plant(f){
  // Rooftop ventilation, two banks of flues and the open north atrium.
  f.box(-22.68,91.63,-19.68,10.164,1.802,24.762,zinc,silver)
  for(const u of [-28.13,-17.604])f.box(u,91.55,-19.82,.572,3.683,25.112,silver)
  for(const u of [-36.112,-8.257]){
    duct(f,u,-14.448,95.302,4.047,16.803,.582,zinc)
    if(f.far)continue
    for(let i=0;i<10;i++)stack(f,u+(i%2-.5)*1.27,-7.224-3.1*(i>>1),95.831,98.659,.317)
  }
  f.box(-23.22,95.381,-35.23,32.264,1.364,6.684,0xecba35,0xe3b13a)
  if(!f.coarse)for(let i=0;i<5;i++){
    f.box(-22.7,93.293,-8.129-5.272*i,10.46,1.641,.203,steel)
    f.box(-22.7,93.847,-8.129-5.272*i,10.53,.308,.302,ivory)
  }
}

function tower(f){
  const base=71.08,screen=91.617,head=96.583
  const plan=rectangle(-44.58,-37.811,-.093,.35)
  const [lab,east,back,west]=walls(f,plan)
  lab.pane(0,lab.w,base,screen,-.041,0x3b6175,26,5,0,33)
  for(let i=0;i<5;i++){
    const y=base+4.1074*(i+1)
    lab.panel(0,lab.w,y-1.056,y+.354,.028,lightBlue,25)
    lab.panel(0,lab.w,y-1.051,y-.984,.047,black)
  }
  lab.panel(0,lab.w,screen,head,0,0x697d84,25)
  if(!f.far){
    const w=lab.w/26
    for(let i=0;i<26;i++){
      const a=i*w
      lab.panel(a+.083,a+w*.58,screen+.305,head-.168,.031,0x8ba4ad,25)
      lab.bar(a,screen,a,head,.158,.096,silver,.307)
      if(!f.coarse){
        for(const u of [a+.486,a+1.143]){
          lab.panel(u-.053,u+.053,screen+.281,head-.119,.073,slate)
          for(let j=1;j<6;j++){
            const y=base+4.1074*j
            lab.panel(u-.021,u+.021,y-.969,y+.277,.052,0x5a6b72)
          }
        }
      }
    }
    lab.bar(0,head,lab.w,head,.022,.242,silver)
  }
  for(const side of [east,west]){
    side.pane(0,side.w,base,screen,-.029,0x3a515e,19,5,1,27)
    side.panel(0,side.w,screen,head,-.015,copper)
    for(const [a,b,col] of [[0,7.27,rose],[26.17,29.915,copper],[31.414,side.w,oxide]]){
      side.panel(a,b,base+2.726,head,.071,col,22)
      if(!f.coarse){
        for(let v=a;v<b;v+=.523)side.panel(v,v+.028,base+2.72,head,.086,0x623530)
        for(let i=1;i<6;i++){
          const y=head-i*4.112
          side.panel(a,b,y-.029,y+.029,.088,0x533e39)
        }
      }
    }
    for(let i=0;i<13;i++){
      const u=7.56+i*1.541
      const dx=i<8?.836:.432
      side.bar(u,base+2.814,u,head,dx*.5,.216,0x50393a,dx)
    }
  }
  back.panel(0,back.w,base,head,0,oxide,22)
  back.pane(8.472,back.w-9.437,base,head-1.3,.097,tealBlue,19,6,1,63)
  const roofY=95.401
  // Leave the lower skylight inset open between plant decks.
  for(const [l,a,r,b] of [[-44.58,-37.8,-28,-.073],[-17.59,-37.8,-.092,0],[-28,-7.119,-17.59,0],[-28,-37.8,-17.59,-32.264]]){
    f.box((l+r)/2,91.56,(a+b)/2,r-l,roofY-91.56,b-a,steel,zinc)
  }
  roof(f,plan,91.612,slate)
  f.box(-49.054,44.625,-34.017,9.438,51.715,7.911,copper)
  plant(f)
}
const tealBlue=0x3c5968
export function science302(f){
  const [front,side,back,westWall]=walls(f,south)
  const ring=[[-44.69,edge(-44.69)-.84],...wedge,[-1.05,-38],[-44.69,-38]]
  for(const e of walls(f,ring).slice(3)){
    e.panel(0,e.w,37.917,foot,-.042,oxide,22)
  }
  entry(f)
  roof(f,south,foot-.117,0x443b36,true)
  const panels=[[-45.72,edge(-45.72)],[1.21,edge(1.21)],[1.21,-37.85],[-45.72,-37.85]]
  roof(f,panels,70.486,0x868783)
  for(const e of [front,side,back,westWall]){
    e.panel(0,e.w,70.504,top,.029,slate)
    e.bar(0,top,e.w,top,.039,.093,silver,.232)
  }
  back.panel(0,back.w,foot,top,0,copper,22)
  side.panel(31.57,side.w,foot,top,0,rose,22)
  side.pane(35.328,46.595,foot,top,.061,tealBlue,9,5,1,53)
  if(!f.far)for(let j=0;j<10;j++){
    const p=35.104+1.334*j
    side.bar(p,foot,p,top,.265,.181,0x442e30,.72)
  }
  westWall.pane(0,westWall.w,foot,top,0,glass,21,5,1,42)
  curtain(f,front,false)
  curtain(f,side,true)
  f.box(-23.168,70.445,-18.51,42.741,.732,36.53,black)
  tower(f)
}
