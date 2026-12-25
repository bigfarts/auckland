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
      const code=Math.floor(.5*u[i])-1,j=i*1.5,id=code%32768
      // Only the clear rectangle can cast a direct lamp. Lowered
      // slats and full sheers scatter light in the pane shader.
      const blind=Math.floor(code/32768)
      if(blind>33&&blind<74||blind>=243)continue
      const clear=blind&&blind<=33?1-(blind-1)/32:1
      let centre=0,span=1
      if(blind>=74){
        const left=Math.floor((blind-74)/13),right=blind-74-left*13
        if(right<=left)continue
        centre=(left+right)/24-.5
        span=(right-left)/12
      }
      // Small privacy lights in a single front door share a lamp and
      // are already illuminated by the adjacent porch and wall fittings.
      if(id>=8192||clear<=0)continue
      const v=u[i+1]%2,dv=u[i+7]-u[i+1]
      // A villa has two physical sashes, sometimes with the lower one
      // raised. Recover the full aperture once from the lower sheet.
      const paired=dv>.497&&dv<.503&&v<.21&&u[i+8]===u[i]&&
        u[i+9]===u[i+1]-v+.5&&u[i+15]===u[i+1]-v+1
      if(!paired&&(v!==0||dv!==1))continue
      const dx=p[j+3]-p[j],dz=p[j+5]-p[j+2]
      const x=(p[j]+p[j+6])*.5+dx*centre,z=(p[j+2]+p[j+8])*.5+dz*centre
      const w=Math.hypot(dx,dz),h=(p[j+10]-p[j+1])/dv
      if(w<.31||h<.32)continue
      const yawX=(e[8]*dx-e[0]*dz)/w,yawZ=(e[10]*dx-e[2]*dz)/w
      out.push(e[12]+e[0]*x+e[8]*z,e[13]+p[j+1]+h*(.5*clear-v),e[14]+e[2]*x+e[10]*z,id%1024,
        yawX,yawZ,w*.5*span,h*.5*clear)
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
