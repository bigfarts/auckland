import {optics,streetSpectrum} from './night-lamps-common.js'
import {home} from './archive.js'
import {noise} from './world.js'

// The street survey covers the entire region. Beyond the streamed road
// and building meshes use the integral of each lamp's footprint. Pack
// azimuth, mounting height, class and spectral variation into the 24
// significant bits of one float. There is no second asset or texture.
export function distantStreets({v,pages,count},cells){
  const c=Math.cos(home.angle),s=Math.sin(home.angle)
  const rows=new Float32Array(count*4)
  let i=0
  for(const {x,z,ox,oz,start,length} of pages){
    const first=i
    for(let k=start;k<start+9*length;k+=9){
      const kind=v.getUint8(k+8)
      if(kind>3)continue // tunnel ceilings do not illuminate the street
      const u=ox-55+v.getUint16(k,true)*.02-home.x
      const w=oz-55+v.getUint16(k+2,true)*.02-home.z
      const a=c*u-s*w,b=s*u+c*w
      rows[i++]=a
      rows[i++]=v.getInt16(k+4,true)/32-home.alt
      rows[i++]=b
      const salt=Math.round(noise(a,b,412)*63)
      rows[i++]=v.getUint16(k+6,true)+65536*(kind+4*salt)
    }
    if(cells&&i>first)cells.push({x,z,entries:rows.subarray(first,i)})
  }
  return rows.subarray(0,i)
}

// Cull complete 1.2 km sheets before the low-power GPU sees them. Keep
// a conservative margin for relief, the footprint and movement between
// updates. The full lens encloses every tile of a high-resolution still.
export function distanceSelection(cells,attribute){
  let x0=Infinity,y0=0,z0=0,quat,fov,aspect,zoom,count=0
  return camera=>{
    const {x,y,z}=camera.position,m=camera.matrixWorld.elements
    if((x0-x)**2+(y0-y)**2+(z0-z)**2<135**2&&
       Math.abs(quat.dot(camera.quaternion))>.9988&&fov===camera.fov&&aspect===camera.aspect&&zoom===camera.zoom)return count
    x0=x;y0=y;z0=z
    if(quat)quat.copy(camera.quaternion)
    else quat=camera.quaternion.clone()
    fov=camera.fov;aspect=camera.aspect;zoom=camera.zoom
    const slope=Math.tan(fov*Math.PI/360)/zoom
    const halfX=Math.atan(slope*aspect),halfY=Math.atan(slope)
    const cx=Math.cos(halfX),sx=Math.sin(halfX),cy=Math.cos(halfY),sy=Math.sin(halfY)
    let n=0
    const margin=1107,maxRange=(camera.far+margin)**2
    for(const cell of cells){
      const u=cell.x-x,v=94-y,w=cell.z-z
      const r2=u*u+v*v+w*w
      if(r2>maxRange)continue
      const forward=-(u*m[8]+v*m[9]+w*m[10])
      // The cached orientation can move a plane normal by at most
      // 2*sqrt(1-.9988²), even on diagonal rolls or tall displays.
      const bound=margin+.1*Math.sqrt(r2)
      if(forward< -bound||Math.abs(u*m[0]+v*m[1]+w*m[2])*cx>forward*sx+bound||
         Math.abs(u*m[4]+v*m[5]+w*m[6])*cy>forward*sy+bound)continue
      attribute.array.set(cell.entries,n)
      n+=cell.entries.length
    }
    if(n){
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(0,n)
      attribute.needsUpdate=true
    }
    count=n/4
    return count
  }
}

