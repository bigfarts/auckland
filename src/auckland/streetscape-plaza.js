import {groundAt} from './streetscape-height.js'
import {plazaPoint,plazaTrees,plazaAngle,courtU,courtV} from './streetscape-plaza-layout.js'

const pi=Math.PI,tau=2*pi
const pale=0xd8dcd8,dark=0x20232a,orange=0xd86915
const floor=(b,x,z)=>groundAt(b,x,z)+.132
function fixture(b,u,v,angle,draw){
  const [x,z]=plazaPoint(u,v)
  if(!b.covers(x,z))return
  b.at(x,floor(b,x,z),z,plazaAngle+angle,draw)
}

// The installed Grizzly standard has a 1.8 × 1.05 m backboard, 3.05 m
// rim and 1.2 m setback to the baseline. Parklife BB01, 7 Nov 2023.
// The open rim, diagonal cord net and fastening plates stay separate.
export function basket(b,school=false,reverse=false){
  const fine=!b.level,post=-.388
  if(!reverse){
    b.box(0,1.73,post,.163,3.64,.177,dark,'paint')
    b.box(0,.055,post,.33,.198,.325,dark)
    b.hit(0,post,.254,.293)
  }
  b.box(0,3.384,.401,.123,.148,1.482,dark,'paint')
  for(const side of [-1,1]){
    b.line(side*.062,2.672,post+.056,side*.062,3.356,.412,.103,.058,dark)
    b.box(side*.897,3.425,1.154,.028,1.064,.065,pale)
  }
  for(const y of [2.912,3.938])b.box(0,y,1.154,1.8,.028,.065,pale)
  if(school)b.box(0,3.425,1.15,1.788,1.044,.051,0xd7d8ce)
  else b.face('backboard',0xf2f4f1,[-.9,2.9,1.179],[.9,2.9,1.179],[.9,3.95,1.179],[-.9,3.95,1.179],
    [3,0,4.8,0,4.8,1.05,3,1.05])
  if(b.level===2)return
  const target=school?0x232d2f:0xffffff
  for(const side of [-1,1]){
    b.box(side*.292,3.276,1.191,.044,.474,.016,target)
    if(school)b.box(side*.862,3.425,1.185,.046,1.038,.012,target)
    b.box(side*.33,3.425,1.141,.027,1.009,.058,0x898c89)
    b.box(side*.06,3.014,1.24,.021,.104,.158,orange)
    if(fine&&!reverse)for(const s of [-1,1])
      b.pipe([side*.114,.147,post+.106*s],[side*.114,.186,post+.106*s],.021,0x99998c,'metal',.021,6)
  }
  for(const y of [3.063,3.49])b.box(0,y,1.192,.624,.047,.016,school?target:0xf2f1e9)
  if(school)for(const y of [2.935,3.917])b.box(0,y,1.185,1.724,.046,.012,target)
  b.box(0,3.017,1.189,.145,.134,.082,orange)
  b.box(0,3.018,1.271,.111,.039,.174,orange)
  b.box(0,3.333,1.089,.158,.724,.069,dark)
  const ring=(a,y,r)=>[r*Math.cos(a),y,1.575+r*Math.sin(a)]
  const count=fine?24:14
  for(let j=0;j<count;j++)b.pipe(ring(tau*j/count,3.045,.232),ring(tau*(j+1)/count,3.045,.232),.011,orange,'paint',.011,5,false)
  const cords=fine?12:8,rows=fine?4:1
  for(let k=0;k<rows;k++){
    const y=3.043-.426*k/rows,h=3.043-.426*(k+1)/rows
    const r=t=>.128+.101*(1-t/rows)**2
    for(let j=0;j<cords;j++){
      const a=tau*(j+.5*(k%2))/cords
      for(const sign of [-1,1])b.pipe(ring(a,y,r(k)),ring(a+pi*sign/cords,h,r(k+1)),
        .0039,0xe4e2d9,'paint',.0039,3,false)
    }
  }
}

