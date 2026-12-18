import {railDepth,railProfiles} from './terrain-rail-data.js'

// At an elevated interchange a turn can be mapped as its own motorway
// link all the way across the public road. These six links are entirely
// supported by the surveyed upper road. Drawing their own raised slab
// there would put a kerb across both lanes on top of the viaduct.
const overlapping=[
  [624129115,6],   // Newton Road
  [88776951,7],    // Wellesley Street East
  [615003938,8],   // Market Road
  [1022254848,5],  // Te Irirangi Drive
  [881802680,4],   // Onewa Road
  [119880451,6]    // The Strand
]

// Sampled heights (NZVD2016) and transverse slopes at the neighbouring
// motorway stations, measured from the receiving deck at both edges of
// the last cross section. Keep the cap just beneath the local surface.
// A rise over several stations preserves the approach grade limits.
function transfer(fw,id,count,end,shared,heights,banks){
  const r=fw.routes.get(id)
  if(r?.count!==count)return
  if(end)r.deckEnd=r.count-1-shared
  else r.deckStart=shared
  for(let j=0;j<heights.length;j++){
    const i=r.first+(end?count-1-j:j),p=fw.station(i)
    p.lift+=heights[j]-p.y
    p.y=heights[j]
    if(j<banks.length)p.bank=banks[j]
    if(j<=shared+1){
      p.wall=0
      if(j<=shared)p.inkL=p.inkR=0
    }
    // The two Newton turns share the carriageway up to the taper.
    // The last angled parapet has a curved continuation on the apron.
    if(id===8096643||id===788720786){
      if(j<=3)p.inkL=p.inkR=0
      // The central join is open pavement, too narrow for a chevron.
      if(id===8096643){
        if(j===4)p.wall=0
        p.inkL=0
        p.goreL=Math.max(p.goreL,-.32)
      }else{
        p.inkR=0
        p.goreR=Math.max(p.goreR,-.32)
      }
    }
    fw.shoulders.set(i,p)
  }
}

export function deckCaps(fw){
  for(const [id,n] of overlapping){
    const r=fw.routes.get(id)
    if(r?.count===n)r.deckStart=n-1
  }
  transfer(fw,8096643,7,false,1,[53.71,53.76,53.81,53.946,54.11,54.28],[.02,.018,.012])
  transfer(fw,788720786,7,false,0,[54.075,54.035,54.016,54.061,54.22,54.369],[.012,.016,.016,.034,.03,.018])
  transfer(fw,8096663,19,true,0,[51.54,51.53,51.50,51.449],[.039,.039,.038,.036])
  transfer(fw,617215590,8,false,0,[69.868,69.95,70.009,70.064,70.105],[.024,.019,.01,-.004])
  transfer(fw,615643586,10,false,2,[19.923,19.858,19.781,19.744],[-.006,-.006,-.007,-.009])
  transfer(fw,635037677,11,false,1,[29.565,29.43,29.33,29.27,29.22,29.17,29.118],[-.049,-.057,-.056,-.045,-.031])
  transfer(fw,814647873,4,true,1,[86.01,85.958,86.064],[-.022,-.023,-.006])
  transfer(fw,668594363,3,false,0,[35.929,35.875],[-.012,-.021])
  transfer(fw,147615031,40,true,1,[4.683,4.56],[.009,.009])
  transfer(fw,294460034,10,false,0,[8.077,8],[.006,.003])
}

// St Marks has three levels. The SH1 deck masks part of the street in
// the surface returns and the railway cut is lower still in the DTM.
// Follow the unoccluded street returns east of SH1 and the adjoining
// pavement grades across the covered section to the west landing.
const profiles=new Map([
  // The dip in the Barrowcliffe footway follows the motorway under
  // the bridge. The 2024 surface returns instead follow the adjacent
  // cycleway. Carry that grade to the two existing approach segments.
  [949121698,[28.393,28.593,28.811,29.047,29.288,29.54,29.797,30.045,30.301,30.579,30.85,31.137,31.412]],
  [1169745893,[28.393,28.1]],
  [1169745898,[31.412,31.57]],
  [617215588,[69.206,69.09,68.982,68.877,68.776,68.68]],
  [170559722,[69.206,69.37,69.552,69.716]],
  [617215591,[69.716,69.824,69.91]],
  // Browns Road spans two rail lines at Homai. The sidewalk leading
  // to the station is a separate, higher row in the surface returns.
  [91374195,[35.927,35.83,35.702,35.555,35.39,35.218]],
  [91374197,[35.994,36.011,35.995,35.957,35.927]],
  [623889392,[35.994,35.946,35.864,35.749,35.596]],
  [732510411,[36.152,36.058,35.951,35.829]],
  [740629477,[36,35.868,35.688,35.49,35.283]],
  [740629478,[36.152,36.218,36.23,36.153,36]],
  [1510780267,[36.105,35.953,35.778]],
  [1510780268,[36.105,36.174,36.211,36.16]],
  [1510780269,[36.16,36.056,35.91,35.768,35.619,35.467,35.305,35.104,34.869,34.62]]
])

