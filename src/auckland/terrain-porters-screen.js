import * as T from '../../vendor/three/three.module.js'

// Staggered round perforations, 28 mm between centres. Preserve the
// ratio of metal to open sky once a hole occupies less than a pixel.
// The panel recedes to nearly solid at a grazing viewing angle.
export function portersScreen(){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.31,
    transparent:true,depthWrite:false,side:T.DoubleSide})
  m.forceSinglePass=true
  m.customProgramCacheKey=()=> 'Porters Avenue aluminium guard'
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 guardPosition;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      guardPosition=uv;
    `)
    s.fragmentShader='varying vec2 guardPosition;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=guardPosition*vec2(35.714,41.239);
      float scale=max(.006,length(fwidth(p)));
      p.x+=.5*mod(floor(p.y),2.);
      float distanceToRim=length((fract(p)-.5)*vec2(1.,.866025))-.338;
      float feather=.359*scale;
      float hole=1.-smoothstep(-feather,feather,distanceToRim);
      float clear=mix(hole,.4144,smoothstep(.273,.94,scale));
      float facing=abs(dot(normal,normalize(vViewPosition)));
      diffuseColor.a=1.-clear*smoothstep(.0,.361,facing);
      #include <opaque_fragment>
    `)
  }
  return m
}