const image=`
varying vec2 offset;
flat varying vec3 conic;
flat varying vec3 irradiance;
varying vec2 occlusion;
`
export const distanceVertex=image+`
attribute vec4 point;
uniform vec2 lampSize;
uniform vec2 lampRange;
uniform vec2 lampClip;
uniform float localHours;
uniform float wetness;
${streetSpectrum}
vec3 projectAxis(vec3 axis,vec2 perspective,vec2 scale){
  vec3 v=mat3(viewMatrix)*axis;
  return vec3(scale*(v.xy+perspective*v.z),-v.z);
}
void main(){
  gl_Position=vec4(2.,2.,2.,1.);
  vec3 v=point.xyz-cameraPosition;
  float d2=dot(v,v);
  float start=lampRange.x*.734;
  if(d2<=start*start||d2>=lampClip.y*lampClip.y)return;
  vec3 eye=mat3(viewMatrix)*v;
  vec2 focus=.5*lampSize*vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
  vec4 p=projectionMatrix*vec4(eye,1.);
  if(p.w<.01||any(greaterThan(abs(p.xy),vec2(p.w)+focus*96./lampSize)))return;
  float d=sqrt(d2);
  float index=floor(point.w/65536.);
  float kind=mod(index,4.);
  float salt=floor(index*.25)/63.;
  float height=mod(floor(point.w/256.),256.)*.1;
  float yaw=mod(point.w,256.)*${Math.PI/128}-${home.angle};
  vec3 crossRoad=vec3(sin(yaw),0.,cos(yaw));
  vec3 alongRoad=vec3(crossRoad.z,0.,-crossRoad.x);
  vec3 foot=height*(crossRoad*.348-vec3(0.,.828,0.));
  eye+=mat3(viewMatrix)*foot;
  float z=-eye.z;
  vec2 perspective=eye.xy/z,scale=focus/z;
  // Project a 3-D ellipsoid into the image. A little vertical spread
  // accounts for both the pavement and its return from verges, parked
  // vehicles and low walls. Grazing rays produce narrow lines.
  float local=1.-smoothstep(1587.,3478.,d);
  vec3 a=projectAxis(crossRoad,perspective,scale)*(height*(.584-.177*local));
  vec3 b=projectAxis(alongRoad,perspective,scale)*(height*(1.173+.099*local));
  vec3 c=projectAxis(vec3(0.,1.,0.),perspective,scale)*(height*.164);
  vec3 u=vec3(a.x,b.x,c.x),w=vec3(a.y,b.y,c.y);
  float xx=dot(u,u),yy=dot(w,w),xy=dot(u,w);
  float area=max(.0,xx*yy-xy*xy);
  // Convolve with the pixel response instead of inflating subpixel
  // lights. The determinant ratio conserves energy as the lens zooms.
  const float pixel=.353;
  xx+=pixel;
  yy+=pixel;
  float det=xx*yy-xy*xy;
  conic=vec3(yy,-2.*xy,xx)/det;
  offset=position.xy*5.85*sqrt(vec2(xx,yy));
  vec3 white=roadColour(kind,salt)*nightDimmer(kind,salt,point.xz);
  float power=kind==0.?.076:kind==1.?.098:kind==2.?.056:.112;
  float fade=smoothstep(start,lampRange.x,d)*(1.-smoothstep(.799,1.,d/lampClip.y));
  irradiance=white*(power*fade*sqrt(area/det)*(1.-.241*wetness)*(1.-.192*local));
  // The shared depth buffer loses metres of precision at the far
  // horizon. Smooth the visibility over that uncertainty, never over
  // the sky or a nearer hill. The main pass applies atmospheric haze.
  // Conditional mean and variance along the view ray. Testing all
  // pixels against the centre alone chops off the front of each pool.
  vec3 depth=vec3(a.z,b.z,c.z);
  vec2 slope=vec2(dot(u,depth),dot(w,depth));
  vec2 plane=mat2(yy,-xy,-xy,xx)*slope/det;
  float thickness=sqrt(max(0.,dot(depth,depth)-dot(slope,plane)));
  float stepZ=z*z*.0000000715/lampClip.x;
  occlusion=vec2(z+dot(plane,offset),stepZ+.317*height+.594*thickness);
  gl_Position=projectionMatrix*vec4(eye,1.);
  gl_Position.xy+=offset*2.*gl_Position.w/lampSize;
}
`

export const distanceFragment=optics+image+`
uniform sampler2D lampScene;
void main(){
  float q=dot(conic,offset.xxy*offset.xyy);
  if(q>=8.5)discard;
  vec2 uv=gl_FragCoord.xy/lampSize;
  float z=lampZ(uv);
  if(z>=lampClip.y-.5)discard;
  float visible=smoothstep(-1.24,.197,(z-occlusion.x)/occlusion.y);
  if(visible<.001)discard;
  float flux=exp(-.5*q)*(1.-smoothstep(6.74,8.5,q));
  if(z<3478.){
    // The last streamed blocks still resolve lane paint, roofs, trees
    // and parked cars. Keep their contrast inside the projected light.
    vec4 material=textureLod(lampScene,uv,0.);
    float luma=dot(material.rgb,vec3(.213,.715,.072));
    float gain=clamp(.337+8.972*luma,.341,1.915);
    if(abs(material.a-.3125)<.012)gain=max(gain,.86);
    if(abs(material.a-.6875)<.012)gain*=.283;
    flux*=mix(gain,1.,smoothstep(1587.,3478.,z));
  }
  gl_FragColor=vec4(irradiance*(flux*visible),1.);
}
`
