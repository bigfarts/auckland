// Rā Hihi, Pakūranga. OSM has both directional axes, but the
// one-metre ground survey predates the flyover. Its heights here
// describe Reeves Road, the construction site and Tī Rākau Drive.
//
// [chainage, x, z] in metres from the northeast end of the OSM
// bridge. Smoothed midpoints of both directions, fitted to visible
// bearings and deck edges in the 2024–25 LINZ colour orthophotos
// BA32_1000_4622/4623 and 4722/4723. The concrete starts about
// 31 m into the mapped way. The short end zones are retained fill.
const plan=[
  [-102,10956.542,6272.18],
  [-82,10952.097,6291.845],
  [-64,10948.049,6309.548],
  [-42,10943.227,6331.136],
  [-21,10938.413,6351.636],
  [0,10932.932,6371.969],
  [18,10927.363,6389.149],
  [30.64,10922.817,6400.967],
  [46,10916.432,6414.939],
  [65,10907.037,6431.468],
  [82,10897.321,6445.482],
  [102,10884.582,6460.99],
  [119,10872.875,6473.327],
  [135,10861.352,6484.397],
  [150,10850.313,6494.527],
  [172,10834.107,6509.389],
  [194,10818.123,6524.516],
  [220,10799.364,6542.546],
  [247,10779.842,6561.215],
  [275,10759.552,6580.513],
  [300,10741.448,6597.748],
  [323,10724.842,6613.653],
  [344,10709.749,6628.249],
  [362.1,10696.751,6640.834],
  [379,10684.531,6652.482],
  [390.78,10675.917,6660.487],
  [411,10660.858,6673.904],
  [430.63,10645.788,6686.399],
  [451,10629.537,6698.645],
  [469.68,10613.955,6708.869],
  [490,10596.129,6717.924],
  [509.27,10578.496,6725.005],
  [529,10559.945,6731.69],
  [548.12,10541.603,6737.269],
  [568,10522.256,6741.582],
  [587.3,10503.291,6744.286],
  [605,10485.786,6745.924],
  [618.4,10472.484,6745.871],
  [641,10450.005,6743.761],
  [662,10429.126,6740.461],
  [680,10411.285,6736.884],
  [704,10387.614,6731.026],
  [724,10367.968,6725.118],
  [742,10350.326,6718.951],
  [757,10335.64,6713.331]
]

// NZVD2016 metres. Reconstructed vertical curve, not an as-built
// survey. Join the measured approach grades on both ends. Respect
// the published ten-metre maximum rise and the clearance envelope
// under all eight Super T beams across the operating streets.
const levels=[
  [-102,16.787],[-82,17.722],[-64,18.114],[-42,18.362],
  [0,18.936],[30.64,19.345],[78,20.006],[115,20.097],
  [152,19.873],[192,19.123],[242,18.581],[295,18.412],
  [352,18.019],[389,17.831],[430.63,17.496],[473,16.361],
  [509.27,14.871],[547,13.041],[587.3,10.965],[618.4,9.29],
  [662,6.808],[691,5.098],[708,4.391],[725,3.916],[757,3.774]
]

// The western seven piers and two landings are visible. The eastern
// spacings are estimated under completed spans, keeping cross streets,
// station entries and the central median openings clear. Seventeen
// spans, with the longest crossing between stations 390.78 and 430.63.
export const pakurangaSpans=[30.64,57.99,86.29,114.183,150.72,185.91,
  222.398,258.614,294.56,330.31,362.1,390.78,430.63,469.68,509.27,
  548.12,587.3,618.4]