function futsal(b){
  const steel=0xc4c8c6
  for(const side of [-1,1]){
    const x=side*1.537
    b.box(x,.975,0,.074,2.118,.077,pale)
    b.line(x,2.018,0,x,1.999,-.717,.055,.055,steel)
    b.line(x,1.999,-.717,x,-.062,-1.011,.067,.067,steel)
    b.line(x,.044,-1.011,x,.044,0,.063,.053,steel)
    b.hit(x,-.51,.094,1.071)
    if(b.level)continue
    for(let j=1;j<17;j++){
      const h=2*j/17
      b.line(x,h,0,x,h,-1.011+h*.147,.009,.008,steel)
    }
    for(let j=1;j<7;j++)b.line(x,.054,-1.011*j/7,x,2,-.717*j/7,.009,.008,steel)
  }
  b.box(0,2.037,0,3.15,.074,.077,pale)
  b.box(0,2.003,-.717,3.116,.068,.068,steel)
  b.box(0,.043,-1.011,3.101,.065,.069,steel)
  b.hit(0,-.946,3.097,.112)
  if(b.level)return
  for(let i=-13;i<=13;i++){
    const x=i*.11
    b.line(x,.054,-1.01,x,2,-.717,.011,.011,steel)
    b.line(x,2,-.717,x,2,0,.008,.008,steel)
  }
  for(let i=1;i<17;i++){
    const h=i*2/17,z=-1.011+h*.147
    b.line(-1.537,h,z,1.537,h,z,.011,.011,steel)
  }
}
function courts(b){
  for(const side of [-1,1]){
    const angle=side<0?pi:0
    for(let k=0;k<3;k++){
      const u=courtU+9.5+17*k,v=courtV+16+14*side
      fixture(b,u,v,angle,()=>k?basket(b):futsal(b))
    }
  }
}


// The movable timber tubs, benches and contrasting steel angles belong
// to the same modular system. Seat directions follow the overhead survey.
const colour=[0x1b7379,0xd87722,0x255879,0x2e4166,0x34969b]
const seatSides={3:[1,2],4:[0],5:[2],6:[0],7:[0],8:[2],9:[1,2],
  10:[0],12:[0,1,2],13:[2],15:[1],17:[1],25:[0,1]}

function bench(b,width=2.391){
  b.box(0,.214,0,width-.139,.31,1.078,0x474138)
  if(!b.level){
    for(let j=0;j<8;j++)b.box(0,.386,(j-3.5)*.147,width,.096,.14,
      [0xaea497,0xada699,0xb9afa2,0xb9b0a3][j%4],'paint')
    for(const side of [-1,1]){
      for(let j=0;j<2;j++)b.box(0,.159+j*.115,.548*side,width-.021,.109,.061,0x948d82,'paint')
      for(const k of [-1,1])b.box((width*.5-.17)*k,.043,side*.42,.116,.171,.157,0x403e3a)
    }
  }else b.box(0,.286,0,width,.299,1.173,0xaaa394,'paint')
  b.hit(0,0,width,1.168)
}
function planter(b,x,z,i){
  if(!b.covers(x,z))return
  const col=colour[(i*7+Math.floor(i/3))%colour.length]
  b.at(x,floor(b,x,z),z,plazaAngle,()=>{
    b.box(0,.389,0,1.217,.858,1.217,0x38352b)
    b.box(0,.815,0,1.21,.045,1.21,0x4f4538,'bark')
    b.hit(0,0,1.259,1.259)
    for(let k=0;k<4;k++)b.at(0,0,0,k*pi*.5,()=>{
      const hue=[0x896543,0x95714c,0x886544,0x906b4b]
      if(b.level)b.box(0,.476,.602,1.296,.887,.092,hue[i%4],'paint')
      else{
        for(let j=0;j<6;j++){
          const y=.057+j*.142
          b.face('paint',hue[(i+j)%4],[-.624,y,.648],[.624,y,.648],
            [.624,y+.135,.648],[-.624,y+.135,.648],null,[.772,.772,.968,.968])
        }
        b.box(0,.894,.6,1.285,.077,.091,0xa1815e,'paint')
        b.box(.61,.485,.609,.105,.9,.106,col)
        for(const y of [.144,.816])
          b.box(.609,y,.665,.023,.023,.014,0xc8c7b9)
        // Adjustable webbing from the corners to the young tree.
        b.line(.519,.919,.519,.038,1.713,.038,.019,.018,0x615f4f)
      }
    })
    for(const side of seatSides[i]||[]){
      const width=i===7?1.98:i===8||i===10?1.286:2.39
      b.at(0,0,0,side*pi*.5,()=>b.at(.668+width*.5,0,0,0,()=>bench(b,width)))
    }
  })
}

