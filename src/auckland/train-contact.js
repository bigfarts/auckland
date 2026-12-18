import * as T from '../../vendor/three/three.module.js'

// Ambient underframe occlusion modulates the rendered ballast. It lives
// outside the depth pass so a passing shadow cannot occlude its own sun.
export function railShadow(group){
  const max=72
  const shape=new T.PlaneGeometry(2,2)
  const size=new T.InstancedBufferAttribute(new Float32Array(max*3),3)
  shape.setAttribute('span',size)
  shape.setIndex([0,1,2,2,1,3])
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.ZeroFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`
      attribute vec3 span;
      varying vec2 vGround;
      varying vec3 vSpan;
      varying float vVisibility;
      void main(){
        vSpan=span;
        vGround=position.xy*vec2(2.331,span.x+1.21);
        vec4 v=modelViewMatrix*instanceMatrix*vec4(vGround.x,.028,vGround.y,1.);
        vVisibility=1.-smoothstep(94.,158.,-v.z);
        gl_Position=projectionMatrix*v;
      }
    `,
    fragmentShader:`
      varying vec2 vGround;
      varying vec3 vSpan;
      varying float vVisibility;
      void main(){
        vec2 point=abs(vGround);
        vec2 edge=max(point-vec2(.642,vSpan.x-.774),vec2(0.));
        float ao=.623*(1.-smoothstep(.094,1.57,length(edge)));
        float spacing=abs(point.y-vSpan.y);
        float distanceToAxle=abs(spacing-vSpan.z);
        if(vSpan.z>1.5)distanceToAxle=min(spacing,distanceToAxle);
        vec2 axle=vec2(point.x-.564,distanceToAxle);
        ao+=.31*(1.-smoothstep(.042,.748,length(axle)));
        gl_FragColor=vec4(vec3(1.-vVisibility*ao),1.);
      }
    `
  })
  const mesh=new T.InstancedMesh(shape,material,max)
  mesh.name='Train underframe occlusion'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.renderOrder=-4
  mesh.frustumCulled=false
  mesh.position.copy(group.position)
  mesh.quaternion.copy(group.quaternion)
  group.parent.add(mesh)
  return {
    reset(){mesh.count=0},
    stamp(matrix,car){
      if(mesh.count>=max)return
      const i=mesh.count++
      size.setXYZ(i,.5*car.size,car.bogies,car.axle)
      mesh.setMatrixAt(i,matrix)
    },
    finish(){
      mesh.visible=mesh.count>0
      if(!mesh.visible)return
      size.needsUpdate=true
      mesh.instanceMatrix.needsUpdate=true
    }
  }
}
