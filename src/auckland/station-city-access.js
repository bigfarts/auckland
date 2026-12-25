import {portal,kerb} from './station-victoria-grade.js'
import {stations,section} from './station-index.js'

// Each transfer level is separate from the street above. Rectangles
// are in the local station frame [left, right, near, far] in metres.
// Walkways align with surveyed public entrances; the intermediate
// landings model changes of level where the survey has no interior.
export const undergroundRooms=[]
export const portalCuts=[]
function room(connect,s,l,r,a,b,y,h,o={}){
  const landing={s,l,r,a,b,y,h,...o}
  undergroundRooms.push(landing)
  if(!o.shellOnly)landing.walk=connect(s,[l,(a+b)*.5,y],[r,(a+b)*.5,y],b-a,{hidden:true,rails:0,landing:true})
  return landing
}

// Guards use distances along and across the hidden walking strip.
// Stop the walker at the rail or wall, except at the actual apertures.
function balconyEdges({walk,balcony,exits,l,r,a,b}){
  const m=(a+b)*.5,guards=walk.guards=[]
  const outer=balcony.to[0]<(l+r)*.5?r-l:0
  const inner=r-l-outer,z=balcony.to[1]-m
  guards.push([outer,a-m,outer,b-m],[inner,a-m,inner,z-balcony.half],[inner,z+balcony.half,inner,b-m])
  for(const [side,q] of [[a-m,exits.a],[b-m,exits.b]]){
    if(!q)guards.push([0,side,r-l,side])
    else{
      const u=q.from[0]-l
      guards.push([0,side,u-q.half,side],[u+q.half,side,r-l,side])
    }
  }
}

