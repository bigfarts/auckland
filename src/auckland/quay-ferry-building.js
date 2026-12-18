// Ferry Building, 99 Quay Street. The survey gives the outside corners,
// lantern, eaves and roof ridge. Spacings and storeys are fitted to the
// built north and west elevations and the restoration photographs.
// https://www.tournament.co.nz/flagship-buildings/the-ferry-building
// https://www.resene.co.nz/archspec/products/Auckland_ferry_building2013.htm
import {frame} from './architecture-frame.js'
import {ferryHouse as site} from './quay-clock.js'
import {clockTower} from './quay-clocktower.js'
import {stone,cream,trim,sill,soot,brick,arch,course,panel,sash,pediment,pane,column,fanlight,hipTiles} from './quay-stonework.js'

const half=site.width*.5,depth=site.depth*.5
const limestone=0xcc905c,track=0x4d463e,lead=0x313437,iron=0x485358
const eave=21.93,ridge=24.284,crest=20.453
const width=i=>i%2?depth:half
const sides=[-1,1],centre=[-12.02,-6.01,0,6.01,12.02]
const roofColour=0x8e4c3d

function roof(b,f){
  const w=half+.463,d=depth+.341
  const a=[-w,eave,d],c=[w,eave,d],g=[w,eave,-d],p=[-w,eave,-d]
  const l=[-half+6.948,ridge,0],r=[half-6.948,ridge,0]
  const tiles=hipTiles(b,f,site,roofColour)
  tiles(a,c,r,l);tiles(c,g,r);tiles(g,p,l,r);tiles(p,a,l)
  f.box(0,eave-.272,0,2*w,.272,2*d,0x763a2e,track,true)
  for(const q of sides){
    const start=-q*half,end=q*half,z=q*(depth-.109)
    const lower=crest-.117,h=eave-.251
    f.glass(0x656868,0,39,1,[start,lower,z],[end,lower,z],[end,h,z],[start,h,z])
    const x=q*(half-.108),u=q*depth
    f.glass(0x626769,0,11,1,[x,lower,u],[x,lower,-u],[x,h,-u],[x,h,u])
  }
  if(f.far)return
  for(const [u,v] of [[a,l],[p,l],[g,r],[c,r],[l,r]])f.line(u,v,.127,0x764331)
  for(const q of sides){
    const z=q*(depth-.083)
    for(let i=0;i<=39;i++){
      const x=(i/39-.5)*site.width
      f.line([x,crest,z],[x,eave-.211,z],.055,track)
    }
    if(b.level<2){
      const x=q*(half-.073)
      for(let j=0;j<=11;j++){
        const v=(j/11-.5)*site.depth
        f.line([x,crest,v],[x,eave-.227,v],.065,track)
      }
    }
  }
}
function distant(b,f){
  f.box(0,-.741,0,site.width,6.174,site.depth,limestone)
  f.box(0,5.41,0,site.width,15.008,site.depth,brick)
  for(const [y,t,d,col] of [[5.339,.31,.56,trim],[13.871,.581,1.494,stone],[18.168,.473,.904,stone],[20.192,.231,.811,stone]]){
    f.box(0,y,0,site.width+d,t,site.depth+d,col)
  }
  for(let i=0;i<4;i++){
    const n=width(i),z=width(i+1)+.035,c=Math.cos(i*Math.PI*.5),s=Math.sin(i*Math.PI*.5)
    const p=(x,y,v=z)=>[c*x-s*v,y,s*x+c*v]
    const row=(a,h,m,k,col)=>f.glass(col,k,m,k===4?2:1,p(-n+.304,a),p(n-.304,a),p(n-.304,h),p(-n+.304,h))
    row(.153,4.942,i%2?3:11,16,0x5c534b)
    row(5.786,13.697,i%2?3:13,4,0xb76c47)
    row(14.826,18.098,i%2?3:13,8,brick)
    const refs=i%2?[-3.13,-2.06,2.06,3.13]:[-23.154,-15.03,-9.067,-3.01,3.01,9.067,15.03,23.154]
    for(const u of refs)f.face(trim,p(u-.41,5.392,z+.198),p(u+.41,5.392,z+.198),p(u+.41,13.964,z+.198),p(u-.41,13.964,z+.198))
    for(const u of i%2?[0]:[-19.092,19.092]){
      const w=i%2?2.301:4.401
      const q=(j,r)=>p(u+(w+r)*Math.cos(Math.PI*j/8),14.348+(2.591+r)*Math.sin(Math.PI*j/8),z+.384)
      for(let j=0;j<8;j++)f.face(stone,q(j,0),q(j,.482),q(j+1,.482),q(j+1,0))
    }
  }
  f.box(0,5.251,-depth-1.513,46.508,.228,3.21,iron)
}
function dress(b,x,y,z,w,h,style,seed=1){
  // Timber sash recessed behind a worked sandstone reveal.
  const tone=style===3?trim:stone
  panel(b,x,y-.097,z-.019,w+.309,h+.231,sill)
  sash(b,x,y,z+.016,w,h,seed)
  for(const q of sides)course(b,x+q*(w*.5+.081),y-.055,z+.139,.16,h+.133,.159,tone)
  course(b,x,y-.14,z+.206,w+.512,.173,.248,trim)
  course(b,x,y+h+.032,z+.188,w+.39,.134,.224,tone)
  if(b.level===2&&style===0)return
  if(style===1){
    arch(b,x,y+h+.06,z+.293,w*.548,.493,.221,.263,tone)
    panel(b,x,y+h-.037,z+.312,.247,.421,tone)
  }else if(style===2)pediment(b,x,y+h+.186,z+.266,w*.771,.569)
  else{
    course(b,x,y+h+.182,z+.197,w+.632,.112,.227,tone)
    if(!b.level)for(const q of sides)b.box(x+q*w*.486,y-.239,z+.134,.168,.278,.173,stone)
  }
}
function wallCourses(b,n){
  // The horizontal joints are behind the stone window surrounds.
  if(b.level<2){
    panel(b,0,-.62,.025,n*2,1.624,0x665f57,'archBlock')
    course(b,0,.93,.181,n*2+.143,.176,.205,0x816f5e)
    for(let k=0;k<8;k++)panel(b,0,1.186+k*.514,.021,n*2,.023,soot)
  }
  for(const [y,h,d,col] of [[5.101,.224,.242,stone],[5.325,.194,.438,trim],
    [13.266,.216,.352,trim],[13.464,.389,.445,stone],[13.83,.247,.574,sill],
    [14.047,.314,.787,trim],[14.354,.186,.91,stone],[17.968,.338,.454,stone],
    [18.241,.222,.523,trim],[18.479,.213,.34,stone],[20.166,.316,.468,stone]]){
    course(b,0,y,d,2*n+1.443*d,h,d+.004,col)
  }
  if(b.level<2){
    const m=Math.floor(n/.284)
    for(let k=0;k<m;k++){
      const u=2*n*((k+.5)/m-.5)
      if(!b.level)b.box(u,13.941,.586,.236,.263,.213,stone)
      else panel(b,u,13.836,.69,.261,.231,stone)
    }
  }
}
// A shop and its arched transom form one opening. Give both the same
// vertex coordinates in the room shader, so stock, clerestory mullions
// and the lighting schedule continue across the springing line.
function shopWindow(b,x,r,z,y,up,rise,salt,door){
  const m=door?Math.max(2,Math.ceil(2*r/1.546)):1
  const u=door?16*512:0,v=door?((salt&15)*64+m)*128:0
  const id=door?'urbanGlass':'housePane',tone=door?0x384652:0x3c4146
  const coord=p=>[u+m*(.5+.5*(p[0]-x)/r),v+(p[1]-y)/(up+rise-y)]
  const a=[x-r,y,z],c=[x+r,y,z],d=[x+r,up,z],e=[x-r,up,z]
  b.face(id,tone,a,c,d,e,[...coord(a),...coord(c),...coord(d),...coord(e)])
  const n=b.level>1?8:14,p=[x,up,z]
  const at=j=>[x+r*Math.cos(Math.PI*j/n),up+rise*Math.sin(Math.PI*j/n),z]
  for(let j=0;j<n;j++){
    const a=at(j),c=at(j+1)
    b.face(id,tone,p,a,c,null,[...coord(p),...coord(a),...coord(c)])
  }
}
function roundDoor(b,x,w,up,rise,door=true,salt=1){
  const z=.196
  const trim=0xc78f5e
  const r=w*.5
  shopWindow(b,x,r,z,door?.119:1.212,up,rise,salt,door)
  if(!door)sash(b,x,1.212,z,w,up-1.22,salt,false)
  fanlight(b,x,up,z,r,rise,door?track:cream,false)
  arch(b,x,up,z+.292,r,rise,.282,.345,trim)
  if(b.level>=2)return
  for(const q of sides)course(b,x+q*(r+.073),door?.086:1.202,z+.18,.198,up-(door?.083:1.198),.204,trim)
  course(b,x,up-.082,z+.144,w+.067,.174,.261,door?track:stone)
  course(b,x,up+rise-.097,z+.329,.326,.514,.339,stone)
  if(!door)course(b,x,1.086,z+.182,w+.411,.175,.291,trim)
  if(door&&b.level===0){
    course(b,x,.033,z+.358,w+.077,.125,.447,0x8b8175)
    const count=Math.ceil(w/1.596)
    for(let j=1;j<count;j++)b.box(x+w*(j/count-.5),up*.5,z+.086,.097,up,.085,track)
    for(const s of sides)b.box(x+.127*s,1.103,z+.142,.031,.426,.033,0xb8ac85,'metal')
  }
}
function eyebrow(b,x,north){
  const half=4.207
  for(const q of sides){
    const u=x+q*half
    b.box(u,10.048,.212,.877,8.941,.505,stone)
    if(!b.level)for(let j=0;j<17;j++)panel(b,u,5.648+j*.449,.478,.87,.021,sill)
    course(b,u,13.692,.809,1.441,.466,.808,stone)
    course(b,u,14.105,.981,1.547,.425,.993,trim)
    course(b,u,14.686,.419,1.047,5.521,.418,stone)
  }
  panel(b,x,5.571,.051,7.162,8.003,north?stone:brick,north?'plaster':'archBrick')
  panel(b,x,14.583,.093,8.117,5.651,limestone,'plaster')
  arch(b,x,14.4,.911,4.489,2.796,.362,.811,stone,true)
  if(b.level<2)arch(b,x,14.458,1.065,4.736,3.024,.127,.321,trim)
  if(north){
    for(const q of [-1,0,1]){
      const w=q?1.201:1.81
      dress(b,x+q*1.698,5.932,.312,w,2.566,0,q+36)
      dress(b,x+q*1.698,10.288,.319,w,2.201,0,q+41)
    }
    pediment(b,x,13.034,.414,1.365,.606)
    sash(b,x,14.807,.347,2.594,1.284)
    fanlight(b,x,16.091,.348,1.295,.525)
  }else{
    dress(b,x,5.763,.281,1.747,2.739,2)
    sash(b,x,10.401,.198,1.918,1.783)
    fanlight(b,x,12.184,.193,.963,.822)
    arch(b,x,12.184,.436,.982,.832,.183,.328,stone)
    dress(b,x,14.884,.286,1.514,1.378,0)
    for(const q of sides)column(b,x+q*2.01,.455,5.551,13.872,.398)
  }
}