export const pakurangaStart=-41.24,pakurangaEnd=708.52
const main=[723015462,1107687998]
const ends=[1107687999,1107688000,1120956451,1120956452]
export const pakurangaWay=id=>main.includes(id)||ends.includes(id)
export const nearPakuranga=(x,z)=>x>10325&&x<10985&&z>6240&&z<6780
const clamp=t=>t<0?0:t>1?1:t
const smooth=t=>(t=clamp(t),t*t*(3-2*t))
const mix=(a,b,t)=>a+(b-a)*t
// Let the barrier noses meet the kerb at the two ends of the retained
// fill. The inferred terminal taper is shared by both road models.
export const pakurangaBarrier=u=>.083+.959*smooth(Math.min(u-pakurangaStart,pakurangaEnd-u)/5.84)
function spline(rows,u,k){
  let i=1
  while(i<rows.length-1&&u>rows[i][0])i++
  const p=rows[Math.max(0,i-2)],a=rows[i-1],b=rows[i],q=rows[Math.min(i+1,rows.length-1)]
  const width=b[0]-a[0],f=(u-a[0])/width
  const start=(b[k]-p[k])*width/(b[0]-p[0]),end=(q[k]-a[k])*width/(q[0]-a[0])
  return mix(a[k],b[k],f*f*(3-2*f))+f*(1-f)*((1-f)*start-f*end)
}
const key=(i,j)=>i*4096+j
const grid=new Map()
export function pakurangaStation(u){
  const x=spline(plan,u,1),z=spline(plan,u,2)
  const dx=spline(plan,u+.05,1)-spline(plan,u-.05,1)
  const dz=spline(plan,u+.05,2)-spline(plan,u-.05,2)
  const n=Math.hypot(dx,dz)
  const flare=1.33*smooth((-u-8.1)/59.84)+1.232*smooth((u-607.2)/112.77)
  return {u,x,z,y:spline(levels,u,1),tx:dx/n,tz:dz/n,half:9+flare,median:.38+flare}
}
export function pakurangaPoint(p,v=0,height=0){
  if(typeof p==='number')p=pakurangaStation(p)
  return [p.x+v*p.tz,p.y-.014*Math.abs(v)+height,p.z-v*p.tx]
}

// Paired outreach fittings follow the centre barrier in the September
// 2026 aerial. Use a common lens position for the poles and light table.
export const pakurangaMasts=Array.from({length:18},(_,i)=>pakurangaStation(15.7+37.44*i))
export const pakurangaLights=pakurangaMasts.flatMap(p=>[-1,1].map(side=>{
  const [x,y,z]=pakurangaPoint(p,side*2.47,10.928)
  return [x,z,y,10.928,Math.atan2(side*p.tz,-side*p.tx)]
}))

// Use one station table for the mesh, driver and walker. Keep an
// independent ground-level route under every raised road segment.
export const pakurangaRows=[]
for(const [j,b] of [pakurangaStart,...pakurangaSpans,pakurangaEnd,752].entries()){
  const a=pakurangaRows.at(-1)?.u??-102
  const count=Math.ceil((b-a)/2.82)
  for(let k=j?1:0;k<=count;k++){
    const p=pakurangaStation(mix(a,b,k/count))
    const prev=pakurangaRows.at(-1)
    pakurangaRows.push(p)
    if(!prev)continue
    const dx=p.x-prev.x,dz=p.z-prev.z,len=Math.hypot(dx,dz)
    const e={a:prev,b:p,dx,dz,len}
    for(let i=Math.floor((p.x-22)/32);i<=Math.floor((p.x+22)/32);i++)
      for(let j=Math.floor((p.z-22)/32);j<=Math.floor((p.z+22)/32);j++){
        const k=key(i,j)
        if(!grid.has(k))grid.set(k,[])
        grid.get(k).push(e)
      }
  }
}
export function pakurangaAxes(x,z){
  if(!nearPakuranga(x,z))return
  const group=grid.get(key(Math.floor(x/32),Math.floor(z/32)))
  if(!group)return
  let best=18*18,seg,t
  for(const e of group){
    const {a,dx,dz,len}=e,r=x-a.x,s=z-a.z
    const f=clamp((r*dx+s*dz)/(len*len))
    const d=(r-f*dx)**2+(s-f*dz)**2
    if(d<best){best=d;seg=e;t=f}
  }
  if(!seg)return
  // Intersect the actual splayed station normals, so a point on an
  // outside curve and one at its inside edge agree on chainage.
  const {a,b,dx,dz,len}=seg
  const tx=mix(a.tx,b.tx,t),tz=mix(a.tz,b.tz,t)
  const rx=x-a.x-t*dx,rz=z-a.z-t*dz
  t=clamp(t+(rx*tx+rz*tz)/len)
  const v=(x-a.x-t*dx)*tz-(z-a.z-t*dz)*tx
  return {u:mix(a.u,b.u,t),v,y:mix(a.y,b.y,t)-.014*Math.abs(v),
    half:mix(a.half,b.half,t),median:mix(a.median,b.median,t)}
}

export function pakurangaWaypoints(routes,r,points){
  if(!pakurangaWay(r.id))return
  // Some ground ways continue west past the constructed approach.
  if(!nearPakuranga(points[0].x,points[0].z))return
  r.pakuranga=true
  routes.set(r.id,r)
  for(const p of points){
    const q=pakurangaAxes(p.x,p.z)
    if(q)p.y=q.y-.052
  }
}

