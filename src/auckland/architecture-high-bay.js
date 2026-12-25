import {plateStamp} from './architecture-plate-plan.js'

// Physical use and raised industrial volume corroborated by OSM and
// Auckland DSM. The last colour is an estimate for opaque cladding,
// based on the existing roof tint. No operator signage is implied.
// See scripts/auckland/high-bays.md for controls and exclusions.
const works={
  4136693:[79197475,'',0xd7d8d6],
  4102561:[3322384996,'Farmers Distribution Centre',0xe3e4e3],
  '-1134679022':[1685133387,'Cardinal Logistics',0xd8d8d8],
  4013926:[309629364,'Coca-Cola',0xb9bab9],
  3990512:[1560592908,'',0xadada9],
  4067514:[2496010089,'Danone',0xc6c8c8],
  4079174:[2725940007,'',0xc7c7c5],
  5212627:[3370228886,'',0xaca7a6],
  5212630:[600318866,'',0xa8a5a6],
  5215593:[3602910578,'',0x9a9899],
  5215597:[689518126,'',0x868587],
  5215595:[3662450164,'',0x979598]
}

export function highBayFinish(r){
  const q=works[r[0]]
  if(q&&q[1]===r[9]&&plateStamp(r)===q[0])return q[2]
}

// The archive's height intervals are roof contours. A tall warehouse
// does not gain an office floor at each division. Lay the sheets from
// the footing of each tier, keeping vertical returns on short chords.
export function highBayWall(b,e,p,start,h,end=h,offset=0){
  const w=e.w,l=-w*.5,r=w*.5,y=start-.047,c=p.body
  const panel=(x,u,a,d,v,col,ao=.836)=>{
    b.face('paint',col,[x,a,v],[u,a,v],[u,d,v],[x,d,v],null,[ao,ao,.983,.983])
  }
  // Corrugations follow the upright profile, with the same pitch on
  // every drawing tier. Keep the field flush with the measured roof.
  const u=offset*.802,v=(offset+w)*.802
  b.face('batten',c,[l,y,0],[r,y,0],[r,end,0],[l,h,0],
    [u,y,v,y,v,end,u,h],[.687,.687,.972,.972])
  if(b.level>=2||w<.55)return
  const min=Math.min(h,end)
  b.face('paint',p.trim,[l,h-.129,.031],[r,end-.129,.031],[r,end,.031],[l,h,.031])
  if(w<3.2)return
  const n=Math.max(1,Math.round(w/6.625))
  for(let k=0;k<=n;k++){
    const x=l+.056+(w-.112)*k/n
    const top=h+(end-h)*(x-l)/w-.129
    panel(x-.046,x+.046,y,top,.037,c,.761)
    if(b.level===0){
      const a=x-.047
      b.face('metal',p.trim,[a,y,0],[a,y,.039],[a,top,.039],[a,top,0])
      panel(a,a+.012,y,top,.041,p.trim,.774)
    }
  }
  if(min-y>9.2){
    const count=Math.ceil((min-y)/12.37)
    for(let i=1;i<count;i++){
      const t=y+(min-y)*i/count
      panel(l,r,t-.036,t,.027,p.trim,.655)
      panel(l,r,t,t+.061,.03,c,.807)
    }
  }
}
