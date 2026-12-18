// Pool, hydro slide and lower skating arena. The street entrance and the
// southern hall are on opposite sides of an eight-metre contour change.
// Use local u,v for the plan and absolute NZVD for each floor.
const porcelain=0xc5c9c2,navy=0x113451,marine=0x125285,steel=0x656e78
const glass=0x386177,zinc=0x979e9f,ink=0x324346,white=0xe2e4dd

function hall(f,x1,x2,v1,v2,top,rise,swimming){
  const x=(x1+x2)*.5,z=(v1+v2)*.5,w=x2-x1,d=v2-v1
  f.box(x,38.86,z,w,top-38.86,d,porcelain,zinc)
  const l=x1-.317,r=x2+.316,a=v1-.441,b=v2+.429
  const ridge=top+rise
  const tone=swimming?0x9caab0:0xacaeaa
  f.face(tone,[l,top,b],[x,ridge,b],[x,ridge,a],[l,top,a],27)
  f.face(tone,[x,ridge,b],[r,top,b],[r,top,a],[x,ridge,a],27)
  f.face(porcelain,[l,top,b],[r,top,b],[x,ridge,b])
  f.face(porcelain,[r,top,a],[l,top,a],[x,ridge,a])
  f.line([x,ridge+.067,a],[x,ridge+.067,b],.145,zinc)
  for(const u of [l,r])f.line([u,top-.058,a],[u,top-.058,b],.193,steel)
  for(const side of [0,1]){
    const e=side?f.elevation(x2,v2,x2,v1):f.elevation(x1,v1,x1,v2)
    const n=Math.round(e.w/5.34)
    for(let j=0;j<n;j++){
      const t=e.w*j/n,y=swimming?50.89:44.244
      const high=swimming?54.256:46.694
      const end=t+e.w/n
      if(!(swimming&&side&&j>5))e.window(t+.293,end-.196,y,high,.056,glass,1,3)
      e.panel(t-.091,t+.129,39.6,top,.128,ashColour(j))
      if(f.far)continue
      e.local(t,top-.24,.162,()=>{
        const y=e.floor(t,.24,42)-top+.24
        f.b.box(0,Math.min(-.2,y*.5),0,.179,Math.max(.247,-y+.366),.247,zinc)
      })
    }
    e.panel(.006,e.w,top-.364,top-.116,.213,navy)
  }
  if(!swimming){
    const south=f.elevation(x1,v2,x2,v2)
    south.panel(0,w,42.6,43.4,.016,zinc)
    south.window(6,w-6,43.62,46.48,.033,glass,0,14)
    south.sign(w*.5,45.63,.094,7.82,1.52,navy,white,'ActivZone')
  }
  for(const v of swimming?[-33.62,-16.71]:[23.38,37.16,59.81,68.91]){
    const u=x-2.83
    const y=ridge-rise*(x-u)/(x-l)
    f.box(u,y-.162,v,1.14,.45,1.426,steel,zinc)
    if(!f.far)f.box(u,y+.28,v,1.239,.087,1.499,zinc)
  }
}
const ashColour=j=>j%3===0?0x949995:0xa3aba9