// This span has only 5.5 m between the rail and the road surface.
// Use a shallow continuous soffit across the skewed track crossing.
export const railSlab=id=>id===91374197||id===91374195||id===623889392?.35:(railDepth.get(id)||0)*.001

export function alignDeck(id,points,fit=true){
  // The outer walk beside Carrington Road remains on the same raised
  // bank as the cycleway. The DTM touches only the inside verge, so
  // the original extract stopped 32 m before the pedestrian landing.
  if(id===1222393541&&points.length===3){
    const a=points[2]
    const top=[49.98,49.81,49.56,49.29,49.06,48.87,48.64,48.42,48.23]
    for(let i=0;i<top.length;i++){
      const t=(i+1)/top.length
      points.push({x:a.x+(-3202.25-a.x)*t,z:a.z+(2904.30-a.z)*t,y:top[i]})
    }
  }
  const heights=profiles.get(id)
  if(heights?.length===points.length)points.forEach((p,i)=>p.y=heights[i])
  // At Upper Queen Street the west path forks into a gently descending
  // cycleway and a rising sidewalk. The old end profiles diverged by
  // half a metre while their two paved surfaces still shared a seam.
  if(id===294267676&&points.length===26){
    const y=[69.397,69.554,69.651,69.706,69.738,69.741,69.729,69.696,69.654,69.599]
    y.forEach((h,i)=>points[i+16].y=h)
  }
  if(id===1095592804&&points.length===25){
    const y=[69.662,69.71,69.762,69.787,69.758]
    y.forEach((h,i)=>points[i].y=h)
  }
  if(id===302989574&&points.length===3){
    points[0].y=69.599
    points[1].y=69.364
  }
  if(id===1095592805&&points.length===2)points[0].y=69.662
  const fitted=fit&&railProfiles.get(id)
  if(fitted?.length===points.length)points.forEach((p,i)=>p.y=fitted[i]*.001)
  // Lincoln Road narrows from three mapped lanes to one at the exit.
  // Continue the full slab across the cutting until the slip road is
  // supported on its own survey profile, then taper into the bank.
  if(id===638310432&&points.length===4){
    points[1].x=points[0].x-(points[0].z-points[1].z)*.15/3.3
    points[0].scale=5.54/2.34
    points[1].scale=5.1/2.34
    points[2].scale=3.94/2.34
  }
  // Taper the two footpaths down to the surface of the Newton ramp.
  // The eastern landing is shared by the footpath along the slip lane.
  if(id===437536456){
    points.at(-2).y=53.895
    points.at(-1).y=53.875
  }else if(id===119518308&&points.length>=4){
    points.at(-3).y=54.366
    points.at(-2).y=54.321
    points.at(-1).y=54.304
  }else if(id===473237993){
    points[0].y=54.304
    points[1].y=54.446
  }
  if(id!==422950751&&id!==628151237)return
  // At the north abutment of Newton Road two one-way OSM centrelines
  // converge to one routing node. On the orthophoto the median continues
  // straight. Project the last few samples onto the measured lane axes.
  const east=id===422950751
  const rise=east?[51.545,51.414,51.284,51.182,51.109,51.081]:
    [51.592,51.451,51.316,51.213,51.126,51.078]
  if(points.length<=rise.length)return
  for(let i=0;i<rise.length;i++){
    const p=points.at(east?i:-i-1)
    const u=(p.x-346.75)*.436+(p.z-540.75)*.9
    const v=east?4.14+i*.009:-4.165-i*.035
    p.x=346.75+.436*u+.9*v
    p.z=540.75+.9*u-.436*v
    p.y=rise[i]
  }
}
