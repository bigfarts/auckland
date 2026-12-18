import {interchange} from './station-transfer.js'

// Khyber Pass Road and Park Road each have an entrance on both sides
// of the road. The bridge landings share the fitted road sidewalk levels.
function grafton(connect){
  const {end,walk,steps,floor}=interchange(connect,'Grafton')
  const stair={glass:false}
  const t=69.026
  steps(end(-87.988,-1.138),[-91.691,-1.127,t],1.749,stair)
  floor(-93.68,-91.614,-2.076,2.086,t,{r:true})
  steps([-91.665,1.026,t],[-87.084,.769,72.036],1.774,stair)
  walk([-87.107,.77,72.036],[-81.26,.23,72.036],1.812,{glass:false,exit:1})

  const h=72.32
  steps(end(-31.202,-.02),[-34.492,.06,68.016],2.635,stair)
  walk([-34.492,.06,68.016],[-36.02,.09,68.016],2.635,stair)
  steps([-36.02,.09,68.016],[-39.709,.09,70.042],2.635,stair)
  walk([-39.709,.09,70.042],[-40.766,.111,70.042],2.635,stair)
  steps([-40.766,.111,70.042],[-45.052,.183,h],2.635,stair)
  walk([-45.052,.183,h],[-50.438,.257,h],2.701,{glass:false,exit:1})

  // Upper concourse and the Park Road lift.
  const H=71.611
  steps(end(23.961,-.121),[27.208,-.06,68.019],2.663,stair)
  walk([27.208,-.06,68.019],[28.773,-.017,68.019],2.663,stair)
  steps([28.773,-.017,68.019],[31.697,.039,69.787],2.663,stair)
  walk([31.697,.039,69.787],[33.371,.066,69.787],2.663,stair)
  steps([33.371,.066,69.787],[36.462,.131,H],2.663,stair)
  walk([36.462,.131,H],[37.268,.107,H],2.746,stair)

  // The edge along Park Road is oblique and falls roughly one metre
  // between the two portals. Wrap continuous sloping pavement around
  // the lift shaft, matching the public sidewalk at all three openings.
  const slab=(l,a,c,rails,cliff=true,r=null)=>{
    const v=(a+c)*.5,y=H-.0709*v
    const guards=cliff?[[0,a-v,0,c-v]]:[]
    walk([l,v,y],[r??53.921-.66*v,v,y],c-a,
      {glass:false,rails,guards,crossGrade:-.0709,miter:[0,r?0:-.66]})
  }
  slab(37.209,-8.301,-1.349,1)
  slab(37.209,-1.349,1.496,0,false,42.025)
  slab(45.047,-1.349,1.496,0,false)
  slab(37.209,1.496,9.63,2)

  const k=68.286
  steps(end(85.237,-1.216),[89.047,-1.188,k],1.865,stair)
  floor(88.998,91.149,-2.263,2.273,k,{l:true})
  steps([89.052,1.242,k],[84.183,1.215,71.102],1.915,stair)
  walk([84.183,1.215,71.102],[78.963,1.253,71.102],2.037,
    {glass:false,exit:1})
}

export const albertHall=51.737
function mountAlbert(connect){
  const {end,walk,steps,floor}=interchange(connect,'Mt Albert')
  const h=albertHall
  // The upper deck is suspended from the Carrington Road side over
  // the island. The lower landing also connects to Ballast Lane.
  // The stair has a central stainless rail and resting landings (see
  // Auckland Transport and the 2014 photograph from above the platform).
  // Distribute risers and rests within the measured end points.
  const low=end(-52.317,.491),high=[-65.82,.146,h]
  const span=Math.hypot(high[0]-low[0],high[1]-low[1])
  const run=3.6,rest=(span-3*run)*.5
  const point=(d,i)=>[low[0]+d*(high[0]-low[0])/span,low[1]+d*(high[1]-low[1])/span,
    low[2]+i*(h-low[2])/3]
  for(let i=0;i<3;i++){
    const d=i*(run+rest)
    const l=point(d,i),r=point(d+run,i+1)
    const rail={centreRail:true,albert:i?'upper':'lower'}
    steps(l,r,2.537,{...rail,count:12,railStart:!i,railEnd:i===2})
    if(i<2)walk(r,point(d+run+rest,i+1),2.537,rail)
  }
  floor(-72.961,-65.761,-2.639,1.693,h,{
    l:[[-1.075,1.691]],a:[[-70.303,-66.266]],r:[[-1.186,1.603]],b:true
  })
  floor(-72.961,-69.342,1.681,3.422,h,{a:true,l:true,r:true})
  walk([-72.886,1.278,h],[-129.093,3.849,50.992],4.084,
    {glass:true,exit:1,albert:'carrington'})
  const a=[-68.261,-2.579,h],r=[-69.837,-16.723,51.619],t=[-70.731,-20.878,50.242]
  walk(a,r,3.683,{glass:true,panel:true,noPiers:true,albert:'link'})
  // The stair splays across the last bay of the bridge, leaving a
  // small turn. Match the first nosing to the bridge at both corners.
  const bearing=(p,q)=>Math.atan2(q[1]-p[1],q[0]-p[0])
  const skew=Math.tan(bearing(r,t)-bearing(a,r))
  steps(r,t,3.581,{glass:true,exit:1,albert:'plaza',miter:[skew,0]})

  // Wilcott Street subway and the long ramps on each side of the line.
  const y=42.268
  const tube={indoor:true,shell:true,subway:true,glass:false,rails:0,join:1,trim:1.325}
  const hub={indoor:true,subway:true,enclosed:true}
  floor(74.102,76.895,-1.363,1.454,y,{l:true,a:true,b:true},hub)
  steps([74.174,.046,y],end(67.132,.073),2.337,
    {...tube,join:0,recess:true,surface:true,cut:.318,rails:3})
  walk([75.493,.043,y],[74.995,-9.508,42.649],2.591,{...tube,join:3})
  walk([75.493,.043,y],[76.238,13.749,42.694],2.591,{...tube,join:3})
  floor(73.598,76.417,-10.913,-8.117,42.649,{r:true,b:true},hub)
  floor(74.846,77.654,12.346,15.153,42.694,{r:true,a:true},hub)
  walk([74.995,-9.508,42.649],[138.286,-4.221,45.208],2.483,
    {...tube,surface:true,cut:.121,exit:1})
  walk([76.238,13.749,42.694],[102.147,13.807,45.801],2.392,
    {...tube,surface:true,cut:.056,exit:1})
}


