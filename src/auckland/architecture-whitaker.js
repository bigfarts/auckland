// Whitaker Place. Wall and room positions are derived from the same
// panels as the other towers. The atrium and service floor occupy the
// split level visible below the footpath in the surface survey.
import {apartmentFront} from './architecture-apartments.js'
import {elevation} from './architecture-elevation.js'
import {
  empire,columbia,west,east,north,ledge,verge,wall,walkWidth,plantings,service,serviceTop
} from './architecture-whitaker-plan.js'

const precast=0xb7b2a9,white=0xe9e9e2,shadow=0x333637,grout=0x767372
const silver=0xa2a7a5,iron=0x4b5556,door=0x252e30,ground=0x847e77
const neutral=0x948e87,stone=0xa09d96,clay=0xb8b2a6

function box(b,l,r,y,t,a,c,col,mat='paint'){
  if(r<=l||c<=a||t<=y)return
  b.box((l+r)*.5,(y+t)*.5,(a+c)*.5,r-l,t-y,c-a,col,mat,.81)
}
function strip(b,l,r,y,t,z,col,mat='paint'){
  b.face(mat,col,[l,y,z],[r,y,z],[r,t,z],[l,t,z],null,[.773,.773,.972,.972])
}
function guard(b,A,B,H=1.069,glass=true){
  const [x,y,z]=A,[u,h,v]=B
  const n=Math.max(1,Math.round(Math.hypot(u-x,v-z)/1.374))
  b.line(x,y+H,z,u,h+H,v,.05,.047,silver,'metal')
  b.line(x,y+.164,z,u,h+.164,v,.059,.042,iron)
  if(glass)b.face('balustrade',0x99b4b1,[x,y+.157,z],[u,h+.157,v],[u,h+H,v],[x,y+H,z])
  for(let i=0;i<=n;i++){
    const t=i/n,X=x+(u-x)*t,Z=z+(v-z)*t,Y=y+(h-y)*t
    b.box(X,Y+H*.5,Z,.057,H,.057,silver,'metal')
    if(b.level===0&&!glass&&i<n)for(let j=1;j<9;j++){
      b.box(X+(u-x)*j/(9*n),Y+(h-y)*j/(9*n)+H*.542,Z+(v-z)*j/(9*n),
        .019,H*.81,.019,iron,'metal')
    }
  }
}

function bed(b,p){
  const [l,r,t,z,y]=p
  const a=p===plantings[1]?empire.low-.17:y-.51
  box(b,l-.107,r+.107,a,y-.023,t-.107,z+.107,0x82796b,'plaster')
  box(b,l,r,y-.03,y,t,z,0x4a3e31)
  for(const x of [l-.045,r+.045])box(b,x-.057,x+.057,y-.026,y+.07,t-.097,z+.097,precast)
  for(const v of [t-.045,z+.045])box(b,l,r,y-.026,y+.07,v-.057,v+.057,precast)
}

// Concrete shoulders and terraces are split at each turn. The same
// stations and gradients define the first-person walking collision.
function terrace(b,p,u,w,endWall=false){
  const za=ledge(p,u),zb=ledge(p,w)
  const a=verge(p,u),h=verge(p,w)
  const v=endWall?wall(p,u):za,z=endWall?wall(p,w):zb
  b.face('path',stone,[u,a,za+walkWidth],[w,h,zb+walkWidth],[w,h,z],[u,a,v])
  b.face('paint',stone,[u,a-.164,za+walkWidth],[w,h-.164,zb+walkWidth],
    [w,h,zb+walkWidth],[u,a,za+walkWidth])
  if(endWall)return
  const y=p.low-.115
  b.face('path',ground,[u,p.low,za],[w,p.low,zb],[w,p.low,wall(p,w)-.088],[u,p.low,wall(p,u)-.088])
  b.face('plaster',clay,[w,y,zb],[u,y,za],[u,a,za],[w,h,zb],null,[.358,.358,.957,.957])
  b.line(u,a+.059,za,w,h+.059,zb,.132,.224,grout)
  guard(b,[u,a+.087,za],[w,h+.087,zb])
  if(!b.level){
    const n=Math.floor(Math.hypot(w-u,zb-za)/1.33)
    for(let j=1;j<n;j++){
      const t=j/n,x=u+(w-u)*t,z=za+(zb-za)*t
      const top=a+(h-a)*t
      b.line(x,top+.008,z,x,top+.008,z+walkWidth,.014,.014,grout)
    }
  }
}

