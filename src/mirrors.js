import * as T from '../vendor/three/three.module.js'
import {Build,V,TAU,shade} from './mesh.js'
import {reflections} from './materials.js'

// Door attachment, housing centre, width, glass height and housing depth
// in local model space. Front is positive Z. The two mirrors aim inwards
// at slightly different angles for the right-hand driving position.
const fittings={
  hatchback:[.761,1.059,.686,.938,1.108,.553,.209,.133,.121],
  wagon:[.81,1.046,.701,1.01,1.096,.548,.226,.143,.14],
  sedan:[.812,1.048,.697,1.007,1.099,.547,.23,.145,.139],
  suv:[.851,1.318,.832,1.056,1.396,.649,.26,.171,.16],
  pickup:[.851,1.316,1.151,1.056,1.396,.967,.26,.171,.16],
  multivan:[.827,1.29,1.199,1.006,1.391,1.035,.227,.171,.148],
  cargo:[.825,1.371,1.917,1.014,1.456,1.709,.242,.189,.161],
  offroad:[.853,1.235,.423,1.024,1.348,.269,.224,.193,.15]
}

export function mirrorMaterial(){
  const material=new T.MeshStandardMaterial({
    vertexColors:true,roughness:.074,metalness:.871,side:T.DoubleSide,
    color:0x525a5c,envMapIntensity:.36
  })
  reflections(material,'mirror')
  return material
}
export function wingMirrors(trim,info,paint){
  const group=new T.Group()
  const b=new Build(group,{trim,mirror:mirrorMaterial()})
  const [a,y,z,cx,cy,cz,w,h,d]=fittings[info.service?'cargo':info.f]
  const black=0x202225,ebony=0x141719
  const van=info.f==='multivan'
  for(const side of [-1,1]){
    const turn=side<0?.259:.36
    const U=V(side*Math.cos(turn),0,-Math.sin(turn))
    const D=V(side*Math.sin(turn),0,Math.cos(turn))
    const centre=V(cx*side,cy,cz)
    // Rubber door pad, hinge and tapered stalk.
    const foot=V(side*a,y,z)
    const pad=foot.clone().add(V(.054*side,.019,-.018))
    const shoulder=centre.clone().addScaledVector(U,-w*.285).addScaledVector(D,d*.44)
    shoulder.y-=h*.336
    const joint=shoulder.clone().add(V(-side*.021,-.026,.011))
    b.pipe(foot,pad,.061,black,'trim',.04,14)
    b.pipe(pad,joint,.037,ebony,'trim',.027,14)
    b.pipe(joint,shoulder,.029,black,'trim',.034,14)
    b.pipe(joint.clone().add(V(0,.01)),shoulder,.034,0x373a3d,'trim',.037,14)
    const count=28
    const round=x=>Math.sign(x)*Math.pow(Math.abs(x),van?.546:.673)
    const at=(f,r,k)=>{
      const u=round(Math.cos(k*TAU/count)),v=round(Math.sin(k*TAU/count))
      const p=centre.clone().addScaledVector(U,.5*w*r*u).addScaledVector(D,f*d)
      p.y+=.5*h*r*(v*(1.-.087*u)+.112*u)
      return p
    }
    function skin(key,layers){
      const batch=b.batch(key)
      for(let j=0;j<layers.length;j++){
        const [f,r,c]=layers[j]
        const before=layers[Math.max(0,j-1)],after=layers[Math.min(layers.length-1,j+1)]
        for(let k=0;k<=count;k++){
          const p=at(f,r,k),i=batch.p.length/3,l=i-count-1
          const hoop=at(f,r||.01,k+.1).sub(at(f,r||.01,k-.1))
          const meridian=at(after[0],after[1],k).sub(at(before[0],before[1],k))
          const n=V().crossVectors(hoop,meridian).normalize().multiplyScalar(side)
          const v=Math.sin(k*TAU/count)
          const paintColour=key==='trim'&&v<-.59&&r>.71?black:c
          b.vert(batch,p,n,shade(paintColour,key==='mirror'?1:.87+.13*v),k/count,j/layers.length)
          if(j&&k){
            if(side>0)batch.i.push(l-1,l,i,l-1,i,i-1)
            else batch.i.push(i,l,l-1,i-1,i,l-1)
          }
        }
      }
    }
    // A small convexity moves the rear street through the glass as the
    // viewer passes. The glass sits behind the raised double rubber lip.
    skin('mirror',[[.011,0,0xffffff],[.013,.28,0xffffff],[.02,.57,0xffffff],
      [.032,.735,0xffffff],[.045,.901,0xe9eded]])
    const cap=van||info.f==='offroad'?0x282a2c:paint
    skin('trim',[[.092,.861,ebony],[.012,.882,ebony],[-.01,.935,black],[.012,.98,black],
      [.085,1,black],[.209,1.014,black],[.224,1.007,ebony],[.242,1.021,cap],[.43,.996,cap],
      [.623,.897,cap],[.771,.765,cap],[.895,.549,cap],[.964,.327,cap],[1,0,cap]])
    if(!van){
      let prev
      for(let i=-4;i<=3;i++){
        const q=at(.41,1.013,i*.424-1.059)
        if(prev)b.pipe(prev,q,.006,0xd8d7cd,'trim',.0058,5,false)
        prev=q
      }
    }
  }
  b.flush('Wing')
  for(const part of group.children){
    part.userData.limit=part.name==='Wing mirror'?42:84
    part.castShadow=part.name==='Wing trim'
    part.receiveShadow=true
  }
  return group.children.slice()
}
