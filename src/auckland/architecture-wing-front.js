// Known commercial elevations on two recovered pitched plans.
// Dimensions of openings are estimates from the referenced photographs.
// The stair flights and landings are entirely inside the existing walls.
import {facade} from './architecture-survey-wall.js'

function stairs(w,l,r,foot,sill,head,top,grade){
  const {b,far,pos}=w
  const at=u=>{
    const [x,,z]=pos(u,0,.08)
    return b.ground(x,z)
  }
  const base=far?grade:Math.min(at(l),at(r),at((l+r)*.5))
  const n=Math.max(1,Math.round((sill-base)/.157))
  const h=(sill-base)/n,depth=.279*n+.46
  w.window(l,r,foot,head,{sill:base-.04,open:true,depth,top})
  w.window(l,r,sill,head,{door:true,lights:2,room:true,offset:-depth,depth:.09})
  for(let j=0;j<n;j++){
    const y=base+j*h,front=-j*.279,back=j===n-1?-depth:front-.279
    w.band(l,r,y-(j?.007:.042),y+h,front,back,0x9f9c96,false)
    if(w.close)w.fill(l+.014,r-.014,y+h-.015,y+h,front+.004,0xcac8c4,'paint')
  }
}

function row(w,base,top,lights,options={}){
  let x=0
  for(const [i,[l,r,sill,head,count]]of lights.entries()){
    w.fill(x,l,base,top)
    if(count)w.window(l,r,base,head,{sill,top,room:true,lights:count,seed:w.p.salt+i*13+Math.round(base),...options})
    x=r
  }
  w.fill(x,w.e.w,base,top)
}

// At number 9 white posts flank a deep central display. The entrances
// have their own short flights up to the same raised floor.
function gore(w,foot,top){
  const {e}=w,r=e.w
  const cap=7.44,entry=4.106
  for(const [l,h] of [[0,1.024],[2.862,3.969],[r-3.969,r-2.862],[r-1.024,r]]){
    w.fill(l,h,foot,cap)
    w.band(l,h,foot,3.835,.069,-.017,0xd7d6cd)
  }
  stairs(w,1.024,2.862,foot,entry,6.885,cap,3.31)
  stairs(w,r-2.862,r-1.024,foot,entry,6.885,cap,3.43)
  w.window(3.969,r-3.969,foot,6.69,{sill:4.365,top:cap,room:true,lights:1,depth:.28})
  w.band(0,r,cap-.27,cap,.187,-.01,w.p.body)
  w.band(0,r,cap-.338,cap-.274,.113,-.01,0xc6c7be)
  if(w.close){
    for(const x of [3.73,r-3.73])w.band(x-.077,x+.077,3.597,6.982,.053,-.02,w.p.body)
    w.band(3.654,r-3.654,6.94,7.054,.054,-.02,w.p.body)
    w.band(r-.959,r-.11,4.51,4.916,.031,-.01,0x292c2c)
    w.b.at(e.x,0,e.z,e.yaw,()=>w.b.label('9  GORE STREET',r-.534,4.701,.036,
      .748,.107,0xf3eee2,0x292c2c,'vinyl'))
  }
  for(let j=0;j<2;j++){
    const y=cap+j*(top-cap)*.5
    const units=[]
    for(let k=0;k<7;k++){
      const x=1.22+k*(r-2.44)/6
      units.push([x-.568,x+.568,y+.876,y+3.034,1])
    }
    row(w,y,y+(top-cap)*.5,units,{meeting:.64,stack:true})
  }
}

// The floor below the two occupied rows emerges as the Nelson Street
// footway descends. The two parking openings stay below the first sill.
function nelson(w,foot,top){
  const {e}=w
  w.fill(0,.428,foot,45)
  w.window(.428,3.34,foot,44.841,{sill:42.385,top:45,depth:.212,alcove:true})
  w.fill(3.34,3.66,foot,45)
  w.window(3.66,6.62,foot,44.841,{sill:42.385,top:45,depth:2.36,alcove:true})
  if(!w.far)for(let x=.51;x<3.34;x+=.146)w.band(x,x+.046,42.435,44.787,-.14,-.196,0x8f918e)
  w.fill(6.62,7.217,foot,45)
  w.window(7.217,10.174,foot,44.798,{sill:43.68,top:45,room:true,lights:3})
  w.fill(10.174,10.759,foot,45)
  w.window(10.759,15.364,foot,44.798,{sill:43.898,top:45,room:true,lights:4})
  w.fill(15.364,16.14,foot,45)
  w.fill(18.576,e.w,foot,45)
  row(w,45,48.06,[
    [.584,5.21,45.26,47.56,4],[5.72,10.345,45.26,47.56,4],
    [10.838,15.423,45.26,47.56,4],[16.14,18.576,45,48.06,0],
    [19.11,23.352,45.26,47.56,4],[23.85,27.487,45.26,47.56,3]
  ],{meeting:.5,depth:.111})
  stairs(w,16.14,18.576,foot,45,47.729,48.06,43.47)
  if(w.close)w.b.at(e.x,0,e.z,e.yaw,()=>w.b.label('118–122',17.358,47.804,.022,
    1.213,.151,0xd3d3c9,w.p.body,'vinyl'))
  w.band(15.693,18.873,47.892,48.087,.641,-.024,0x848a8c)
  w.band(0,e.w,48.07,48.641,.047,-.02,0x919798)
  const upper=[]
  for(let j=0;j<9;j++){
    const x=(j+.5)*e.w/9
    upper.push([x-1.374,x+1.374,48.67,top-.2,2])
  }
  row(w,48.06,top,upper,{meeting:.54,depth:.109})
  w.band(0,e.w,top-.14,top,.119,-.01,0x393f43)
}

// The Warimu Place returns stand on higher ground. The entire wall at
// each of these edges is above the lower window sills. Leave the door
// edges (4 and 8) to the existing grade-aware entrance builder.
const high=new Set([1,2,3,5,6,7])
function uphill(w,foot,top){
  const {e}=w
  const count=Math.floor(e.w/2.75)
  if(!count)return w.fill(0,e.w,foot,top)
  const openings=[]
  for(let k=0;k<count;k++)openings.push([k*e.w/count+.207,(k+1)*e.w/count-.207,48.66,top-.237,2])
  row(w,foot,top,openings,{meeting:.52,depth:.114})
  w.band(0,e.w,48.092,48.624,.051,-.022,0x919798)
}

export function wingFront(b,e,p,base,foot,top,index){
  const white=p.frontage==='gore'
  const upper=p.frontage==='nelson'&&high.has(index)
  if(!upper&&(white?e.nx<.91||e.w<12:e.nx>-.91||e.w<28))return false
  const w=facade(b,e,{...p,material:'plaster',frame:p.trim,base})
  if(white)gore(w,foot,top)
  else if(upper)uphill(w,foot,top)
  else nelson(w,foot,top)
  return true
}