function retaining(b,p){
  const {from,to,left,right,high,low,end}=p
  terrace(b,p,from-walkWidth,from,true)
  terrace(b,p,to,to+walkWidth,true)
  const q=p===empire?[right,11.988,23.472,23.967,to]:[right,to]
  if(p===columbia){
    terrace(b,p,from,0)
    terrace(b,p,0,left)
  }else terrace(b,p,from,left)
  for(let j=1;j<q.length;j++)terrace(b,p,q[j-1],q[j])
  for(const u of [from,to]){
    const high=verge(p,u),v=ledge(p,u)
    box(b,u-.076,u+.076,low-.068,high+.064,wall(p,u)-.077,v+.062,precast,'plaster')
    guard(b,[u,high,wall(p,u)],[u,high,v])
  }
  // The slight difference between the planter wall and the uppermost
  // stair ends inside the side parapet, leaving no exposed mesh seam.
  for(const u of [left,right]){
    const a=ledge(p,u)
    box(b,u-.094,u+.094,low-.089,high-.05,Math.min(end,a)-.085,Math.max(end,a)+.053,grout)
  }
}
function flight(b,p){
  const {left:l,right:r,first,n,rise,tread,low,high,end}=p
  box(b,l,r,low-.183,low,-.074,first+.013,ground,'path')
  const cap=p===columbia?0xddd04f:0xa9a79f
  for(let i=0;i<n;i++){
    const t=first+i*tread,z=t+tread
    const a=low+i*rise,h=a+rise
    box(b,l,r,a-.06,h,t,z+.003,stone,'path')
    if(b.level===2)continue
    box(b,l-.014,r+.014,h-.031,h+.002,t-.016,t+.048,i===n-1?cap:neutral)
    strip(b,l,r,h-.053,h-.032,t-.002,shadow)
    if(!b.level){
      const count=Math.ceil((r-l)/1.383)
      for(let j=1;j<count;j++){
        const u=l+(r-l)*j/count
        b.line(u,h+.007,t+.051,u,h+.007,z,.011,.013,grout)
      }
    }
  }
  box(b,l,r,high-.197,high,end,end+walkWidth,stone,'path')
  for(const u of p===empire?[l,4.445,r]:[l,r]){
    const centre=u!==l&&u!==r
    const a=low+.234
    if(!centre){
      b.face('plaster',precast,[u,low-.041,first],[u,low-.041,end],[u,high+.105,end],[u,a,first])
      b.line(u,a,first,u,high+.107,end,.104,.192,precast)
    }
    const v=first-.029,z=end-.105
    if(centre){
      b.line(u,low+1.044,v,u,high+1.044,z,.047,.047,silver,'metal')
      for(let j=0;j<=3;j++){
        const y=low+1.044+(high-low)*j/3
        b.box(u,y-.518,v+(z-v)*j/3,.056,1.041,.056,iron,'metal')
      }
    }else guard(b,[u,a,v],[u,high+.107,z],.93,p===empire)
    for(const [start,finish,y] of [[v-.246,v,low+1.044],[z,z+.348,high+1.044]]){
      b.line(u,y,start,u,y,finish,.046,.046,silver,'metal')
    }
  }
}

