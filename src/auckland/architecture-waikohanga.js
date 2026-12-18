// Waikohanga House, former State Flats, 44 Symonds St. Surveyed bowed
// frontage, two perpendicular apartment wings linked by an open stair,
// and the post-restoration glazed roof storey over the rear flats.
import {frame} from './architecture-frame.js'
import {roomCoordinates} from './architecture-rooms.js'
import {
  waikohangaID,waikohangaLink,flatYaw,anchor,flatPoint,frontageArc,
  walkHeight,threshold,start,end,gate,half,approachHeight
} from './architecture-waikohanga-plan.js'

const snow=0xeeeef0,stone=0xd6d7d9,trim=0xf5f4ee,inside=0x9ca1a5
const joint=0x63666c,iron=0x383d48,smoke=0x202830,grey=0x85868a
const paving=0x884234,hand=0x996e48,lampTone=0xffdfb3
const top=67.544,step=2.873,streetBase=threshold-step*2
const west=-17.428,east=16.963,back=11.37

// Work inside one measured face. P increases to the viewer's right and
// depth increases towards them, including for segments along the curve.
function wall(b,f,a,z,c,d){
  const w=Math.hypot(c-a,d-z),tx=(c-a)/w,tz=(d-z)/w
  const at=(x,y,h=0)=>[a+tx*x-tz*h,y,z+tz*x+tx*h]
  const put=(x,y,h)=>{
    const [u,,v]=at(x,y,h),[X,Z]=flatPoint(u,v)
    return [X,y,Z]
  }
  function fill(l,r,y,h,v=0,tint=snow,mode=22){
    if(r<=l||h<=y)return
    f.face(tint,at(l,y,v),at(r,y,v),at(r,h,v),at(l,h,v),mode)
  }
  function plate(l,r,y,p,q,tint){
    f.face(tint,at(l,y,p),at(l,y,q),at(r,y,q),at(r,y,p))
  }
  function fin(x,y,h,p,q,tint){
    f.face(tint,at(x,y,p),at(x,y,q),at(x,h,q),at(x,h,p),22)
  }
  function rail(l,y,v,r,h,u,width,col,depth=width){
    f.line(at(l,y,v),at(r,h,u),width,col,depth)
  }
  function window(l,r,y,h,v=.027,count=4,tint=trim,key=0,obscure=false){
    const u=(l+r)*.5
    if(f.far){
      const a=y-(h-y)*.326,c=h+(h-y)*.225
      f.glass(snow,16,1,1,at(l,a,v),at(r,a,v),at(r,c,v),at(l,c,v))
      return
    }
    const t=b.batches.get('housePane')?.u.length||0
    const p=l+.041,q=r-.041
    fill(l-.027,r+.027,y-.034,h+.033,v+.021,grey)
    fill(l,r,y,h,v+.037,tint)
    b.face('housePane',0x41545e,put(p,y+.056,v+.052),put(q,y+.056,v+.052),
      put(q,h-.054,v+.052),put(p,h-.054,v+.052),[0,0,1,0,1,1,0,1])
    roomCoordinates(b,t,{id:waikohangaID,roomSalt:key},{x:103*a+u,y,obscure})
    if(f.coarse)return
    for(let i=1;i<count;i++){
      const x=p+(q-p)*i/count
      fill(x-.028,x+.028,y,h,v+.069,tint)
      if(!b.level)fin(x+.028,y,h,v+.072,v+.019,stone)
    }
    if(!b.level){
      rail(l-.033,y-.024,v+.059,r+.033,y-.024,v+.059,.081,stone,.153)
      for(const x of [l,r])fin(x,y-.002,h+.04,v+.087,v-.008,stone)
    }
  }
  return {w,at,fill,plate,fin,rail,window}
}

