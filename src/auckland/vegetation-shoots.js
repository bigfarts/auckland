// The crown's attachment matrices already encode the angle, size and
// shelter of each shoot. These small shared meshes resolve its final
// growth in that local frame. Use the same joints and tips at every
// detail level, thinning only the skin of each blade and petiole.
import {jitterSeed} from './world.js'
import {Surface,vec,move,between,cross,axisFor,tint,limb,blade} from './vegetation-geometry.js'
import {taper} from './vegetation-twiglets.js'

const seed={coast:19737,rock:6829,kauri:37360,podocarp:8321,fig:23909}
export function shootHabit(form){
  const kind=form.startsWith('road-')?form.slice(5):form
  return seed[kind]?kind:''
}

const pi=Math.PI
const oval=t=>Math.sin(pi*t)**.427*(.935+.146*t)
const pointed=t=>Math.sin(pi*t)**.598*(1.091-.169*t)
const oblong=t=>Math.sin(pi*t)**.232
const lance=t=>Math.sin(pi*t)**.413*(1.192-.456*t)

function growingWood(g,compact,colour){
  function twig(p,q,r,mid=null,stalk=false){
    const from=g.uv.length
    if(compact||stalk){
      if(mid)taper(g,p,mid,r*1.137,colour)
      taper(g,mid||p,q,r*(mid?.923:1.156),colour)
    }else if(mid)limb(g,[p,mid,q],[r,r*.82,r*.548],3,colour)
    else limb(g,[p,q],[r,r*.618],3,colour)
    // A negative U keeps tissue and seasonal pigment off the wood.
    g.uv.fill(-1,from)
  }
  function leader(count,narrow){
    const path=[vec()],radii=[]
    for(let j=0;j<count;j++){
      const f=(j+1)/count
      path.push(narrow?vec(.049*Math.sin(f*6.11),f*.831,.029*Math.sin(f*9.26)):
        vec(.036*Math.sin(f*7.11),f*.844,.028*Math.sin(f*9.51)))
      radii.push(narrow?.0082-.0053*f:.0098-.0063*f)
    }
    if(compact){
      for(let j=0;j<count;j++)twig(path[j],path[j+1],radii[j])
    }else{
      const from=g.uv.length
      limb(g,path,[...radii,.0024],3,colour)
      g.uv.fill(-1,from)
    }
    return path
  }
  return {twig,leader}
}

function leafy(g,habit,compact,near,rnd,wood){
  const fig=habit==='fig'
  // Opposite, quarter-turned pairs on a pōhutukawa. Figs carry fewer,
  // broader blades alternating on longer stems, with a longer drip tip.
  const shape=fig?pointed:oval
  const count=7
  const segments=compact?3:near?9:4
  const path=wood.leader(count,false)
  for(let i=0;i<count;i++){
    const f=(i+1)/count,joint=path[i+1]
    const a=fig?i*2.4+.31:pi*(i%2+.5*Math.floor(i/2))+.38+.178*Math.sin(i*4.73)
    const reach=(1.13-.48*f)*rnd(.222,.347)
    const end=move(joint,vec(Math.cos(a)*reach,rnd(.147,.228),Math.sin(a)*reach*.778))
    const branch=end.clone().sub(joint).normalize()
    const pair=axisFor(branch,rnd(-.627,.589))
    const crook=move(between(joint,end,.5),pair,.019*Math.sin(1.294+i*2.179))
    crook.y+=.009
    wood.twig(joint,end,.0048,crook)
    const n=fig?4:6
    for(let k=0;k<=n;k++){
      const basal=k===n
      const node=fig?k:Math.floor(k/2)
      const t=basal?0:fig?.286+.23*node:.389+.304*node
      const anchor=t<.5?between(joint,crook,t*2):between(crook,end,t*2-1)
      const azimuth=basal?1.66:fig?node*2.398:pi*(k%2+node*.5)
      const side=pair.clone().applyAxisAngle(branch,azimuth+rnd(-.133,.133))
      const dir=move(side,branch,rnd(.412,.89)+.377*t).normalize()
      const edge=axisFor(dir,rnd(-.991,1.178))
      const len=fig?rnd(.12,.182):rnd(.097,.147)
      const stem=fig?.281:.132
      const root=compact?anchor:move(anchor,dir,len*stem)
      if(!compact)wood.twig(anchor,move(root,dir,.069*len),fig?.0037:.0026,null,true)
      const span=len*(fig?rnd(.396,.566):rnd(.471,.591))*(fig&&compact?.935:1)
      const drift=vec(0,-len*(fig?rnd(.136,.43):rnd(.033,.207)),rnd(-.157,.171)*len)
      const fresh=f+.451*t+rnd(-.194,.188)>1.19
      const colour=fig?(fresh?0x7e8947:0x596f3d):(fresh?0x7d884d:0x5d6e42)
      const col=tint(colour,rnd(.781,1.184)*(.821+.164*f))
      blade(g,root,dir.multiplyScalar(len*(compact?1+stem:1)),edge,span,
        drift,col,segments,compact?0:fig?.178:.221,rnd(-.431,.418),shape)
    }
  }
}

// Resolve the combs in the canopy as separate, slightly rolled needles.
// A compact needle integrates its width down to one tapered triangle.
function combs(g,habit,compact,near,rnd,wood){
  const kauri=habit==='kauri'
  const count=11,path=wood.leader(count,true)
  for(let i=0;i<count;i++){
    const f=(i+1)/count,a=i*2.397+.169,joint=path[i+1]
    const reach=rnd(.258,.354)*(1.15-.537*f)
    const end=move(joint,vec(Math.cos(a)*reach,rnd(.128,.204),Math.sin(a)*reach*.759))
    const branch=end.clone().sub(joint).normalize()
    const side=axisFor(branch,rnd(-.871,.637))
    wood.twig(joint,end,.0039)
    const n=14
    for(let j=0;j<=n;j++){
      const t=j/n
      const anchor=between(joint,end,t)
      const roll=pi*(j%2)+.46*t+rnd(-.511,.389)
      const transverse=side.clone().applyAxisAngle(branch,roll)
      const dir=move(transverse,branch,rnd(.541,1.09)+.498*t).normalize()
      const axis=axisFor(dir,rnd(-.819,1.02))
      const len=kauri?rnd(.067,.093):rnd(.089,.124)
      const width=kauri?rnd(.307,.386):rnd(.172,.241)
      const span=len*width*(near?.951:1)
      const colour=tint(kauri?0x637849:t>.786?0x7f8644:0x606d3e,rnd(.659,1.14)*(.88+.189*t))
      const sweep=vec(0,rnd(-.152,.064)*len,rnd(-.159,.126)*len)
      const twist=rnd(-.294,.387)
      if(compact){
        const normal=cross(axis,dir)
        const k=g.vertex(move(anchor,axis,-span*.668),normal,colour,0,0,.677)
        g.vertex(move(anchor,axis,span*.668),normal,colour,1,0,.677)
        g.vertex(move(anchor,dir,len).add(sweep),normal,colour,.5,1)
        g.i.push(k,k+1,k+2)
      }else blade(g,anchor,dir.multiplyScalar(len),axis,span,sweep,colour,
        near?6:3,0,twist,kauri?oblong:lance)
    }
  }
}

export function evergreenTip(habit,compact,near){
  const g=new Surface(),rnd=jitterSeed(seed[habit])
  const wood=growingWood(g,compact,tint(habit==='coast'||habit==='rock'?0x85684c:0x736145))
  const sprig=habit==='kauri'||habit==='podocarp'?combs:leafy
  sprig(g,habit,compact,near,rnd,wood)
  return g.geometry()
}
