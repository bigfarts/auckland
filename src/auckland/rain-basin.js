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
    wgslProgram:'rain/basin',
    uniforms:{
      elevation,heights:{value:heights},treeAxis:{value:axis},treeOffset:{value:offset},
      spanM:{value:new T.Vector3(width,top,depth)}
    },
    depthTest:false,depthWrite:false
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
