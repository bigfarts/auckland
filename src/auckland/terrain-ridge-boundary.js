// A detailed Auckland ground patch contains two surfaces, asphalt at
// grade and the surrounding parcel 132 mm higher. Their shared border
// against a single surveyed ridge must use one elevation. Consult the
// same resident-page map as the ridge fragment shader. Interior kerbs
// and boundaries between two detailed patches retain both heights.
import {cellOf,keyOf} from './archive.js'
import {coarseHeights} from './ridge-mesh.js'

// Only the shortest relief radius (435 m on the compact profile)
// morphs to the distant terrain within reach of a detailed ground
// patch. Encode its offset in units of 1/256 m to fit one short.
export function edgeOffsets(horizon,chunk,data){
  if(!horizon?.ridge||horizon.ridge>632)return
  const {x,z}=chunk,[i,j]=cellOf(x,z)
  const sheet=horizon.near.get(keyOf(i,j))?.terrain.geometry.attributes.position.array
  const {positions:p,raised}=data
  const coarse=sheet&&coarseHeights(p,x-1200*i,z-1200*j,sheet)
  const delta=new Int16Array(raised.length)
  for(let k=0;k<delta.length;k++){
    const d=coarse?coarse[k]-p[3*k+1]:-.132*raised[k]
    delta[k]=Math.max(-32768,Math.min(32767,Math.round(d*256)))
  }
  return delta
}

export const boundaryVertex=`
#ifdef RIDGE_EDGE
  uniform sampler2D groundCoverage;
  uniform vec2 reliefPivot;
  #ifdef RIDGE_MORPH
    uniform float ridgeRadius;
    attribute float coarseOffset;
  #endif
  bool ridgeLoaded(vec2 p){
    float entry=texelFetch(groundCoverage,ivec2(mod(floor(p/120.),32.)),0).r;
    return entry>.24&&entry<.91;
  }
  float alignedGround(vec3 p,vec2 grid,float band){
    vec2 edge=abs(p.xz-vec2(60.));
    if(max(edge.x,edge.y)<59.999)return p.y;
    vec2 stepOut=sign(p.xz-vec2(60.))*.25*step(vec2(59.999),edge);
    bool coarse=ridgeLoaded(grid+stepOut);
    // At a four-way corner all three neighbouring patches matter.
    // Move the same point on each detailed patch, even on the one
    // touching the ridge only along the diagonal.
    if(!coarse&&min(edge.x,edge.y)>59.999){
      vec2 side=vec2(stepOut.x,-stepOut.y);
      coarse=ridgeLoaded(grid+side)||ridgeLoaded(grid-side);
    }
    if(!coarse)return p.y;
    float y=p.y+.132*(1.-band);
    float reach=length(grid-reliefPivot);
    #ifdef RIDGE_MORPH
      float low=p.y+coarseOffset/256.-.77*(1.-smoothstep(310.,961.,reach))-.091;
      y=mix(y,low,smoothstep(ridgeRadius*.745,ridgeRadius-9.,reach));
    #endif
    return y-min(18.,reach*reach*.000000059);
  }
#endif
`