function lamps(b,p,positions,y,v,toFloor){
  if(b.level)return
  for(const u of positions){
    b.box(u,y,v,.216,.041,.178,0xf1e2c2,'archLantern')
    const q=b.worldPoint(u,y-.037,v)
    ;(b.canopyLights??=[]).push([q.x,q.z,q.y,toFloor,p.yaw,.456])
  }
}
function doors(b,x,y,h,half,col){
  const l=x-half,r=x+half
  strip(b,l-.059,r+.059,y,h,.065,shadow)
  elevation(b,l,y+.034,r,h-.043,.091,16,51,col,1,2)
  for(const u of [l,x,r])b.box(u,(y+h)*.5,.125,.055,h-y,.068,door,'metal')
  for(const u of [y+.062,h-.044])b.box(x,u,.126,half*2,.085,.09,iron,'metal')
  for(const u of [x-.137,x+.137]){
    b.box(u,y+1.104,.232,.034,.689,.047,silver,'metal')
    for(const t of [.813,1.401])b.box(u,y+t,.185,.034,.045,.109,iron,'metal')
  }
}

function escapeFlight(b){
  const {from,to,left,right,count,high}=service
  const a=columbia.high,width=right-left
  const step=(to-from)/count
  for(let i=0;i<count;i++){
    const x=from+i*step,y=serviceTop(x+.014)
    box(b,x,x+step,y-.071,y,left,right,0x9fa4a4,'metal')
    if(!b.level)box(b,x-.007,x+.028,y-.031,y+.004,left,right,silver,'metal')
  }
  box(b,to,17.143,high-.212,high,left,right,silver,'metal')
  for(const z of [left,right]){
    b.line(from,a+.037,z,to,high-.101,z,.266,.101,silver,'metal')
    guard(b,[from,a+.107,z],[to,high,z],.976,false)
    guard(b,[to,high,z],[17.101,high,z],.977,false)
    for(let j=0;j<3;j++){
      const x=from+2.462+j*1.927
      const h=serviceTop(x)
      box(b,x-.054,x+.054,45.931,h-.055,z-.056,z+.056,iron,'metal')
    }
  }
  const gate=17.079
  for(let j=0;j<14;j++){
    const v=left+width*j/13
    box(b,gate-.024,gate+.024,high,high+1.307,v-.014,v+.014,iron)
  }
  box(b,gate-.031,gate+.031,high+1.298,high+1.348,left,right,iron)
  // Cast retaining return between the escape and the uphill wing.
  const l=14.71,r=16.627,u=1.593,v=3.976
  const h=48.728,t=50.61,z=46.014
  b.face('plaster',precast,[l,z,u],[r,z,v],[r,t,v],[l,h,u])
  b.face('plaster',precast,[l,z,-.594],[l,z,u],[l,h,u],[l,h,-.594])
  b.face('plaster',white,[l,h,u],[r,t,v],[r,t,-.594],[l,h,-.594])
  b.line(l,h,u,r,t,v,.11,.161,silver)
}

