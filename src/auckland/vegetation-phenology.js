import {BufferAttribute} from '../../vendor/three/three.module.js'
import {canopyGLSL} from './canopy-calendar.js'

// Each leaf spray is several connected triangles. All of its vertices
// must fall on the same day, including the ones shared along its fold.
// Tag canonical geometry once, independent of the number of instances.
export function seasonalShoots(g,form){
  if(g.attributes.leafOrder)return g
  const kind=form.startsWith('road-')?form.slice(5):form
  const family=kind==='lime'?2:kind==='poplar'?3:
    kind==='young'||kind==='standard'||kind==='verge'?4:
    kind==='plane'||kind==='avenue'||kind.startsWith('vault')?1:
    kind==='coast'||kind==='rock'?5:0
  const {count}=g.attributes.position
  const order=new Uint8Array(count*2)
  if(family){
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
    for(let i=0;i<count;i++){
      const id=idx?root(i):Math.floor(i/3)
      let h=Math.imul(id+1,0x9e3779b9)
      h=Math.imul(h^(h>>>16),0x21f0aaad)
      order[2*i]=h>>>24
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
      if(shootRank>=canopy.x){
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
