import {BufferAttribute} from '../../vendor/three/three.module.js'
import {canopyGLSL,seasonalFamily} from './canopy-calendar.js'

// The camera resolves each shoot into several folded lobes, then
// individual leaves. Give the lobes a common order so the supporting
// midrib never falls out from under its lateral growth.
function budOrder(id){
  let h=Math.imul(id+1,0x9e3779b9)
  h=Math.imul(h^(h>>>16),0x21f0aaad)
  return h>>>24
}

export function seasonalShoots(g,form,resolved=false){
  if(g.attributes.leafOrder)return g
  const family=seasonalFamily(form)
  const {position,shootRoot,uv}=g.attributes,count=position.count
  const order=new Uint8Array(count*2)
  if(family&&shootRoot?.itemSize===4){
    // Folded lobes are contiguous and already carry their joint for
    // wind and the handoff to individual 3D leaves. No graph is needed.
    const r=shootRoot.array
    let id=0
    for(let i=0,k=0;i<count;i++,k+=4){
      if(k&&(r[k]!==r[k-4]||r[k+1]!==r[k-3]||r[k+2]!==r[k-2]))id++
      order[2*i]=budOrder(id)
      order[2*i+1]=family
    }
  }else if(family){
    const parent=Uint32Array.from({length:count},(_,i)=>i)
    const root=i=>{
      while(parent[i]!==i)i=parent[i]=parent[parent[i]]
      return i
    }
    const idx=g.index?.array
    if(idx)for(let i=0;i<idx.length;i+=3){
      const a=root(idx[i])
      parent[root(idx[i+1])]=a
      parent[root(idx[i+2])]=a
    }
    let blade=-1,prior=-1
    for(let i=0;i<count;i++){
      let id=idx?root(i):Math.floor(i/3)
      if(resolved&&uv.getX(i)>=0){
        // Both tessellations append the same sequence of leaves, but
        // the coarser one omits the wood between successive petioles.
        if(id!==prior){prior=id;blade++}
        id=blade
      }
      order[2*i]=budOrder(id)
      order[2*i+1]=family
    }
  }
  g.setAttribute('leafOrder',new BufferAttribute(order,2))
  return g
}

// In every pass, the instanced crown and all its separately resolved
// terminal shoots look up the same tree in world space. Even an empty
// winter crown retains the woody skeleton. Clipping entire shoots avoids
// screen-door noise, a ghost shadow or an apparent change in tree height.
export function leafCalendar(s,mat,shoot,lit){
  s.uniforms.canopyDay=mat.weather?.canopyDay||{value:46}
  const base=shoot?'modelMatrix[3].xz':'(modelMatrix*instanceMatrix[3]).xz'
  const tip=shoot?'dot(instanceMatrix[3].xyz,vec3(3.241,4.375,1.89))':'0.'
  const phase=`
    vec3 seasonalTint=vec3(1.);
    if(leafOrder.y>.5&&leafOrder.y<4.5){
      vec2 treeBase=${base};
      float phase=treePhase(treeBase);
      float treeSeed=treePhase(treeBase.yx+vec2(.5,1.5));
      float shootRank=fract((leafOrder.x+.5)/256.+treeSeed+${tip});
      vec4 canopy=canopyCycle(canopyDay+26.*(phase-.5));
      // Flowering ornamentals open before the main flush of foliage.
      if(leafOrder.y>3.5&&treeSeed>.62){
        float late=canopyDay+26.*(phase-.5);
        if(late>218.)canopy.x=smoothstep(269.,302.,late);
      }
      // Woody petioles are separate mesh islands on the closest
      // shoots. Retain them through partial defoliation to keep
      // the remaining leaves connected.
      if(shootRank>=canopy.x${shoot?'&&(uv.x>=0.||canopy.x<=.001)':''}){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
      ${lit?`
        // Golden poplars, russet avenue planes and warmer reds on some
        // small ornamental street trees. More exposed sprays turn first.
        float young=step(3.5,leafOrder.y);
        float gold=step(2.5,leafOrder.y)-young;
        float colour=smoothstep(.05,.95,canopy.y+.5*(shootRank-.5)*canopy.y);
        float russet=clamp(.31+.67*treeSeed+.29*(shootRank-.5)-gold*.65+young*.13,0.,1.);
        vec3 change=mix(vec3(3.08,1.07,.433),vec3(2.23,.395,.283),russet);
        seasonalTint=mix(seasonalTint,change,colour);
        seasonalTint*=mix(vec3(1.),vec3(1.256,1.20,.902),canopy.z);
      `:''}
    }
  `
  s.vertexShader=canopyGLSL+'attribute vec2 leafOrder;\n'+s.vertexShader
    .replace('void main() {','void main() {\n'+phase)
  if(lit)s.vertexShader=s.vertexShader.replace('#include <color_vertex>',`
    #include <color_vertex>
    vColor.rgb*=seasonalTint;
  `)
}