// Recessed outdoor rooms have full-depth returns. The charcoal flower
// boxes continue past both jambs and have a separate stainless top rail.
function balcony(b,f,e,y,n,h=step){
  const {w,fill,fin,plate,window,rail}=e
  const depth=1.574
  if(f.far){
    fill(0,w,y,y+.813,0)
    fill(0,w,y+.813,y+2.218,0,smoke)
    fill(0,w,y+2.218,y+h)
    fill(-.226,w+.206,y+.592,y+1.041,.244,iron)
    return
  }
  fill(0,w,y+2.293,y+h)
  fill(0,w,y,y+.754,0)
  fill(0,w,y+.754,y+1.003,-.083,inside)
  fill(0,w,y+1.003,y+2.315,-depth,inside)
  window(.18,w-.177,y+.898,y+2.148,-depth,4,stone,n)
  fin(.001,y+.749,y+2.306,.013,-depth-.006,0xb0b4b9)
  fin(w-.001,y+.749,y+2.306,-depth-.006,.013,0xb6b4ae)
  plate(0,w,y+2.294,0,-depth,0x949599)
  plate(0,w,y+.756,-depth,0,stone)
  const a=-.249,c=w+.199
  fill(a,c,y+.575,y+1.038,.306,iron,18)
  fin(a,y+.575,y+1.038,-.04,.306,joint)
  fin(c,y+.575,y+1.038,.306,-.04,joint)
  plate(a,c,y+.575,.306,-.079,0x292d37)
  plate(a,c,y+1.037,-.047,.305,0x242833)
  if(f.coarse)return
  rail(a,y+1.042,.299,c,y+1.042,.299,.033,0x5a5c61)
  for(const h of [1.105,1.272])rail(.007,y+h,-.046,w-.007,y+h,-.046,.024,stone)
  if(!b.level){
    for(const x of [.073,w-.073])rail(x,y+.861,-.052,x,y+1.279,-.052,.031,trim)
    const [x,t,z]=e.at(w*.625,y+2.198,-.674)
    f.box(x,t,z,.098,.101,.098,smoke,smoke,true)
  }
}

function streetFront(b,f){
  const bounds=[west,-16.604,-14.253,-11.872,-11.26,-8.73,-6.127,-4.739,-1.607,
    1.607,4.739,6.127,8.73,11.26,11.872,14.253,16.604,east]
  for(let i=1;i<bounds.length;i++){
    const l=bounds[i-1],r=bounds[i]
    const e=wall(b,f,r,frontageArc(r),l,frontageArc(l))
    const {w,fill,rail,window}=e
    const x=Math.abs(l+r)*.5
    const central=x<1.1
    const enclosed=x>8.754&&x<11.25||x>11.882&&x<14.241||central
    const solid=x>16.61||x>11.261&&x<11.864||x>4.773&&x<6.115
    // The lowest apartments face a narrow light well beneath the walk.
    fill(0,w,streetBase-1.626,threshold)
    if(!solid&&!f.far)window(.04,w-.04,threshold-2.042,threshold-.745,0,4,trim,133)
    if(solid)fill(0,w,threshold,top)
    else{
      const h=threshold+step*5
      if(!enclosed)fill(0,w,threshold,h)
      for(let k=0;k<5;k++){
        const y=threshold+k*step
        if(central&&k===0)continue
        if(enclosed)balcony(b,f,e,y,k*13+i)
        else window(.041,w-.041,y+.833,y+2.19,.001,
          x<5?(k===0&&r<0?1:5):4,trim,k*17+i)
      }
      fill(0,w,h,top)
    }
    rail(0,top-.064,.011,w,top-.064,.011,.187,snow,.184)
    const v=6.683
    f.face(0xbebfc1,[l,top-.144,frontageArc(l)],[l,top-.144,v],[r,top-.144,v],
      [r,top-.144,frontageArc(r)],27)
  }
}

// The open galleries face into the two courts. Set the room walls back
// behind a raised white parapet so the corridor is also visible from below.
function gallery(b,f,e,lo,hi,base,count,pitch,units){
  const {fill,plate,fin,window,rail}=e
  const depth=1.862,span=(hi-lo)/units
  if(f.far){
    fill(lo,hi,base,base+pitch*count,-.04,0x49484b)
    for(let i=0;i<count;i++){
      const y=base+i*pitch
      fill(lo,hi,y-.142,y+1.091,.147)
    }
    return
  }
  for(let i=0;i<count;i++){
    const y=base+i*pitch
    fill(lo,hi,y,y+pitch,-depth,0xb6b9bf)
    fill(lo,hi,y-.182,y+1.047)
    plate(lo,hi,y+.023,-depth,.001,0xa35845)
    plate(lo,hi,y+pitch-.187,.014,-depth,0xb1b3b8)
    fin(lo,y,y+pitch,0,-depth,0xc6c8c8)
    fin(hi,y,y+pitch,-depth,0,0xc6c8c8)
    if(f.coarse)continue
    rail(lo,y+1.064,.016,hi,y+1.064,.016,.062,trim,.184)
    for(let j=0;j<units;j++){
      const u=lo+j*span
      fill(u+.427,u+1.304,y+.097,y+2.17,-depth+.032,joint)
      window(u+1.632,u+span-.371,y+1.184,y+2.158,-depth+.02,3,stone,i*19+j,true)
      if(!b.level)fill(u+.492,u+1.239,y+.281,y+1.958,-depth+.071,inside)
    }
  }
}

