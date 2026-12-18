import {occupied} from './architecture-light.js'
import {optics,surfaceNormal} from './night-lamps-common.js'

// A short, single-storey glazed entrance can illuminate an approach
// or landing even if the glazing sits above the exterior walking level.
// Each bay shares its occupancy and aperture dimensions with urbanGlass.
function lowWindows(out,mesh){
  const {position,uv}=mesh.geometry.attributes
  const u=uv.array,p=position.array,e=mesh.matrixWorld.elements
  for(let i=0;i+7<u.length;i+=2){
    if(u[i]!==0||u[i+1]%128!==0)continue
    const cols=u[i+2],origin=u[i+1]
    if(!(cols>=1&&cols<=4&&Number.isInteger(cols))||u[i+3]!==origin||u[i+4]!==cols||
       u[i+5]!==origin+1||u[i+6]!==0||u[i+7]!==origin+1)continue
    const j=1.5*i,dx=p[j+3]-p[j],dz=p[j+5]-p[j+2]
    const width=Math.hypot(dx,dz),h=p[j+10]-p[j+1],w=width/cols
    i+=6
    if(width>5.23||w<.365||h<1.43||h>4.31||Math.abs(p[j+4]-p[j+1])>.013)continue
    const yawX=(e[8]*dx-e[0]*dz)/width,yawZ=(e[10]*dx-e[2]*dz)/width
    // A negative room code carries the 59-value tenant key, the pane
    // number and the number of panes. Reserve nonnegative IDs for homes.
    const id=((origin/128)%59+59)%59
    for(let k=0;k<cols;k++){
      const t=(k+.5)/cols,x=p[j]+t*dx,z=p[j+2]+t*dz
      out.push(e[12]+e[0]*x+e[8]*z,e[13]+p[j+1]+h*.578,e[14]+e[2]*x+e[10]*z,
        -1-id-64*(k+4*(cols-1)),yawX,yawZ,w*.487,h*.367)
    }
  }
}

// The worker has already recorded the size and tenant of a room in
// housePane UVs. Only full apertures cast light. The smaller glass of a
// tilted fanlight, for example, still opens onto the room below it.
export function roomApertures(group){
  const out=[]
  for(const mesh of group.children){
    if(mesh.name==='Auckland urbanGlass')lowWindows(out,mesh)
    if(mesh.name!=='Auckland housePane')continue
    const {position,uv}=mesh.geometry.attributes
    const p=position.array,u=uv.array,e=mesh.matrixWorld.elements
    // Arched fanlights and gable windows can introduce untagged triangles
    // between domestic quads. Advance one vertex at a time until the
    // bottom-left UV of another measured opening appears.
    for(let i=0;i+7<u.length;i+=2){
      if(u[i]<2||u[i+1]<2||u[i]%2!==0||u[i+2]!==u[i]+1||u[i+3]!==u[i+1])continue
      const id=Math.floor(.5*u[i])-1,j=i*1.5
      // Small privacy lights in a single front door share a lamp and
      // are already illuminated by the adjacent porch and wall fittings.
      if(id>=8192)continue
      const v=u[i+1]%2,dv=u[i+7]-u[i+1]
      // A villa has two physical sashes, sometimes with the lower one
      // raised. Recover the full aperture once from the lower sheet.
      const paired=dv>.497&&dv<.503&&v<.21&&u[i+8]===u[i]&&
        u[i+9]===u[i+1]-v+.5&&u[i+15]===u[i+1]-v+1
      if(!paired&&(v!==0||dv!==1))continue
      const x=(p[j]+p[j+6])*.5,z=(p[j+2]+p[j+8])*.5
      const dx=p[j+3]-p[j],dz=p[j+5]-p[j+2]
      const w=Math.hypot(dx,dz),h=(p[j+10]-p[j+1])/dv
      if(w<.31||h<.32)continue
      const yawX=(e[8]*dx-e[0]*dz)/w,yawZ=(e[10]*dx-e[2]*dz)/w
      out.push(e[12]+e[0]*x+e[8]*z,e[13]+p[j+1]+h*(.5-v),e[14]+e[2]*x+e[10]*z,id%1024,
        yawX,yawZ,w*.5,h*.5)
      i+=paired?14:6
    }
  }
  return new Float32Array(out)
}

// Cache the static aperture geometry for the lifetime of a streamed
// street block. Refresh the instance buffer only on movement or streaming.
export function windowOptics(mesh,upload,quality){
  const cache=new WeakMap()
  const seen=[]
  const range=quality===2?71:49
  mesh.material.defines.ROOM_DISTANCE=range.toFixed(1)
  let x=Infinity,y=0,z=0,points=new Float32Array(1024)
  mesh.visible=false
  return (groups,eye)=>{
    let changed=(eye.x-x)**2+(eye.y-y)**2+(eye.z-z)**2>64,count=0
    for(const {group,level,ground} of groups.values()){
      if(ground||level>1||!group.visible)continue
      let list=cache.get(group)
      if(!list){
        list=roomApertures(group)
        cache.set(group,list)
      }
      if(!list.length)continue
      if(seen[count]!==list)changed=true
      seen[count++]=list
    }
    if(!changed&&seen.length===count)return mesh.geometry.instanceCount
    seen.length=count
    x=eye.x;y=eye.y;z=eye.z
    let size=0
    for(const list of seen)for(let i=0;i<list.length;i+=8){
      if((x-list[i])**2+(y-list[i+1])**2+(z-list[i+2])**2>(range+8)**2)continue
      if(size===points.length){
        const larger=new Float32Array(size*2)
        larger.set(points)
        points=larger
      }
      for(let j=0;j<8;j++)points[size++]=list[i+j]
    }
    mesh.visible=size>0
    mesh.geometry.instanceCount=size/8
    if(size)upload(points.subarray(0,size))
    return mesh.geometry.instanceCount
  }
}

