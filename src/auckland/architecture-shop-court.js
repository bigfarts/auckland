// Silverdale's lower street wall supports an entire parking aisle, rather
// than the shallow pitched house suggested by the footprint. The upper
// deck, guards, landscaping, stair and collision levels share this datum
// with terrain. Frontage measured against the finished Mako development.
import {lamp} from './architecture-canopies.js'
import {elevation} from './architecture-elevation.js'
import {flatEntryGlass} from './architecture-portal.js'
import {castPanel,louvre,pull} from './architecture-shop-tools.js'

const east=-6839.4,south=-25951.3,yaw=.56048326
const datum=21.56,top=5.41
const black=0x292929,charcoal=0x343537,white=0xe9e6df
const concrete=0xb9a998,silver=0xa09c90,glass=0x323437

function sides(b){
  // West abuts the open service path and drops to the lower car park.
  // The eastern survey line runs approximately 0.55 m out of square.
  b.at(17,0,0,Math.PI*.5,()=>{
    castPanel(b,0,22,-.26,top,0,0xb4a89d,.487)
    if(b.level>1)return
    louvre(b,.26,6.45,.013,4.206,.052,0xd8d7ce,.138)
    for(const x of [.217,6.484])b.box(x,2.058,.069,.111,4.395,.127,white)
    b.box(3.35,4.23,.069,6.392,.144,.141,white)
    for(let i=1;i<6;i++)b.box(i*3.72,-.15+top*.5,.003,.026,top+.27,.008,0x877f78)
  })
  b.at(0,0,0,Math.atan(.024)-Math.PI*.5,()=>{
    castPanel(b,-23.01,0,-.26,top,0,0xb5ab9f,.472)
    if(b.level<2)for(let i=1;i<8;i++)
      b.box(-i*2.894,2.578,.004,.029,5.628,.012,0x736e68)
  })
}

function utility(b){
  const x=2.18
  b.box(x,1.174,.013,1.418,2.472,.161,0x424343)
  if(b.level>1)return
  for(const u of [x-.7,x+.7,x]){
    b.box(u,1.163,.097,.046,2.376,.062,0x363939)
  }
  louvre(b,x-.653,x+.653,1.94,2.367,.128,0x545352,.049)
  if(!b.level)for(const s of [-1,1])pull(b,x+.093*s,1.094,.099,.231)
}

function walkup(b){
  const l=4.427,r=7.031
  flatEntryGlass(b,l,r,1,2,.027,2.509,.035,2,2,glass)
  if(b.level>1)return
  for(const x of [l,(l+r)*.5,r])b.box(x,1.254,.082,.078,2.546,.131,charcoal)
  for(const y of [.058,2.427])b.box((l+r)*.5,y,.087,r-l,.119,.153,charcoal)
  b.box(5.049,.897,.101,1.194,.079,.081,silver,'metal')
  b.box(6.384,.014,.144,1.323,.036,.284,silver,'metal')
  b.box(6.384,2.141,.11,1.308,.073,.131,charcoal)
  if(!b.level){
    for(const x of [5.807,6.95])b.box(x,1.077,.133,.057,2.058,.083,black)
    for(const y of [.131,2.084])b.box(6.378,y,.134,1.186,.071,.078,black)
    pull(b,6.867,1.063,.171,.399)
    b.box(6.8,2.046,.196,.197,.056,.053,charcoal)
    b.box(6.508,2.093,.196,.61,.014,.019,0x535352)
    b.box(6.178,1.44,.062,.311,.23,.021,white)
    b.label('CAFE',6.178,1.465,.078,.279,.081,black,white,'vinyl')
    b.box(6.178,1.402,.079,.239,.007,.004,black)
  }
  // Stainless steel ties support the smaller glazed entrance canopy.
  b.box(5.817,2.613,.689,3.602,.036,1.364,0xb4bec2,'balustrade')
  b.box(5.817,2.588,1.368,3.654,.099,.104,charcoal)
  for(const x of [4.068,5.694,7.564]){
    b.box(x,2.564,.714,.069,.099,1.426,charcoal)
    b.pipe([x,2.627,1.297],[x,3.241,.049],.022,charcoal,'metal',.022,7)
    b.box(x,3.236,.086,.073,.16,.116,silver,'metal')
  }
}

