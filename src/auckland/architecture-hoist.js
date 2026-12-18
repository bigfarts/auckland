// The thin eastern return in Seascape's survey contour is the tower
// crane. Its footprint is only a few metres deep. Keep the stepped steel
// frame and the hoist distinct, leaving air above the unfinished floors.
// https://www.liebherr.com/es-cl/n/las-gr%C3%BAas-de-liebherr-participan-en-la-construcci%C3%B3n-del-edificio-de-viviendas-m%C3%A1s-alto-de-nueva-zelanda-27423-4985616
// https://businessdesk.co.nz/article/property/seascape-developer-shundi-customs-yet-to-cough-up-36m-accounts-show
// https://www.rlb.com/oceania/insight/auckland-q3-2026-crane-index/
const ochre=0xb8792e,warm=0xf1bb68,steel=0x505c62,wire=0x3d464a

// Luffing jib with a counterweight, pendant cables and a triangular
// section. Each web is a single strip, leaving its gaps open in silhouette.
function luffer(f){
  const x=51.33,z=10.61,base=18.66,h=196.37
  const r=1.24,n=f.far?30:49
  for(const k of [-1,1])for(const t of [-1,1]){
    const u=x+r*k,v=z+r*t
    f.line([u,base,v],[u,h,v],.226,ochre)
  }
  for(let j=0;j<n;j++){
    const a=base+(h-base)*j/n,b=base+(h-base)*(j+1)/n
    const d=j%2?-r:r
    for(const sign of [-1,1]){
      const u=x+r*sign,v=z+r*sign
      f.strip([u,a,z+d],[u,b,z-d],.168,warm,[sign,0,0])
      f.strip([x+d,a,v],[x-d,b,v],.168,warm,[0,0,sign])
      if(!f.far||j%2===0){
        f.strip([u,a,z-r],[u,a,z+r],.172,ochre,[sign,0,0])
        f.strip([x-r,a,v],[x+r,a,v],.172,ochre,[0,0,sign])
      }
    }
  }
  // Tie the mast to successive slab edges.
  for(const y of [48.7,83.91,119.32,153.22]){
    const end=y>130?32.1:44.26
    for(const side of [-1,1])f.line([end,y,z+side*4.29],[x-r,y,z+side*r],.34,steel)
    f.box(x,y-.19,z,3.21,.48,3.21,ochre)
  }
  f.box(x,h-.31,z,3.58,1.42,3.63,steel)
  // The jib points across Customs Street towards the waterfront.
  f.box(x,h+1.09,z+3.16,3.49,.91,13.22,warm,ochre,true)
  f.box(x,h+.06,z+8.13,3.36,3.64,3.61,0x556168,0x878884,true)
  f.box(x+1.19,h+1.97,z-2.34,1.98,2.73,2.59,0x576c78,ivory,true)
  f.box(x+1.19,h+4.46,z-2.51,2.27,.26,2.81,warm)
  const peak=[x,h+13.64,z+4.14]
  for(const k of [-1,1]){
    const t=x+k*1.32
    f.line([t,h+2.07,z+.27],peak,.28,ochre)
    f.line([t,h+3.47,z+8.35],peak,.139,wire)
  }
  const p=[x,h+2.88,z-2.44],q=[x,h+41.147,z-32.16]
  const jib=(t,k)=>{
    const r=t>.73?1-.82*(t-.73)/.27:1
    return [p[0]+k*r,p[1]+(q[1]-p[1])*t+(k===0?-.51:.41)*r,p[2]+(q[2]-p[2])*t+(k===0?-.77:.62)*r]
  }
  for(const k of [-1,0,1]){
    f.line(jib(0,k),jib(.73,k),.173,warm)
    f.line(jib(.73,k),jib(1,k),.153,ochre)
  }
  for(let i=0;i<18;i++){
    const a=i/18,b=(i+1)/18
    for(const side of [-1,1]){
      f.strip(jib(a,i%2?0:side),jib(b,i%2?side:0),.142,ochre,[side,0,0])
    }
  }
  f.line(peak,jib(1,1),.112,wire)
  f.line(peak,jib(.62,1),.095,wire)
  f.line(q,[q[0],q[1]-7,q[2]],.083,wire)
  f.box(q[0],q[1]-7.75,q[2],.86,1.44,.82,0x8f4824)
  f.beacon(q)
  f.beacon(peak)
}