function slides(f){
  // The outline follows the slide, not a solid wall. Sweep the enclosed
  // fibreglass tube through the outer loop and back to the pool wall.
  const chain=[[-25.8,55.23,4.2],[-28.33,54.44,7.04],[-31.06,53.52,9.81],[-29.9,53.1,12.56],
    [-25.72,52.71,12.6],[-21.38,52.26,10.92],[-16.19,51.67,11.39],[-11.71,51.2,13.24],
    [-5.84,50.7,14.83],[2.47,50.19,13.95],[8.39,49.35,12.81],[12.64,49.08,11.72],
    [15.47,48.77,8.93],[14.77,48.28,5.71],[11.36,47.99,3.39],[7.36,47.54,3.82],
    [6.81,47.11,6.8],[9.4,46.77,9.37],[8.13,46.39,11.72],[2.7,46.12,12.3],
    [-1.62,45.94,10.86],[-2.72,45.51,7.18],[-2.1,45.12,3.08]]
  const step=f.far?1:f.coarse?3:5
  const at=i=>chain[Math.max(0,Math.min(i,chain.length-1))]
  const path=[]
  for(let k=0;k<chain.length-1;k++){
    const a=at(k-1),p=at(k),q=at(k+1),d=at(k+2)
    for(let j=0;j<step;j++){
      const v=j/step
      path.push(p.map((x,i)=>x+.5*v*(q[i]-a[i]+v*(2*a[i]-5*x+4*q[i]-d[i]+v*(3*x-3*q[i]+d[i]-a[i])))))
    }
  }
  path.push(chain.at(-1))
  const n=f.coarse?7:11
  let last
  for(let k=0;k<path.length;k++){
    const [x,y,z]=path[k]
    if(f.far){
      if(k)f.line(path[k-1],path[k],1.36,porcelain)
      continue
    }
    const p=path[k-1]||path[0],q=path[k+1]||path.at(-1)
    const a=Math.atan2(q[2]-p[2],q[0]-p[0]),c=Math.cos(a),s=Math.sin(a)
    const ring=(r,i)=>{
      const theta=i*Math.PI*2/n
      return [x+s*r*Math.cos(theta),y+Math.sin(theta)*r,z-c*r*Math.cos(theta)]
    }
    const t=Array.from({length:n},(_,i)=>ring(.744,i))
    if(last)for(let i=0;i<n;i++){
      const j=(i+1)%n
      f.face(i<n*.6?0xc5d1d2:0x89a5ae,last[i],last[j],t[j],t[i])
    }
    if(k%step===0){
      const j=k/step
      for(let i=0;i<n;i++)f.line(ring(.782,i),ring(.782,i+1),.064,zinc)
      if([2,5,8,11,13,16,19].includes(j)){
        f.line([x,39.5,z],[x,y-.713,z],.237,steel)
        f.line([x,y-.884,z],[x,y-.556,z],.43,marine)
      }
    }
    last=t
  }
}

function entry(f){
  f.box(9.383,41,-62.184,37.871,12.756,27.27,porcelain,zinc)
  f.box(-4.623,42.81,-67.512,11.756,11.612,21.57,porcelain,porcelain)
  f.box(-1.363,41.66,-47.96,23.091,13.351,39.52,porcelain,zinc)
  f.box(4.526,54.947,-48.001,10.43,1.23,38.614,ashColour(2),porcelain)
  f.box(3.102,39.147,-15.526,14.062,9.327,25.671,porcelain,zinc)
  const road=f.elevation(-10.69,-78.107,-10.69,-58.77)
  road.window(.12,19.11,50.422,53.888,.078,glass,1,12)
  road.sunshade(-.371,19.488,54.053,.016,3.381,marine)
  road.sign(9.51,53.745,3.412,19.36,.91,navy,white,'Glenfield Pool and Leisure Centre')
  for(const v of [-77.17,-64.37,-59.52])f.box(-13.496,50.016,v,.486,3.889,.513,navy)
  const end=f.elevation(26.116,-75.91,-9.87,-75.91)
  end.window(.536,24.836,50.278,53.61,.091,glass,1,14)
  end.sign(14.34,52.782,.123,5.651,1.447,navy,white,'Third Wave')
  f.box(-18.697,41,-43.694,4.21,12.372,4.241,white,zinc)
  for(const [x,v] of [[-7,-65.96],[1.51,-66.17],[6.6,-71.71],[9.78,-73.11],[4.3,-40.71]]){
    const y=x<0?54.4:v> -60?56.13:53.71
    f.box(x,y,v,1.444,.866,1.292,steel,zinc)
    if(!f.far)f.box(x,y+.782,v,1.517,.105,1.418,mistColour)
  }
  if(f.far)return
  for(let k=0;k<5;k++){
    const t=k*3.869+1.93
    const p=road.pt(t,53.801,1.746)
    f.box(p[0],p[1],p[2],.334,.074,.797,white)
    const [x,z]=f.point(p[0],p[2])
    const grade=f.ground(p[0],p[2],51)
    f.b.canopyLights??=[]
    f.b.canopyLights.push([x,z,53.723,53.723-grade,-1.739])
  }
}
const mistColour=0x9ea3a0

export function poolAndArena(f){
  hall(f,-35.883,-1.106,-42.656,6.046,54.911,1.052,true)
  hall(f,-26.181,6.774,15.382,76.441,46.788,.678,false)
  f.box(-12.13,39.97,9.731,23.574,5.279,11.91,0x9da7a8,zinc)
  f.box(-13.63,54.759,1.354,25.13,2.04,10.733,mistColour,porcelain)
  entry(f)
  slides(f)
}