function upperWing(b,f){
  const lo=streetBase-.944
  for(const side of [west,east]){
    const front=frontageArc(side)
    const e=side===west?wall(b,f,side,front,side,back):wall(b,f,side,back,side,front)
    e.fill(0,e.w,lo,top)
    const u=(side===west?.251:.749)*e.w
    for(let k=0;k<7;k++)e.window(u-.788,u+.788,streetBase+k*step+1.314,
      streetBase+k*step+2.186,.032,3,trim,k+17,true)
    e.rail(0,top-.064,0,e.w,top-.064,0,.168,stone,.165)
  }
  const e=wall(b,f,west,back,east,back)
  const {w,fill,window}=e
  fill(0,w,lo,streetBase)
  fill(0,w,streetBase+step*7,top)
  for(const [a,c] of [[0,2.532],[w-2.532,w]]){
    fill(a,c,streetBase,top)
    for(let k=0;k<7;k++)window(a+.345,c-.345,streetBase+k*step+.94,
      streetBase+k*step+2.041,.003,3,trim,k+21,true)
  }
  gallery(b,f,e,2.527,w-2.527,streetBase,7,step,6)
  f.face(0xb4b6b7,[west,top-.144,6.679],[west,top-.144,back],
    [east,top-.144,back],[east,top-.144,6.679],27)
  f.box((west+east)*.5,top-.173,back,east-west,.209,.194,snow)
  f.box(-2.926,top-.159,8.764,3.281,3.096,2.719,0x72787c,0xb7bab6)
  f.box(-2.926,top+2.927,8.764,3.469,.098,2.811,0x444b52)
  if(!f.coarse){
    for(let i=0;i<5;i++){
      const x=-3.649+i*2.856
      f.box(x,top-.138,4.359,.229,.217,.245,grey)
      f.box(x,top+.049,4.359,.302,.081,.324,stone)
    }
    for(const x of [-15.7,.63,16.646])f.line([x,top-.084,6.62],[x,top-.084,11.268],.031,0x9f9f9a)
  }
}

function penthouse(b,f,e,count){
  const {fill,window,rail,w}=e
  const pitch=w/count
  fill(0,w,64.081,64.49)
  fill(0,w,64.48,67.04,-.245,0x364657)
  fill(0,w,66.974,top,0,stone)
  if(!f.far)rail(0,64.489,.014,w,64.489,.014,.106,joint,.223)
  for(let j=0;j<count;j++){
    const x=j*pitch
    window(x+.071,x+pitch-.071,64.558,66.943,-.176,2,iron,137+j)
    if(!f.coarse)fill(x-.073,x+.073,64.459,67.038,0,iron,25)
  }
}
function lowerWing(b,f){
  const le=-7.956,ri=3.184,edge=35.441,start=14.932
  const base=44.203,pitch=2.831
  const e=wall(b,f,ri,edge,ri,start)
  const {w,window,fill}=e
  fill(0,w,39.192,base+pitch)
  fill(0,w,base+pitch*6,64.133)
  for(const [l,r] of [[0,2.791],[8.724,9.881],[15.017,16.061],[19.751,w]])
    fill(l,r,base+pitch,base+pitch*6)
  for(const [l,r,bal] of [[2.791,5.887,false],[5.887,8.724,true],[9.881,12.796,false],
    [12.796,15.017,true],[16.061,18.238,true],[18.238,19.751,false]]){
    const p=wall(b,f,ri,edge-l,ri,edge-r)
    if(!bal)p.fill(0,r-l,base+pitch,base+pitch*6)
    for(let i=1;i<=5;i++){
      const y=base+i*pitch
      if(bal)balcony(b,f,p,y,i+87,pitch)
      else p.window(.036,r-l-.036,y+.891,y+2.18,0,4,trim,i+81)
    }
    window(l+.027,r-.027,62.732,63.431,.013,bal?1:2,trim,47)
  }
  for(const [l,r] of [[2.76,7.912],[10.141,13.168],[16.132,19.776]])
    window(l,r,base+1,base+2.292,0,7,trim,23)
  penthouse(b,f,e,6)
  const end=wall(b,f,le,edge,ri,edge)
  end.fill(0,end.w,39.302,64.468)
  for(let i=0;i<=6;i++){
    const y=base+i*pitch
    end.window(1.877,3.329,y+.879,y+1.927,.006,3,trim,i+59,true)
  }
  end.fill(7.935,10.33,41.192,43.616,.053,joint)
  end.fill(1.04,3.563,41.192,43.616,.059,smoke)
  penthouse(b,f,end,3)
  const westFace=wall(b,f,le,start,le,edge)
  const d=westFace.w
  westFace.fill(0,d,39.12,base)
  westFace.fill(0,3.022,base,64.326)
  westFace.fill(d-3.152,d,base,64.326)
  gallery(b,f,westFace,3.022,d-3.152,base,7,pitch,3)
  westFace.fill(3.022,d-3.152,base+pitch*7-.079,64.182)
  for(let i=0;i<7;i++){
    const y=base+i*pitch
    for(const a of [.24,d-2.67])westFace.window(a,a+2.336,y+.995,y+2.176,0,3,trim,i+46)
  }
  penthouse(b,f,westFace,6)
  const side=wall(b,f,ri,start,le,start)
  side.fill(0,side.w,41.107,64.319)
  penthouse(b,f,side,3)
  f.box((le+ri)*.5,top-.196,(edge+start)*.5,ri-le+.201,.217,edge-start+.212,snow,0xbcbfbe)
  f.box(-3.084,44.191,13.119,4.721,23.27,4.379,0xe0e1e2,0xbec0c1)
  if(!f.far){
    for(const k of [0,1]){
      const n=k?-.667:-5.498,z=k?15.003:11.103
      const link=wall(b,f,n,z,n,z+(k?-3.9:3.9))
      for(let j=0;j<=6;j++){
        const y=streetBase+j*step
        link.window(.16,3.723,y+.289,y+2.472,.013,4,trim,61+j,true)
      }
    }
    for(const z of [19.861,29.436]){
      f.box(2.04,top-.04,z,1.654,.157,3.102,0x939190,snow)
      f.box(2.048,top+.114,z,1.231,.024,2.738,0x888a89,grey)
    }
  }
}