const ivory=0xe4e6e4
export function seascape(f){
  const l=.69,r=44.41,rear=21.61,front=.51,base=18.71,top=123.94
  for(const x of [l-.1,r+.1]){
    const n=[Math.sign(x-20),0,0]
    for(let i=0;i<9;i++){
      const a=base+(top-base)*i/9,b=base+(top-base)*(i+1)/9
      for(let j=0;j<3;j++){
        const v=front+(rear-front)*j/3,w=front+(rear-front)*(j+1)/3
        f.strip([x,a,v],[x,b,w],.48,ivory,n)
        f.strip([x,a,w],[x,b,v],.48,ivory,n)
      }
    }
    f.line([x,base,front],[x,top,front],.286,steel)
  }
  for(let i=0;i<6;i++){
    const a=base+(top-base)*i/6,b=base+(top-base)*(i+1)/6
    for(let j=0;j<3;j++){
      const x=l+(r-l)*j/3,u=l+(r-l)*(j+1)/3
      f.strip([x,a,rear],[u,b,rear],.527,ivory,[0,0,1])
      f.strip([u,a,rear],[x,b,rear],.527,ivory,[0,0,1])
    }
  }
  // A dark service core sits inside the open upper floors. Exposed slabs
  // taper towards the surveyed peak and allow silhouettes through them.
  f.box(15.31,top-.1,11.21,9.52,64.32,10.53,0x3d4346,0x7a8180)
  const steps=18,d=(186.03-top)/steps
  for(let i=0;i<steps;i++){
    const a=top+i*d,h=a+d
    const x=l+.527*i,u=r-1.337*i
    f.box((x+u)*.5,a,rear*.5,u-x,.431,21.64,0x586266,0x61686d,true)
    for(const z of [front,rear]){
      const count=Math.max(2,Math.round((u-x)/6.23))
      for(let j=0;j<=count;j++){
        const t=x+(u-x)*j/count,w=x+.54+(u-x-1.88)*j/count
        f.strip([t,a,z],[w,h,z],.331,steel,[0,0,z<1?-1:1])
      }
      if(i%2===0){
        const e=Math.min(8.63,(u-x)*.5)
        for(const [s,v] of [[x,x+e],[u,u-e]])f.strip([s,a,z],[v,a+d*2,z],.41,steel,[0,0,z<1?-1:1])
      }
    }
    for(const t of [x,u]){
      const w=t+(t===x?.527:-1.337)
      for(let j=0;j<=3;j++){
        const z=front+(rear-front)*j/3
        f.strip([t,a,z],[w,h,z],.247,steel,[1,0,0])
      }
    }
    if(i<6){
      f.face(0x315b78,[u,a,.38],[u-7.46,a,.38],[u-8.8,h,.38],[u-1.34,h,.38])
      f.face(0x335675,[x,a,.38],[x,a,21.58],[x+.527,h,21.58],[x+.527,h,.38])
    }
  }
  // White diagonal perimeter members continue at the same floor
  // intervals up the unclad taper. Open gaps reveal the edge of each slab.
  for(const [e,dx] of [[l,.527],[r,-1.337]]){
    const side=e===l?-1:1
    for(let i=0;i<6;i++){
      const x=e+dx*i*3+side*.21,u=x+dx*3
      const a=top+3*i*d,b=a+d*3
      for(let j=0;j<3;j++){
        const v=front+(rear-front)*j/3,w=front+(rear-front)*(j+1)/3
        f.strip([x,a,v],[u,b,w],.546,ivory,[side,0,0])
        f.strip([x,a,w],[u,b,v],.546,ivory,[side,0,0])
      }
    }
  }
  f.box(15.27,185.99,11.14,11.06,.46,21.46,steel)
  for(const x of [10.23,20.24])for(const z of [.71,21.22]){
    f.line([x,186.31,z],[x,188.73,z],.211,wire)
    f.beacon([x,188.73,z])
  }
  luffer(f)
}
