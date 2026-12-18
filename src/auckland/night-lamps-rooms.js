import {occupied} from './architecture-light.js'
import {optics,surfaceNormal} from './night-lamps-common.js'

// The worker has already recorded the size and tenant of a room in
// housePane UVs. Only full apertures cast light. The smaller glass of a
// tilted fanlight, for example, still opens onto the room below it.
export function roomApertures(group){
  const out=[]
  for(const mesh of group.children){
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
  vec3 source=tenancy(11.,fixture.w,vec2(0.),0.)*max(sceneGrade,vec3(.009));
  if(source.r<.0001){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  radiance=source*(1.-smoothstep(.613*ROOM_DISTANCE,ROOM_DISTANCE,d));
  centre=fixture.xyz;
  opening=direction;
  vec3 p=fixture.xyz;
  vec2 face=position.xy*2.*(direction.zw+vec2(2.23,2.86));
  p.xz+=vec2(direction.y,-direction.x)*face.x+direction.xy*(2.043+4.41*position.z);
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
  float spread=dot(delta*delta,vec2(.211,.129))+.054*p.z*p.z;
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
  gl_FragColor=vec4(albedo*radiance*(.681*incoming+frame)*jamb,1.);
}
`