const aperture=`
flat varying vec3 centre;
flat varying vec3 radiance;
flat varying vec4 opening;
flat varying float roomReach;
`
export const roomVertex=occupied+aperture+`
attribute vec4 fixture;
attribute vec4 direction;
void main(){
  float d=length(cameraPosition-fixture.xyz);
  if(d>=ROOM_DISTANCE){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  // tenancy() compensates for the sky grade in a surface shader.
  // This accumulator is added after that grade, in exterior units.
  bool low=fixture.w<0.;
  float part=-1.-fixture.w;
  float key=low?mod(part,64.):fixture.w;
  float k=low?mod(floor(part/64.),4.):0.;
  float span=1.;
  if(low){
    // Adjacent panes occupied by one tenant have identical radiance.
    // Collapse these into a single luminous rectangle, retaining its
    // area and the schedule used by the surface shader.
    float width=2.+floor(5.*tenantRandom(vec2(12.73,key+.22)));
    float offset=floor(width*tenantRandom(vec2(0.,key+16.27)));
    float covered=mod(k+offset,width);
    if(k>0.&&covered>.5){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    span=min(1.+floor(part/256.)-k,width-covered);
  }
  vec2 bay=low?vec2(k+.5,.5):vec2(0.);
  vec3 source=tenancy(low?0.:11.,key,bay,0.)*max(sceneGrade,vec3(.009));
  if(source.r<.0001){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  radiance=source*(1.-smoothstep(.613*ROOM_DISTANCE,ROOM_DISTANCE,d));
  centre=fixture.xyz;
  opening=direction;
  vec2 right=vec2(direction.y,-direction.x);
  if(low){
    centre.xz+=right*(span-1.)*direction.z/.974;
    opening.z*=span;
  }
  vec3 p=centre;
  roomReach=low?1.04+.498*smoothstep(.48,1.34,direction.w):1.;
  vec2 radius=vec2(2.23,2.86)*mix(vec2(1.),vec2(1.12,1.69),roomReach-1.);
  vec2 face=position.xy*2.*(opening.zw+radius);
  p.xz+=right*face.x+direction.xy*(2.043+4.41*position.z)*roomReach;
  p.y+=face.y;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
`

export const roomFragment=aperture+optics+surfaceNormal+`
uniform sampler2D lampScene;

// Exact directional moment of a rectangular aperture. Integrate its
// four oriented edges on the unit sphere. The width seen from a sill
// approaches a hemisphere instead of diverging like a point source.
vec3 solidAngle(vec3 p,vec2 halfSize){
  vec2 lo=-halfSize-p.xy,hi=halfSize-p.xy;
  vec4 edge=vec4(lo,hi);
  vec4 r2=edge*edge+p.z*p.z;
  vec4 r=sqrt(r2);
  vec4 theta=(1.570796327-atan((r2+(lo*hi).yxyx)/(2.*halfSize.yxyx*r)))/r;
  vec2 side=p.z*vec2(theta.x-theta.z,theta.y-theta.w);
  float normal=dot(edge*theta,vec4(1.,1.,-1.,-1.));
  return vec3(side,normal)*.159154943;
}

void main(){
  vec2 uv=gl_FragCoord.xy/lampSize;
  float d=lampZ(uv);
  vec3 ray=lampRay(uv);
  vec3 offset=cameraPosition-centre+transpose(mat3(viewMatrix))*ray*d;
  vec2 right=vec2(opening.y,-opening.x);
  vec3 p=vec3(dot(offset.xz,right),offset.y,dot(offset.xz,opening.xy));
  vec2 delta=max(abs(p.xy)-opening.zw,vec2(0.));
  delta/=mix(vec2(1.),vec2(1.12,1.69),roomReach-1.);
  float spread=dot(delta*delta,vec2(.211,.129))+.054*p.z*p.z/(roomReach*roomReach);
  if(p.z<=.008||spread>=1.)discard;
  vec4 film=textureLod(lampScene,uv,0.);
  if(abs(film.a-.775)<.027||abs(film.a-.625)<.012)discard;
  // A bright room on a neighbouring wall is itself a light source,
  // not a white diffuse receiver for this window.
  float reflectance=1.-smoothstep(.861,1.612,max(film.r,max(film.g,film.b)));
  if(reflectance<.001)discard;
  vec3 n=litNormal(uv,ray,d);
  vec3 N=vec3(dot(n.xz,right),n.y,dot(n.xz,opening.xy));
  vec3 cone=solidAngle(p,opening.zw);
  float incoming=max(0.,dot(N,cone));
  float rim=length(delta);
  float jamb=smoothstep(.008,.042,p.z)*(1.-smoothstep(.34,1.,spread))*reflectance;
  // Short secondary return off the joinery onto the front of the
  // frame. Keep it away from the lit glass and the back of the wall.
  float frame=exp(-6.2*rim-3.3*p.z)*(.068+.111*abs(N.z));
  vec3 surface=clamp(film.rgb,.006,.573);
  float grey=dot(surface,vec3(.213,.715,.072));
  vec3 albedo=surface*(.754+.168/(.113+grey));
  float light=.681*incoming+frame;
  if(roomReach>1.){
    // White concrete at a deep reveal receives almost no pre-lit sky.
    // Recover a diffuse response and some warm secondary light from
    // the landing on the backs of door frames and descending treads.
    float dim=1.-smoothstep(.022,.126,grey);
    albedo=mix(albedo,surface*.789+.547*sqrt(surface)+.124,dim);
    light+=.622*length(cone)*smoothstep(.083,.516,p.z);
    light*=1.73;
  }
  gl_FragColor=vec4(albedo*radiance*light*jamb,1.);
}
`
