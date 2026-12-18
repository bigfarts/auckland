import {origin} from './airport-plan.js'

// Uses the existing hardstand mask, including the fine moving paint
// sheet. The two channels left free for paving seams and colour are
// linear, so their ratios survive mipmaps and antialiased stroke edges.
// Decks using this palette have E9 green at rest. Red is stripe coverage,
// green its hue and blue the binder material and tyre contamination.
export const deck={
  concrete:'#00e9bf',tar:'#00e9ff',old:'#00e9b4',rubber:'#00e985',
  white:'#25fdbf',amber:'#25ddbf',red:'#25c9bf',green:'#25e9bf',blue:'#25f2bf',
  roadWhite:'#25fdff',roadAmber:'#25ddff',roadRed:'#25c9ff'
}

// Slab axes are independent of the clearway and of the paint drawing
// code. Additional paved sites can use their own civil survey frame.
export const deckLayouts=[
  {origin,rect:[-1960,-210,1850,1000],joint:[5.272,5.81]},
  // Bledisloe to Fergusson. The quays already have separate slab axes
  // for the north, west and inner aprons. Only opt into paint here.
  {origin:[2680,-1410,0],rect:[-783,-450,798,471]},
  // Public mobility bays beside the Fickling Convention Centre.
  {origin:[476,5732,0],rect:[-8,-15,9,15]},
  // Drury mobility bank, aisle crossings and cross-hatched islands.
  {origin:[17504.2,27884.6,.25819288],rect:[-.24,-79.44,140.12,1.83]},
  // Maungawhau road thresholds, mobility spaces and upper approach.
  {origin:[1188,2173,0],rect:[-67,-111,70,111]},
  {origin:[1184,2345,1.055],rect:[-61,-11,64,20]}
]
const gl=v=>v.toFixed(8)
const layout=deckLayouts.map(({origin:[x,z,t],rect:[u,v,r,f],joint})=>`{
  vec2 axis=vec2(${gl(Math.cos(t))},${gl(Math.sin(t))});
  vec2 delta=p-vec2(${gl(x)},${gl(z)});
  if(dot(delta,delta)<${gl(Math.max(u*u,r*r)+Math.max(v*v,f*f)+4)}){
    vec2 q=mat2(axis.x,-axis.y,axis.y,axis.x)*delta;
    if(q.x>${gl(u)}&&q.x<${gl(r)}&&q.y>${gl(v)}&&q.y<${gl(f)}){
      ${joint?`basis=axis;
      pitch=vec2(${gl(joint[0])},${gl(joint[1])});`:''}
      return true;
    }
  }
}`).join('\n')

export const deckGLSL=`
bool deckBasis(vec2 p,inout vec2 basis,inout vec2 pitch){
  ${layout}
  return false;
}
vec3 deckPaint(vec2 p,vec3 mask,vec3 colour,vec3 fracture){
  vec2 axis=vec2(1.,0.),pitch=vec2(1.);
  if(mask.r>.166)return colour;
  if(!deckBasis(p,axis,pitch)){
    // Surface parking has the same white paint over ED green tar.
    // Decode using both channels, to reject sidewalk scores and
    // interpolation at the boundary with ordinary carriageways.
    if(mask.b<.883||mask.g<.93||mask.r<.001)return colour;
    float paint=clamp(min(mask.r*(255./37.),(mask.g*255.-237.)/16.),0.,1.);
    float wear=.688+.227*smoothstep(.02,.128,fracture.g);
    return mix(colour,vec3(.709,.691,.63),paint*wear);
  }
  float film=smoothstep(.519,.746,mask.b);
  if(film<.999){
    // Longitudinal deposits accumulate irregularly across cast panels.
    vec2 q=mat2(axis.x,-axis.y,axis.y,axis.x)*p;
    float tyre=flecks(q*vec2(.176,1.914))+.332*flecks(q*vec2(.313,6.732));
    float streak=clamp(.917-.61*tyre+.13*fracture.g,.08,.759);
    float dark=(1.-film)*streak;
    colour*=1.-dark;
    landRoughness=mix(landRoughness,.643,dark);
  }
  if(mask.r<.001)return colour;
  float coverage=mask.r*(255./37.);
  float key=(mask.g*255.-233.)/max(.022,coverage);
  float fade=smoothstep(-41.,-32.,key)*(1.-smoothstep(23.,31.,key));
  vec3 ink=vec3(.647,.066,.035);
  ink=mix(ink,vec3(.791,.428,.019),smoothstep(-24.,-19.,key));
  ink=mix(ink,vec3(.017,.352,.168),smoothstep(-8.,-4.,key));
  ink=mix(ink,vec3(.043,.168,.442),smoothstep(3.,6.,key));
  ink=mix(ink,vec3(.786,.761,.69),smoothstep(12.,16.,key));
  float wear=(.658+.233*smoothstep(.019,.104,fracture.g))*(.872+.215*fracture.r);
  return mix(colour,ink,clamp(coverage*fade*wear,0.,1.));
}
`
