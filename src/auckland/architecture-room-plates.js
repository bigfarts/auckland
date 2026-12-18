// The housing and shop shaders share the same sRGB atlas and UV layout.
// These last five cells are metre-scale, orthographic light bakes.
// Back-wall fittings divide into true planes at different depths. Ray
// intersections with a counter top or end return use its own shading.
import {stockCoordinates} from './architecture-stock-layout.js'

export const roomPlates=`
  uniform sampler2D shopStock;
  ${stockCoordinates}
  vec4 homeLayer(float id,vec2 metres,float footprint){
    vec2 scale=vec2(1./5.12,1./2.56);
    vec2 p=vec2(.5,0.)+metres*scale;
    float width=float(textureSize(shopStock,0).x)*stockCell.x;
    float lod=clamp(log2(max(1.,width*footprint*scale.x)),0.,3.26);
    vec2 padding=vec2(1.39,2.78)*exp2(ceil(lod))/width;
    vec2 q=clamp(p,padding,1.-padding);
    return textureLod(shopStock,(stockOrigin(id)+q)*stockCell,lod);
  }

  // Parallel to the back wall, with height measured from the floor.
  // xy records the sampled material, z the hit distance and w a side
  // normal code. All cupboard backs share the same rear wall distance.
  void furnitureBox(vec2 p,vec2 d,vec2 slope,vec4 edges,float front,float rear,inout vec4 hit){
    vec2 deltaA=(edges.xy-p)*slope;
    vec2 deltaB=(edges.zw-p)*slope;
    vec2 nearFace=min(deltaA,deltaB),farFace=max(deltaA,deltaB);
    float reach=max(front,max(nearFace.x,nearFace.y));
    if(reach<min(hit.z,min(farFace.x,farFace.y))&&reach<rear){
      float sideCode=reach==front?1.:reach==nearFace.x?2.:d.y<0.?3.:4.;
      vec2 surface=clamp(p+reach*d,edges.xy+.039,edges.zw-.039);
      hit=vec4(surface,reach,sideCode);
    }
  }
  vec4 fitWall(float plan,vec2 p,vec2 slope,float depth,float limit){
    vec2 invSlope=1./(slope+mix(vec2(-.00001),vec2(.00001),step(vec2(0.),slope)));
    vec4 hit=vec4(p+depth*slope,limit+.001,0.);
    if(plan==0.){
      furnitureBox(p,slope,invSlope,vec4(-2.56,.02,1.72,.897),depth-.553,depth,hit);
      furnitureBox(p,slope,invSlope,vec4(-2.56,1.499,1.72,2.35),depth-.331,depth,hit);
      furnitureBox(p,slope,invSlope,vec4(1.733,.025,2.54,2.1),depth-.618,depth,hit);
    }else if(plan==1.){
      furnitureBox(p,slope,invSlope,vec4(-2.29,.082,.578,.666),depth-.432,depth,hit);
      furnitureBox(p,slope,invSlope,vec4(-1.646,.799,-.095,1.704),depth-.153,depth,hit);
      furnitureBox(p,slope,invSlope,vec4(.215,1.515,.881,2.304),depth-.203,depth,hit);
    }else{
      furnitureBox(p,slope,invSlope,vec4(-2.443,.002,.002,2.339),depth-.372,depth,hit);
      furnitureBox(p,slope,invSlope,vec4(1.772,.016,2.291,.684),depth-.604,depth,hit);
      furnitureBox(p,slope,invSlope,vec4(.841,.917,1.594,1.383),depth-.397,depth,hit);
    }
    return hit;
  }
`