function picnic(b,under){
  const leg=under?0xc59629:0x8c8b84
  const boards=[0xad9580,0xc8b6a3,0xc4b09a,0xb9a18a]
  function top(y,z,count){
    if(b.level)b.box(0,y,z,2.404,.091,.19*count,0xb5a692)
    else for(let j=0;j<count;j++)b.box(0,y,z+(j-.5*(count-1))*.19,2.404,.081,.183,boards[(j+1)%4],'paint')
  }
  top(.773,0,4)
  for(const side of [-1,1]){
    top(.457,.836*side,2)
    const x=side*.862
    b.box(x,.371,0,.11,.103,1.93,leg)
    for(const k of [-1,1])b.line(x,-.042,k*.718,x,.742,k*.18,.107,.083,leg)
  }
  b.hit(0,0,2.397,1.945)
}

function surroundings(b){
  for(const [i,[x,z]] of plazaTrees.entries())planter(b,x,z,i)
  for(const [x,z] of [[58.2,6.8],[63,9.6],[60.1,20.7],[63.9,24.1],
    [62.8,71.3],[58.2,76.83],[61.7,82.02]])
    fixture(b,x,z,0,()=>picnic(b,false))
  for(const [x,z] of [[62.39,35.8],[62.29,38.3]])
    fixture(b,x,z,0,()=>bench(b,2.04))
}

// Each orange shade is tensioned over two high points with ten low
// perimeter props, outward guys and independent concrete anchor blocks.
// Sample one continuous fabric surface so both lobes share the saddle.
function canopy(b,u,v){
  const [x,z]=plazaPoint(u,v)
  if(!b.covers(x,z))return
  const ground=floor(b,x,z)
  function hem(a,d){
    const x=a*(4.117-.481*Math.sin(1.5*pi*(1+d))**2)
    const z=d*(5.931-.569*Math.sin(pi*a)**2)
    const r=Math.hypot(a,1.51*Math.abs(d)-.503)
    const y=2.472+(1.693/(1+2.856*r))-.264*r+.14*Math.abs(a*d)
    return [x,y,z]
  }
  function base(x,z){
    return floor(b,...plazaPoint(u+x,v-z))-ground
  }
  b.at(x,ground,z,plazaAngle,()=>{
    const nx=b.level?8:18,nz=b.level?12:30
    const mesh=Array.from({length:nx+1},(_,i)=>Array.from({length:nz+1},(_,j)=>
      hem(2*i/nx-1,2*j/nz-1)))
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const a=mesh[i][j],p=mesh[i][j+1],q=mesh[i+1][j+1],c=mesh[i+1][j]
      const seam=(i/(nx/2)|0)+(j/(nz/3)|0)
      b.face('paint',seam%2?0xe04932:0xd9432c,a,p,q,c)
      b.face('paint',0xc54a34,a,c,q,p)
      if(i===0||i===nx/2)b.line(...a,...p,.023,.029,0xaf3f2a)
      if(i===nx-1)b.line(...q,...c,.024,.029,0xaf3f2a)
      if(j===0||j===nz-1)b.line(...(j?p:a),...(j?q:c),.023,.031,0x993829)
    }
    if(b.level===2)return
    for(const sign of [-1,1]){
      const peak=hem(0,sign/3)
      b.pipe([0,base(0,peak[2])-.085,peak[2]],peak,.075,0x928d78,'metal',.066,9)
      b.pipe([0,peak[1]-.194,peak[2]],[0,peak[1]+.054,peak[2]],.143,0xbd4731,'paint',.063,10)
      b.hit(0,peak[2],.15,.15)
    }
    const posts=[[-1,-1],[0,-1],[1,-1],[1,-1/3],[1,1/3],
      [1,1],[0,1],[-1,1],[-1,1/3],[-1,-1/3]]
    for(const [a,d] of posts){
      const peak=hem(a,d)
      const x=peak[0],z=peak[2],h=base(x,z)
      const dx=a*1.38,dz=Math.abs(d)>.51?d*1.283:0
      b.pipe([x,h-.051,z],peak,.054,0x999687,'metal',.044,7)
      b.pipe([x,h,z],[x,h+.118,z],.095,0x676764)
      b.hit(x,z,.122,.122)
      const anchor=[x+dx,base(x+dx,z+dz),z+dz]
      b.at(...anchor,Math.atan2(-dz,dx),()=>{
        b.box(0,.216,0,1.113,.53,.637,0xb4b09e,'pierFace',.517)
        b.box(0,.492,0,.142,.091,.076,0x595949)
        b.hit(0,0,1.113,.62)
      })
      b.line(...peak,anchor[0],anchor[1]+.523,anchor[2],.024,.022,0x575341)
    }
  })
}

