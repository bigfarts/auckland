import {silver,steel,zinc,ink} from './airport-frame.js'

// Four or five moulded shells bolted to an aluminium spine. Occupancy
// is one common footprint for the entire bank of seats.
export function seating(f,b,t,d,count=4,turn=0,outside=false,height){
  const step=.628,w=step*count
  const shell=outside?0x6c787c:0x24323b
  const mat=outside?'paint':'airportInside'
  const detail=b.full
  const base=height??(outside?f.floor(...b.at(t,d)):b.y)
  const u=f.b
  b.place(t,base,d,turn,()=>{
    u.hit(0,-.049,w,.708)
    u.box(0,.34,-.011,w-.107,.116,.136,steel,'metal')
    for(const side of [-1,1]){
      const x=side*(w*.5-.382)
      u.box(x,.175,-.021,.082,.337,.109,zinc,'metal')
      u.box(x,.049,-.034,.094,.069,.583,steel)
      if(detail)for(const z of [-.306,.237])u.box(x,.026,z,.09,.052,.104,ink)
    }
    if(!detail){
      u.box(0,.449,.018,w-.073,.102,.453,shell,mat)
      u.box(0,.706,-.226,w-.069,.463,.11,shell,mat)
      return
    }
    for(let j=0;j<count;j++){
      const x=(j-(count-1)*.5)*step
      u.box(x,.446,.014,.539,.089,.459,shell,mat)
      u.at(x,.711,-.251,0,()=>{
        u.box(0,0,0,.539,.472,.092,shell,mat)
        u.box(0,.23,0,.503,.055,.078,shell,mat)
      },-.179)
      u.box(x,.388,.003,.346,.072,.227,steel,'metal')
    }
    for(let j=0;j<=count;j++){
      const x=(j-count*.5)*step
      u.line(x,.348,-.044,x,.654,.096,.041,.046,silver,'metal')
      u.box(x,.654,-.011,.053,.042,.355,zinc,'metal')
      u.box(x,.686,-.011,.06,.039,.374,0x474844,mat)
    }
  })
}
