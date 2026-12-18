// Iron-ended seats, the old flagstaff and the nearby memorial drinking
// fountain. The measured seats have small pads beside the running boards.
const iron=0x2f393c,slat=0x968677,white=0xd2d1c6
function bench(b){
  b.box(0,-.103,0,2.57,.197,1.048,0xb9ac99,'kerb',.52)
  const rails=[[.435,-.259,.034],[.424,-.161,.129],[.41,-.063,.135],
    [.412,.035,-.113],[.447,.13,-.453],[.527,.192,-1.107],
    [.628,.221,-1.314],[.728,.249,-1.294],[.831,.277,-1.29]]
  for(const [y,d,a] of rails){
    b.at(0,y,d,0,()=>b.box(0,0,0,1.929,.043,.094,slat,'paint',.707),a)
  }
  for(const side of [-1,1]){
    const x=.871*side
    const bar=(y,z,u,v,r=.026)=>{
      b.pipe([x,y,z],[x,u,v],r,iron,'lookoutRail',r,b.level?4:6,false)
    }
    b.box(x,.026,0,.151,.068,.652,iron,'lookoutRail')
    bar(.042,-.252,.377,.128,.041)
    bar(.042,.259,.381,-.167,.043)
    bar(.376,-.266,.389,.162,.039)
    bar(.385,.153,.859,.289,.032)
    if(b.level)continue
    bar(.454,-.191,.617,-.234)
    bar(.638,-.197,.622,.174)
    const arc=(cy,cz,r,off,full,k)=>{
      const at=i=>[cy+r*Math.sin(off+full*i/k),cz+r*Math.cos(off+full*i/k)]
      for(let i=0;i<k;i++)bar(...at(i),...at(i+1),.018)
    }
    arc(.569,-.194,.061,-1.286,3.98,9)
    arc(.573,.108,.089,0,Math.PI*2,13)
    arc(.559,-.033,.054,0,Math.PI*2,9)
    arc(.545,-.166,.043,0,Math.PI*2,8)
    arc(.602,.103,.037,0,Math.PI*2,7)
    arc(.82,.278,.061,-1.862,4.798,9)
    bar(.551,-.238,.459,-.079,.014)
    bar(.509,.177,.681,.208,.023)
    for(const [q,z] of [[.086,-.241],[.086,.239]]){
      const sign=Math.sign(z)
      arc(q,z,.056,-Math.PI,Math.PI*2,9)
      bar(q,z+sign*.043,.17,z-sign*.121,.033)
    }
    b.pipe([x,.093,-.246],[x,.087,.281],.013,iron,'paint',.013,6)
    for(const [y,z] of [[.626,.188],[.427,-.199],[.834,.285]]){
      b.pipe([x,y,z],[x+side*.113,y,z],.012,0x79766b,'metal',.011,6)
    }
  }
  b.hit(0,0,1.962,.674)
}

function flagstaff(b){
  // A small brick projection supports the masthead and cross-trees.
  b.box(0,-.444,-.896,3.366,.822,2.349,0x968478,'aggregate',.542)
  b.box(0,-.032,-.934,3.36,.056,2.142,0xc39279,'kerb')
  for(const s of [-1,1]){
    b.box(s*1.634,.022,-1.05,.156,.131,2.118,0x6c6658,'rock')
  }
  b.box(0,.039,-2.089,3.324,.166,.158,0x676156,'rock')
  b.hit(0,0,3.265,.146)
  b.pipe([0,0,-.259],[0,7.65,-.259],.114,white,'paint',.063,12)
  for(const s of [-1,1]){
    b.box(.145*s,.633,-.259,.095,1.284,.191,white,'paint',.32)
    b.pipe([0,4.619,-.259],[s*1.661,4.619,-.259],.059,white,'paint',.034,7)
    for(const h of [3.37,5.641,.869]){
      b.pipe([s*.115,h,-.259],[s*1.655,4.619,-.259],.008,iron,'paint',.008,4,false)
    }
  }
  b.pipe([0,7.613,-.259],[0,7.762,-.259],.094,0xbea57c,'metal',.071,8)
  const cols=b.level?7:17,rows=b.level?3:6
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const v=(u,t)=>{
      const x=u/cols,y=t/rows
      return [.064+x*1.614,6.634+y*.831-.371*x,-.263+.472*x+.093*x*Math.sin(x*6.734+y)]
    }
    b.face('quayEnsign',0xffffff,v(i,j),v(i+1,j),v(i+1,j+1),v(i,j+1),
      [i/cols,j/rows,(i+1)/cols,j/rows,(i+1)/cols,(j+1)/rows,i/cols,(j+1)/rows])
  }
}

function brookfield(b){
  // St Heliers Memorial Fountain. Rough granite, an inset bronze
  // tablet and a pale stone roundel above a projecting drinking bowl.
  const stone=0x9a9289
  b.box(0,-.081,0,1.391,.212,1.091,0xb7aa99,'kerb')
  const profile=[[.022,.572,.521,0x8d8479],[.28,.527,.447,stone],
    [.632,.471,.457,0x88847a],[.892,.45,.428,stone],[1.204,.431,.396,0x968f82],
    [1.499,.448,.361,stone],[1.686,.366,.158,0x938b81]]
  for(let i=0;i<profile.length;i++){
    const [y,r,top,tint]=profile[i]
    const next=profile[i+1]?.[0]??1.90
    b.pipe([0,y,0],[0,next,0],r,tint,'aggregate',top,9)
  }
  b.box(0,1.206,-.422,.489,.446,.039,0x504139,'metal')
  b.pipe([0,1.616,-.426],[0,1.616,-.473],.126,0xd2c7ab,'kerb',.126,14)
  b.pipe([0,.758,-.476],[0,.899,-.476],.119,steel,'metal',.215,13)
  b.pipe([0,.888,-.476],[0,.914,-.476],.184,0x4a5252,'metal',.186,13)
  b.pipe([-.122,.867,-.523],[-.109,.976,-.534],.026,steel,'metal',.021,7)
  b.hit(0,-.059,1.018,1.094)
}
const steel=0xb4b4a9
export function esplanadeFurniture(b,grid,q){
  const yaw=Math.atan2(-q.tz,q.tx)
  if(q.k===40){
    if(b.covers(q.x,q.z))b.at(q.x,q.h,q.z,yaw,()=>flagstaff(b))
    return
  }
  if(q.k===26){
    const x=9597,z=-536.5
    if(b.covers(x,z)&&b.level!==2)b.at(x,grid(x,z)+.142,z,yaw,()=>brookfield(b))
    return
  }
  if(b.level===2)return
  const width=q.w+.514,x=q.x+width*q.nx,z=q.z+width*q.nz
  if(!b.covers(x,z))return
  const y=Math.max(q.h+.061,grid(x,z)+.133)
  b.at(x,y,z,yaw,()=>bench(b))
}