// On the original axes the two approaches drift away from the
// merged deck near the western abutment. Keep the existing direction
// and graph, placing each wheel path wholly inside its traffic lane.
export function pakurangaLane(x,z){
  const q=pakurangaAxes(x,z)
  if(!q||q.u< -83||q.u>745)return
  const v=Math.sign(q.v)*(q.median+5.791)
  const [a,,c]=pakurangaPoint(q.u,v)
  const t=smooth((q.u+83)/(pakurangaStart+83))*smooth((745-q.u)/(745-pakurangaEnd))
  return [mix(x,a,t),mix(z,c,t)]
}

export function pakurangaDeck(routes,x,z,prior,margin,preferred){
  if(!routes.size||!nearPakuranga(x,z)||preferred&&!pakurangaWay(preferred.id))return
  const q=pakurangaAxes(x,z)
  if(!q||q.u<pakurangaStart||q.u>pakurangaEnd||Math.abs(q.v)>q.half+margin)return
  const route=routes.get(preferred?.id)??routes.get(main[q.v<0?1:0])
  if(!route||prior!=null&&Math.abs(prior-q.y)>1.14)return
  // The centre barrier and both parapets are physical boundaries.
  const left=q.median-.024,right=q.half-.269
  return {route,height:q.y-.052,dist:q.u,radius:(right-left)*.5,
    off:Math.abs(q.v)-(left+right)*.5,walk:true}
}

// At each transition the two original asphalt strips do not quite
// reach the new shoulders. Continue the seal beneath the ends of the
// deck before drawing lane paint, without covering the lower streets.
export function pakurangaSeal(g,cx,cz,pad,colour){
  if(cx<10380-pad||cx>10955+pad||cz<6324-pad||cz>6746+pad)return
  for(const u of [pakurangaStart,pakurangaEnd]){
    const p=pakurangaStation(u)
    if(Math.abs(p.x-cx)>pad+14||Math.abs(p.z-cz)>pad+14)continue
    const dir=u===pakurangaStart?1:-1
    const path=[-7.841,-4.214,-1,2.384,6.27].map(d=>pakurangaStation(u+d*dir))
    const side=(p,s)=>pakurangaPoint(p,s*(p.half+.152-1.74*smooth((u-p.u)*dir/7.841)))
    const ring=[...path.map(p=>side(p,1)),...path.reverse().map(p=>side(p,-1))]
    g.beginPath()
    g.moveTo(ring[0][0],ring[0][2])
    for(const [x,,z] of ring.slice(1))g.lineTo(x,z)
    g.closePath()
    g.fillStyle=colour
    g.fill()
  }
}

export function pakurangaBank(x,z,h,ridge=false){
  if(!nearPakuranga(x,z)||x<10901&&x>10698)return h
  const p=pakurangaAxes(x,z)
  if(!p)return h
  const {u,v,half,y}=p
  // The survey includes a deep open pile excavation beside Tī Rākau
  // Drive. The next flight shows the finished concrete pier on that
  // footprint. Tie its backfill to the intact road shoulders.
  if(u>380&&u<400&&v> -2&&v<12){
    const t=Math.hypot((u-390.5)/9.4,(v-4.91)/6.63)
    return h+smooth((1-t)/.423)*Math.max(0,8.182-.0071*v-h)
  }
  // Remove the former aggregate stockpile under the last two spans.
  // Interpolate between the two intact strips alongside the works.
  if(u>494&&u<626){
    const f=smooth((u-494)/29)*smooth((626-u)/19)*smooth((13.4-Math.abs(v))/4.72)
    return mix(h,6.712-.0118*(u-500)-.043*v,f)
  }
  const d=u<200?u-pakurangaStart:pakurangaEnd-u
  if(d< -28.1||d>38.1)return h
  const weight=smooth((d+28.1)/21.4)*smooth((half+3.1-Math.abs(v))/2.412)
  const apron=y-.003-.344*smooth((d-.24)/7.77)
  const goal=mix(apron,h,smooth((d-8.6)/10.8))
  // Later survey rows include the raised shoulder of the former
  // approach. Keep those returns below the new western traffic lanes.
  // At walking distance the asphalt itself meets the ramp. A distant
  // relief page has a single raised surface, so extend its cut below
  // the full transition and leave space for its 2 m triangles.
  const entry=ridge?smooth((d+11.43)/7.61):smooth(d/7.12)
  const buried=mix(goal,Math.min(goal,y-.253),entry*smooth((38.1-d)/8.22))
  return mix(h,buried,weight)
}
