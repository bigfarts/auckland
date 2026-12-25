// Planted beds are large enough to resolve separate leaves and flowers
// at walking height. Build reusable tufts rather than planar colour bands.
import {Float32BufferAttribute} from '../../vendor/three/three.module.js'
import {hebe} from './vegetation-hebe.js'
import {griselinia} from './vegetation-griselinia.js'
import {strelitzia} from './vegetation-strelitzia.js'
import {hydrangea} from './vegetation-hydrangea.js'
import {habit,seasonalPart} from './vegetation-garden-calendar.js'
import {jitterSeed} from './world.js'
import {move,polar,tint,vec,limb,blade,cross,Surface,spray,axisFor} from './vegetation-geometry.js'

const turn=2.39996323
const side=a=>polar(a+Math.PI*.5,1)


function rosette(g,level,rnd){
  const n=[14,13,8][level]
  for(let i=0;i<n;i++){
    const a=i*turn
    const p=polar(a,rnd(.09,1.182),-.419)
    const c=tint(i%3?0x557938:0x344f28,rnd(.713,1.154))
    const extension=polar(a,rnd(1.31,3.571),rnd(3.905,7.212))
    blade(g,p,extension,side(a),[1.464,2.11,3.311][level],vec(0,-1.518,0),c,level?2:3,level?0:.127)
  }
}

// The lower lip projects past the mouth of each narrow tube. Keep a
// darker red calyx and a light rolled edge below the opening.
function floret(g,origin,angle,length,width,colour,rnd){
  const edge=side(angle),dir=polar(angle,.836,rnd(.518,1.073)).normalize()
  const normal=cross(edge,dir)
  const o=g.vertex(origin,normal,colour,-1,0,.344)
  const point=(reach,across,lift,light)=>{
    const p=move(origin,dir,reach*length).addScaledVector(edge,across*width).addScaledVector(normal,lift*width)
    const n=move(normal,edge,.72*across).addScaledVector(dir,reach-.652).normalize()
    g.vertex(p,n,colour,-1,Math.min(1,reach),light)
  }
  point(.406,-.57,.21,.862)
  point(.396,.589,.25,.682)
  point(.846,-.728,.56,1.143)
  point(.827,.683,.49,.868)
  point(1.089,.139,.237,.995)
  const lip=move(origin,dir,.967*length).addScaledVector(normal,-.517*width)
  g.vertex(lip,move(dir,normal,-.736).normalize(),colour,-1,.941,.694)
  g.i.push(o,o+2,o+1,o+1,o+2,o+4,o+1,o+4,o+3,o+3,o+4,o+5,o+1,o+3,o+6,o+4,o+2,o+6)
}

function salvia(g,level){
  const rnd=jitterSeed(663819),petal=jitterSeed(74817)
  rosette(g,level,jitterSeed(663819))
  for(let i=0;i<[6,5,3][level];i++){
    const a=i*turn,dir=polar(a,i?rnd(1.216,2.851):.13,i?rnd(7.483,10.202):10.141)
    const base=polar(a,.343,-.38)
    const foot=move(base,dir,.362),tip=move(base,dir)
    const from=g.uv.length
    const red=tint(i%2?0xad2632:0x9a261e,rnd(.782,1.071))
    if(!level){
      limb(g,[foot,tip],[.079,.035],3,red)
      for(let j=0;j<4;j++){
        const th=a+j*turn,o=move(base,dir,.316+.099*j)
        const spread=1.548-.178*j
        const colour=tint(0x506e31,petal(.718,1.083))
        blade(g,o,polar(th,spread,1.04),side(th),.627*spread,vec(0,-.416,0),colour,3,.216,.409)
      }
    }else blade(g,foot,dir.clone().multiplyScalar(.634),side(a),1.496+.417*level,vec(0,0,0),red,2,0)
    const pairs=[11,9,4][level]
    for(let j=0;j<pairs;j++){
      const f=(j+.5)/pairs
      const o=move(base,dir,.582+.396*f)
      const size=1.477-1.081*f,th=a+j*turn
      const colour=tint(j%4?0xb82223:0xd74e39,petal(.811,1.097))
      if(!level){
        floret(g,o,th,size*petal(.691,1.061),.198*size,colour,petal)
        floret(g,o,th+Math.PI,size*petal(.521,.966),.184*size,colour,petal)
      }else{
        const tube=polar(th,petal(.617,1.026)*size,.709)
        blade(g,o,tube,side(th),(.691+.513*level)*size,vec(0,.17,0),colour,2,0)
      }
    }
    seasonalPart(g,from,habit.scarlet,foot)
  }
}