// The north end of Base Spaces includes transportable skate banks and
// rails. The Hamer Street side is lined with temporary storage containers.
function container(b,col){
  b.box(0,1.166,0,6.01,2.575,2.411,col,'paint',.538)
  b.hit(0,0,6.051,2.431)
  if(b.level===2)return
  for(const side of [-1,1]){
    b.box(0,2.453,1.18*side,6.097,.094,.123,col)
    b.box(0,.056,1.18*side,6.097,.143,.123,col)
    b.box(3*side,1.232,0,.097,2.514,2.444,col)
    b.at(0,0,0,side<0?pi:0,()=>{
      const y=2.432
      b.face('roof',col,[-2.914,.112,1.208],[2.914,.112,1.208],[2.914,y,1.208],
        [-2.914,y,1.208],[0,0,6.71,0,6.71,3.57,0,3.57],[.557,.557,.861,.861])
      for(const x of [-2.958,2.958]){
        b.box(x,1.241,1.189,.118,2.56,.122,col)
        if(!b.level)b.box(x,2.448,1.244,.059,.037,.015,0x36373b)
      }
    })
    if(b.level)continue
    b.box(3.057,1.238,side*.598,.03,2.381,1.169,col)
    for(const z of [.23,.854]){
      b.box(3.092,1.244,z*side,.046,2.314,.046,0x899799)
      for(const y of [.179,.873,1.663,2.265])
        b.box(3.093,y,z*side,.066,.049,.125,0x6d7a78)
      b.box(3.113,.909,z*side,.036,.059,.324,0xbebeb5)
    }
  }
}
function skateBank(b,width,length,height,top,accent){
  const x=width*.5,z=length*.5,y=height
  for(const sign of [-1,1]){
    const front=(s,h)=>[s,h,sign*(z-(h/y)*(z-top))]
    // The toe plate lands on the irregular asphalt. Ends are lower
    // than the ridge and the two bolt-on sides overlap the lip.
    b.face('paint',0xb88e70,front(-sign*x,.005),front(sign*x,.005),front(sign*x,y),front(-sign*x,y))
    b.line(-x,y+.013,sign*top,x,y+.013,sign*top,.037,.041,0x83837a)
    for(const side of [-1,1]){
      const s=x*side
      const p=[s,-.091,sign*z],q=[s,-.091,0],c=[s,y,0],d=front(s,y),toe=front(s,.004)
      if(side===sign){
        b.face('paint',accent,p,q,c,d)
        b.face('paint',accent,p,d,toe)
      }else{
        b.face('paint',accent,p,d,c,q)
        b.face('paint',accent,p,toe,d)
      }
      b.line(...front(s,.002),...front(s,y),.021,.047,0xb9bdb7)
    }
  }
  b.box(0,y-.026,0,width,.054,top*2,0x827366)
  b.hit(0,0,width,length-.032)
}
function promenadeLamp(b,high){
  const h=high?11.58:4.414
  b.pipe([0,-.167,0],[0,h,0],high?.174:.112,0x76797a,'metal',high?.095:.057,8)
  b.pipe([0,-.136,0],[0,.34,0],high?.248:.152,0x64686b,'metal',high?.23:.141,8)
  b.hit(0,0,.28,.28)
  if(high){
    b.pipe([0,h-.271,0],[0,h+.061,0],.252,0xa09f92,'metal',.323,10)
    for(let j=0;j<6;j++)b.at(0,h,0,j*pi/3,()=>{
      b.box(0,.01,.427,.074,.124,.707,0x74726d)
      b.at(0,.047,.864,0,()=>{
        b.box(0,0,0,.461,.164,.75,0x7c7c76)
        b.box(0,-.084,0,.417,.045,.677,0xbfc2bd)
      },-.615)
    })
  }else{
    b.pipe([0,h-.233,0],[0,h+.037,0],.085,0xabafa9,'paint',.289,9)
    b.pipe([0,h+.047,0],[0,h+.16,0],.32,0x56595a,'metal',.139,9)
  }
}

