// The former students' wing and its open link back through Old Arts.
// The cloister and the later teaching rooms have a separate survey axis.
import {axis,bay,front,cap,pale,cut,reveal,dress,iron} from './university-clock-plan.js'
import {arch,pane} from './university-clock-window.js'

const theta=.762,c=Math.cos(theta),s=Math.sin(theta)
const wall=0xd3c9b8,clay=0x8d4937,slate=0x555656,tin=0x938f84
const eave=47.336,ridge=49.61
const pi=Math.PI,angle=theta-.36765
const local=(x,z)=>[(x-1770.8)*c+(z+651.6)*s,-(x-1770.8)*s+(z+651.6)*c]
function facet(b,u=0,v=0,yaw=0){
  const [a,h]=axis(1770.8+u*c-v*s,-651.6+u*s+v*c)
  return bay(b,a,h,angle+yaw)
}

// The dark faceted panes have fine white leadwork at the top and bottom
// of each opening. Casement subdivisions are reserved for walking range.
function windowBay(f,x,w,foot,head,{pointed=true,diamond=false,door=false}={}){
  const h=pointed?.237:0,glass=head-h
  pane(f,x,w,foot,glass,.035,Math.abs(Math.round(f.u*2+x*9+foot*7))%41,false)
  if(f.far)return
  const half=w*.5
  if(pointed)arch(f,x,glass,w,.237,.134,.144,cut,0x403d3b)
  for(const s of [-1,1]){
    f.post(x+s*(half+.059),foot-.093,glass+.019,.156,.14,pale)
    if(!f.coarse)f.post(x+s*(half-.016),foot-.042,glass,.045,.098,cap,.044)
  }
  f.string(x-half-.138,x+half+.138,foot-.093,foot,.168,cut)
  if(f.coarse)return
  const n=door?2:w>1.6?3:2
  const pitch=w/n
  for(let k=1;k<n;k++)f.post(x-half+pitch*k,foot,glass+.029,.054,.093,pale,.041)
  if(diamond){
    for(const sign of [-1,1]){
      for(let y=foot+.096;y+.455<glass;y+=.45)
        f.rod([[x-sign*half,y],[x+sign*half,y+.438]],.023,.078,cap,.023)
    }
    return
  }
  const low=door?foot+.061:foot+.013
  for(let k=0;k<n;k++){
    const mid=x-half+pitch*(k+.5),d=pitch*.481
    for(const s of [-1,1])for(const [end,fall] of [[glass,-.172],[low,.185]]){
      f.rod([[mid,end],[mid+s*d,end+fall]],.029,.081,cap,.03)
    }
    if(door)f.post(mid+(k?-.313:.313),foot+.844,foot+1.237,.034,.151,tin)
  }
}

function longWall(b,a,h,v,side,count,start=38.87,limit=eave){
  const f=facet(b,(a+h)*.5,v,side<0?pi:0)
  const l=(a-h)*.5,r=-l
  f.plane(wall,l,r,start,limit,0,true,.746)
  f.string(l,r,limit-.049,limit+.101,.082,pale,-.219)
  if(!f.far)f.string(l,r,39.341,39.563,.068,reveal)
  const pitch=(h-a)/count
  for(let i=0;i<count;i++){
    const x=l+pitch*(i+.5),w=Math.min(1.829,pitch-.428)
    windowBay(f,x,w,40.327,42.557,{pointed:false})
    if(limit>=47)windowBay(f,x,w,43.92,46.468)
  }
  return f
}

function gableEnd(b,u,side){
  const f=facet(b,u,8.609,side>0?-front:front)
  const l=-8.718,r=-l,peak=ridge+.342
  f.plane(wall,l,r,38.693,eave,.012,true,.711)
  f.stone(wall,[[-4.948,eave-.014],[4.948,eave-.014],[0,peak]],.015)
  for(const s of [-1,1]){
    f.rod([[0,peak],[s*4.95,eave]],.139,.061,pale,.203)
    f.string(Math.min(s*r,s*4.934),Math.max(s*r,s*4.934),eave-.071,eave+.097,.119,pale,-.138)
  }
  for(let i=-2;i<=2;i++){
    const x=i*2.859
    if(side<0&&i<-1)continue
    const w=Math.abs(i)<2?1.893:1.769
    windowBay(f,x,w,40.408,42.578,{pointed:false})
    windowBay(f,x,w,44.037,46.608)
  }
}

