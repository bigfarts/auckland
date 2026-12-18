import * as T from '../../vendor/three/three.module.js'
import {FullScreenQuad} from '../../vendor/three/Pass.js'

// The clearance camera covers hundreds of vertical metres. Resolve its
// depth into a local height (whole metres, fraction), tree height and
// drainage tendency. One texture then serves both the drops and wet
// surface pass, even on devices with only sixteen fragment samplers.
export function rainBasin(size,width,top,depth){
  const pitch=4,side=32,extent=pitch*side
  const pixels=new Uint8Array(side*side)
  const heights=new T.DataTexture(pixels,side,side,T.RedFormat)
  heights.minFilter=heights.magFilter=T.LinearFilter
  const axis=new T.Vector4(),offset=new T.Vector2()
  const scale=width/extent
  // Use exactly the same four-metre cells as the regional canopy
  // survey. The map follows the eye only in complete survey cells.
  function trees(region,x,z){
    if(!region?.world?.canopy){
      pixels.fill(0)
    }else{
      const [a,b,yaw]=region.toRegion(x,z)
      const left=Math.floor(a/pitch)*pitch-extent/2
      const near=Math.floor(b/pitch)*pitch-extent/2
      const c=Math.cos(yaw)*scale,s=Math.sin(yaw)*scale
      axis.set(c,-s,-s,-c)
      offset.set((a-left)/extent,(b-near)/extent)
      for(let j=0;j<side;j++)for(let i=0;i<side;i++){
        const h=region.world.canopy(left+(i+.5)*pitch,near+(j+.5)*pitch)
        pixels[i+j*side]=Math.min(255,Math.round(h*5))
      }
    }
    heights.needsUpdate=true
  }

  const target=new T.WebGLRenderTarget(size,size,{
    depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter
  })
  const elevation={value:null}
  const quad=new FullScreenQuad(new T.ShaderMaterial({
    uniforms:{
      elevation,heights:{value:heights},treeAxis:{value:axis},treeOffset:{value:offset},
      spanM:{value:new T.Vector3(width,top,depth)}
    },
    depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 at;
      void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 at;
      uniform highp sampler2D elevation;
      uniform sampler2D heights;
      uniform vec4 treeAxis;
      uniform vec2 treeOffset;
      uniform vec3 spanM;
      float hill(vec2 uv){return spanM.y-spanM.z*texture2D(elevation,uv).r;}
      float fall(vec2 dir,float here){
        vec2 d=dir/spanM.x;
        vec2 sides=vec2(hill(at-d),hill(at+d))-here;
        // A kerb traps water. The top of a passing vehicle or a veranda
        // several metres above a path must not form a reservoir below it.
        sides=clamp(sides,vec2(-.136),vec2(.136))*
              (1.-smoothstep(vec2(.158),vec2(.293),abs(sides)));
        return sides.x+sides.y;
      }
      void main(){
        float here=hill(at);
        // Opposed samples cancel the grade of a planar road and keep
        // both the kerb channel and broader sags in the measured mesh.
        float nearPair=fall(vec2(.243,0.),here)+fall(vec2(0.,.243),here);
        float midPair=fall(vec2(.294,.294),here)+fall(vec2(.294,-.294),here);
        float widePair=fall(vec2(.803,0.),here)+fall(vec2(0.,.803),here);
        float basin=.531*nearPair+.324*midPair+.145*widePair;
        float storage=sign(basin)*smoothstep(.0026,.086,abs(basin));
        vec2 local=at-.5;
        vec2 survey=treeOffset+vec2(dot(treeAxis.xy,local),dot(treeAxis.zw,local));
        float trees=texture2D(heights,survey).r;
        float a=clamp(here+96.,0.,255.999);
        gl_FragColor=vec4(floor(a)/255.,fract(a),trees,.5+.5*storage);
      }`
  }))
  function resolve(renderer,source,region,x,z){
    trees(region,x,z)
    elevation.value=source
    renderer.setRenderTarget(target)
    quad.render(renderer)
    return target.texture
  }
  return {resolve}
}
