// Furniture inside an enclosed entrance is deliberately independent of
// the walking surface. Its plinths meet the actual sloping vestibule floor.
import {shade} from '../mesh.js'
import {bead} from './architecture-panelling.js'
import {oak,finishedFace} from './architecture-joinery-finish.js'

const umber=0x3c3023
const casing=0x312e2b
const steel=0xa99571
const limestone=0xd5cdbb
const leaf=[0x34482c,0x678157,0x3d663d,0x28523c]

function planter(b,s,x,y,z){
  // Spear-shaped indoor leaves, a narrow folded keel on each blade.
  const ceramic=s.hand===1?0x8a8274:s.hand?0xc9c3b2:0x55514d
  b.pipe([x,y-.047,z],[x,y+.438,z],.156,ceramic,'paint',.209,12,false)
  b.pipe([x,y+.423,z],[x,y+.467,z],.219,shade(ceramic,1.143),'paint',.217,12,false)
  b.disc(x,y+.451,z,.215,umber,'paint',12)
  for(let i=0;i<14;i++){
    const theta=i*2.39996+s.hand
    const c=Math.cos(theta),k=Math.sin(theta)
    const w=.046+.011*(i%4)
    const t=i/14
    const h=.844+.467*t+.065*((i*3)%4)
    const r=.332-.162*t
    const bend=(a,u,v)=>[x+c*a+k*u,y+v,z+k*a-c*u]
    const left=bend(r*.561,-w,.467+.459*(h-.467))
    const right=bend(r*.561,w,.467+.447*(h-.467))
    const base=bend(.064,0,.439),keel=bend(r*.614,0,.467+.462*(h-.467))
    const tip=bend(r,0,h)
    const tone=leaf[i%leaf.length]
    const A=[base,left,tip,keel],C=[base,keel,tip,right]
    if(k>0){A.reverse();C.reverse()}
    b.face('paint',tone,...A,null,[.49,.86,.96,.79])
    b.face('paint',shade(tone,1.187),...C,null,[.41,.72,.995,.89])
  }
}

function desk(b,s,half,y,z){
  const r=half-.128,l=Math.max(-.301,r-2.216)
  const x=.5*(l+r)
  const w=r-l
  // Counter return, inset toe board and a honed stone transaction ledge.
  b.box(x,y+.092,z-.131,w-.088,.217,.397,s.metal)
  b.box(x,y+.544,z-.138,w,.819,.461,s.warm)
  b.box(x,y+.96,z-.142,w+.141,.074,.568,limestone)
  if(b.level)return
  finishedFace(b,l,r,y+.159,y+.912,z+.097,s.warm,oak,s.hand,x,y)
  bead(b,l,r,y+.841,y+.878,z+.091,z+.109,s.metal)
  bead(b,l,r,y+.888,y+.898,z+.096,z+.112,steel)
  const screen=x+.178
  b.box(screen,y+1.024,z-.13,.261,.027,.177,casing)
  b.box(screen,y+1.143,z-.131,.064,.241,.047,casing)
  b.box(screen,y+1.304,z-.158,.538,.301,.026,0x424241)
  b.box(screen,y+1.262,z-.131,.207,.128,.047,casing)
  b.box(l+.209,y+1.053,z+.004,.288,.109,.077,s.metal)
  bead(b,l+.1,l+.326,y+1.031,y+1.077,z+.044,z+.049,steel)
  if(w<1.616)return
  // Small task lamp with a tapered parchment shade and a brass foot.
  const q=r-.244
  b.pipe([q,y+.993,z-.083],[q,y+1.313,z-.083],.016,steel,'metal',.014,6,false)
  b.pipe([q,y+.995,z-.083],[q,y+1.026,z-.083],.128,steel,'metal',.101,9)
  b.pipe([q,y+1.292,z-.083],[q,y+1.533,z-.083],.159,0xd5b690,'archSign',.099,9)
}

function bench(b,s,l,r,y,z){
  const x=.5*(l+r),w=r-l
  b.box(x,y+.428,z,w,.101,.403,s.warm)
  b.box(x,y+.492,z,w-.048,.047,.391,shade(s.deep,.826))
  for(const t of [l+.094,r-.094]){
    b.box(t,y+.162,z,.065,.488,.337,s.metal)
    b.box(t,y+.08,z,.074,.092,.377,s.rails)
  }
}

export function furnishing(b,p,half,d,step){
  if(d<1.501||half<1.283)return
  const s=p.suite,back=-d
  const height=z=>step*(.177-z)/(.177+d)
  if(s.hotel&&half>1.638&&d>1.997&&step<.381){
    const z=back+.977
    desk(b,s,half,height(z),z)
  }else if(!b.level&&s.tall&&half>2.052&&s.hand===1){
    const z=back+.477
    bench(b,s,1.061,half-.167,height(z),z)
  }
  if(b.level||step>.512)return
  const at=side=>{
    const z=-Math.min(.712,d*.43)
    planter(b,s,(half-.41)*side,height(z),z)
  }
  if(s.hotel||s.hand===1||s.brick)at(-1)
  if(!s.hotel&&(s.hand===2||s.compact))at(1)
}

// Small framed colour study, with a linen mat and a recessed backplate.
// A two-layer coast varies by building rather than repeating the same print.
export function print(b,s,w){
  const a=-w*.5,c=w*.5
  const h=Math.min(.984,w*.612)
  const y=1.408-h*.5
  const x=w*.416
  bead(b,a,c,y,y+h,.018,.044,s.metal)
  bead(b,a+.029,c-.029,y+.029,y+h-.029,.044,.057,0xd9d2bd)
  if(w<.665)return
  b.face('paint',s.hand===2?0x92988f:0x739196,[-x,y+.12,.062],[x,y+.12,.062],
    [x,y+h-.101,.062],[-x,y+h-.101,.062],null,[.731,.781,1,.961])
  for(let k=0;k<2;k++){
    const colour=k?shade(s.metal,1.409):s.accent
    const n=7,depth=.067+k*.005
    const base=y+h*.153
    let last
    for(let j=0;j<=n;j++){
      const u=x*(2*j/n-1)
      const v=y+h*(.442-k*.117+.113*Math.sin(j*.929+k*1.95+2.1*s.hand)+.034*Math.cos(j*3.481))
      if(last)b.face('paint',colour,[last[0],base,depth],[u,base,depth],[u,v,depth],last)
      last=[u,v,depth]
    }
  }
}
