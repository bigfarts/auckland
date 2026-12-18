import {PI,pick,rand,withSeed,shade} from './mesh.js'
import {shrub} from './gardens.js'

const white=0xf6f3eb

export function spandrel(b,x,y,z,sign,trim,curved){
  const arc=t=>{
    const a=PI*t*.5
    return [x+sign*(.536-.493*Math.cos(a)),y+2.036+.493*Math.sin(a)]
  }
  if(curved){
    for(let j=0;j<9;j++){
      const [a,h]=arc(j/9),[c,k]=arc((j+1)/9)
      b.beam(a,h,c,k,z,.062,.075,white,'detail')
    }
    for(let j=0;j<4;j++){
      const [a,h]=arc((j+1.25)/6.1)
      b.box(a,(h+y+2.515)/2,z,.029,y+2.543-h,.041,white,'detail')
    }
    b.pipe([x+.104*sign,y+2.391,z-.031],[x+.104*sign,y+2.391,z+.039],.044,trim,'detail')
  }else{
    b.beam(x,y+2.075,x+sign*.516,y+2.59,z,.076,.096,white)
    for(let j=1;j<6;j++)b.box(x+j*sign*.08,y+2.305+j*.04,z,.032,.49-.08*j,.044,white,'detail')
  }
}

// Timber post with turned collars and chamfered stock between the plinth
// and the square top block that takes the fretwork.
export function turned(b,p,y,z,trim){
  b.box(p,y+2.366,z,.127,.583,.127,white)
  const rings=[[.837,.089],[.987,.09],[1.02,.067],[1.061,.077],[1.157,.059],
    [1.784,.052],[1.917,.077],[1.974,.058],[2.035,.085],[2.118,.089]]
  for(let i=1;i<rings.length;i++){
    const [l,a]=rings[i-1],[h,c]=rings[i]
    b.pipe([p,y+l,z],[p,y+h,z],a,white,'paint',c,10,false)
  }
  for(const k of [1.043,1.922])b.pipe([p,y+k,z],[p,y+k+.024,z],.081,trim,'detail',.081,10)
}

function planter(b,x,y,z,scale){
  const terra=pick([0xb45f41,0x966044,0xe5ddcb,0x495956,0x324138])
  const jar=(a,bottom,c,top,col)=>b.pipe([x,y+a*scale,z],[x,y+c*scale,z],bottom*scale,col,'paint',top*scale,15)
  jar(0,.148,.044,.15,shade(terra,.58))
  jar(.043,.151,.413,.216,terra)
  jar(.359,.224,.438,.227,shade(terra,1.083))
  jar(.43,.209,.44,.209,0x29251d)
  shrub(b,x,y+.403*scale,z,.532*scale,pick([0,2,3]))
}

function seat(b,x,y,z,trim){
  const timber=pick([0x916a46,0x594934,0xa37a4f,0xc5aa83])
  b.at(x,y,z,rand(-.09,.09),()=>{
    for(const side of [-.658,.658]){
      b.box(side,.25,.167,.07,.498,.067,trim)
      b.box(side,.392,0,.067,.066,.477,trim)
      b.at(side,.461,-.202,0,()=>b.box(0,0,0,.064,.926,.067,trim),-.122)
      b.box(side,.55,.16,.057,.196,.048,trim)
      b.box(side,.664,0,.094,.05,.48,timber)
    }
    for(let i=0;i<5;i++){
      b.box(0,.45,.186-.091*i,1.255,.046,.08,shade(timber,.88+.054*i))
      if(i<4)b.box(0,.59+i*.096,-.181-i*.011,1.37,.08,.049,shade(timber,1.03-.041*i))
    }
  })
}

export function fittings(b,left,right,y,d,doorX,trim,posts,seed){
  const c=(left+right)/2,w=right-left
  if(!y){
    // Slatted skirt, recessed to catch a narrow line of shade below the
    // deck. The porch and ground elevations vary from lot to lot.
    b.box(c,-.788,d-.29,w-.068,1.136,.12,0x312e27)
    for(let i=0;i<10;i++)b.box(c,-.317-i*.105,d-.114,w,.082,.048,0xcdcabe,'paint',.67)
    for(const x of posts)b.box(x,-.739,d-.079,.137,1.06,.132,white)
    for(const x of [left+.064,right-.064])b.box(x,-.742,d*.461,.103,1.081,d*.91,0x959488,'plaster')
  }
  // Tongue and groove decking with thin lengthwise seams.
  const n=Math.round((d-.1)/.119)
  for(let i=1;i<n;i++)b.box(c,y-.002,.104+i*(d-.1)/n,w,.005,.0048,0x363732,'detail')
  // Outboard rainhead, offsets and pipe saddles down the end post.
  const side=(right-doorX>doorX-left)?1:-1
  const x=side>0?right-.062:left+.062
  const a=x+.097*side
  const z=d-.049
  b.box(c,y+2.652,d+.204,w+.31,.021,.046,white,'detail')
  b.pipe([a,y+2.579,d+.134],[a,y+2.686,d+.134],.063,trim,'paint',.092)
  b.pipe([a,y+2.439,z],[a,y+2.591,d+.134],.049,trim)
  b.pipe([a,y-(y?.97:1.17),z],[a,y+2.461,z],.046,trim)
  for(const h of [.22,1.394,2.34]){
    b.pipe([a,y+h,z],[a,y+h+.026,z],.052,white,'detail')
    b.box(x+.017*side,y+h+.011,z-.089,.173,.026,.038,white,'detail')
  }
  withSeed(seed,()=>{
    const width=Math.abs(x-doorX)-.864
    if(width>1.035)planter(b,x-side*.449,y,d*.634,rand(.8,1.28))
    if(width>2.73&&rand()<.6)seat(b,x-side*1.664,y,.711,trim)
    const other=side>0?left:right
    if(Math.abs(other-doorX)>2.02&&rand()<.63)planter(b,other+side*.438,y,d-.613,rand(.65,1.04))
    if(!y){
      const fabric=pick([0x705239,0x42433b,0x884d3a,0x92764b])
      b.box(doorX,.008,.519,.855,.016,.504,shade(fabric,.52),'detail')
      b.box(doorX,.015,.519,.804,.012,.457,fabric,'detail')
    }
  })
}
