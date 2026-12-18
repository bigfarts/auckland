// The rail siding runs in a non-electrified box under the junction of
// The Strand and Tāmaki Drive. Much of the bare-earth grid here follows
// a lower feature, over 6 m below the continuous upper street in the DSM.
// Heights refer to the exported survey datum, not the rendered kerb top.
export const freightTunnel=138404559
export const freightHalf=3.02,freightSoffit=5.43,freightCorner=.657
const portals=[
  {x:3024.75,z:-959.65,y:2.4,nx:.01,nz:-.99995,sign:-1,top:8.453},
  {x:3130.10,z:-920.15,y:2.25,nx:.365,nz:-.931,sign:1,top:8.802}
]
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const along=(p,x,z)=>p.sign*((z-p.z)*p.nx-(x-p.x)*p.nz)
const across=(p,x,z)=>(x-p.x)*p.nx+(z-p.z)*p.nz

// Refit the one-lane westbound exit as well. Its original vertical
// alignment starts on the lower surface at 3.59 m. A correct upper
// surface alone is excavated straight back to that level by the ramp.
// Values at the 3.1 m sections follow the restored crown and crossfall
// through to the unaffected asphalt. The road mesh adds 52 mm itself.
const exitProfile=[9.143,9.147,9.145,9.137,9.125,9.109,9.092,9.075,9.055,
  9.008,8.954,8.910,8.859,8.836,8.790,8.739,8.690,8.622,8.559]
export function tamakiExit(fw){
  const r=fw.routes.get(119880453)
  if(!r||r.count!==32)return
  for(const [i,y] of exitProfile.entries()){
    const index=r.first+i,p=fw.station(index)
    p.y=y-.052
    p.lift=0
    fw.shoulders.set(index,p)
  }
}

export function tamakiGrade(x,z,h){
  if(x<3016||x>3145||z< -968||z> -910)return h
  // The crown sits at 9.3 m, with a shallow crossfall to the cycleway,
  // footpath and islands. Rejoin the survey on both intact approaches.
  if(x>3064&&z> -961&&z< -918){
    const w=smooth((x-3064)/14)*smooth((3136-x)/13)*
      smooth((z+961)/7)*smooth((-918-z)/6.5)
    const road=9.319-.000325*(x-3090)**2-.0197*Math.abs(z+941)+.119*smooth((z+930)/5)
    h+=Math.max(0,road-h)*w
  }
  // The shared path passes over the northern wing of the east portal.
  if(x>3121&&z> -932&&z< -922){
    const w=smooth((x-3121)/5)*smooth((3145-x)/6)*smooth((z+932)/3.7)*smooth((-922-z)/2)
    h+=Math.max(0,8.806-.034*(x-3127)-.029*(z+926)-h)*w
  }
  // The crown of the curving western end precedes the street. Retain
  // the rail yard outside the measured sides of the box.
  if(x>3024.75&&x<3065&&z< -947){
    const d=z+959.55-Math.max(x-3038.3,0)*.125-Math.max(x-3052.3,0)*.118
    const w=smooth((x-3024.75)/2.98)*smooth((3065-x)/8.4)*smooth((4.982-Math.abs(d))/1.917)
    h+=Math.max(0,8.27+.016*(x-3027)-h)*w
  }
  for(const p of portals){
    if(Math.abs(x-p.x)>10||Math.abs(z-p.z)>10)continue
    const d=Math.abs(across(p,x,z)),u=along(p,x,z)
    if(d>5.36||u< -9.5||u>7.12)continue
    if(u>0){
      // The one-metre terrain grid must be below the end of each
      // maintenance shelf before the mask ends, including the vertices
      // supporting a diagonal triangle on the outside of a curve.
      const w=smooth((7.12-u)/2.53)*smooth((4.235-d)/.862)
      h+=Math.min(0,p.y-.175-h)*w
    }else{
      const w=smooth(-u/1.17)*smooth((9.5+u)/3.9)*smooth((5.36-d)/2.29)
      h+=Math.max(0,p.top-h)*w
    }
  }
  return h
}

export const atFreightPortal=(x,z,r)=>(Math.abs(x-3024.75)<r+8&&Math.abs(z+959.65)<r+8)||
  (Math.abs(x-3130.10)<r+8&&Math.abs(z+920.15)<r+8)