function gateRoom(b,f){
  const x=1.608,h=threshold
  const e=wall(b,f,x,end+.253,-x,end+.253)
  e.fill(0,x*2,h,h+2.873)
  e.window(.127,1.455,h+1.029,h+2.198,0,3,stone,83)
  e.window(1.451,2.091,h+1.029,h+2.198,0,1,stone,84)
  e.window(2.197,3.109,h+.066,h+2.276,0,1,iron,75,true)
  e.fin(.002,h-.065,h+2.898,end-.068,-.063,0xbcbab6)
  e.fin(2*x-.002,h-.065,h+2.898,-.063,end-.068,0xd4ceca)
  e.fill(0,x*2,h+2.564,h+step,end-.136)
  f.box(0,h+2.554,.341,3.245,.239,3.991,stone,stone,true)
  f.box(0,h+2.521,-.934,3.627,.141,2.991,iron,iron,true)
  if(f.far)return
  const [X,Z]=flatPoint(0,0)
  b.at(X,h,Z,flatYaw+Math.PI,()=>{
    // Letterboxes line the left return, clear of the shared doorway.
    b.box(-1.412,.924,-1.335,.362,1.449,1.813,iron,'metal')
    if(!b.level)for(let i=0;i<7;i++)for(let j=0;j<7;j++){
      const y=.313+i*.205,z=-.581-j*.251
      b.box(-1.226,y,z,.027,.187,.243,0x414755)
      b.box(-1.206,y+.046,z,.014,.033,.153,0x151c22)
      b.box(-1.199,y-.036,z+.084,.014,.012,.016,0xbfbb96)
    }
    b.box(1.073,1.185,-2.153,.034,.113,.039,0xafaaa0)
    b.box(.684,1.043,-2.158,.037,.654,.055,0x888687,'metal')
    b.box(1.411,1.521,-2.153,.166,.262,.041,0x434943)
    b.box(1.411,1.556,-2.127,.095,.062,.016,0xb1c7c5)
    for(const side of [-1,1]){
      b.pipe([side*1.624,.058,-.334],[side*1.624,2.674,-.334],.029,0x857966,'metal',.029,7)
      const z=side<0?-.904:1.207
      b.box(.011,2.487,z,.127,.094,.127,smoke)
      b.box(.011,2.428,z,.119,.026,.119,lampTone,'archLantern')
      if(!b.level){
        const q=b.worldPoint(.011,2.41,z)
        ;(b.canopyLights??=[]).push([q.x,q.z,q.y,2.41,flatYaw+Math.PI,.211,1])
      }
    }
  })
}

