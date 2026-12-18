// Canopy intervals in metres in each platform's longitudinal frame.
// LINZ building outlines cross-checked against OSM shelter and station
// footprints. The lengths and offsets intentionally differ on opposite
// sides of the line. A span can be a glazed shelter, an open canopy, a
// heritage building, or part of a larger station-specific roof.
const spans={
  Avondale:[[[-19,-7]],[[-27,6,'open'],[17,35],[45,60,'narrow']]],
  'Baldwin Ave':[[[-14,-2],[24,32,'narrow']],[[-14,-3],[23,33,'narrow']]],
  Drury:[[[-7.5,1],[16,38]],[[-14,2],[19,37]]],
  Ellerslie:[[[-72.66,-51,'open'],[-51,10]]],
  Fruitvale:[[[-11,1]],[[-11,1]]],
  'Glen Eden':[[[-24,-6],[32,43,'narrow']],[[-71,-55,'historic'],[-14,-3]]],
  'Glen Innes':[[[-27,-3]]],
  Grafton:[[[-17,12]]],
  Greenlane:[[[-40,-29],[-10,2]]],
  Henderson:[[[-59,-29]],[[19,23,'narrow'],[38,42,'narrow'],[61,66,'narrow'],[77,81,'narrow'],[101,105,'narrow']]],
  Homai:[[[-10,2]]],
  Kingsland:[[[-55.185,-19.185,'fabric'],[-7.131,16.869,'fabric'],[52.851,70.851,'fabric']],
    [[-54.989,-18.989,'fabric'],[23.079,41.079,'fabric'],[53.221,71.221,'fabric']]],
  Manukau:[[[-47,86,'span']],[[-47,86,'span']]],
  Manurewa:[[[-26,-14]],[[-31,0]]],
  Maungawhau:[[[-70,13,'link']],[[-89,10,'link']]],
  Meadowbank:[[[-6,6]]],
  Middlemore:[[[-14,4]],[[-47,-14,'narrow'],[-8,-1.996]]],
  Morningside:[[[-16,-5],[8,19]]],
  'Mt Albert':[[[-36,-7],[3,33]]],
  Newmarket:[[[-64,14,'glass'],[15,50,'tree']],[[-64,14,'glass'],[15,50,'tree']]],
  Onehunga:[[[-4,7]]],
  Orakei:[[[19,31]]],
  Otahuhu:[[[-20,40]],[[-46,23]]],
  Paerata:[[[-4.68,11],[40,59]],[[-9,9],[39,57]]],
  Panmure:[[[-58,65,'span']],[[-57,66,'span']]],
  Papakura:[[[-68,-38],[-2,27]],[[-8,16],[44,67],[67,99,'open']],[[-57,-26,'open']]],
  Papatoetoe:[[[-7,17]]],
  Parnell:[[[-29,18,'historic']],[[-36,-29,'narrow']]],
  Penrose:[[[-26,1,'historic'],[20,38]],[[-17,-6,'narrow']]],
  Puhinui:[[[-81,-36.17,'wing'],[-36.17,41.24,'glass']]],
  Pukekohe:[[[-26,18]],[[-30,14]]],
  Ranui:[[[-36,-18]],[[-16,2]]],
  Remuera:[[[-18,11,'historic']]],
  'Sturges Rd':[[[-33,-23,'narrow'],[-13,0]],[[-13,-1]]],
  Sunnyvale:[[[-11,2]],[[-11,1]]],
  Swanson:[[[-65,-43,'historic'],[-13,-1]],[[-14,-2]]],
  'Sylvia Park':[[[12,24]]],
  Takaanini:[[[-24,4]]],
  'Te Mahia':[[[-28,-4]]],
  'Te Papapa':[[[-3,9],[14,26,'narrow']]],
  'The Strand':[[],[[-62,-42,'historic'],[59,81]]]
}

export function canopies(s){
  const runs=spans[s.name]?.[s.order]||[]
  return runs.map(([l,r,style='glass'])=>({
    l:Math.max(l,s.left+.38),r:Math.min(r,s.right-.38),style
  }))
}

// Survey roof polygons already represented by the new three-dimensional
// canopies. Do not extrude a solid ground-floor house below a canopy.
const stationRoofs=new Set([
  // Swanson red bridge and Parnell station entrances.
  3718468,3718497,-1163600816,
  // Drury and Paerātā station entrances.
  4239814,
  // MIT Manukau terminal and western service crossing.
  4140389,-173280279788,
  // Henderson and Papakura off-street bridges.
  4202462,4203495,3674453,
  // Open waiting shelter at the western end of The Strand.
  3920535,3920527,3920529,-1231599723,
  // Ōtāhuhu Walmsley Road truss and Panmure plazas.
  -977084894,-1105484857,4110419,3926629,-171262590671,-171262757150,
  // Southern and Eastern line platform footbridges.
  4174247,-170274870675,
  // 2026 southern approach bridges and the cleared Ferguson Street site.
  4165611,4165651,
  // Grafton and Mount Albert station entrances.
  3927547,3927599,4013820,3920022,
  // Remuera, Greenlane, Ellerslie and Penrose footbridges.
  3983700,3989047,3989213,
  3961117,4034157,3972811,3972984,-164255745053,-1099299061,
  -164257218292,3922244,-1107267233,
  -541928781,-541928780,-1540250218,-850382523,-1209902298,-850382522,-1209902297,
  3747428,3747426,3760330,-1507911660,3760341,3991331,3927549,3997384,4036928,
  3674922,4172146,3952625,3952626,3952631,3952551,3952552,3952553,4174248,4174249,
  -1107266322,3923929,4086217,4086216,-1299909163,3935112,3935114,4015891,4015892,
  -166258360091,3932386,3930555,4110492,-1105484858,4203493,4203496,4203490,4203492,
  4203494,4139311,-1105733282,3962748,3962586,-1237751086,1197114,3748290,3767139,
  3672786,-1206746512,2648153,3730324,3730325,2583608,2583609,4013464,-961488789,
  3973497,-396350608,-355419572,-892214080,
  3987228,-310289242,3962746,4015250,3760342,2583607,
  // Former sheds within the new City Rail Link precinct and vents.
  4012233,4012235,4012237,4012239,4012247,4012249,4012251,4012253,
  4012255,4012257,4012263
])
export const stationRoof=id=>stationRoofs.has(id)

// The survey joins 3 Smythe Road to the station overpass. Clip the
// footprint and each raised level on the measured wall between the
// civic wing and the glass bridge. Points are sheet-local decimetres.
export function civicWing(record){
  const keep=(x,z)=>231*(x-1295)+411*(z-512)
  const cut=path=>{
    const out=[]
    const add=(x,z)=>{
      if(out.length===0||Math.abs(x-out.at(-2))+Math.abs(z-out.at(-1))>.03)out.push(x,z)
    }
    for(let i=0,j=path.length-2;i<path.length;j=i,i+=2){
      const x=path[j],z=path[j+1],u=path[i],v=path[i+1]
      const a=keep(x,z),b=keep(u,v)
      if((a<0)!==(b<0)){
        const t=a/(a-b)
        add(x+(u-x)*t,z+(v-z)*t)
      }
      if(b>=0)add(u,v)
    }
    return out
  }
  const r=record.slice()
  r[1]=cut(r[1])
  if(r[10])r[10]=r[10].map(([h,p])=>[h,cut(p)]).filter(([,p])=>p.length>=6)
  return r
}