export function freightPaving(g){
  g.save()
  g.globalCompositeOperation='destination-out'
  g.fillStyle='#000'
  for(const p of portals){
    g.beginPath()
    for(const [u,d] of [[-4.36,-3.346],[-4.36,3.346],[3.712,3.346],[3.712,-3.346]]){
      g.lineTo(p.x+d*p.nx-u*p.sign*p.nz,p.z+d*p.nz+u*p.sign*p.nx)
    }
    g.closePath()
    g.fill()
  }
  g.restore()
}

// A concrete collar seats each end of the buried lining. The grade
// changes abruptly at the portal, so the slab and invert both continue
// beyond the clipped pixels and under the undisturbed terrain.
export function freightFront(b,e){
  for(const p of portals){
    const end=p.sign<0?e.a:e.b
    if(Math.hypot(end.x-p.x,end.z-p.z)>.087||!b.covers(p.x,p.z))continue
    const {x,z,y,sign}=p
    const h=p.top-p.y,w=freightHalf,t=freightSoffit,k=freightCorner
    const grey=0xbdb8a8,pale=0xd2cdbc
    b.at(x,y,z,Math.atan2(-p.nz,p.nx),()=>{
      b.box(0,(t+h)*.5,-2.349*sign,7.581,h-t,4.976,grey,'pierFace',.622)
      b.box(0,h-.081,.16*sign,7.819,.214,.314,pale,'pierFace')
      b.box(0,-.385,2.16*sign,7.281,.377,4.796,0x807869,'stationStone')
      for(const s of [-1,1]){
        const d=s*w,a=s*(w-k)
        b.box(d+s*.365,(h-.476)*.5,-2.349*sign,.734,h+.476,4.976,grey,'pierFace',.447)
        b.box(s*2.951,-.164,2.131*sign,1.576,.784,4.488,0x9e9686,'pierFace',.536)
        b.box(s*2.791,-.271,4.721*sign,2.158,.616,1.564,0x9e9686,'pierFace',.54)
        b.face('stationStone',grey,[d,t-k,.144*sign],[a,t,.144*sign],[d,t,.144*sign])
        // Taper the freestanding return into the adjacent earth bank.
        const bank=b.ground(x+s*4.251*p.nx-sign*4.14*p.nz,z+s*4.251*p.nz+sign*4.14*p.nx)
        const outer=Math.min(h,Math.max(.423,bank-y+.214))
        const l=s*(w+.026),r=s*(w+.581),u=4.274*sign
        b.face('stationStone',grey,[l,-.355,0],[l,-.355,u],[l,outer,u],[l,h,0],null,[.366,.366,.913,1])
        b.face('stationStone',grey,[r,-.355,0],[r,-.355,u],[r,outer,u],[r,h,0],null,[.494,.494,.913,1])
        b.face('stationStone',grey,[l,-.355,u],[r,-.355,u],[r,outer,u],[l,outer,u])
        b.face('stationStone',pale,[l,h,0],[r,h,0],[r,outer,u],[l,outer,u])
        // Fold the cheek into the bank at the end of the open cut. A
        // sloped return closes the crossfall behind the maintenance rail.
        const edge=1.904*s,end=3.743*sign
        b.face('stationStone',grey,[edge,-.35,end],[r,-.35,end],
          [r,Math.min(outer,1.372),end],[edge,.039,end])
        if(b.level===2)continue
        b.line(d-.026*s,.188,.162*sign,d-.026*s,t-k,.162*sign,.148,.164,0xa39b8c,'pierFace')
        b.line(d-.026*s,t-k,.162*sign,a,t-.014,.162*sign,.141,.162,0xa39b8c,'pierFace')
        b.box(s*2.205,.236,2.131*sign,.102,.014,4.488,0xc0a046)
        b.box(s*2.46,1.114,2.05*sign,.067,.061,4.377,0x797a76,'metal')
        for(const u of [.294,2.12,4.14])b.box(s*2.46,.668,u*sign,.072,.941,.071,0x757775,'metal')
      }
      if(!b.level)b.line(k-w,t-.014,.162*sign,w-k,t-.014,.162*sign,.128,.164,0xa39b8c,'pierFace')
    })
  }
}
