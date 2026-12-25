// A raised strip masks part of the cosine-weighted sky above a flat wall.
// A linear ramp with the same crest masks the same angle seen from the
// receiver. Compare independent spatial bands on and off the optical axis.
import assert from 'node:assert/strict'
import {probe} from './webgpu-probe.mjs'

const results=await probe('contact',async({code})=>{
  const {onDevice,target}=await import(new URL('./webgpu-target.mjs',location.href).href)
  return onDevice(async device=>{
    const w=512,h=128
    const z=new Float32Array(w*h)
    const usage=GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST
    const depth=device.createTexture({size:[w,h],format:'r32float',usage})
    // Keep the reflected light black and switch off direct light. Only
    // diffuse occlusion remains in the result.
    const frame=device.createTexture({size:[w,h],format:'rgba8unorm',usage})
    const canopy=device.createTexture({size:[1,1],format:'depth16unorm',usage})
    const rows=[]
    for(const samples of [12,16]){
      const src=code['contact'+samples]
      const block={...src.block,fields:src.block.fields.map(f=>
        f.name==='span'||f.name==='region'?{...f,value:undefined}:f)}
      const draw=target(device,{...src,block},w,h,{depth,frame,canopy})
      for(const travelFrame of [false,true]){
        const errors={step:[],ramp:[],corner:[]}
        let plane=0
        // At each 512 px crop the two planes are perpendicular to the
        // middle ray, except in the fixed-wall test which turns the lens.
        for(const [kx,ky,fixed] of [[0,0],[1.25,0],[0,1.25],[.85,0],[0,.85],
          [-1.25,0,true],[-.55,0,true],[.55,0,true],[1.25,0,true]]){
          const m=Math.hypot(kx,ky,1)
          for(const [d,a] of [[2,.0015],[7,.0008]]){
            const span=[w*a,h*a],region=[kx/span[0],ky/span[1],1,1]
            const params={span,region,travelFrame,linearOutput:false,light:[0,0,-1],solarFlux:[0,0,0]}
            for(const [height,run] of [[0,0],[.009,0],[.024,0],[.045,0],[.16,0],[.05,.125],[.05,.05],[.1,.06]]){
              if(fixed&&run)continue
              for(let y=0;y<h;y++)for(let x=0;x<w;x++){
                const dx=(x+.5-w*.5)*a,dy=(y+.5-h*.5)*a
                const den=m*m+dx*kx+dy*ky
                let range=(d*m*m-(dx<0?height*m:0))/den
                if(dx<0&&run)range=Math.max(range,d*m*m/(den-m*dx*(height/run)/Math.hypot(kx,1)))
                if(fixed){
                  range=dx<0?d-height:d
                  if(dx<0&&kx<0)range=Math.max(range,d*kx/(kx+dx))
                }
                const raw=(19700.-19700.*.072/range)/(19700.-.072)
                z[y*w+x]=Math.round(raw*16777215)/16777215
              }
              device.queue.writeTexture({texture:depth},z,{bytesPerRow:w*4},[w,h])
              const image=await draw(params)
              for(const [lo,hi] of [[0,2],[2,5],[5,11],[11,20],[20,32],[32,56]]){
                let total=0
                for(let i=lo;i<hi;i++)for(let y=4;y<h-4;y++){
                  const dx=(i+.5)*a,dy=(y+.5-h*.5)*a
                  const range=d*m*m/(m*m+dx*kx+dy*ky)
                  const gap=fixed?Math.max(0,kx)*height+d*dx:run+range*dx/Math.hypot(kx,1)
                  // Projecting the visible hemisphere onto the unit disc
                  // gives a half-disc minus a half-ellipse. Include the
                  // pass's 0.98 gain. Distance falloff stays in the shader.
                  const limit=.49*(1-gap/Math.hypot(gap,height))
                  const loss=1-image[(y*w+w/2+i)*4]/255
                  if(!height)plane=Math.max(plane,loss)
                  total+=loss-limit
                }
                if(height)errors[fixed?'corner':run?'ramp':'step'].push(total/((hi-lo)*(h-8)))
              }
            }
          }
        }
        const mae=values=>values.reduce((s,v)=>s+Math.abs(v),0)/values.length
        rows.push({samples,travelFrame,plane,step:mae(errors.step),ramp:mae(errors.ramp),
          corner:mae(errors.corner),excess:Math.max(...errors.step,...errors.ramp,...errors.corner)})
      }
    }
    return rows
  })
})
console.table(results)
for(const r of results){
  assert(r.plane<.007,'An unobstructed wall darkened')
  assert(r.step<(r.travelFrame?.083:.065),'Small ledge contacts lost')
  assert(r.ramp<(r.travelFrame?.046:.033),'Sloping ledge contacts lost')
  assert(r.corner<(r.travelFrame?.081:.054),'Oblique corner accuracy')
  assert(r.excess<.095,'Over-darkened a visible wall')
}