function balcony(b){
  // Restaurant terrace facing the ferry berths. The lightweight canopy
  // covers the five centre bays, behind the original iron edge rail.
  b.box(0,5.169,1.951,46.398,.236,3.798,0x667177)
  b.box(0,5.121,3.816,46.593,.151,.164,lead)
  b.box(0,8.924,1.864,30.693,.242,3.682,0x383735)
  const stands=[-23.094,-15.061,-9.015,-3.005,3.005,9.015,15.061,23.094]
  for(const x of stands){
    b.box(x,2.492,3.723,.178,5.201,.179,iron)
    b.hit(x,3.723,.172,.177)
    if(Math.abs(x)<16)b.box(x,7.165,3.571,.091,3.653,.101,lead)
    if(b.level<2){
      b.box(x,4.921,3.748,.336,.182,.345,track)
      b.box(x,.229,3.729,.298,.593,.294,track)
      b.line(x,4.298,3.72,x,5.066,2.796,.103,.105,iron)
    }
  }
  if(b.level===2)return
  for(const y of [5.429,5.682,6.419])b.box(0,y,3.823,46.139,.063,.081,lead)
  for(const q of sides){
    b.box(23.121*q,6.43,2.075,.067,.063,3.547,lead)
    for(const x of [15.19,22.996]){
      b.pipe([q*x,5.308,3.846],[q*x,7.701,3.846],.047,iron,'paint',.034,8)
      b.pipe([q*x,7.604,3.846],[q*x,7.807,3.846],.133,0xf4e9d4,'archSign',.107,8)
    }
  }
  for(let j=0;j<39;j++)b.box((j-19)*1.21,5.893,3.828,.069,1.181,.071,lead)
  for(let j=-4;j<=4;j++)b.box(j*3.552,8.766,1.901,.118,.087,3.701,iron)
  if(!b.level){
    for(let j=0;j<230;j++)b.box((j-114.5)*.2,5.972,3.821,.019,.848,.033,iron)
    const silver=0x9a9d9a
    for(let j=-9;j<=9;j++){
      const x=j*2.224
      b.pipe([x,5.314,2.207],[x,6.047,2.207],.078,silver,'paint',.068,6)
      b.box(x,6.078,2.207,.944,.088,.843,0xb9b6a4)
      for(const q of sides){
        b.box(x+q*.724,5.769,2.207,.485,.078,.485,0x554f4b)
        b.box(x+q*.925,6.021,2.207,.072,.493,.485,0x554f4b)
        for(const r of sides)b.box(x+q*.802,5.561,2.207+r*.179,.047,.459,.05,track)
      }
    }
  }
}
function groundEntry(b){
  for(const q of sides){
    const x=q*1.461
    b.box(x,1.688,.464,.517,3.717,.928,limestone,'plaster')
    if(!b.level)for(let i=0;i<7;i++)b.box(x,.25+i*.493,.577,.691,.351,.934,stone)
  }
  b.box(0,3.128,1.419,3.729,.194,2.519,lead)
  b.box(0,3.212,2.652,3.843,.424,.117,0x29292a)
  if(b.level>=2)return
  b.label('HARBOURSIDE',0,3.222,2.722,3.438,.372,0xf6f5e8,0x29292a,'shop')
  for(const q of sides){
    b.at(1.853*q,3.192,1.392,q*Math.PI*.5,()=>{
      b.box(0,0,0,2.461,.417,.084,0x29292a)
      b.label('OCEAN BAR GRILL',0,0,.051,2.362,.319,0xf4e8ce,0x29292a,'shop')
    })
    b.line(1.773*q,3.396,2.477,1.773*q,4.627,.34,.034,.036,track)
  }
}
function longSide(b,north){
  wallCourses(b,half)
  for(const q of sides){
    const x=q*19.092
    eyebrow(b,x,north)
    roundDoor(b,x,6.734,1.746,2.757,true,34+q)
    roundDoor(b,q*27.84,3.424,2.318,1.675,true,65+q)
    dress(b,q*27.978,14.687,.131,1.626,2.672,0,q+26)
    for(const t of sides){
      const u=q*27.978+t*1.431
      dress(b,u,5.908,.169,1.25,2.842,0,q+35)
      dress(b,u,10.416,.167,1.269,2.224,0,t+42)
    }
    for(const u of [25.117,30.95]){
      course(b,q*u,5.577,.339,.61,7.792,.421,stone)
      course(b,q*u,14.557,.353,.654,3.441,.386,stone)
    }
    for(const u of [2.587,3.463,8.565,9.448,14.217]){
      column(b,u*q,.411,5.531,13.342,.321)
      course(b,u*q,14.558,.318,.522,3.532,.359,stone)
    }
  }
  for(const [j,x] of centre.entries()){
    const main=!north&&j===2
    roundDoor(b,x,north?4.657:main?2.789:3.635,north?2.122:2.273,north?1.861:1.783,north||main,j+31)
    dress(b,x,5.824,.212,1.851,2.759,main?2:1,j+41)
    dress(b,x,10.105,.214,1.799,2.532,0,j+52)
    dress(b,x,14.699,.153,1.473,2.38,0,j+59)
  }
  for(const x of [...centre,-27.78,27.78])for(const q of sides){
    panel(b,x+q*2.477,18.541,.173,.878,1.764,stone)
  }
  if(north){
    balcony(b)
    if(b.level<2)b.label('THE FERRY BUILDING',0,13.573,.458,6.716,.299,0xe2d5b3,0xa7733f,'shop')
  }else{
    groundEntry(b)
    pediment(b,0,19.13,.862,4.166,1.809)
    if(b.level<2){
      for(const q of sides)course(b,q*3.222,14.576,.593,.914,4.596,.591,stone)
      arch(b,0,15.186,.569,1.98,2.246,.278,.326)
    }
  }
}
function bullseye(b){
  const cy=11.391,z=.257,r=.827
  const n=b.level===2?12:28
  const pt=(j,d)=>[d*Math.cos(2*Math.PI*j/n),cy+d*Math.sin(2*Math.PI*j/n),z]
  for(let j=0;j<n;j++){
    const a=pt(j,r),c=pt(j+1,r)
    b.face('housePane',0x505c61,[0,cy,z],a,c,null,[.5,.5,.5+a[0]/(2*r),.5+(a[1]-cy)/(2*r),.5+c[0]/(2*r),.5+(c[1]-cy)/(2*r)])
    b.face('paint',trim,a,pt(j,r+.193),pt(j+1,r+.193),c)
  }
  if(b.level===2)return
  for(let j=-2;j<=2;j++){
    const d=j*.297,a=Math.sqrt(r*r-d*d)
    panel(b,0,cy+d,z+.029,2*a,.038,cream)
    panel(b,d,cy-a,z+.027,.041,2*a,cream)
  }
  arch(b,0,cy,z+.224,1.082,1.023,.173,.294)
  for(const q of sides)course(b,q*1.079,cy-.81,z+.227,.143,.953,.271,stone)
}
function end(b){
  wallCourses(b,depth)
  for(const q of sides){
    const x=q*5.217
    column(b,q*2.06,.448,5.521,13.344,.464)
    column(b,q*3.13,.448,5.521,13.344,.464)
    roundDoor(b,q*4.388,3.872,2.455,1.729)
    dress(b,x,5.933,.231,1.438,2.788,1)
    dress(b,x,10.292,.218,1.385,2.104,0)
    dress(b,x,14.841,.209,1.532,2.298,0)
    for(const p of [3.623,6.598]){
      course(b,p*q,14.541,.461,.514,3.582,.472,stone)
    }
    if(!b.level){
      for(const j of [2.06,2.841]){
        b.pipe([q*j,14.573,.212],[q*j,15.522,.273],.167,0x343333,'paint',.089,7)
        b.pipe([q*j,15.426,.278],[q*j,15.705,.29],.133,0x493932,'paint',.071,7)
      }
    }
  }
  roundDoor(b,0,1.672,2.718,.964)
  pediment(b,0,9.227,.514,1.474,.69)
  dress(b,0,5.927,.332,1.714,2.831,0)
  bullseye(b)
  fanlight(b,0,14.648,.196,1.727,1.591)
  arch(b,0,14.641,.441,1.818,1.716,.217,.312)
  course(b,0,18.293,.552,5.606,1.161,.603,stone)
  if(b.level<2)b.label('FERRY BUILDING',0,18.882,.566,4.483,.724,0x87361d,stone,'shop')
}
export function ferryBuilding(b){
  const f=frame(b,[site.x,site.z,site.angle],site.y)
  roof(b,f)
  if(f.far)distant(b,f)
  else b.at(site.x,site.y,site.z,-site.angle,()=>{
    b.box(0,2.251,0,site.width,6.36,site.depth,limestone,'plaster',.764)
    b.box(0,12.806,0,site.width,15.004,site.depth,brick,'archBrick',.824)
    for(let i=0;i<4;i++)b.at(0,0,0,-i*Math.PI*.5,()=>{
      b.at(0,0,width(i+1),0,()=>{
        if(i%2)end(b)
        else longSide(b,i===2)
      })
    })
  })
  clockTower(b)
}
