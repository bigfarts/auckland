import * as T from '../../vendor/three/three.module.js'

// A mesh may be seen by the main camera, sea mirror and reflection probes.
// Trim only whole ranges at either end, keeping a single draw. Each row
// holds two index offsets followed by the min and max corners of a box.
// Test side planes only. Signs receive depth offsets, and Earth curvature
// lowers the most distant vertices by up to 18 metres.
export function drawRanges(mesh,rows,inside=null){
  const drop=18/mesh.scale.y
  const projection=new T.Matrix4()
  const m=projection.elements
  function visible(i){
    if(inside&&!inside(i))return false
    for(let k=0;k<2;k++)for(let s=-1;s<=1;s+=2){
      const x=m[3]+s*m[k],y=m[7]+s*m[k+4],z=m[11]+s*m[k+8]
      const a=rows[i+(x<0?2:5)],b=y<0?rows[i+3]-drop:rows[i+6],c=rows[i+(z<0?4:7)]
      if(x*a+y*b+z*c+m[15]+s*m[k+12]<-.25)return false
    }
    return true
  }
  mesh.onBeforeRender=(_renderer,_scene,camera)=>{
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld)
    let start=0,end=rows.length-8
    while(start<=end&&!visible(start))start+=8
    while(end>start&&!visible(end))end-=8
    if(end<start)mesh.geometry.setDrawRange(0,0)
    else mesh.geometry.setDrawRange(rows[start],rows[end+1]-rows[start])
  }
  // The independent sunlight caster shares the full index buffer.
  mesh.onAfterRender=()=>mesh.geometry.setDrawRange(0,Infinity)
}

export function hillRanges(mesh,rows,pivot,limit){
  // The shader only displays terrain between the near survey and the
  // coarse panorama. A 1200 m square fits within 849 m of its centre.
  const near=(5687-850)**2,far=(limit+850)**2
  drawRanges(mesh,rows,i=>{
    const dx=rows[i+2]+600-pivot.x,dz=rows[i+4]+600-pivot.y
    const d=dx*dx+dz*dz
    return d>=near&&d<=far
  })
}