// Two shallow-projecting stair towers on the Old Barracks Lawn facade.
function stairTower(b,u){
  const f=facet(b,u,-2.423,pi)
  const half=2.858,height=50.316
  f.plane(wall,-half,half,38.963,height,0,true,.685)
  f.plane(cut,-1.914,1.914,39.012,height+.535,.239,true,.752)
  f.plane(wall,-1.296,1.296,39.018,height+.668,.37,true,.738)
  f.string(-1.327,1.327,height+.605,height+.749,.42,dress,.198,true)
  f.string(-half-.052,half+.049,height-.043,height+.11,.092,pale,-.443,true)
  for(const s of [-1,1]){
    const side=facet(b,u+s*half,.213,s>0?-front:front)
    side.plane(wall,-2.655,2.655,38.99,height,0,true,.763)
    side.string(-2.679,2.679,height-.05,height+.096,.078,pale,-.174)
    if(f.coarse)continue
    f.post(s*1.927,39.116,height+.548,.079,.244,dress,.004)
    f.post(s*1.276,39.116,height+.663,.087,.39,dress,.203)
  }
  f.box(0,height-.617,-2.581,5.698,.511,5.408,cut,0xb8b6ac)
  const back=facet(b,u,2.977)
  back.plane(wall,-half,half,47.086,height,0,true)
  back.string(-half,half,height-.055,height+.11,.079,pale,-.11)
  const light=facet(b,u,-2.811,pi)
  for(const [a,h] of [[41.843,43.159],[43.826,46.979]]){
    light.plane(pale,-.715,.715,a-.411,h+.212,0)
    windowBay(light,0,.947,a,h,{diamond:true})
    light.stone(slate,[[-.467,a],[0,a-.29],[.467,a]],.047)
    for(const s of [-1,1])light.rod([[0,a-.334],[s*.497,a]],.113,.076,pale)
  }
}

function lectureRoof(f){
  for(const side of [-1,1]){
    const u=side<0?40.798:5.377,v=side<0?5.377:40.798
    const z=7.194+side*5.013
    f.tile(clay,[u,47.049,z],[v,47.049,z],[v,ridge,7.194],[u,ridge,7.194])
  }
  f.line([5.394,ridge,7.194],[40.731,ridge,7.194],.171,clay,.173)
  for(const [a,h] of [[5.377,16.084],[29.718,40.796]]){
    f.box((a+h)*.5,46.663,14.529,h-a,.337,5.267,wall,tin)
    const mid=(a+h)*.5
    for(const [u,v,y,t] of [[a+1.01,mid,46.976,48.234],[mid,h-1.03,48.234,46.976]])
      f.tile(clay,[u,y,10.292],[u,y,16.184],[v,t,16.184],[v,t,10.292])
  }
  f.box(22.736,46.955,12.129,5.794,3.324,2.362,wall,cut)
  for(const [a,h,v] of [[5.39,18.55,.101],[18.55,27.255,1.896],[27.255,40.796,.101]])
    f.box((a+h)*.5,46.659,(v+2.781)*.5,h-a,.419,2.781-v,wall,clay)
  if(f.coarse)return
  for(const u of [6.91,9.74,12.57,20.403,22.774,25.217,34.316,36.917,39.687])
    f.line([u,47.161,2.123],[u,49.368,6.731],.052,tin)
}
// Solid spandrels under the hood moulds. The small reveal at the
// underside of each curve traps light at the edge of the opening.
function spandrel(f,x,w,base,t,d,rise,depth){
  const n=f.coarse?1:3
  function station(i){
    const q=i/n,t=Math.abs(q),h=base+rise*(1-t**1.343)
    return [x+.5*w*q*(.92+.08*t),h,d]
  }
  let a=station(-n)
  for(let i=1-n;i<=n;i++){
    const c=station(i)
    f.face(cut,a,c,[c[0],t,d],[a[0],t,d])
    if(!f.coarse)f.face(reveal,[a[0],a[1],d-depth],[c[0],c[1],d-depth],c,a)
    a=c
  }
}

