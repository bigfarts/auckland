// Bare trees still carry the previous year's woody extensions when
// laminae and green leaf stalks drop. At a distance the same bearing is
// preserved in the paired outline of a tapered shoot. No billboarding.
import {jitterSeed} from './world.js'
import {axisFor,between,polar,move,up,tau,tint} from './vegetation-geometry.js'

const twig=tint(0xb0a18a),bud=tint(0xeadbc1)

function taper(g,base,end,width,c,twoSided=false,shoot=false){
  const direction=end.clone().sub(base)
  const length=direction.length()
  if(length<.003)return
  direction.divideScalar(length)
  const v0=shoot?-11:.781,v1=v0+length
  const side=axisFor(direction,base.y*3.57)
  const next=g.p.length/3
  const n=twoSided?4:3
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
function elbow(g,base,knuckle,end,width,c){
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

export function winterTwigs(g,model,level){
  const rnd=jitterSeed((model.cfg.seed??7219)+4133)
  const radius=model.cfg.juvenile?.865:1
  if(model.tips){
    if(level>1)return
    for(const {p,reach,spray,outward,knuckle} of model.tips){
      const extension=move(reach,spray.v,spray.r*rnd(.361,.627))
      const span=radius*rnd(.0041,.0077)
      const end=move(extension,spray.v,rnd(.019,.036))
      const bearing=p.x*3.17+p.z
      const direction=polar(bearing,1,rnd(-.38,1.14)).addScaledVector(outward,.323).normalize()
      const joint=move(p,direction,.498*spray.r)
      const axil=move(joint,up,.141*spray.r)
      const second=rnd()<.594,third=rnd()<.521
      if(!level){
        const bend=move(between(p,extension,.467),direction,.043)
        elbow(g,p,bend,extension,span*1.308,twig)
        taper(g,extension,end,span*1.513,bud,true,true)
        taper(g,p,axil,span*1.174,twig)
        if(second){
          const internode=between(knuckle,p,.587)
          const q=move(internode,polar(bearing+2.38,.846,.713),.536*spray.r)
          taper(g,internode,q,span*1.331,twig)
          if(third)taper(g,bend,move(bend,up,.139),span*.919,twig)
        }
      }else if(third)taper(g,p,extension,span*1.944,twig)
    }
  }else if(model.cfg.vault&&!level){
    for(const m of model.limbs){
      if(!m.terminal)continue
      const last=m.path.at(-1)
      const bearing=last.clone().sub(m.path.at(-2)).normalize()
      const next=move(last,bearing,rnd(.058,.293))
      const side=move(next,polar(last.z*3+last.x,1,.611),.047)
      taper(g,last,side,.0044,twig)
      taper(g,side,move(side,bearing,.026),.0088,bud,false,true)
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