// The triangular supermarket footprint has a flat fascia below the
// footpath on its back corner. Close the narrow gap to the tower and
// let the glass lead to the shared landing at the bottom of the stairs.
export function columbiaMart(b){
  const p=columbia
  b.at(p.x,0,p.z,p.yaw,()=>{
    const y=p.low,h=48.649,t=47.89
    const a=[-7.827,y,-4.707],d=[-.019,y,-.011],c=[-.35,y,-12.273]
    const top=q=>[q[0],h,q[2]]
    b.face('roof',0x797c7e,top(a),top(d),top(c))
    for(const [q,r] of [[c,a],[d,c]]){
      const low=u=>[u[0],43.877,u[2]]
      b.face('plaster',neutral,low(q),low(r),top(r),top(q))
    }
    const w=Math.hypot(d[0]-a[0],d[2]-a[2])
    b.at(a[0],0,a[2],Math.atan2(a[2]-d[2],d[0]-a[0]),()=>{
      strip(b,0,w,43.89,y+.118,0,grout)
      elevation(b,0,y+.061,w,t+.046,.018,17,17,0x435050,1,5)
      for(let i=0;i<=5;i++){
        const x=.052+(w-.104)*i/5
        b.box(x,(y+t)*.5,.06,.08,t-y,.108,door,'metal')
      }
      doors(b,2.674,y,47.674,.823,0x37413f)
      box(b,0,w,t-.085,h,-.149,.078,0x999288)
      box(b,0,w,t-.119,t-.049,-.109,.187,silver,'metal')
      box(b,0,w,h-.032,h+.046,-.213,.136,white,'metal')
      box(b,w-5.876,w-.817,48.044,48.55,.028,.138,0x282726)
      b.label('COLUMBIA  MART',w-3.32,48.309,.149,4.626,.454,white,door,'vinyl')
      strip(b,w-2.521,w-1.041,48.073,48.107,.155,0xba4233)
      for(let j=0;j<2;j++){
        const x=w-(j+1.5)*1.74
        box(b,x-.617,x+.617,y+.612,y+1.827,.023,.069,0x433d38)
        b.label(j?'GROCERIES':'COFFEE',x,y+1.213,.08,1.192,.351,
          j?0xf1eac5:0xe7ded2,j?0x534936:0x6e3530,'shop')
      }
    })
  })
}

function atrium(b){
  const p=empire
  const a=p.low,h=50.931,t=47.964
  const l=-.364,r=9.697,w=r-l
  box(b,l,r,44.221,h,-6.18,-.054,neutral,'plaster')
  box(b,l-.471,r+.098,a-.171,a,-.37,.19,shadow)
  elevation(b,l,a+.056,r,t-.215,.005,16,79,0x192627,1,6)
  doors(b,4.448,a,47.624,1.293,0x1b2930)
  strip(b,l,r,t-.249,t+.139,.014,iron)
  for(let i=0;i<=6;i++){
    const u=l+w*i/6
    if(Math.abs(u-4.448)<1.337)continue
    b.box(u,(a+t)*.5,.054,.087,t-a,.122,silver)
  }
  box(b,l,r,t-.138,t-.008,-.223,1.113,silver,'metal')
  lamps(b,p,[1.19,3.4,5.6,8.142],t-.154,.764,t-a-.19)
  // Projecting tension rods, narrow ventilation grilles, alloy
  // mullions and a raised sign above the shared lobby.
  const y=t+.161,top=h-.473
  elevation(b,l,y,r,top,.01,6,358,0x637573,1,8,.912)
  strip(b,l,r,y+.259,top-.194,.014,0x507173)
  elevation(b,l+.036,y+.15,r-.036,top-.238,.026,0,54,0x526666,1,8,.917)
  strip(b,l,r,top-.236,h-.217,.035,iron)
  for(let k=0;k<=10;k++)strip(b,l,r,top-.21+k*.041,top-.184+k*.041,.054,silver)
  for(let i=0;i<=8;i++){
    const u=l+w*i/8
    b.box(u,(h+t)*.5,.076,.091,h-t,.147,silver,'metal')
    b.line(u,t-.031,1.049,u,h-.314,.121,.042,.042,white,'metal')
    for(const [a,z] of [[t+.037,1.044],[h-.281,.121]])
      b.box(u,a,z,.099,.187,.103,iron)
  }
  strip(b,l,r,h-.216,h,.032,precast)
  strip(b,.118,9.219,h+.076,h+1.741,.032,0x98adae,'balustrade')
  for(let j=0;j<=6;j++)b.box(.131+1.507*j,h+.902,.066,.047,1.81,.067,silver)
  b.label('Empire',4.661,h+.913,.148,8.074,2.056,0xf2f0e8,iron,'vinyl')
  b.label('Empire',4.702,h+.865,.094,8.074,2.056,0x464849,iron,'vinyl')
  b.box(4.655,h+.139,.091,9.328,.079,.071,iron)
  box(b,2.832,6.021,a-.035,a+.018,.096,.61,0x363a36)
}

