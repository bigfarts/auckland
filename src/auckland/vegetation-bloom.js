// The two flowering habits here describe forms in the regional tree
// model. Flowering dates and intensity are estimates. A crown class from
// aerial data is not a botanical identification of a particular tree.
import {jitterSeed} from './world.js'
import {Surface,move,cross,axisFor,tint,up,tau} from './vegetation-geometry.js'
import {canopyGLSL} from './canopy-calendar.js'

export const floweringForm=form=>{
  if(form.startsWith('road-'))form=form.slice(5)
  if(form==='rock'||form==='coast')return 1
  if(form==='verge'||form==='standard'||form==='young')return 2
  return 0
}
export const bloomWindow=(habit,day)=>habit===1?day<33||day>315:habit===2&&day>231&&day<312

// Every cluster is attached to a real terminal shoot. Resolve red filament
// fans in summer and five-petalled flowers on some ornamental street
// trees in spring. Beyond the first block the smaller shapes coalesce
// into compact, folded silhouettes in the same positions.
export function bloomGeometry(source,habit,level){
  const summer=habit===1
  const g=new Surface(),rnd=jitterSeed(summer?1381:8962)
  const stem=tint(summer?0x8d472f:0x9c7760)
  const colours=(summer?[0x65101a,0xab1526,0xdf2d27,0xf0ae5d]:[0xcc7781,0xffc3cd,0xffe9ef,0xfff6e9]).map(c=>tint(c))
  const shade=jitterSeed(7421+habit)
  for(const cluster of source.clusters){
    // Keeping the placement generator independent of the geometry
    // detail prevents the flowering side from switching on a LOD change.
    const rank=rnd(),roll=rnd(0,tau),size=rnd(.74,1.23)
    if(!cluster.length)continue
    const a=cluster[0]
    const axis=move(a.v,up,.72).normalize()
    const tangent=axisFor(axis,roll),side=cross(tangent,axis)
    const top=move(a.o,a.v,a.r*(summer?.816:.18))
    const vertex=(p,n,col,ao=1)=>g.vertex(p,n,col,-habit,rank,ao)
    const root=vertex(a.o,axis,stem,.56)
    const d=(summer?.053:.091)*size*(level===2?2.27:level?1.58:1.)
    if(!level){
      // Dark pedicel or terminal twig reaching the base of each bunch.
      const w=move(top,tangent,.008)
      g.i.push(root,vertex(w,side,stem),vertex(move(w,tangent,-.016),side,stem))
    }
    const fans=level===2?1:level?2:summer?4:6
    for(let j=0;j<fans;j++){
      const th=j*2.39996
      const normal=move(move(axis,tangent,Math.cos(th)*.91),side,Math.sin(th)*.91).normalize()
      const u=axisFor(normal,th),v=cross(u,normal)
      const o=move(top,normal,j===0?0:d*(summer?1.26:1.55))
      const span=d*shade(.61,1.19)
      const core=vertex(o,normal,colours[0],.83)
      const count=level===2?4:level?6:summer?9:5
      const rad=t=>move(u.clone().multiplyScalar(Math.cos(t)),v,Math.sin(t))
      for(let k=0;k<count;k++){
        const theta=k*tau/count
        const ray=rad(theta),s=move(normal,ray,.43).normalize()
        const pt=(t,l,y)=>move(move(o,rad(t),span*l),normal,span*y)
        if(summer&&!level){
          // Tufts of scarlet stamens with lighter pollen-bearing tips.
          const len=shade(.79,1.27)
          const left=vertex(pt(theta-.262,.57,.61),s,colours[1])
          const tip=vertex(pt(theta,.79*len,len),s,colours[shade()>.87?3:2])
          const right=vertex(pt(theta+.278,.57,.61),s,colours[1])
          g.i.push(core,left,tip,core,tip,right)
          const filament=vertex(pt(theta+.43,.83,len*1.13),s,colours[2])
          g.i.push(core,filament,vertex(pt(theta+.52,.83,len*1.05),s,colours[2]))
        }else if(!level){
          const left=vertex(pt(theta-.58,.62,.25),s,colours[1])
          const top=vertex(pt(theta-.18,.91,.39),s,colours[3])
          const lip=vertex(pt(theta+.26,.93,.43),s,colours[2])
          const right=vertex(pt(theta+.54,.61,.26),s,colours[1])
          g.i.push(core,left,top,core,top,lip,core,lip,right)
        }else{
          const h=summer?.76:.37
          const l=vertex(pt(theta,.93,h),s,colours[1])
          const r=vertex(pt(theta+tau/count,1,h+.14),s,colours[2])
          g.i.push(core,l,r)
        }
      }
    }
  }
  return g.geometry()
}

export function flowerCalendar(shader,mat){
  shader.uniforms.canopyDay=mat.weather?.canopyDay||{value:46}
  shader.vertexShader=canopyGLSL+shader.vertexShader.replace('void main() {',`
    void main() {
      vec2 foot=(modelMatrix*instanceMatrix[3]).xz;
      float vigour=treePhase(foot.yx+vec2(.5,1.5));
      float day=canopyDay+26.*(treePhase(foot)-.5);
      bool summer=uv.x> -1.5;
      float flowers=summer?canopyCycle(day).w*(.53+.45*vigour):
        step(.62,vigour)*(1.-smoothstep(4.,23.,abs(day-271.)));
      if(uv.y>=flowers){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
  `)
}
