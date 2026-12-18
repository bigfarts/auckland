// A rendered page must include every visible 1.2 km grid at the two
// transitions, from a narrow street lens through a wide aerial view.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from '../vendor/three/three.module.js'
import {hillRanges} from '../src/auckland/mesh-ranges.js'

let tile
globalThis.self={postMessage(data,transfer){
  assert(!data.error,data.error)
  tile=structuredClone(data,{transfer}).layers[0].ground
}}
await import('../src/auckland/distance-worker.js')

// A box is outside only when all eight corners lie beyond the same side.
function outside(m,row){
  let common=15
  for(let i=0;i<8;i++){
    const p=new T.Vector4(i&1?row[5]:row[2],i&2?row[6]:row[3]-18,i&4?row[7]:row[4],1).applyMatrix4(m)
    common&=(p.x<-p.w?1:0)|(p.x>p.w?2:0)|(p.y<-p.w?4:0)|(p.y>p.w?8:0)
  }
  return !!common
}

let total=0,dropped=0,grids=0
for(const key of ['0_0','-1_0','-2_1','1_-2','2_3','3_4']){
  const id='hills/'+key
  const file=readFileSync(new URL('../Auckland-data/'+id+'.js',import.meta.url),'utf8')
  self.onmessage({data:{id,raw:gunzipSync(Buffer.from(file.split('"')[3],'base64'))}})
  const {ranges,n,sets,position,lower}=tile
  const length=6*(n-1)**2
  assert.equal(ranges.length,8*sets)
  const rows=[]
  for(let i=0;i<sets;i++){
    const row=ranges.subarray(8*i,8*i+8)
    assert.equal(row[0],i*length)
    assert.equal(row[1],(i+1)*length)
    for(let j=i*n*n;j<(i+1)*n*n;j++){
      const x=position[3*j],y=position[3*j+1],z=position[3*j+2]
      assert(x>=row[2]&&x<=row[5]&&z>=row[4]&&z<=row[7])
      assert(row[3]<=Math.min(y-.091,lower[j]-1.3)&&row[6]>=y+15*.397-.091)
    }
    grids++
    rows.push(row)
  }
  const pivot=new T.Vector2(),mesh=new T.Mesh()
  mesh.rotation.y=-.392
  mesh.position.set(170,-55,130)
  mesh.updateMatrixWorld(true)
  for(const limit of [9310,12400,14850]){
    hillRanges(mesh,ranges,pivot,limit)
    for(const distance of [4200,5687,8800,limit,limit+1200])for(let i=0;i<16;i++){
      const yaw=i*Math.PI/8
      const cx=ranges[2]+600,cz=ranges[4]+600
      pivot.set(cx+distance*Math.sin(yaw),cz+distance*Math.cos(yaw))
      const camera=new T.PerspectiveCamera(i%3?39:94,16/9,.08,28500)
      camera.position.set(pivot.x,i%2?38:640,pivot.y).applyMatrix4(mesh.matrixWorld)
      camera.rotation.set(-.085,yaw+mesh.rotation.y+(i%3-1)*.45,0,'YXZ')
      if(i%4===3)camera.setViewOffset(4020,2150,400,197,1456,1024)
      camera.updateMatrixWorld(true)
      mesh.onBeforeRender(null,null,camera)
      const {start,count}=mesh.geometry.drawRange
      mesh.onAfterRender()
      assert.deepEqual(mesh.geometry.drawRange,{start:0,count:Infinity})
      assert(start%length===0&&count%length===0&&start+count<=sets*length)
      const m=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld)
      for(const row of rows){
        total++
        if(row[0]>=start&&row[1]<=start+count)continue
        dropped++
        const x=Math.abs(pivot.x-row[2]-600),z=Math.abs(pivot.y-row[4]-600)
        const near=Math.hypot(x+600,z+600)<5687
        const far=Math.hypot(Math.max(0,x-600),Math.max(0,z-600))>=limit
        assert(near||far||outside(m,row),'Visible ridge omitted from '+id)
      }
    }
  }
}
assert(grids>32&&dropped>0&&dropped<total)
console.log({grids,total,dropped})
