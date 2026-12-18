// O’Connell Street in-ground washers. Boffa Miskell's project photos
// show the narrow beams beneath the General Buildings pilasters. The
// OneRoof Administrator House photographs show four brass-coloured
// accents, including the two on the plinth below the Ionic columns.
import {adminFace,generalFace,adminUplights,generalUplights,oc,ocPoint}
  from './architecture-public-oconnell-plan.js'

// Lens centres above the sloping pavement, NZVD. Rechecked against
// the streamed survey and the actual recessed fittings in night-lamps.
export const ocLevels=[
  [8.949,8.826,8.501,8.442],
  [8.520,8.465,8.346,8.335,8.299,8.282,8.334,8.386,8.450,8.524]
]
// Short round wall arms, as seen from Vulcan Lane looking south.
// 2024 BA32_1000_3604 laser returns on the bracket ends and west wall
// are sparse. The first fitting is estimated from the photographs.
// Values are u, lens v, lens y, wall v, height above the paving.
export const ocArms=[
  [oc.insurance,10.43,-4.284,19.917,-5.469,7.920],
  [oc.traders,29.637,-4.335,18.539,-5.697,7.913],
  [oc.hotel,55.247,-4.335,16.863,-5.345,7.931],
  [oc.hotel,77.958,-4.584,16.277,-5.463,8.183]
]
export const bracketLights=ocArms.map(([,u,v,y,,h])=>[
  ...ocPoint(u,v),y,h,-Math.atan2(oc.s,oc.c)
])
// Keep the washers off the round gratings around the seven fixed
// nīkau. The grade falls nearly 4.5 m between the two intersections.
export const ocPits=[
  [oc.insurance,2.117,-1.838,12.529],[oc.insurance,6.841,-1.865,12.247],
  [oc.insurance,10.93,-1.890,11.935],[oc.traders,29.176,-1.808,10.655],
  [oc.hotel,87.49,-2.009,7.988],[oc.hotel,91.198,-2.058,7.973],
  [oc.hotel,95.728,-1.920,8.077]
]

