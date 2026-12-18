import * as T from '../../vendor/three/three.module.js'
import {vergeCoordinates} from './vegetation-lawn.js'
import {sampleOffsets,contactStride as fields} from './vegetation-habits.js'

function contactMaterial(mat){
  return new T.ShaderMaterial({
    uniforms:{focusPatch:mat.roadFootprint?.focusPatch||{value:new T.Vector3()}},
    transparent:true,depthWrite:false,
    blending:T.CustomBlending,
    blendSrc:T.DstColorFactor,blendDst:T.ZeroFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    vertexShader:`
      ${vergeCoordinates}
      uniform vec3 focusPatch;
      attribute vec4 root;
      attribute vec4 slope;
      attribute vec4 corners;
      attribute vec4 penumbra;
      varying vec2 groundUV;
      varying vec2 contact;
      void main(){
        int i=int(position.y);
        float rise=0.;
        if(i<4)rise=slope[i];
        else if(i<8)rise=corners[i-4];
        groundUV=position.xz;
        vec3 p=root.xyz+vec3(position.x*root.w,rise+penumbra.w,position.z*root.w);
        vec4 v=modelViewMatrix*vec4(p,1.);
        float reach=penumbra.z;
        contact=penumbra.xy;
        float d=length(v.xyz);
        contact.y=abs(contact.y)*(1.-smoothstep(.649*reach,reach,d));
        // Keep a small contact on raised leaf litter and twigs. Hand
        // the rest over to the detailed ground alpha at walking range.
        if(penumbra.y<0.&&focusPatch.z>0.&&d<18.5){
          vec2 xz=surveyGrass((modelMatrix*vec4(p,1.)).xyz);
          vec2 uv=abs((xz-focusPatch.xy)*focusPatch.z);
          float sharp=1.-smoothstep(.337,.466,max(uv.x,uv.y));
          contact.y*=1.-.778*sharp*(1.-smoothstep(10.5,18.5,d));
        }
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec2 groundUV;
      varying vec2 contact;
      void main(){
        float r=length(groundUV);
        float core=1.-smoothstep(contact.x*.661,contact.x+.224,r);
        float fringe=1.-smoothstep(.0,1.,r);
        float shade=contact.y*(.553*core+.447*fringe);
        gl_FragColor=vec4(vec3(1.)-vec3(1.,.987,.939)*shade,1.);
      }`
  })
}

export function contactMesh({data},mat){
  const geo=new T.InstancedBufferGeometry()
  const p=[],index=[]
  for(let i=0;i<8;i++){
    const [x,z]=sampleOffsets[i]
    p.push(x,i,z)
    if(i<4)index.push(8,4+i,i,8,(i+1)%4,4+i)
  }
  p.push(0,8,0)
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setIndex(index)
  const buffer=new T.InstancedInterleavedBuffer(data,fields)
  for(const [i,name] of ['root','slope','corners','penumbra'].entries())
    geo.setAttribute(name,new T.InterleavedBufferAttribute(buffer,4,i*4))
  geo.instanceCount=data.length/fields
  const box=new T.Box3(),point=new T.Vector3()
  for(let i=0;i<data.length;i+=fields)box.expandByPoint(point.fromArray(data,i))
  geo.boundingSphere=box.getBoundingSphere(new T.Sphere())
  geo.boundingSphere.radius+=3.94
  const mesh=new T.Mesh(geo,mat.plantContact??=contactMaterial(mat))
  mesh.name='Auckland vegetation contact'
  mesh.renderOrder=-4
  return mesh
}