function servery(b){
  const l=7.652,r=15.732
  const x0=7.803,x1=12.502
  const z=1.19,y=2.94
  castPanel(b,l,r,-.207,y,z,concrete)
  for(const [x,angle] of [[l,-Math.PI*.5],[r,Math.PI*.5]]){
    b.at(x,0,.595,angle,()=>castPanel(b,-.595,.595,-.207,y,0,concrete))
  }
  b.box((l+r)*.5,y+.009,.624,r-l+.069,.127,1.249,0x82796e)
  b.hit((l+r)*.5,.597,r-l,1.194)
  elevation(b,x0,.771,x1,2.499,z+.013,18,2,glass,1,4)
  if(b.level>1)return
  for(let i=0;i<5;i++){
    const x=x0+(x1-x0)*i*.25
    b.box(x,1.608,z+.079,i===2?.136:.087,1.834,.133,black)
    if(!b.level)b.box(x+.014,1.608,z+.151,.032,1.804,.016,0x454344)
  }
  for(const h of [.75,2.501])b.box((x0+x1)*.5,h,z+.074,x1-x0+.119,.094,.153,black)
  b.box(11.733,.833,1.381,7.876,.062,.376,0xc6b9a5,'plaster')
  for(const u of [8.29,10.02,11.75,13.48,15.21]){
    b.line(u,.521,1.21,u,.812,1.521,.049,.029,0x5a554e,'metal')
  }
}

function pavilion(b){
  const l=7.013,r=14.32,mid=(l+r)*.5
  const z=3.277,y=2.847
  // Columns are outside the glazing and clear of the independent sign.
  for(const x of [l,r]){
    b.box(x,1.349,z,.127,2.798,.128,black)
    b.hit(x,z,.132,.134)
  }
  b.box(mid,y,.5*z,r-l+.216,.103,z+.203,0x595856)
  if(b.level>1)return
  b.box(mid,y-.064,z*.5,r-l-.084,.031,z-.034,0xbcb19d)
  b.box(mid,y-.11,z,r-l+.119,.28,.137,black)
  b.box(mid,y-.024,z+.054,r-l+.231,.102,.108,charcoal)
  for(const x of [l,r]){
    b.box(x,y-.11,z*.5,.123,.279,z+.133,black)
    b.box(x,.058,z,.222,.119,.222,0x51514e)
    if(!b.level){
      for(const s of [-1,1])for(const j of [0,1])
        b.pipe([x+s*.039,y-.213+j*.117,z+.061],[x+s*.039,y-.213+j*.117,z+.081],
          .012,silver,'metal',.012,6)
    }
  }
  if(!b.level){
    for(const x of [8.858,12.56])lamp(b,x,2.768,1.991,0,true)
    for(let i=1;i<9;i++)b.box(l+(r-l)*i/9,2.766,1.693,.014,.011,3.087,0xa49586)
    b.pipe([7.139,-.081,3.143],[7.139,2.526,3.143],.041,black,'metal',.041,7)
    b.pipe([7.139,2.512,3.143],[7.139,2.515,2.674],.041,black,'metal',.041,7)
    b.pipe([7.139,2.504,2.681],[7.139,2.793,2.681],.041,black,'metal',.041,7)
  }
}

function plaque(b,name){
  const x=11.07,z=3.414
  for(const u of [x-1.572,x+1.572])
    b.box(u,.796,z-.107,.093,1.648,.083,0x26221d)
  b.box(x,1.211,z,3.78,1.162,.16,0xa0462a,'plaster',.851)
  b.hit(x,z,3.78,.176)
  if(b.level>1)return
  b.label(name,x,1.216,z+.086,3.564,1.007,0xe5d9c1,null,'shopfront')
  if(!b.level){
    for(const u of [x-1.79,x,x+1.79])for(const h of [1.672,.751])
      b.pipe([u,h,z+.073],[u,h,z+.102],.017,0x33271f,'metal',.017,7)
  }
}

export function containerCafe(b,low,data){
  const name=data[1]
  b.at(east,datum,south,yaw,()=>b.at(17,0,0,Math.PI,()=>{
    sides(b)
    b.box(8.5,2.565,-.129,17,5.697,.258,white,'plaster',.617)
    if(b.level<2){
      for(let i=1;i<5;i++)b.box(i*3.343,4.225,.011,.019,2.369,.013,0x8d887f)
      for(const [l,r] of [[4.471,6.59],[6.715,9.074],[9.196,11.45]])
        louvre(b,l,r,3.192,3.586,.036,0x414241)
    }
    for(const [l,r] of [[0,1.114],[3.202,4.362],[11.609,13.386]]){
      castPanel(b,l,r,-.188,5.428,.197,concrete)
      for(const [x,angle] of [[l,-Math.PI*.5],[r,Math.PI*.5]]){
        b.at(x,0,.099,angle,()=>castPanel(b,-.099,.099,-.188,5.428,0,concrete))
      }
    }
    utility(b)
    walkup(b)
    servery(b)
    pavilion(b)
    plaque(b,name)
  }))
  const nx=-Math.sin(yaw),nz=-Math.cos(yaw)
  const e={cx:east-nz*8.5,cz:south+nx*8.5,nx,nz,w:17,yaw:yaw-Math.PI}
  const door={x:east-nz*10.62,z:south+nx*10.62,t:-2.12,grade:datum,width:1.302,index:1}
  const unit={door,grade:datum,label:{name},entry:1,access:true}
  return {wall:datum+top-low,faces:[{e,wall:top,low:datum,units:[unit]}]}
}
