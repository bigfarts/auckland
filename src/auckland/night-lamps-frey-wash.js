import {frey,freyPoint} from './architecture-public-frey-plan.js'
import {freyLedges,freySlot,grassLamps} from './night-lamps-frey.js'
import {downlights,indoorOptics} from './night-lamps-interior.js'

// The first two rows lie over the public portico. Only three bays
// continue through the entrance to the narrower community room.
export const hallRows=[
  {u:[-24.519,-21.342,-17.102,-12.862,-9.689],v:[1.667,-1.396],y:16.213,radius:.147},
  {u:[-21.342,-17.102,-12.862],v:[-4.654,-7.231],y:16.213,radius:.147}
]
const x0=-17.102,y0=12.363
const yaw=-Math.atan2(frey.s,frey.c)
export function freyWash(site){
  function linear([[a,b],[c,d],y],kind){
    const mid=freyPoint(.5*(a+c),.5*(b+d))
    const width=Math.hypot(c-a,d-b)
    site(...mid,y-.423,yaw+Math.atan2(b-d,c-a),kind,width+2.114,1.528,2.534)
  }
  for(const row of freyLedges)linear(row,17)
  linear(freySlot,18)
  for(const [x,z,y,a] of grassLamps)
    site(...freyPoint(x,z),y-.164,yaw+a,20,3.268,3.194,5.814)
  site(...freyPoint(x0,0),y0,yaw,19,21.108,4.147,18.512)
}

// Both the local joinery material and the paving outside the door
// use the measured height and photometric profile of the same lamps.
export const hallProfile=indoorOptics+`
vec3 melvilleLight(vec3 p,vec3 n,vec3 incident){
  float x=abs(p.x-(${x0}));
  float side=mix(6.358,8.496,smoothstep(-2.771,-2.435,p.z));
  float lip=smoothstep(2.472,4.764,p.z);
  float mask=1.-smoothstep(side-.016,side+.179+lip*1.796,x);
  mask*=smoothstep(-8.937,-8.621,p.z)*(1.-smoothstep(3.603,7.814,p.z));
  mask*=smoothstep(12.414,12.776,p.y)*(1.-smoothstep(16.24,16.408,p.y));
  if(mask<.001)return vec3(0.);
  vec3 reflected=reflect(incident,n);
  vec2 front=${downlights(hallRows[0])};
  vec2 rear=${downlights(hallRows[1])};
  // Diffuse return from timber and the pale soffit. Outside the
  // colonnade only the direct path reaches the granite paving.
  float room=1.-smoothstep(-4.217,-1.684,p.z);
  float bounce=.081+.097*room+.062*max(0.,-n.y);
  vec3 white=vec3(1.,.96,.883),warm=vec3(1.,.936,.819);
  vec3 body=mix(white,warm,room)*bounce*(1.-lip);
  vec3 direct=white*(.862*front.x+.19*front.y)+warm*(1.036*rear.x+.237*rear.y);
  return mask*(body+min(vec3(.62),direct));
}
`
export const freyProfile=hallProfile+`
vec3 grassSpot(vec3 p,vec3 n){
  p.y-=.164;
  float height=max(0.,p.y);
  float radius=.154+.82*height;
  vec2 axis=p.xz-vec2(0.,.557*height);
  float cone=exp2(-1.27*dot(axis,axis)/(radius*radius));
  float edge=1.-smoothstep(1.21,1.583,abs(p.x));
  edge*=1.-smoothstep(1.96,2.86,abs(p.z));
  edge*=smoothstep(-.116,.047,p.y)*(1.-smoothstep(1.883,2.94,p.y));
  // Sedge blades both scatter and transmit the warm low-angle beam.
  float fade=.091+dot(p,p);
  float response=.582+.418*abs(dot(n,p))*inversesqrt(fade);
  return vec3(1.,.754,.346)*(.361*cone*edge*response/fade);
}
vec3 slotLight(vec3 p,vec3 n,vec3 incident,float span,bool curb){
  // Integrate a finite line diffuser. Angular width tends to zero
  // smoothly beyond each edge, including along the side of the tray.
  float end=span*.5-1.057;
  vec2 r=vec2(end-p.x,end+p.x);
  p.y-=.423;
  float dist2=dot(p.yz,p.yz)+.0099;
  float width=.5*dot(r,inversesqrt(r*r+dist2));
  vec3 nearest=vec3(clamp(p.x,-end,end)-p.x,-p.y,-p.z);
  float inverseD=inversesqrt(.0037+dot(nearest,nearest));
  float falloff=width*inverseD;
  float edge=1.-smoothstep(.787,1.042,abs(p.x)-end);
  float mask=edge*(1.-smoothstep(.763,1.215,abs(p.z)));
  mask*=smoothstep(-.381,-.157,p.y)*(1.-smoothstep(.697,1.046,p.y));
  float lit=max(0.,dot(n,nearest)*inverseD);
  if(curb){
    // A grazing strip illuminates the planter face. The projecting
    // lip shields the paving and the top of the stone return.
    float rim=1.-smoothstep(.031,.116,p.y);
    float ground=1.-smoothstep(.031,.184,p.z);
    float wall=1.-smoothstep(.091,.189,abs(p.z));
    wall*=max(0.,-n.z)*(1.-smoothstep(.27,.396,p.y));
    float wash=.104*wall+.45*rim*ground*(.021+.042*lit);
    return vec3(1.,.933,.766)*mask*falloff*wash;
  }
  // The first wet riser blocks the direct path to the upper tray.
  // Restrict the bright, near-horizontal lobe to the shallow water.
  float wet=1.-smoothstep(.019,.124,p.z);
  float tray=smoothstep(.68,.982,n.y);
  vec3 reflection=reflect(incident,n);
  float alignment=max(0.,dot(reflection,nearest)*inverseD);
  float glint=alignment*alignment;
  glint*=glint;
  float forward=wet*tray*(.009+.051*glint*glint);
  float side=(.014+.057*lit)*(.217+.783*wet);
  return vec3(.789,.956,1.)*mask*falloff*(forward+side);
}
vec3 hallSpill(vec3 p,vec3 n,vec3 incident){
  p+=vec3(${x0},${y0},0.);
  vec3 room=melvilleLight(p,n,incident);
  // The room fittings have their own surface response. Only a
  // fraction returns to the paving and exposed glass outside.
  return .872*room;
}
`
