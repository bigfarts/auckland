// Exercise the GPU command layout without needing a GPU. Run a small
// measured section of Karangahape Road through both this independent
// replay and the production SIMD module, comparing all four layers.
import assert from 'node:assert/strict'
import {beamPlan,lightStages} from '../src/auckland/radiance-webgpu.js'
import {fixture,sources} from './radiance-fixture.mjs'
const f=Math.fround,clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
const mul=(a,b)=>f(a*b),mix=(a,b,t)=>f(a+mul(f(b-a),t))
const dot=(a,b)=>f(f(mul(a[0],b[0])+mul(a[1],b[1]))+mul(a[2],b[2]))
const byte=v=>clamp(Math.trunc(f(v+.5)),0,255)
function replay({options,count,plan,size},stages,jobs,voxels){
  const {n,below,ratio,last}=options
  const frame=new Float32Array(stages.buffer),ints=new Uint32Array(stages.buffer)
  const emitted=new Float32Array(count*8),entry=new Float32Array(count*4)
  const raw=new Float32Array(count*8),moment=new Float32Array(count*8)
  const direct=new Float32Array(count*2),visited=new Uint8Array(count)
  const pixels=new Uint8Array(count*16)
  const idx=p=>(p[2]*n+p[1])*n+p[0]
  const inside=p=>p.every((v,j)=>v>=0&&v<size[j])
  const centre=[n/2,n/2,below]
  const parent=p=>idx(p.map((v,j)=>Math.floor(centre[j]+(v+.5-centre[j])/ratio)))
  for(const {kernel,offset,x:X,y:Y} of jobs){
    const w=offset/4,[level,base,rows,steps]=ints.subarray(w,w+4)
    const dir=frame.subarray(w+4,w+8),flux=frame.subarray(w+8,w+12)
    assert.equal(dir[3],0)
    if(kernel==='sunlight'){
      const m=base,a=m===0?1:0,b=m===2?1:2
      const light=p=>inside(p)?emitted[4*(level*count+idx(p))]:level?1:emitted[4*(count+parent(p))]
      for(let j=0;j<Math.min(8*Y,size[b]);j++)for(let i=0;i<Math.min(8*X,size[a]);i++){
        const p=[0,0,0]
        p[m]=dir[m]>0?size[m]-1-rows:rows;p[a]=i;p[b]=j
        const k=idx(p),out=k+level*count
        p[m]+=dir[m]<0?-1:1
        const e=light(p)
        p[a]+=dir[a]<0?-1:1
        const g=light(p)
        p[b]+=dir[b]<0?-1:1
        const h=light(p)
        p[a]=i
        direct[out]=mix(mix(e,g,flux[0]),mix(light(p),h,flux[0]),flux[1])
        emitted[4*out]=direct[out]*stages.attenuation[voxels[level][k]>>>24]
      }
    }
    if(kernel==='scatter'){
      for(let i=0;i<count*2;i++){
        const k=i%count,grid=voxels[+(i>=count)],v=grid[k],tag=v>>>24
        const opacity=f(Math.min(tag,250)/250),leaf=tag<250
        const p=[k%n,Math.floor(k/n)%n,Math.floor(k/(n*n))]
        const normal=[1,n,n*n].map((step,j)=>{
          if(tag===255&&j===2)return 1
          const lp=!p[j]||grid[k-step]>>>24>=250,rp=p[j]+1===size[j]||grid[k+step]>>>24>=250
          return f((lp-rp)*(tag===255?.31:1))
        })
        const inv=f(1/f(Math.sqrt(Math.max(.1,dot(normal,normal)))))
        const unit=normal.map(v=>mul(v,inv))
        const incidence=leaf?f(.49):Math.max(0,dot(unit,dir))
        const m=f(dot(unit,moment.subarray(i*4,i*4+3))/Math.max(f(.0001),raw[i*4+1]))
        const gain=leaf?f(.94):clamp(f(1+mul(f(1.9),m)),f(.14),f(2.9))
        for(let q=0;q<3;q++){
          const j=i*4+q
          const bounce=level?mul(raw[j],mul(f(1/level),gain)):
            mul(q===2?f(.96):1,leaf?f(.11):f(f(.049)+mul(f(.078),Math.max(0,unit[2]))))
          const beam=mul(flux[q],mul(direct[i],incidence))
          emitted[j]=mul(mul(v>>>(q*8)&255,f(opacity/255)),f(bounce+beam))
        }
        emitted[i*4+3]=1-opacity
      }
      moment.fill(0);raw.fill(0)
    }
    if(kernel==='trace'){
      visited.fill(0)
      let writes=0
      for(let y=0;y<Y;y++){
        const [a,b,c,code]=plan.subarray(4*(rows+y),4*(rows+y+1))
        const axis=code>>8&3
        for(let j=0;j<Math.min(X*64,code>>10);j++){
          const p=[a,b,c]
          p[axis]+=j
          let k=code&255
          const prev=p.map((v,l)=>v+plan[4*(base+k)+l])
          assert(!inside(prev))
          const t=parent(prev)*4
          const channel=level?flux.slice():entry.slice(t,t+4)
          while(k<steps&&inside(p)){
            const local=idx(p),start=(level*count+local)*4
            assert.equal(visited[local]++,0,'two writers on a ray')
            writes++
            const green=channel[1]
            for(let lane=0;lane<4;lane++){
              const i=start+lane
              raw[i]+=channel[lane]
              moment[i]+=mul(dir[lane],green)
              channel[lane]=mul(channel[lane],emitted[start+3])+(lane<3?emitted[i]:0)
              if(level)entry[local*4+lane]=channel[lane]
            }
            if(++k>=steps)break
            for(let lane=0;lane<3;lane++)p[lane]-=plan[4*(base+k)+lane]
          }
        }
      }
      assert.equal(writes,count,'unvisited voxels')
    }
    if(kernel==='reconstruct'||kernel==='finish'){
      const first=kernel==='reconstruct'
      assert(first?X*128>=count:X*512>=2*count)
      // Last-bounce smoothing crosses shared, open cell faces only.
      const air=voxels[0],plane=n*n
      const colour=raw.slice(0,count*4),lobe=moment.slice(0,count*4)
      for(let i=plane;i<count-plane;i++){
        const x=i%n,z=Math.floor(i/n)%n
        if(air[i]||!x||x===n-1||!z||z===n-1)continue
        const amount=first?1:clamp(f(2-mul(colour[4*i+3],f(6/last))),0,1)
        if(!amount)continue
        const taps=[i,i,i-1,i+1,i-n,i+n,i-plane,i+plane].filter(j=>!air[j])
        for(const [v,a] of [[raw,colour],[moment,lobe]]){
          for(let k=0;k<4;k++){
            let total=0
            for(const j of taps)total=f(total+a[4*j+k])
            const local=mul(total,f(1/taps.length))
            v[4*i+k]=first?local:mix(a[4*i+k],local,amount)
          }
        }
      }
      if(first)continue
      for(let i=0;i<2*count;i++){
        const p=(i+(i>=count?count:0))*4
        const factor=f(1/mul(f(1.69),last)),gain=f(127/Math.max(f(.0001),raw[i*4+1]))
        for(let j=0;j<3;j++){
          pixels[p+j]=byte(mul(255,f(Math.sqrt(mul(raw[i*4+j],factor)))))
          pixels[p+4*count+j]=byte(f(mul(moment[i*4+j],gain)+127))
        }
        pixels[p+3]=byte(mul(direct[i],255))
        pixels[p+4*count+3]=byte(mul(f(raw[i*4+3]/last),255))
      }
    }
  }
  return pixels
}

for(const quality of [0,1,2]){
  const {options,angles,voxels,frame}=fixture(quality,true)
  if(!quality){
    // Exact ties on major axes and negative half-steps exercise the
    // away-from-zero rounding required by Rust's f32::round.
    for(const [i,d] of [[0,[1,.5,0]],[6,[-1,-.5,0]],[12,[.5,-1,1]],[18,[0,0,-1]]]){
      angles.set(d,i)
    }
  }
  const plan=beamPlan(options,angles)
  const stages=lightStages(plan)
  let compared=0,max=0,different=0
  for(const light of sources){
    const {pixels,oriented}=frame(light)
    const jobs=stages.prepare(oriented,light)
    const model=replay(plan,stages,jobs,voxels)
    for(let i=0;i<model.length;i++){
      if(pixels[i]!==model[i])different++
      max=Math.max(max,Math.abs(pixels[i]-model[i]))
    }
    compared+=pixels.length
  }
  console.log({quality,compared,different,max})
  assert(max<=1&&different<compared*.0001)
}