export function ocStreet(b,id){
  const grey=0x9da2a1,cap=0x646866,rim=0xc6c5bd,n=b.level?8:16
  for(const [owner,u,v,y,wall] of ocArms){
    if(owner!==id)continue
    const reach=v-wall
    b.at(u,y,v,0,()=>{
      b.box(0,.119,-reach,.184,.331,.206,cap,'metal')
      b.pipe([0,.117,.011],[0,.117,-reach],.033,grey,'metal',.054,7)
      b.pipe([0,.043,0],[0,.131,0],.239,grey,'metal',.184,n)
      b.pipe([0,.017,0],[0,.048,0],.238,rim,'metal',.239,n)
      b.pipe([0,.002,0],[0,.018,0],.209,cap,'metal',.216,n)
      b.pipe([0,-.001,0],[0,.001,0],.181,0xfff5d9,'archLantern',.182,n)
      if(!b.level){
        for(const s of [-1,1])for(const t of [-1,1])
          b.pipe([s*.061,.117+t*.128,.079-reach],[s*.061,.117+t*.128,.117-reach],
            .018,rim,'metal',.014,6)
        for(let i=-2;i<=2;i++){
          const x=.064*i
          b.box(x,-.004,0,.016,.009,2*Math.sqrt(.0319-x*x),cap,'metal')
        }
      }
    })
  }
  if(b.level>1)return
  for(const [owner,x,z,y] of ocPits){
    if(owner!==id)continue
    b.pipe([x,y-.063,z],[x,y-.003,z],.143,grey,'metal',.139,n)
    b.pipe([x,y-.002,z],[x,y+.002,z],.102,0x8d7852,'archBeacon',.102,n)
  }
}
const base=7.735
export function ocWash(site){
  for(const [i,wall] of [adminFace,generalFace].entries()){
    const yaw=-Math.atan2(oc.s,oc.c)-Math.atan2(wall.tz,wall.tx)
    site(...ocPoint(...wall.at(0,1.95)),base,yaw,21+i,wall.span+.21,11.434,5.212)
  }
  const heading=Math.atan2(.646,-.731)-Math.atan2(oc.s,oc.c)
  for(const [,u,v,y] of ocPits)site(...ocPoint(u,v),y-.172,heading,23,4.714,6.224,5.454)
}
const lenses=(xs,i)=>xs.map((x,j)=>'vec2('+x.toFixed(4)+','+(ocLevels[i][j]-base).toFixed(4)+')').join(',')
// One instance per wall. Each point is reached by at most two adjacent
// washers, even where all ten stone bays are visible down the street.
export const ocProfile=`
const vec2 ionicLamps[4]=vec2[4](${lenses(adminUplights,0)});
const vec2 generalLamps[10]=vec2[10](${lenses(generalUplights,1)});
// The soil lamps are aimed up the palm stem. Light both sides of
// fine leaflets. Keep their lobe away from the opposite street wall.
vec3 ocFronds(vec3 p,vec3 n){
  p.y-=.172;
  float h=max(0.,p.y);
  vec2 tip=p.xz-vec2(0.,min(.864,.434*h));
  float radius=.165+.386*h;
  float cone=exp2(-1.576*dot(tip,tip)/(radius*radius));
  float mask=(1.-smoothstep(1.716,2.303,abs(p.x)))*(1.-smoothstep(2.014,2.615,abs(p.z)));
  mask*=smoothstep(-.064,.031,p.y)*(1.-smoothstep(4.27,5.914,h));
  float scatter=.291+.709*abs(dot(n,p))*inversesqrt(.081+dot(p,p));
  float direct=cone*scatter/(.294+.157*dot(p,p));
  float spill=.174*(1.-smoothstep(0.,.988,length(p)));
  return vec3(1.,.702,.286)*mask*(.861*direct+spill);
}
float ocBeam(vec3 p,vec3 n,vec3 ray,vec2 lamp){
  vec3 v=p-vec3(lamp,.427);
  float h=max(v.y,0.);
  float u=abs(v.x);
  float cutoff=1.-smoothstep(1.311,2.093,u);
  float width=.348+.127*h;
  float cone=exp2(-1.46*v.x*v.x/(width*width));
  float broad=1./(1.+1.81*v.x*v.x);
  float fade=1.-smoothstep(.518,1.354,p.z);
  float fall=1./(.749+.183*h*h);
  vec3 L=-v*inversesqrt(max(.005,dot(v,v)));
  float lit=max(0.,dot(n,L));
  float bounce=.098*broad+.162*cone;
  float direct=fade*fall*(.874*lit*cone+bounce);
  // Warm return in the first course of stone and the glass lens rim.
  float plane=smoothstep(.34,.815,n.y)*(1.-smoothstep(.031,.301,h));
  float radial=dot(v.xz,v.xz);
  float spec=max(0.,dot(reflect(ray,n),L));
  float rim=plane*(.083+.831*pow(spec,24.))/(1.+12.81*radial);
  return cutoff*smoothstep(-.074,-.009,v.y)*(direct*(1.-.74*plane)+rim);
}
vec3 ocLight(vec3 p,vec3 n,vec3 ray,bool admin){
  p.z+=1.95;
  vec2 a,b;
  if(admin){
    int i=p.x<ionicLamps[1].x?0:p.x<ionicLamps[2].x?1:2;
    a=ionicLamps[i];
    b=ionicLamps[i+1];
  }else{
    int i=int(clamp(floor(p.x/${generalFace.pitch.toFixed(5)}+4.5),0.,8.));
    a=generalLamps[i];
    b=generalLamps[i+1];
  }
  float beams=ocBeam(p,n,ray,a)+ocBeam(p,n,ray,b);
  float width=admin?${(adminFace.span*.5).toFixed(4)}:${(generalFace.span*.5).toFixed(4)};
  float side=1.-smoothstep(width-.024,width+.055,abs(p.x));
  float mask=side*smoothstep(-.148,-.016,p.z);
  mask*=1.-smoothstep(1.392,1.73,p.z);
  float front=max(n.z,0.);
  float y=p.y+${base};
  float top=admin?18.51:18.98;
  float back=1.-smoothstep(.408,.947,p.z);
  float light=admin?1.034:1.226;
  // Diffuse return from the lit stone, including the front edge and
  // underside of the cornice. Keep the recessed glass bays independent.
  float returnLight=admin?.032:.017;
  returnLight*=back*(.34+.66*front)*(1.-smoothstep(13.47,18.76,y));
  vec3 led=admin?vec3(1.,.739,.343):vec3(1.,.69,.328);
  // A stone bay also returns light to the lane. Approximate it by its
  // weighted centre along the pilaster. The grade under the two adjacent
  // washers is interpolated, so the lobe stays below the ground-floor sill.
  float t=clamp((p.x-a.x)/(b.x-a.x),0.,1.);
  float rise=p.y-mix(a.y,b.y,t);
  float street=smoothstep(-.06,.39,p.z)*(1.-smoothstep(2.812,4.462,p.z));
  street*=smoothstep(-.368,-.06,rise)*(1.-smoothstep(.245,1.417,rise));
  street*=1.-smoothstep(width-1.132,width,abs(p.x));
  vec3 d=vec3(p.x-(t<.5?a.x:b.x),rise-1.185,p.z);
  vec3 src=vec3(p.x-mix(a.x,b.x,smoothstep(.31,.69,t)),d.yz);
  vec3 fromWall=-src*inversesqrt(.138+dot(src,src));
  float facing=max(0.,dot(n,fromWall));
  float diffuse=(.018+.073*facing)/(1.+.225*dot(d,d));
  float sheen=pow(max(0.,dot(reflect(ray,n),fromWall)),11.);
  float lane=street*(diffuse+.069*sheen);
  return led*(mask*(light*beams+returnLight)*(1.-smoothstep(top-.86,top,y))+lane);
}
`