function columbiaEntrance(b){
  const p=columbia,y=p.low,t=47.96
  strip(b,0,7.53,y-.267,t,.019,0xc4bcb0,'plaster')
  strip(b,1.272,2.796,y+.364,t-.353,.032,iron)
  elevation(b,1.369,y+.45,2.693,t-.446,.042,5,164,iron,1,1)
  doors(b,5.252,y,47.714,.995,0x243238)
  box(b,3.827,6.768,47.705,47.819,-.071,1.075,silver,'metal')
  lamps(b,p,[4.473,5.811],47.661,.743,2.315)
  for(const u of [3.881,5.113,6.615])b.line(u,t+.483,.05,u,47.762,1.064,.031,.031,iron)
  strip(b,3.387,3.859,y+.912,y+1.686,.045,0x898d8b)
  strip(b,3.411,3.833,y+.938,y+1.664,.053,white)
  for(const u of [.044,7.481]){
    b.box(u,69.589,.079,.122,48.434,.156,0x592d23)
    if(!b.level)b.box(u+.071,69.589,.08,.051,48.37,.119,0x8a4733)
  }
  b.label('COLUMBIA',2.195,50.967,.354,4.249,.592,0xc2d6db,iron,'vinyl')
  b.label('COLUMBIA',2.23,50.923,.173,4.246,.589,0x343c3e,iron,'vinyl')
  b.label('15 WHITAKER PLACE',1.322,47.646,.109,2.397,.211,0x363a39,iron,'vinyl')
  box(b,4.007,6.441,y-.036,y+.034,.143,.671,shadow)
}

function dining(b,e,y,h){
  const w=e.w
  strip(b,0,w,y-.059,h,.001,iron)
  elevation(b,.052,y+.102,w-.052,h-.09,.023,17,35,0x2d3634,1,Math.max(1,Math.round(w/1.93)))
  strip(b,.048,w-.048,h-.819,h-.284,.054,0x762021)
  const n=Math.round(w/1.38)
  for(let j=0;j<=n;j++)b.box(.039+(w-.077)*j/n,(h+y)*.5,.075,.079,h-y,.112,door,'metal')
  box(b,0,w,h-.207,h,-.051,.181,door,'metal')
}

export function whitakerTowers(b,m,p,lines,roof){
  const {id}=m
  const bottom=id===north?columbia.low:empire.low
  const sill=id===east?47.849:id===west?47.861:47.945
  for(const [i,e] of lines.entries()){
    b.at(e.x,0,e.z,e.yaw,()=>{
      strip(b,0,e.w,36.893,bottom,-.014,grout,'plaster')
      if(id===east&&i>=16&&i<=22)dining(b,e,bottom,sill)
      else{
        strip(b,0,e.w,bottom-.032,sill,0,precast,'plaster')
        if(e.w>2.296&&id!==north&&i%3===0){
          const l=e.w*.22,r=e.w*.806
          strip(b,l,r,bottom+.645,sill-.6,.014,iron)
          if(!b.level)for(let k=0;k<15;k++){
            const y=bottom+.687+k*.076
            strip(b,l,r,y,y+.039,.028,grout)
          }
        }
      }
    })
    b.at(e.cx,sill,e.cz,e.yaw,()=>apartmentFront(b,e,p,0,roof-sill,16,true))
  }
  if(id===west)return
  const q=id===north?columbia:empire
  b.at(q.x,0,q.z,q.yaw,()=>{
    retaining(b,q)
    flight(b,q)
    if(q===empire){
      atrium(b)
      for(const planting of plantings)bed(b,planting)
    }else{
      columbiaEntrance(b)
      escapeFlight(b)
    }
  })
}