function baseSpaces(b){
  for(const [u,v,a,col] of [[.676,88.1,pi/2,0x678fa8],[.733,78.77,pi/2,0x5c91a1],
    [.771,55.56,pi/2,0x579978],[.677,45.871,pi/2,0x468674],[57.83,2.437,0,0x3c937b]])
    fixture(b,u,v,a,()=>container(b,col))
  for(const [u,v,a,w,d,h,t,col] of [[21.96,77.47,0,2.317,4.011,.514,.386,0x369e93],
    [30.937,84.43,pi/2,1.229,3.996,.281,.39,0x38b8a7],
    [37.02,84.15,0,1.308,2.11,.352,.282,0xe09c3b],
    [29.56,103.58,pi/2,1.238,3.18,.365,.24,0x36ad9f]])
    fixture(b,u,v,a,()=>skateBank(b,w,d,h,t,col))
  fixture(b,14.023,93.92,.785,()=>bench(b,3.116))
  fixture(b,39.227,92.133,1.289,()=>{
    b.box(0,.422,0,2.283,.096,.087,0x4a7a78,'metal')
    for(const x of [-.9,.9])b.box(x,.188,0,.081,.513,.087,0x385d58)
    b.hit(0,0,2.248,.124)
  })
  for(const v of [13.76,24.57,37.57,48.36,59.05,71.18,82.33,92.12])
    fixture(b,69.36,v,0,()=>promenadeLamp(b,false))
  for(const v of [2.28,36.9,70.57,102.4])fixture(b,66.02,v,0,()=>promenadeLamp(b,true))
  if(b.level)return
  // Portable concrete vehicle barriers across the service apron.
  for(const u of [19.65,24.13,28.71,33.16,37.86,41.38,44.68,46.93,49.62,52.19])
    fixture(b,u,108.72,0,()=>{
      b.box(0,.328,0,.698,.748,.777,0xc6c2b6,'pierFace',.61)
      b.box(0,.717,0,.127,.069,.064,0x5d5951)
      b.hit(0,0,.698,.777)
    })
}

// The service drive enters between two low return walls. Stop at the
// north edge of the court. The south kerb has no marked traffic lane.
function entrance(b){
  function pos(u,v){
    const [x,z]=plazaPoint(u,v)
    return [x,floor(b,x,z)+.018,z]
  }
  function stripe(from,to,v,w,col){
    const count=Math.ceil((to-from)/.85)
    for(let i=0;i<count;i++){
      const a=from+(to-from)*i/count,c=from+(to-from)*(i+1)/count
      if(!b.covers(...plazaPoint((a+c)*.5,v)))continue
      b.face('stripe',col,pos(a,v-w*.5),pos(c,v-w*.5),pos(c,v+w*.5),pos(a,v+w*.5))
    }
  }
  const yellow=0xc8a844,white=0xe6e3d9
  for(let u=-1.98;u<52.6;u+=1.994)stripe(u,u+1.014,32.621,.116,yellow)
  stripe(-2.21,53.81,31.84,.076,white)
  stripe(-.986,18.67,35.401,.095,white)
  for(const sign of [-1,1]){
    const v=35.407+1.272*sign
    stripe(2.148,5.12,v,.099,white)
    const u=3.634+sign*1.476
    if(!b.covers(...plazaPoint(u,v)))continue
    b.face('stripe',white,pos(u,v-sign*.392),pos(u+sign*.962,v),pos(u,v+sign*.392))
  }
}

export function siloPlaza(b){
  if(b.cx+b.size*.5<500||b.cx-b.size*.5>687||b.cz+b.size*.5< -1985||b.cz-b.size*.5> -1807)return
  courts(b)
  baseSpaces(b)
  for(const [u,v] of [[59.731,46.932],[59.871,97.962]]){
    canopy(b,u,v)
    if(b.level<2)for(const d of [-3.36,0,3.36]){
      fixture(b,u-2.021,v+d,0,()=>picnic(b,true))
      fixture(b,u+1.982,v+d,0,()=>picnic(b,true))
    }
  }
  if(b.level<2){
    surroundings(b)
    entrance(b)
  }
}
