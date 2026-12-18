import {campbell} from './architecture-campbell-plan.js'
import {home,toVilla} from './archive.js'
import {downlights,indoorOptics} from './night-lamps-interior.js'

// Lens centres, kept aligned with the entry and reception geometry
// by the Campbell fixture checks in test/night-lamps.mjs.
export const foyerFixtures={
  canopy:{u:[51.291,52.757,54.223,55.689,57.155,58.621,60.087,61.553],v:[3.608],y:30.443,radius:.124},
  return:{u:[64.036],v:[7.52,8.881,10.242,11.603,12.964],y:30.444,radius:.124},
  desk:{u:[49.4],v:[5.91,7.5,8.97],y:29.561,radius:.216},
  main:{u:[51.449,54.717,57.786,60.024],v:[5.808,8.697,11.424],y:33.564,radius:.214},
  pendants:{u:[56.45],v:[7.877,9.082,10.298],y:31.211,radius:.288},
  cafe:{u:[61.33],v:[11.81],y:30.91,radius:.194}
}

// U follows Lorne Street. V points into the public lobby. Positions
// are expressed in metres, elevations in the same datum as the stairs.
const [x,z]=toVilla(campbell.x,campbell.z)
const angle=Math.atan2(campbell.s,campbell.c)+home.angle
const u=Math.cos(angle),v=Math.sin(angle)
export const campbellLighting=indoorOptics+`
vec3 foyerAxes(vec3 P){
  const vec2 along=vec2(${u.toFixed(10)},${v.toFixed(10)});
  return vec3(dot(P.xz,along),P.y,dot(P.xz,vec2(along.y,-along.x)));
}
vec3 foyerLocal(vec3 P){
  return foyerAxes(P-vec3(${x.toFixed(7)},-${home.alt},${z.toFixed(7)}));
}
vec3 foyerLight(vec3 P,vec3 N,vec3 V,vec3 albedo){
  vec3 p=foyerLocal(P),n=foyerAxes(N);
  vec3 reflected=foyerAxes(reflect(-V,N));
  const vec3 plaster=vec3(.988,.957,.931);
  const vec3 amber=vec3(1.,.764,.528);
  vec3 light=vec3(0.),specular=vec3(0.);
  vec3 side=p+.136*n;
  bool exterior=side.z<4.26||(side.x>60.965&&side.z<6.993)||side.x>63.638;
  if(exterior){
    // A row inset in the projecting soffit and five on its return.
    vec2 cans=vec2(0.);
    if(p.y<30.444){
      if(p.z<9.51)cans=${downlights(foyerFixtures.canopy)};
      if(p.x>57.19)cans+=${downlights(foyerFixtures.return)};
    }
    float cover=(1.-smoothstep(30.46,30.697,p.y))*smoothstep(1.061,3.409,p.z);
    float door=1.-smoothstep(.722,2.632,abs(p.x-55.735));
    float spill=door*(1.-smoothstep(.136,3.018,abs(p.z-4.267)));
    light=plaster*(.033*cover+.304*cans.x)+amber*(.063*spill*cover);
    specular=plaster*(.169*cans.y);
  }else if(side.x<50.417&&side.y<30.041){
    // The counter hatch looks into a shallow, separately lit room.
    vec2 desk=${downlights(foyerFixtures.desk)};
    light=plaster*(.201+.636*desk.x);
    specular=plaster*.232*desk.y;
  }else{
    // Four rows of small white downlights over the double-height
    // foyer, plus three wide, warmer pendants over the public route.
    vec2 spots=${downlights(foyerFixtures.main)};
    vec2 pendants=${downlights(foyerFixtures.pendants)};
    float cafe=smoothstep(58.91,59.479,side.x)*smoothstep(10.157,10.865,side.z);
    if(cafe>0.){
      vec2 cone=${downlights(foyerFixtures.cafe)};
      spots=mix(spots,cone*.683,cafe);
      pendants*=1.-cafe;
    }
    float reception=1.-smoothstep(50.41,52.613,p.x);
    reception*=1.-smoothstep(1.841,2.706,abs(p.z-7.484));
    // Diffuse return from pale stone reaches the ceiling and
    // warms the shaded timber battens as the pendant light falls off.
    light=plaster*(.128+.014*n.y+1.124*spots.x+.089*reception)+amber*.693*pendants.x;
    specular=plaster*.676*spots.y+amber*.713*pendants.y;
  }
  if(!exterior){
    // The tall glazed entrance remains open to diffuse sky. Project
    // the aperture onto each surface and tint the diffuse return
    // with the ambient sky grade.
    vec3 opening=vec3(55.692,30.318,4.26)-p;
    float radius2=dot(opening,opening);
    float facing=max(0.,dot(n,opening)*inversesqrt(radius2+.761));
    float window=36.612/(36.612+radius2);
    float screen=mix(.386,1.,smoothstep(49.872,50.682,p.x));
    float gap=window*screen*(.278+.887*facing);
    light+=vec3(.418,.608,.874)*sceneGrade*gap;
  }
  float floorTile=(1.-smoothstep(27.016,27.042,p.y))*smoothstep(.954,.996,n.y);
  float grazing=1.-max(0.,dot(N,V));
  return albedo*light+specular*(.032+floorTile*(.711+1.496*grazing*grazing));
}
`