export function cityAccess(connect){
  const extend=(s,a,b,w=3.461,o={})=>connect(s,a,b,w,
    {indoor:true,rails:0,shell:true,...o})
  const run=(s,a,b,w=3.47,o={})=>extend(s,a,b,w,
    {stairs:true,escalator:2,rails:3,glass:true,...o})
  const low=(s,u,v)=>{
    const p=section(s,u)
    return [u,v,(p.ay+p.by)*.5]
  }

  // West end of Waitematā. Two banks of escalators rise from the
  // buffer stops to the intermediate level and the glass atrium.
  const [wa]=stations.get('Waitemata')
  const lower=-6.752,half=-1.406,foyer=3.696
  room(connect,wa,-97.913,-96.21,-1.35,22.88,lower,5.164,{open:true})
  room(connect,wa,-115.027,-109.288,1.363,19.416,half,4.229,{open:true})
  for(const d of [4.431,10.036,15.684]){
    const pair=d!==10.036
    run(wa,[-97.84,d,lower],[-109.338,d,half],pair?3.255:4.897,{shell:false,escalator:pair?2:0})
    run(wa,[-114.941,d,half],[-127.859,d,foyer],pair?3.255:4.897,{shell:false,escalator:pair?2:0})
  }
  room(connect,wa,-127.899,-100.726,1.347,19.427,lower,10.677,{shellOnly:true,skip:true})
  room(connect,wa,-132.48,-127.793,-4.974,25.516,foyer,14.1,{open:true})
  room(connect,wa,-175.982,-132.421,-4.292,23.861,foyer,10.2,{open:true})
  extend(wa,[-177.232,9.94,3.643],[-175.217,9.94,foyer],2.54,{shell:false})
  extend(wa,[-130.455,-3.41,foyer],[-111.547,-3.41,3.647],3.056,{shell:false})
  extend(wa,[-130.455,22.686,foyer],[-111.547,22.686,3.647],4.83,{shell:false})
  extend(wa,[-111.941,-4.974,3.647],[-111.941,23.959,3.647],2.765,{shell:false})
  portalCuts.push({s:wa,l:-127.93,r:-113.04,a:1.36,b:19.406})

  const [te]=stations.get('Te Waihorotiu')
  // Island under Albert Street. The north landing divides towards the
  // Victoria Street entrance and the elevated Albert Street frontage.
  const yn=16.087,ys=16.832
  const north=run(te,low(te,-47.87,-.441),[-64.484,-.441,yn],3.177,{shell:false})
  const south=run(te,low(te,41.155,-.455),[57.311,-.455,ys],3.134,{shell:false})
  const victoria=room(connect,te,-108.57,-64.431,-3.433,2.832,yn,3.113,{open:true,balcony:north,exits:{}})
  const wellesley=room(connect,te,57.274,129.886,-3.818,2.636,ys,3.887,{open:true,balcony:south,exits:{}})
  // The passage starts just inside its portal. Its wall, opening
  // and walking edge all follow that same width on the landing.
  const exit=(room,axis,label,u,v,width,y=room.y)=>{
    const edge=room[axis]+(axis==='a'?.033:-.033)
    const path=extend(te,[u,edge,room.y],[u,v,y],width,{balconyExit:label,overlap:Math.abs(edge-room[axis])})
    room.exits[axis]=path
    return path
  }
  const branch=(room,axis,label,u,v,width,start,end,w,options)=>{
    const path=exit(room,axis,label,u,v,width)
    path.flight=run(te,[u,start,room.y],end,w,{...options,threshold:true})
  }
  // The covered passage and the open Victoria Street walk meet under
  // the glazed parapet. Only the narrower doorway passes the jambs.
  const door=exit(victoria,'a','Victoria Street',portal.axis,portal.z,4.318,portal.y)
  const offset=portal.axis-portal.x
  connect(te,[portal.x,portal.z,portal.y],[kerb.x,kerb.z,kerb.y],5.874,{hidden:true,
    guards:[[0,-portal.half,1.032,offset-door.half],[0,offset+door.half,.401,portal.half]]})
  branch(victoria,'b','Albert Street',-106.248,12.92,4.318,12.86,[-106.248,35.271,26.441],4.377,
    {surface:true,cut:.395})
  extend(te,[-106.248,35.188,26.441],[-106.248,39.395,26.49],4.588,{shell:false})
  extend(te,[-106.25,37.526,26.49],[-102.487,37.272,26.532],3.172,{shell:false})
  // Southern station building occupies the Wellesley / Mayoral Drive
  // corner. The two doors sit on different sides of the same lobby.
  branch(wellesley,'a','Wellesley Street',127.817,-22.782,4.113,-22.758,[127.817,-35.793,22.443],4.261,
    {surface:true,cut:0})
  balconyEdges(victoria)
  balconyEdges(wellesley)
  room(connect,te,123.044,152.463,-45.646,-35.775,22.443,6.362,{open:true})
  extend(te,[127.817,-44.47,22.443],[127.817,-49.791,21.946],4.662,{shell:false})
  extend(te,[138.21,-36.77,22.443],[138.013,-15.43,24.062],6.031,{shell:false})

  // The two Karanga-a-Hape platform caverns share four cross passages.
  // Recover the large change in level in opposing flights, leaving the
  // public road and the two running tunnels on independent levels.
  const [ka]=stations.get('Karanga-a-Hape')
  const yn0=section(ka,-64.33).ay,ys0=section(ka,60.315).ay
  run(ka,[-64.327,-20.26,yn0],[-98.68,-20.26,45.98],3.503)
  room(connect,ka,-103.456,-98.608,-23.512,-10.446,45.98,4.267,
    {doors:{r:[[-22.116,-18.404],[-15.445,-11.724]]}})
  run(ka,[-98.713,-13.523,45.98],[-74.489,-13.523,56.432],3.526)
  room(connect,ka,-74.537,-69.878,-16.479,-9.421,56.432,4.621,
    {doors:{l:[[-15.46,-11.583],[-10.996,-9.423]],b:[[-74.537,-69.87]]}})
  extend(ka,[-72.12,-9.46,56.432],[-90.499,20.877,56.597],3.558)
  room(connect,ka,-93.474,-86.614,20.77,26.123,56.597,4.228,{open:true})
  run(ka,[-87.162,22.86,56.597],[-78.276,8.105,64.122],3.933,
    {surface:true,cut:.26})
  extend(ka,[-78.251,8.111,64.122],[-74.86,4.686,64.251],4.07,{shell:false})

  run(ka,[60.302,-22.082,ys0],[87.719,-22.082,44.649],3.561)
  room(connect,ka,87.641,93.414,-24.922,-8.444,44.649,4.763,
    {doors:{l:[[-24.104,-20.062],[-14.181,-10.416]]}})
  extend(ka,[87.738,-12.192,44.649],[79.672,-12.192,44.649],3.534,
    {turn:{side:-1,after:3.292}})
  run(ka,[81.893,-10.619,44.649],[81.893,16.957,57.417],4.162,
    {surface:true,cut:.477})
  room(connect,ka,76.118,90.147,16.875,19.993,57.417,6.346,{open:true})
  extend(ka,[88.084,17.332,57.417],[88.084,-13.757,57.437],4.504,{shell:false})
  extend(ka,[88.19,-13.662,57.437],[82.936,-16.141,57.399],3.722,{shell:false})
}