// Lobelia faces outwards. Its two small upper lobes sit above the
// broader three-lobed fan. Alyssum carries clusters of tiny crosses.
// The two reduced outlines stand for a spray seen across the path.
const lower=[
  [-.816,-.172],[-.985,-.571],[-.616,-.892],[-.292,-.563],[-.215,-1.16],[.208,-1.172],[.334,-.562],
  [.666,-.908],[.987,-.541],[.819,-.113],[.195,.008],[.49,.544],[.218,.619],[0,.123],
  [-.285,.618],[-.467,.503],[-.194,.021]
]
const cruciform=[
  [-.223,-.211],[-.372,-.724],[.052,-1],[.358,-.786],
  [.198,-.182],[.681,-.386],[.954,-.058],[.832,.317],
  [.208,.237],[.338,.692],[-.049,.986],[-.394,.746],
  [-.218,.196],[-.752,.393],[-.935,.059],[-.733,-.376]
]
const middleLip=[[-.932,-.52],[-.611,-.931],[-.263,-.641],[.167,-1.16],[.347,-.609],
  [.861,-.679],[.876,-.146],[.289,.555],[0,.103],[-.339,.513]]
const middleCross=[[-.31,-.376],[.162,-.961],[.359,-.327],[.916,.118],
  [.356,.381],[-.188,.939],[-.409,.361],[-.952,-.231]]
const tuft=[[-.949,-.291],[.132,-.993],[.928,-.101],[-.089,.697]]

function corolla(g,centre,th,r,white,rnd,level){
  const front=polar(th,white?rnd(.126,.774):rnd(.468,1.241),rnd(.585,1.013)).normalize()
  const x=polar(th-1.571,1).applyAxisAngle(front,white?rnd(0,1.57):rnd(-.31,.382))
  const y=cross(front,x)
  const colour=white?0xefeade:rnd()<.246?0x865eb0:rnd()<.412?0x4545a9:0x4d50b2
  const edge=tint(colour,rnd(.69,1.12)),eye=tint(white?0xb98b44:0xcbd1d7)
  const k=g.vertex(centre,front,eye,-1,.21,white?.588:.459)
  const points=level===2?tuft:level?white?middleCross:middleLip:white?cruciform:lower
  const twist=rnd(-.228,.319)
  for(let j=0;j<points.length;j++){
    const [u,v]=points[j],scale=r*rnd(.916,1.074)
    const l=u*u+v*v
    const cup=.269*l+twist*u*v+.094*Math.sin(j*2.9)
    const p=move(centre,x,u*scale).addScaledVector(y,v*scale).addScaledVector(front,cup*r)
    const n=move(front,x,-.481*u-twist*v).addScaledVector(y,-.491*v-twist*u).normalize()
    g.vertex(p,n,edge,-1,.94,.74+.136*l+.117*u+.143*v)
    g.i.push(k,k+j+1,k+1+(j+1)%points.length)
  }
}

