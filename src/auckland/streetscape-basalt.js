import * as T from '../../vendor/three/three.module.js'

// The rock scan's RG channels encode surface slopes and B carries the
// relief. Mix fine aggregate normals at a different frequency, preserving
// chipped edges, damp joints and pale lichen on the exposed basalt.
export function basaltWall(mat){
  const rock=new T.MeshStandardMaterial({vertexColors:true,map:mat.seaside_rock,
    normalMap:mat.aggregate.normalMap,normalScale:new T.Vector2(.483,.483),roughness:.874})
  rock.customProgramCacheKey=()=> 'Auckland basalt masonry'
  rock.onBeforeCompile=shader=>{
    shader.uniforms.lichen={value:mat.moss}
    shader.uniforms.vesicles={value:mat.fractures}
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <map_pars_fragment>',`#include <map_pars_fragment>
        uniform sampler2D lichen;
        uniform sampler2D vesicles;
      `)
      .replace('#include <map_fragment>',`
        vec2 st=vMapUv;
        vec3 grain=texture2D(map,st*.683).rgb;
        vec2 scatter=mat2(.831,-.556,.556,.831)*st;
        float fine=texture2D(map,scatter*2.154).b;
        float pore=texture2D(vesicles,scatter*.859).g;
        float colony=texture2D(lichen,st*.761).g;
        float lime=smoothstep(.107,.123,colony*.681+pore*.162+fine*.041+grain.b*.017);
        float weather=smoothstep(.084,.134,colony*.868+pore*.173);
        float relief=clamp(.083+grain.b*.676+fine*.379+pore*1.13,.216,1.679);
        vec3 stone=mix(vec3(.869,.88,.852),vec3(1.083,1.091,1.063),weather);
        diffuseColor.rgb*=relief*mix(stone,vec3(2.435,2.426,2.189),lime);
      `)
      .replace('#include <normal_fragment_maps>',`
        vec3 mapN=texture2D(normalMap,vNormalMapUv*1.51).xyz*2.-1.;
        mapN.xy=mapN.xy*normalScale+.91*(grain.rg*2.-1.);
        normal=normalize(tbn*mapN);
      `)
  }
  return rock
}