function arcade(b){
  const end=facet(b,22.918,-.041,pi)
  end.plane(wall,-4.419,4.419,42.712,44.085,.038,true,.741)
  end.string(-4.419,4.419,44.037,44.208,.113,pale,-.214)
  const recess=facet(b,22.918,1.813,pi)
  recess.plane(cut,-4.464,4.464,39.113,47.387,0)
  recess.string(-4.449,4.449,47.267,47.456,.097,pale)
  for(const sign of [-1,1]){
    const f=facet(b,22.918+4.376*sign,.899,sign>0?front:-front)
    f.plane(wall,-.963,.963,39.413,47.368,0,true,.714)
    f.string(-1.055,.951,47.246,47.487,.102,pale)
  }
  // Three open arches. The first metre of their shadowed reveals
  // belongs to the pedestrian passage; wall collision starts behind it.
  const w=8.776/3
  for(let i=0;i<3;i++){
    const x=(i-1)*w
    windowBay(recess,x,2.083,43.757,46.681)
    windowBay(recess,x,1.992,39.732,42.257,{door:true})
    if(end.far)continue
    spandrel(end,x,w,42.179,42.744,.019,.517,.393)
    arch(end,x,42.17,w-.231,.51,.124,.167,pale)
    if(!end.detail)continue
    for(const s of [-1,1])end.rod([[x,42.707],[x+s*1.29,42.21]],.075,.203,cap)
  }
  for(let k=0;k<=3;k++){
    const x=(k-1.5)*w
    end.post(x,39.231,42.266,.294,.197,pale,-.291)
    end.string(x-.227,x+.228,42.103,42.266,.253,pale,-.281,true)
    if(!end.coarse)end.post(x,39.369,41.997,.089,.242,dress,.187)
  }
  end.box(0,39.046,-.841,8.735,.674,2.153,slate,0xaba597)
  end.box(0,42.669,-.911,8.785,1.436,1.841,wall,cut,true)
}

function cloakWall(f,g,gate){
  const n=5,l=-7.625,w=-l*2/n
  const wallH=43.956,top=47.372,beam=46.019
  const opening=gate<0?3:1
  const offset=gate<0?-.05:.782
  for(let k=0;k<n;k++){
    const x=l+w*(k+.5)+offset
    const a=k===0?-8.031:x-w*.5,h=k===n-1?Math.max(8.031,x+w*.5):x+w*.5
    if(k!==opening){
      f.plane(wall,a,h,40.147,wallH,0,true,.557)
      f.string(a,h,wallH-.036,wallH+.076,.083,dress,-.38,true)
      if(!f.coarse){
        g.plane(reveal,-h,-a,42.914,wallH,.367,true)
        f.string(a,h,42.591,42.839,.087,reveal)
      }
    }
    f.plane(wall,a,h,beam,top,0,true,.694)
    f.string(a,h,top-.043,top+.103,.093,pale,-.289)
    spandrel(f,x,w,beam-.464,beam+.092,-.011,.488,.374)
    arch(f,x,beam-.461,w-.313,.488,.04,.113,dress)
    if(f.coarse)continue
    g.plane(cut,-h,-a,beam,top,.304)
    spandrel(g,-x,w,beam-.464,beam+.092,.287,.488,.049)
    arch(g,-x,beam-.461,w-.313,.488,.318,.113,dress)
    f.string(a,h,46.848,46.952,.093,cut,-.103)
    for(const s of [-1,1]){
      const u=x+w*.421*s
      f.rod([[u,45.559],[x+.708*s,45.892],[x,46.093]],.079,.138,pale)
    }
  }
  if(f.far)return
  for(let k=0;k<=n;k++){
    const x=l+w*k+offset
    f.post(x,40.01,47.126,.379,.177,cut,-.39)
    f.post(x,42.641,46.47,.29,.274,wall,-.079)
    if(f.coarse)continue
    f.string(x-.239,x+.239,45.488,45.667,.316,dress,-.419,true)
    f.string(x-.227,x+.227,43.926,44.067,.327,dress,-.419,true)
    f.insert(x,46.363,.119,.116,.302,iron)
  }
}