function bedding(g,level,white){
  const seed=white?738:931
  const rnd=jitterSeed(seed)
  // Basal growth remains after the flowering shoots die back. Its
  // age and droop change the silhouette without moving the roots.
  if(level)rosette(g,level,rnd)
  else{
    const leaves=jitterSeed(seed+251)
    for(let i=0;i<(white?18:21);i++){
      const age=leaves(.07,1),a=i*turn+leaves(-.256,.227)
      const run=(1.06+1.934*age)*leaves(.835,1.19)
      const tone=tint(white?0x607442:0x4b6836,leaves(.71,1.184))
      const axis=polar(a,run,leaves(5.243,7.122)-1.036*age)
      const fall=vec(0,-.631-2.258*age,0)
      blade(g,polar(a,.326,-.361),axis,side(a),leaves(.761,1.218),fall,tone,3,0,leaves(-.613,.713),t=>.38+.761*t)
    }
  }
  const count=level===2?8:level?white?11:12:white?11:18
  for(let i=0;i<count;i++){
    const sprig=jitterSeed(seed+217*i)
    const a=i*turn+sprig(-.168,.158)
    const reach=Math.sqrt((i%5+.2)/5)
    const base=polar(a,.213+reach*.428,-.213)
    const stem=polar(a,reach*sprig(2.632,3.367),8.546-2.338*reach*reach+sprig(-.547,.436))
    const dir=stem.clone().sub(base)
    const green=tint(white?0x607541:0x3f5b2a,sprig(.643,1.019))
    const start=g.uv.length
    if(!level){
      blade(g,base,dir,side(a),.113,vec(),green,2,0)
      for(let j=0;j<3;j++){
        const u=a+(j%2?1:-1)*rnd(.74,1.841)
        const p=move(base,dir,.436+j*.21)
        const spread=rnd(1.108,1.921)
        blade(g,p,polar(u,spread,.958),side(u),rnd(.579,.947),vec(0,-.473,0),green,3,0,sprig(-.49,.53),t=>.617+.407*t)
      }
    }else{
      blade(g,base,dir,side(a),level===2?2.11:1.114,vec(),green,2,0)
      if(level===1)blade(g,move(base,dir,.617),polar(a,1.52,1.28),side(a),1.351,vec(),green,2,0)
    }
    const n=level?1:white?4:i%3===0?3:2
    for(let j=0;j<n;j++){
      const th=a+(white?j*2.0944:j?j===1?1.27:-1.329:0)+rnd(-.28,.293)
      const r=level===2?1.04:level?.708:(white?.195:.349)*rnd(.792,1.174)
      let centre=stem
      if(!level){
        // The short stems of the white flowers mature together in
        // compact clusters, with a younger pair of buds above them.
        const offset=white?polar(th,j?rnd(.243,.334):.03,j?rnd(.705,.872):.935):
          polar(th,j?rnd(.386,.763):.135,j?rnd(.216,.799):rnd(.793,1.298))
        centre=move(stem,offset)
        blade(g,stem,offset,side(th),.056,vec(),green,2,0)
        if(white&&!j)for(const sign of [-1,1]){
          const t=a+sign*1.186
          blade(g,centre,polar(t,.097,.172),side(t),.179,vec(),tint(0xbfc28d),2,0)
        }
      }
      corolla(g,centre,th,r,white,rnd,level)
    }
    seasonalPart(g,start,habit.scarlet,base)
  }
}