// The station has a public overbridge with a long approach from
// Edendale Road, separate switchbacks to each platform, and another
// pedestrian subway at its eastern end.
export const kingslandHall=52.737
function kingsland(connect){
  const {walk,steps,floor,end}=interchange(connect,'Kingsland')
  const t=kingslandHall,up=52.289
  const steel={glass:false},panel={panel:true,noPiers:true}
  const port={l:true,r:true,a:true,b:true}
  const hub=(u,v,y,w=2.64)=>floor(u-w*.5,u+w*.5,v-w*.5,v+w*.5,y,port)
  walk([57.853,-13.187,50.212],[43.168,-1.433,51.708],2.316,{...panel,exit:0})
  hub(42.109,-.564,51.81,2.962)
  walk([40.684,-.595,51.81],[36.748,-.766,up],2.492,panel)
  hub(35.326,-.829,up,2.967)
  walk([33.891,-.844,up],[23.811,-.968,t],2.623,panel)
  hub(22.429,-.984,t,3.118)
  walk([21.717,.257,t],[13.65,14.244,t],2.869,panel)
  hub(12.844,15.641,t,3.253)
  // North stairs double back towards the platform. The last flight
  // sits in the narrow cut between the retail buildings and the track.
  walk([35.223,-2.251,up],[35.218,-3.247,up],2.081,steel)
  steps([35.218,-3.247,up],[35.191,-5.861,50.627],2.081,steel)
  floor(33.038,36.303,-8.316,-5.81,50.627,{b:true,l:true})
  steps([33.113,-7.322,50.627],[30.454,-5.497,49.238],1.911,steel)
  hub(30.036,-5.241,49.238,2.145)
  steps([29.527,-4.846,49.238],[26.427,-2.703,47.791],1.934,steel)
  walk([26.427,-2.703,47.791],end(23.576,-.926),2.29,{rails:0})
  steps([21.966,-5.729,49.412],end(18.763,-1.576),2.173,{...steel,exit:0})

  // South stairs with intermediate access to Sandringham Road.
  walk([11.369,15.026,t],[10.921,14.799,t],2.026,steel)
  steps([10.921,14.799,t],[6.225,12.736,50.807],1.955,steel)
  hub(5.253,12.303,50.807,2.628)
  steps([4.784,13.407,50.807],[3.794,15.665,49.49],1.955,steel)
  hub(3.318,16.796,49.49,2.674)
  steps([4.362,17.271,49.49],[8.524,19.185,47.371],1.957,steel)
  hub(9.076,19.401,47.371,2.387)
  walk([9.513,18.433,47.371],[11.144,14.054,47.152],2.154,{rails:0})
  walk([11.144,14.054,47.152],end(11.91,-.24,1),2.121,{rails:0})
  steps([2.096,16.639,49.49],[-9.711,14.976,46.128],2.084,steel)
  walk([-9.711,14.976,46.128],[-13.38,15.269,45.436],2.063,{...steel,exit:1})
  walk([10.62,22.451,46.073],[12.292,18.869,46.399],2.168,{exit:0,rails:0})
  steps([12.292,18.869,46.399],[12.847,15.642,47.184],2.011,steel)
  walk([12.847,15.642,47.184],end(13.541,-.049,1),2.361,{rails:0})

  // Subway from Sandringham Road to the city-bound side.
  const y=41.147
  const tube={indoor:true,shell:true,subway:true,glass:false,rails:0}
  floor(-90.969,-88.091,3.709,6.611,y,{r:true,b:true},
    {subway:true,enclosed:true,indoor:true})
  walk([-89.512,5.159,y],[-96.045,14.764,41.619],2.526,
    {...tube,join:1,surface:true,cut:.754,exit:1})
  walk([-89.512,5.159,y],[-82.459,1.853,41.348],2.526,
    {...tube,join:1,trim:1.5})
  const head=end(-74.239,-.317)
  head[0]=-74.517
  steps([-82.459,1.853,41.348],head,2.129,
    {...tube,recess:true,surface:true,cut:.468,rails:3})
  walk(head,end(-73.117,-.421),2.129,{rails:0})
  const back=end(-74.474,-.196,1)
  back[0]=-74.961
  walk(end(-73.102,-.196,1),back,2.121,{rails:0})
  steps(back,[-81.944,14.053,42.436],2.081,{...steel,exit:1})
}

export function westernAccess(connect){
  grafton(connect)
  mountAlbert(connect)
  kingsland(connect)
}