function roadside(b,f){
  // The upper walk is retained above the basement windows. Three
  // handrail sections also span the masonry returns to the bridge.
  const high=u=>walkHeight(u)+.847
  for(const sign of [-1,1]){
    const stop=sign<0?17.752:10.772
    const start=half+.131
    const n=Math.ceil((stop-start)/2.33)
    for(let i=0;i<n;i++){
      const l=sign*(start+(stop-start)*i/n),r=sign*(start+(stop-start)*(i+1)/n)
      const t=high(l),v=high(r)
      const a=gate,d=gate+.237
      f.face(snow,[r,48.183,a],[l,48.183,a],[l,t,a],[r,v,a],22)
      f.face(stone,[l,48.183,d],[r,48.183,d],[r,v,d],[l,t,d],22)
      f.face(trim,[l,t,a],[l,t,d],[r,v,d],[r,v,a])
      const offset=i===0?.299*sign:0
      f.line([l+offset,t+.123,a+.118],[r,v+.123,a+.118],.061,hand)
      f.line([l+offset,t,a+.119],[l+offset,t+.123,a+.119],.029,stone)
      if(!b.level){
        const [x,z]=flatPoint((l+r)*.5,a+.113)
        b.hit(x,z,Math.abs(r-l),.243,flatYaw)
      }
    }
  }
  const u=-3.322,y=walkHeight(u)+.467
  const [x,z]=flatPoint(u,gate-.033)
  b.at(x,y,z,flatYaw+Math.PI,()=>{
    const ink=0x323336
    b.box(0,0,.014,2.611,.414,.058,joint)
    b.box(0,0,.045,2.567,.372,.029,trim)
    b.label('Waikohanga House',-.008,.002,.066,1.696,.213,ink,trim,'vinyl')
    b.box(-1.104,-.016,.061,.189,.193,.014,0x415b83)
    b.box(-1.104,.083,.072,.191,.022,.014,trim)
    b.box(-1.104,.021,.073,.091,.042,.014,trim)
    b.pipe([1.089,.044,.062],[1.089,.044,.073],.085,0xbf9d6f,'metal',.085,16)
    b.pipe([1.089,.044,.072],[1.089,.044,.077],.071,0xb44233,'metal',.071,16)
    b.label('44',1.089,.044,.08,.101,.081,trim,0,'vinyl')
    b.label('SYMONDS',1.089,-.072,.076,.182,.042,ink,0,'vinyl')
    b.label('STREET',1.089,-.116,.076,.147,.042,ink,0,'vinyl')
    for(const side of [-1,1])b.box(side*.957,0,.081,.029,.466,.036,joint,'metal')
  })
}
export function flatsBridge(b,segment){
  if(segment.route.id!==waikohangaLink)return false
  const f=frame(b,[...anchor,-flatYaw],0)
  const y=approachHeight
  function p(u,v,h=0){return [u,y(v)+h-.011*u,v]}
  // A tapered public apron continues out from the red oxide ramp.
  const halfDeck=half+.214
  for(const [a,c] of [[start,gate],[gate,.372],[.372,end+.27]]){
    f.face(a===start?0xaaa69f:paving,p(-halfDeck,a),p(-halfDeck,c),p(halfDeck,c),p(halfDeck,a))
    f.face(grey,p(-halfDeck,c,-.238),p(-halfDeck,a,-.238),p(halfDeck,a,-.238),p(halfDeck,c,-.238))
    for(const sign of [-1,1]){
      const x=sign*halfDeck
      f.face(stone,p(x,a,-.239),p(x,c,-.239),p(x,c),p(x,a))
    }
  }
  for(const sign of [-1,1]){
    const x=sign*half,i=x+sign*.213
    const e=.371
    f.face(snow,p(x,gate),p(x,e),p(x,e,.832),p(x,gate,.832),22)
    f.face(snow,p(i,e),p(i,gate),p(i,gate,.832),p(i,e,.832),22)
    f.face(trim,p(x,e,.832),p(x,gate,.832),p(i,gate,.832),p(i,e,.832))
    f.face(snow,p(x,gate),p(x,gate,.832),p(i,gate,.832),p(i,gate))
    const q=x+sign*.075
    f.line(p(q,gate+.186,.972),p(q,e,.972),.05,hand)
    for(let j=0;j<=4;j++){
      const v=gate+.21+j*1.261
      f.line(p(q,v,.831),p(q,v,.973),.033,stone)
    }
    for(let k=0;k<6;k++){
      const point=j=>{
        const t=(Math.PI*.5)*j/6
        return p(q+sign*.386*(1-Math.cos(t)),gate+.186-.071*Math.sin(t),.972)
      }
      f.line(point(k),point(k+1),.05,hand)
    }
  }
  return true
}
export function waikohanga(b,id){
  if(id!==waikohangaID)return false
  const f=frame(b,[...anchor,-flatYaw],0)
  streetFront(b,f)
  upperWing(b,f)
  lowerWing(b,f)
  gateRoom(b,f)
  if(!f.far)roadside(b,f)
  return true
}