// Upright conifers at Government House have short dark sprays packed
// in rising overlapping fans. Keep the leader, whorl spacing and taper
// consistent even when distant fans become a single lobed silhouette.
export function uprightCypress(level){
  const rnd=jitterSeed(9373),sprigs=jitterSeed(4327),ends=jitterSeed(1692)
  const g=new Surface(),scales=new Surface(),roots=[]
  const fan=(o,d,rotation,width,shade)=>{
    const length=d.length(),v=d.clone().normalize()
    const u=axisFor(v,rotation)
    const first=scales.p.length
    spray(scales,o,u,v,width,length,shade,0,2-level)
    // Keep these very small terminal fans in the near model as well.
    // Their fine branches do not hand over to broadleaf instances.
    if(!level)for(let i=first;i<scales.p.length;i+=3)
      roots.push(.73*scales.p[i]+.27*o.x,.73*scales.p[i+1]+.27*o.y,.73*scales.p[i+2]+.27*o.z)
  }
  const leader=vec(0,9.833,0)
  limb(g,[vec(0,-.88,0),vec(.066,3.719,-.108),leader],[.281,.174,.029],level?4:7,tint(0x564837))
  const bark=tint(0x483f2e)
  const fans=[7,5,2][level],coarse=level===2
  const n=119
  for(let i=0;i<n;i++){
    const a=i*turn+rnd(-.176,.184)
    const f=(i+.5)/n,age=1-f
    const inner=polar(a-.747,.097,8.853*f-.037)
    const outer=rnd(2.959,3.734)*Math.pow(Math.max(.022,1-f**1.775),.671)
    const joint=move(inner,polar(a-.102,outer*.694,.78+.476*age))
    const end=move(inner,polar(a,outer,1.354+.51*age+rnd(-.144,.172)))
    if(coarse&&i%2&&i<n-6)continue
    const deep=tint(0x1f341d,.657+.383*f)
    // Broad dark secondary shoots remain within the wind-sheltered
    // core. The outer outline is broken up into fine layered scales.
    const axis=move(end,inner,-1)
    const spine=coarse?axis:axis.clone().multiplyScalar(.821)
    blade(g,inner,spine,side(a),coarse?2.41:.744,vec(0,-.187,0),deep,coarse?2:3,0)
    if(!level)limb(g,[inner,joint,end],[.073,.032,.014],3,bark)
    for(let j=0;j<fans;j++){
      const t=.35+.63*j/(fans-1),sign=j%2?1:-1
      const p=move(inner,axis,t)
      const heading=a+sign*sprigs(.571,1.36)
      const span=sprigs(.438,.977)*(1.013-.448*f)
      const rise=sprigs(.846,1.519)*(1.117-.659*f)
      const shoot=polar(heading,span,rise)
      const width=sprigs(1.052,1.497)*[1,1.257,2.24][level]
      const c=tint(j===fans-1?0xc7d8ac:j===0?0x959f91:0x9ab69b,sprigs(.619,1.064)*(.69+.328*t))
      fan(p,shoot,heading+.585*sign,width,c)
      if(coarse)continue
      const dz=shoot.clone().multiplyScalar(.756)
      const twig=tint(j%4?0x264227:0x304d23,sprigs(.532,1.154))
      blade(g,p,dz,side(heading),level?.61:.452,polar(a,.081,-.145),twig,2,0)
      if(level)continue
      for(let k=0;k<2;k++){
        const u=.34+k*.402
        const o=move(p,shoot,u)
        const reach=ends(.516,.814)
        const angle=heading+(k?1:-1)*1.32
        const fringe=polar(angle,reach*.722,reach*(.182+.36*age))
        fringe.addScaledVector(shoot,.227)
        const shade=tint(k===1?0x98b299:0xc5d39f,ends(.61,1.021))
        fan(o,fringe,ends(-1.57,1.57),reach*1.19,shade)
      }
    }
  }
  const needles=scales.geometry()
  if(!level)needles.setAttribute('shootRoot',new Float32BufferAttribute(roots,3))
  return [[g.geometry(),'treeFlax'+level],[needles,'treeNeedles'+level]]
}

export {gardenBedding} from './vegetation-habits.js'
export function beddingPlant(g,form,level,close=false){
  if(form==='hydrangea')hydrangea(g,level)
  else if(form==='hebe')hebe(g,level)
  else if(form==='griselinia')griselinia(g,level,close)
  else if(form==='strelitzia')strelitzia(g,level)
  else if(form==='salvia')salvia(g,level)
  else bedding(g,level,form==='alyssum')
}
