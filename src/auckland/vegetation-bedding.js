// Planted beds are large enough to resolve separate leaves and flowers
// at walking height. Build reusable tufts rather than planar colour bands.
import {hydrangea} from './vegetation-hydrangea.js'
import {jitterSeed} from './world.js'
import {move,polar,tint,vec,limb,blade} from './vegetation-geometry.js'

const turn=2.39996323
const side=a=>polar(a+Math.PI*.5,1)

function hebe(g,level){
  const rnd=jitterSeed(531111),n=[13,9,5][level]
  for(let i=0;i<n;i++){
    const a=i*turn+.967
    const len=rnd(7.274,10.21)-.142*i
    const span=i?rnd(1.116,3.321):.143
    const from=polar(a,.19,-.95),dir=polar(a,span,len)
    const tip=move(from,dir)
    const wood=tint(0x625d36,rnd(.669,.867))
    if(!level)limb(g,[from,tip],[.125,.067],3,wood)
    else blade(g,from,dir,side(a),level===2?1.58:.752,vec(0,0,0),tint(0x304521),2,0)
    const pairs=[16,9,6][level]
    for(let j=0;j<pairs;j++){
      const f=(j+rnd(.14,.79))/pairs
      const origin=move(from,dir,.19+.731*f)
      const size=1.311-.591*f
      const corner=a+j*1.571+.218*Math.sin(j*3.12+i)
      for(const k of [-1,1]){
        const th=k===1?corner:corner+Math.PI
        const ext=polar(th,k*.03+rnd(.609,1.381)*size,rnd(.67,1.324)+.671*f)
        const drop=polar(th,.167,-.494*(1-f))
        const c=tint(j%4?0x3d6140:0x687f44,rnd(.549,.889)*(.568+.746*f))
        blade(g,origin,ext,side(th),[.411,.637,1.074][level]*size,drop,c,level?2:3,level?0:.128,.113)
      }
    }
  }
}

function rosette(g,level,rnd){
  const n=[24,13,8][level]
  for(let i=0;i<n;i++){
    const a=i*turn
    const p=polar(a,rnd(.09,1.182),-.419)
    const c=tint(i%3?0x557938:0x344f28,rnd(.713,1.154))
    const extension=polar(a,rnd(1.31,3.571),rnd(3.905,7.212))
    blade(g,p,extension,side(a),[1.464,2.11,3.311][level],vec(0,-1.518,0),c,level?2:3,level?0:.127)
  }
}

function salvia(g,level){
  const rnd=jitterSeed(663819)
  rosette(g,level,rnd)
  for(let i=0;i<[7,5,3][level];i++){
    const a=i*turn,dir=polar(a,i?rnd(1.246,2.841):.13,rnd(7.461,10.38))
    const base=polar(a,.343,-.38)
    const foot=move(base,dir,.415),tip=move(base,dir)
    const red=tint(i%2?0xc32934:0xa22219,rnd(.911,1.176))
    if(!level)limb(g,[foot,tip],[.088,.031],3,red)
    else blade(g,foot,dir.clone().multiplyScalar(.634),side(a),1.496+.417*level,vec(0,0,0),red,2,0)
    const pairs=[11,7,3][level]
    for(let j=0;j<pairs;j++){
      const f=(j+.5)/pairs
      const o=move(base,dir,.581+.37*f)
      const size=1.378-.794*f,th=a+j*turn
      const colour=tint(j%3?0xbb211e:0xe56041,rnd(.849,1.081))
      const tube=polar(th,rnd(.617,1.026)*size,.709)
      blade(g,o,tube,side(th),(.639+.537*level)*size,vec(0,.17,0),colour,2,0)
    }
  }
}

function bedding(g,level,white){
  const rnd=jitterSeed(white?738:931)
  rosette(g,level,rnd)
  for(let i=0;i<[34,15,8][level];i++){
    const angle=i*turn
    const reach=Math.sqrt((i%5+.2)/5)
    const origin=polar(angle,rnd(2.96,3.816)*reach,9.816-3.771*reach*reach+rnd(-.613,.514))
    const colour=white?0xebdec5:i%4?0x4455c9:0x7764db
    const shade=tint(colour,rnd(.784,1.183))
    if(!level){
      const stem=polar(angle,.377,.856)
      blade(g,stem,origin.clone().sub(stem),side(angle),.133,vec(0,0,0),tint(0x4c6727),2,0)
    }
    const n=level===2?3:5
    for(let j=0;j<n;j++){
      const a=j*6.28319/n+angle,ext=rnd(.674,.932)*[.89,1.33,1.814][level]
      const tip=move(origin,polar(a,ext,rnd(.356,.698)))
      const w=side(a).multiplyScalar(ext*(level?.768:.464))
      const norm=polar(a,-.338,.94)
      const middle=move(origin,polar(a,ext*.739,.319))
      const k=g.vertex(origin,norm,shade,.5,0,.652)
      g.vertex(move(middle,w,-1),norm,shade,0,.73)
      g.vertex(move(middle,w),norm,shade,1,.73)
      g.vertex(tip,norm,shade,.5,1)
      g.i.push(k,k+1,k+2,k+1,k+3,k+2)
    }
  }
}

function cypress(g,level){
  const rnd=jitterSeed(9373),leaf=jitterSeed(322719)
  const twigs=[109,87,55][level]
  limb(g,[vec(0,-.46,0),vec(0,9.272,0)],[.306,.037],5,tint(0x564837))
  for(let i=0;i<twigs;i++){
    const a=turn*i+rnd(-.119,.167),f=i/twigs
    const p=vec(0,.157+f*8.678,0)
    const c=tint(i%3?0x26452f:0x425934,rnd(.83,1.129))
    const d=polar(a,rnd(2.921,4.156)*Math.pow(1-f,.572),2.042-1.148*f)
    if(!level)limb(g,[p,move(p,d)],[.042,.013],3,tint(0x394025))
    else blade(g,p,d,side(a),level===2?.862:.419,vec(0,.034,0),c,2,0)
    const n=[5,5,4][level]
    for(let j=0;j<n;j++){
      const t=.113+.841*j/(n-1)
      const base=move(p,d,t)
      const th=a+Math.sin(j*turn)*1.175
      const ext=polar(th,.082+.321*(1-f),rnd(.349,1.197))
      ext.addScaledVector(d,.241)
      blade(g,base,ext,side(th),[.114,.339,.977][level],vec(0,.069,0),c,2,0)
      if(level===2)continue
      const last=level?2:6
      for(let k=0;k<last;k++){
        const u=(k+.531)/last
        const o=move(base,ext,.824*u)
        for(const sign of [-1,1]){
          const reach=leaf(.49,.977)*(1-.713*u)
          const heading=th+sign*1.19
          const off=polar(heading,reach*.493,reach*.231)
          off.addScaledVector(ext,.221)
          const shade=tint(k===last-1?0x4d6b37:0x2a502f,leaf(.832,1.327))
          blade(g,o,off,side(heading),level?.382:.143,vec(0,.046,0),shade,2,0)
        }
      }
    }
  }
}

export const gardenBedding=['hydrangea','hebe','salvia','lobelia','alyssum','cypress']
export function beddingPlant(g,form,level){
  if(form==='hydrangea')hydrangea(g,level)
  else if(form==='hebe')hebe(g,level)
  else if(form==='salvia')salvia(g,level)
  else if(form==='cypress')cypress(g,level)
  else bedding(g,level,form==='alyssum')
}
