// Bare trees still carry the previous year's woody extensions when
// laminae and green leaf stalks drop. At a distance the same bearing is
// preserved in the paired outline of a tapered shoot. No billboarding.
import {jitterSeed} from './world.js'
import {axisFor,between,polar,move,tau,tint} from './vegetation-geometry.js'

const twig=tint(0xb0a18a),bud=tint(0xeadbc1)

export function taper(g,base,end,width,c){
  const direction=end.clone().sub(base)
  const length=direction.length()
  if(length<.003)return
  direction.divideScalar(length)
  const v0=.781,v1=v0+length
  const side=axisFor(direction,base.y*3.57)
  const next=g.p.length/3
  const n=3
  for(let k=0;k<n;k++){
    const p=move(base,side,width)
    g.vertex(p,side,c,k/n,v0,k%2?.776:.89)
    side.applyAxisAngle(direction,tau/n)
  }
  const tip=g.vertex(end,direction,c,.52,v1,1)
  for(let k=0;k<n;k++)g.i.push(next+k,next+(k+1)%n,tip)
}

// Carry a lateral up to one final elbow before it tapers to a bud.
// The two rings share a frame so the inside of the elbow stays closed.
export function elbow(g,base,knuckle,end,width,c){
  const v=knuckle.clone().sub(base)
  if(v.lengthSq()<.000002)return
  v.normalize()
  const side=axisFor(v,base.y*3.57)
  const start=g.p.length/3
  for(let j=0;j<2;j++)for(let i=0;i<3;i++){
    const n=move(side,v,.03).normalize()
    const p=move(j?knuckle:base,side,width*(j?.627:1))
    g.vertex(p,n,c,.333*i,.461+j*.157,j?.896:.814)
    side.applyAxisAngle(v,tau/3)
  }
  const tip=g.vertex(end,v,c,.36,.893,1)
  for(let j=0;j<3;j++){
    const a=start+j,b=start+(j+1)%3
    g.i.push(a,b,b+3,a,b+3,a+3,a+3,b+3,tip)
  }
}

// The last ring of the extension is also the basal ring of its terminal
// bud. Changing the bud colour with the season leaves this join intact,
// even when the shaft is less than a pixel wide against a bright sky.
function extension(g,base,knot,end,dir,width,length){
  const shaft=end.clone().sub(base)
  if(shaft.lengthSq()<.0001)return
  const head=shaft.normalize()
  const axis=move(head,dir,.72).normalize()
  const side=axisFor(head,base.z*4.37)
  let prior
  for(let j=knot?0:1;j<=2;j++){
    const a=j===2?end:j===1&&knot?knot:base
    const r=width*(j===2?.768:j===1&&knot?.718:1)
    const start=g.p.length/3
    for(let i=0;i<3;i++){
      const p=move(a,side,r)
      const n=move(side,j===2?axis:head,j===2?.196:.056).normalize()
      g.vertex(p,n,j===2?bud:twig,i/3,j===2?-11:.318+j*.19,.843+.057*j)
      side.applyAxisAngle(head,tau/3)
    }
    if(prior!==undefined)for(let i=0;i<3;i++){
      const m=(i+1)%3
      g.i.push(prior+i,prior+m,start+m,prior+i,start+m,start+i)
    }
    prior=start
  }
  const tip=g.vertex(move(end,axis,length),axis,bud,.5,-10.98,1)
  g.i.push(prior,prior+1,tip,prior+1,prior+2,tip,prior+2,prior,tip)
}

function node(start,bend,end,t){
  if(!bend)return between(start,end,t)
  return t<.5?between(start,bend,2*t):between(bend,end,2*t-1)
}

export function winterTwigs(g,model,level,rings){
  const rnd=jitterSeed((model.cfg.seed??7219)+4133)
  const radius=model.cfg.juvenile?.874:1
  if(model.tips){
    if(level>1)return
    const lateral=jitterSeed(16747+model.cfg.seed),side=jitterSeed(6241+model.cfg.seed)
    for(const {p,reach,spray,outward,knuckle} of model.tips){
      const end=move(reach,spray.v,spray.r*rnd(.361,.627))
      const span=radius*rnd(.0063,.0096)
      const length=rnd(.018,.032)
      const bearing=p.x*3.17+p.z
      const direction=polar(bearing,1,rnd(-.17,1.371)).addScaledVector(outward,.543).normalize()
      const second=rnd()<.677,third=rnd()<.631
      if(!level){
        // The live extension continues in the direction of its parent
        // internode before turning up into the light. Side buds break at
        // different points, with a less vigorous shoot close to the tip.
        const bend=move(between(p,end,lateral(.382,.667)),outward,.108*spray.r)
          .addScaledVector(direction,.046*spray.r)
        bend.y-=spray.r*.034
        extension(g,p,bend,end,spray.v,span,length)
        const ring=rings.get(p)
        const start=node(knuckle,ring,p,lateral(.607,.978))
        const tip=move(start,direction,lateral(.267,.649)*spray.r)
        tip.y+=.121*spray.r
        taper(g,start,tip,span*1.066,twig)
        if(second){
          const internode=node(knuckle,ring,p,lateral(.059,.532))
          const v=polar(bearing+2.38,.843,lateral(.159,.772)).addScaledVector(outward,.419)
          const q=move(internode,v,lateral(.234,.517)*spray.r)
          if(ring){
            // Secondary shoots follow the parent wood a short way
            // before diverging and bending up to their dormant tips.
            const join=move(between(internode,q,.467),outward,side(.037,.134)*spray.r)
            join.y-=spray.r*side(.021,.084)
            elbow(g,internode,join,q,span*1.355,twig)
            const dir=move(outward,direction,-.66).normalize()
            const tip=move(join,dir,spray.r*side(.184,.479))
            tip.y+=spray.r*.123
            taper(g,join,tip,span*.897,twig)
          }else taper(g,internode,q,span*1.179,twig)
          if(third){
            const origin=between(bend,end,lateral(.001,.626))
            taper(g,origin,move(origin,v,.263*spray.r),span*.791,twig)
          }
        }
      }else if(third)taper(g,p,end,span*1.548,twig)
    }
  }else if(model.cfg.vault&&!level){
    const buds=new Map()
    for(const {path} of model.limbs)if(path.length===2)buds.set(path[0],path[1])
    for(const m of model.limbs){
      if(!m.terminal)continue
      const last=m.path.at(-1)
      const bearing=last.clone().sub(m.path.at(-2)).normalize()
      // A short internode already bears the final two leaf clusters.
      const base=buds.get(last)??last
      const side=polar(last.z*3+last.x,.627,.961)
      const dir=move(bearing,side,.583).normalize()
      const end=move(base,dir,rnd(.059,.219))
      extension(g,base,null,end,dir,.0068,.023)
    }
  }
}

// Retain thin limbs without allocating a full set of cylinders in the
// intermediate mesh. Preserve all branch sites even for sparse foliage.
export function wire(g,m,level){
  const path=m.path,r=m.r
  if(level===1&&path.length>2&&!m.terminal){
    elbow(g,path[0],path[1],path.at(-1),Math.max(.012,r[0]*1.122),m.c)
    return
  }
  taper(g,path[0],path.at(-1),Math.max(level===1?.0131:.0241,r[0]),m.c)
}
