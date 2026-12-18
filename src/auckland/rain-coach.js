import * as T from '../../vendor/three/three.module.js'

// A moving carriage must not bake a dry rectangle into the standing
// street survey. Clip individual streaks against the grade and curved
// roof of the nearest carriages, including each side of a gangway.
const limit=6
export const coachGLSL=`
uniform int rainCars;
uniform vec4 rainCoach[${limit}],rainFlank[${limit}];
float cabinClearance(vec3 relative){
  float freeSpace=100.;
  for(int i=0;i<${limit};i++){
    if(i>=rainCars)break;
    vec4 mid=rainCoach[i],rail=rainFlank[i];
    vec3 p=relative-mid.xyz;
    float horizontal=dot(p.xz,vec2(-rail.y,rail.x));
    float cosine=inversesqrt(1.+rail.z*rail.z);
    float along=(horizontal+p.y*rail.z)*cosine;
    float across=abs(dot(p.xz,rail.xy));
    float edge=max(across-rail.w,abs(along)-mid.w);
    if(edge>=freeSpace)continue;
    float s=across/rail.w;
    float shoulder=s*s*(.204+.427*s*s);
    float height=(p.y-rail.z*horizontal)*cosine;
    freeSpace=min(freeSpace,max(edge,height+shoulder));
  }
  return freeSpace;
}
`

export function coachCover(){
  const mid=new Float32Array(4*limit),flank=new Float32Array(4*limit)
  const count={value:0}
  const uniforms={rainCars:count,rainCoach:{value:mid},rainFlank:{value:flank}}
  const pose=new T.Matrix4(),distance=new Float32Array(limit)
  function update(fleet,eye){
    count.value=0
    if(!fleet?.obstacles.length)return
    fleet.group.updateWorldMatrix(true,false)
    for(const {car,matrix} of fleet.obstacles){
      const p=pose.multiplyMatrices(fleet.group.matrixWorld,matrix).elements
      const x=p[12]-eye.x,y=p[13]-eye.y,z=p[14]-eye.z
      const d=x*x+z*z+(y+2)**2
      let index=count.value
      if(index>=limit){
        index=0
        for(let i=1;i<limit;i++)if(distance[i]>distance[index])index=i
        if(d>=distance[index])continue
      }else count.value++
      distance[index]=d
      const k=index*4
      const electric=car.type==='cab'||car.type==='trailer'
      const height=electric?3.972:car.type==='diesel'?3.931:3.626
      mid[k]=x+p[4]*height
      mid[k+1]=y+p[5]*height
      mid[k+2]=z+p[6]*height
      mid[k+3]=car.size*.5+.043
      flank[k]=p[0]
      flank[k+1]=p[2]
      flank[k+2]=p[9]/p[5]
      flank[k+3]=electric?1.421:car.type==='driving'?1.294:1.378
    }
  }
  return {uniforms,update}
}
