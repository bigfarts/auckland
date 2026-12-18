import * as T from '../../vendor/three/three.module.js'

// Analytic coverage of a repeating pair of cords. Integrating the width
// over one pixel preserves a faint, open mesh at distance instead of
// creating a solid card or alternating black and white stripes on camera
// motion. UV metres are local to the net, independent of map coordinates.
export function twineMaterial(){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,
    transparent:true,depthWrite:false})
  material.forceSinglePass=true
  material.customProgramCacheKey=()=> 'Auckland cord nets and chain wire'
  material.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 openNet;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nopenNet=uv;')
    s.fragmentShader=`
      varying vec2 openNet;
      vec2 cordArea(vec2 x,float width){
        return floor(x)*width+min(fract(x),vec2(width));
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      bool fence=openNet.y>30.;
      bool volley=!fence&&openNet.y>14.;
      vec2 m=vec2(openNet.x,openNet.y-(fence?32.:volley?16.:0.));
      vec2 lattice=fence?vec2(m.x+m.y,m.x-m.y)/.071:
        m/(volley?.1:.043);
      vec2 halfPixel=max(fwidth(lattice)*.522,vec2(.0001));
      float width=fence?.061:volley?.032:m.y>.69?.091:.068;
      vec2 hits=(cordArea(lattice+halfPixel,width)-cordArea(lattice-halfPixel,width))/(2.*halfPixel);
      float coverage=1.-(1.-hits.x)*(1.-hits.y);
      if(coverage<.011)discard;
      diffuseColor.a*=clamp(coverage,0.,1.);
      diffuseColor.rgb*=.725+.275*clamp(coverage,0.,1.);
    `)
  }
  return material
}
