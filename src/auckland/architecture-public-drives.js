// Public appliance aprons visible in the 2024 orthophotos. Each chord
// begins at the group of doorways and extends approximately 1.1 m into
// its adjoining road polygon. Width is the half-span at the crossing.
const crossings=[
  [3675177,-22386.25,14260.7,-22384.4,14247.96,2.65],
  [3710196,-10994.1,11648.85,-10990.72,11634.116,3.892],
  [3870490,-6939.85,-9034.45,-6953.557,-9042.537,5.98],
  [3831229,-2939.281,-5120.373,-2936.487,-5135.143,7.824],
  [3721942,-1190.268,6552.004,-1181.506,6554.487,3.794],
  [5202546,-400.45,31083.5,-383.406,31076.355,4.586],
  [3918104,4801.15,4846.25,4809.929,4856.964,6.733],
  [4104396,7934.8,9370.05,7937.929,9383.3,5.949],
  [4174352,12997.5,18886.85,13008.342,18880.475,8.294],
  [4183785,16454.2,22590,16443.793,22600.54,8.638],
  [4252954,23356.7,-7662.2,23361.842,-7659.374,4.815],
  [4243595,29281.3,-6430.6,29278.746,-6417.95,5.863],
  [5065734,37136,11100.95,37136.458,11092.397,4.547],
  [4247044,43631.55,12372.85,43623.678,12363.208,3.77],
]
const drives=new Map(crossings.map(([id,ax,az,bx,bz,half])=>
  [id,{ax,az,bx,bz,half,drive:true,joined:false,fire:true}]))
export const stationDrive=id=>drives.get(id)
export function* fireStationDrives(b,pad=0){
  const span=b.size*.5+pad
  for(const d of drives.values()){
    const r=span+d.half
    if(Math.max(d.ax,d.bx)<b.cx-r||Math.min(d.ax,d.bx)>b.cx+r||
      Math.max(d.az,d.bz)<b.cz-r||Math.min(d.az,d.bz)>b.cz+r)continue
    yield d
  }
}