const eastToe=5.722,eastFinish=4.409,link=43.041,linkStart=-10.497,linkEnd=5.441
const linkMid=(linkStart+linkEnd)*.5
function cloister(b){
  const f=facet(b)
  // Link passage, asymmetric docking against the transept walls.
  const span=linkEnd-linkStart
  f.box(linkMid,41.279,1.916,span,link-41.279,5.09,wall,tin)
  f.box(linkMid,46.045,1.916,span,.541,5.128,reveal,tin,true)
  cloakWall(facet(b,linkMid,-.563,pi),facet(b,linkMid,-.563),-1)
  cloakWall(facet(b,linkMid,4.4),facet(b,linkMid,4.4,pi),1)
  if(f.far)return
  const count=4,tread=(eastToe-eastFinish)/count
  for(let i=0;i<count;i++){
    const v=eastToe-(i+.5)*tread
    const h=42.265+(i+1)*.194
    f.box(-4.78,h-.314,v,2.808,.314,tread+.006,slate,0xaaa594)
    if(!f.coarse)f.box(-4.78,h-.027,v+tread*.48,2.81,.032,.067,reveal,dress)
  }
  // Oak doors where the link enters the Common Rooms.
  const doors=facet(b,5.34,1.971,front)
  doors.plane(cut,-2.548,2.548,41.033,46.574,0)
  windowBay(doors,0,2.482,43.043,45.426,{door:true})
}

function commonRoom(b){
  const f=facet(b)
  gableEnd(b,5.386,-1)
  gableEnd(b,40.789,1)
  longWall(b,5.36,16.084,17.324,1,4)
  longWall(b,29.682,40.812,17.324,1,4)
  longWall(b,16.079,19.873,12.491,1,1)
  longWall(b,25.64,29.728,12.544,1,1)
  longWall(b,5.371,12.885,-.036,-1,3)
  longWall(b,32.901,40.793,-.033,-1,3)
  for(const s of [-1,1]){
    const f=facet(b,s<0?16.078:29.736,14.902,s<0?-front:front)
    f.plane(wall,-2.429,2.429,39.53,eave,0,true,.641)
    f.string(-2.419,2.419,eave-.086,eave+.116,.091,dress)
    windowBay(f,0,2.012,40.571,42.809)
    windowBay(f,0,2.021,43.804,46.738)
  }
  const projection=facet(b,22.736,13.384)
  projection.plane(wall,-2.914,2.914,39.492,50.363,0,true,.762)
  projection.string(-2.916,2.916,50.258,50.468,.118,pale)
  for(const s of [-1,1])for(const start of [40.526,43.908])
    windowBay(projection,1.495*s,1.576,start,start+2.347)
  for(const u of [15.691,30.134])stairTower(b,u)
  lectureRoof(f)
  arcade(b)
  cloister(b)
}

export function eastWing(b,m){
  if(m.id!==3972946)return m.id===3972944
  commonRoom(b)
  return true
}

// Access from the north path is nearly level. Four treads connect
// down to the lawn path on the south side of the cloister.
const near=(x,z)=>x>1746&&x<1797&&z> -664&&z< -618
export function eastArcade(id,x,z,r=.218){
  if(id===3972944)return true
  if(id!==3972946)return false
  const [u,v]=local(x,z)
  if(u<5.328-r)return true
  return u>18.663+r&&u<27.17-r&&v<1.762-r
}

export function eastFloor(x,z){
  if(!near(x,z))return null
  const [u,v]=local(x,z)
  if(u>linkStart&&u<=linkEnd&&v>=-.779&&v<=4.456)return link
  if(Math.abs(u+4.78)<1.399&&v>4.456&&v<=eastToe)
    return 42.265+.194*Math.min(4,Math.floor(4*(eastToe-v)/(eastToe-eastFinish))+1)
  if(u>18.663&&u<27.17&&v>=-.174&&v<=1.804)return 39.72
  return null
}

export function eastBlocked(x,z,r=.218){
  if(!near(x,z))return false
  const [u,v]=local(x,z)
  if(u>linkStart-r&&u<linkEnd+r){
    if(Math.abs(v+.481)<.28+r&&Math.abs(u+5.528)>1.278-r)return true
    if(Math.abs(v-4.319)<.28+r&&Math.abs(u+4.796)>1.278-r)return true
    if(Math.abs(u-5.367)<r+.033&&v<4.343&&v>-.56)return true
  }
  if(Math.abs(v+.012)<.249+r&&u>18.18&&u<27.659)
    return Math.abs((u-18.53)/2.925-Math.round((u-18.53)/2.925))*2.925<.164+r
  return false
}
