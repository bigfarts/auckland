// Public bleacher foyer, the split-level corridor from Student Plaza to
// Symonds Street. The section gives the six seating tiers and the rise
// into the gym. We only open the through-route and glazed public lounge.
// https://cdn.architecturenow.co.nz/articles/student-body-building/
// https://www.archdaily.com/1041841/hiwa-the-university-of-auckland-recreation-centre-warren-and-mahoney
import {west,east,north,south,left,right,stepY,order,base,span,seats,bottom,upper,columns,tables,platforms} from './university-science-hiwa-plan.js'
import {rectangle,roof,elevation,slate,silver,steel,ivory,black} from './university-science-parts.js'
const roofY=50.181
const carpet=0x635f57,amber=0xbe915b,oak=0xc89865,paper=0xe3dfd8
const cushion=[0x273857,0x354c45,0x989031,0x76756e]
const floor=0x9e9a90,guard=0x262c30
function slab(f,u,q,x,z,y,height,tint){
  f.box((u+x)/2,y-height,(q+z)/2,x-u,height,z-q,tint,tint,true)
}
function screen(f,x){
  const isEast=x===east
  const e=isEast?elevation(f,[x,south],[x,north]):elevation(f,[x,north],[x,south])
  const y=isEast?bottom:upper
  const l=isEast?south-right:left-north
  const r=l+right-left
  e.panel(0,e.w,38.311,y,0,0x716b5e,22)
  if(f.coarse){
    e.pane(0,e.w,y,roofY,0,0x4f6975,11,2,0,175)
    return
  }
  e.clear(0,l,y,roofY,0,0x4e7780)
  e.clear(r,e.w,y,roofY,0,0x4e7780)
  e.clear(l,r,y+2.728,roofY,0,0x619096)
  for(const [a,b] of [[0,l],[r,e.w]]){
    e.posts(a,b,y,roofY,4,.031,.064,guard,.204)
    e.bar(a,y+.065,b,y+.065,.035,.126,guard,.121)
    e.bar(a,y+2.699,b,y+2.699,.033,.056,black,.135)
    if(f.close)for(let k=a+.097;k<b;k+=.192)e.panel(k,k+.074,y+.889,y+.916,.021,ivory)
  }
  for(const p of [l,r]){
    e.bar(p,y,p,y+2.779,.025,.136,guard,.422)
    const s=p<l+.015?-1:1
    e.panel(p+s*.713-.236,p+s*.713+.236,y+.925,y+1.581,.067,slate)
    e.panel(p+s*.713-.197,p+s*.713+.197,y+1.359,y+1.545,.083,ivory)
  }
  e.bar(l,y+2.706,r,y+2.706,.023,.238,guard,.467)
  e.bar(l,y+.016,r,y+.016,.077,.029,silver,.322)
  e.sign((l+r)*.5,y+3.024,.069,r-l,.478,'Hiwa   310')
  e.sign(l-1.512,y+2.314,.117,2.673,.269,isEast?'Recreation Centre':'Symonds Street   →')
}

function seatsAndSteps(f){
  const last=base-6*span
  slab(f,west,north,last,south,upper,upper-37.33,floor)
  slab(f,base,north,east,south,bottom,bottom-38.15,floor)
  for(let i=0;i<order.length;i++){
    const x=order[i],u=order[i+1]??last
    const y=stepY(i+1),previous=stepY(i)
    slab(f,u,north,x,south,y,y-38.189,carpet)
    if(f.coarse)continue
    f.box(x+.009,previous,-124.911,.023,y-previous,5.907,0x898782)
    f.box(x-.039,y,-124.906,.063,.003,5.899,0xddd4bf)
  }
  if(f.far)return
  for(let i=0;i<platforms.length;i++){
    const x=platforms[i],y=stepY(3*(i+1))
    for(const [a,b] of [[north,-127.902],[seats,south]]){
      const w=b-a,v=(a+b)*.5
      slab(f,x-span,a,x,b,y+.069,.487,0x888073)
      if(f.coarse)continue
      f.box(x-.536,y+.061,v,1.104,.092,w,amber,oak)
      f.box(x-.369,y+.151,a+.949,.637,.107,1.765,cushion[(i+1)%4])
      f.box(x-.369,y+.151,b-.949,.637,.107,1.765,cushion[(i+3)%4])
      if(!f.close)continue
      if(i%2===0)f.box(x-.366,y+.152,v,.627,.11,2.362,cushion[i%4])
      for(const d of [-1,1]){
        const z=v+d*1.455
        f.box(x-1.269,y+.09,z,.213,.602,.204,steel)
        f.box(x-1.269,y+.689,z,.748,.063,1.085,paper)
      }
    }
  }
  if(!f.coarse){
    // Raked handrails stop one tread beyond each end of the stairs.
    for(const z of [-127.874,-124.964,-122.078]){
      const top=[last+.831,upper+.948,z],basePt=[base+.181,bottom+.94,z]
      f.line(top,basePt,.054,silver)
      f.line([last+.357,upper+.948,z],top,.053,silver)
      f.line(basePt,[base+.548,bottom+.94,z],.053,silver)
      for(let i=0;i<=6;i++){
        const x=base-i*span
        const y=bottom+(upper-bottom)*i/6
        f.line([x,y,z],[x,y+1.063,z],.044,steel)
      }
    }
  }
}

function cafe(f){
  const bar=elevation(f,[-40.225,north+1.638],[-28.515,north+1.638])
  bar.panel(0,bar.w,upper,49.886,0,0x84604b,22)
  bar.pane(.253,bar.w-.324,upper+1.018,48.572,.024,0x423329,6,1,17,38)
  f.box(-34.356,upper,north+2.013,11.713,.96,.832,0x948571)
  f.box(-34.356,upper+.956,north+2.014,11.816,.085,.901,ivory)
  bar.sign(bar.w/2,49.071,.246,3.82,.473,'CAFÉ',0x181d21)
  for(const x of [-31.23,-34.721,-38.184])f.light(x,49.973,north+3.264,1.025,.154,upper)
  for(const [x,z] of tables){
    f.box(x,upper+.676,z,1.17,.063,1.672,ivory)
    f.box(x,upper,z,.154,.68,.125,steel)
    for(const d of [-1,1]){
      const u=x+.758*d
      f.box(u,upper+.392,z,.467,.104,.688,0x456151)
      f.box(u+d*.237,upper+.447,z,.079,.418,.674,0x444f41)
      if(f.close)for(const dir of [-1,1])f.box(u,upper,z+dir*.27,.349,.399,.048,slate)
    }
  }
}
export function bleachers(f){
  f=f.room()
  const ring=rectangle(west,north,east,south)
  screen(f,east)
  screen(f,west)
  seatsAndSteps(f)
  const side=elevation(f,[west,north],[east,north])
  side.panel(0,side.w,41.062,roofY,.058,0x48494a,25)
  side.pane(14.941,side.w-.125,45.891,49.939,.088,0x2d4555,12,1,0,28)
  const back=elevation(f,[east,south],[west,south])
  back.panel(0,back.w,40.153,roofY,.025,0x81766f,22)
  back.pane(.062,back.w,45.962,roofY-.118,.058,0x49595b,20,1,0,81)
  back.pane(.214,10.712,bottom+.054,45.835,.051,0x4a554d,7,1,24,45)
  back.panel(0,back.w,45.746,46.031,.093,guard)
  roof(f,ring,roofY,0xa8a69f,true)
  if(f.coarse)return
  for(const x of columns)for(const v of [-132.511,-119.786])f.box(x,42.719,v,.684,roofY-42.715,.507,guard)
  for(let i=0;i<6;i++){
    const x=east-3.369-i*5.992
    f.box(x,roofY-.097,-125.297,.074,.084,20.711,steel,steel,true)
    for(const v of [-129.815,-124.873,-118.96]){
      f.light(x,roofY-.153,v,.832,.136,x>base?bottom:upper)
    }
  }
  f.box(-30.355,upper,south-.69,6.249,1.048,.973,amber)
  f.box(-30.355,upper+1.02,south-.695,6.397,.126,1.223,paper)
  back.sign(25.479,47.496,.128,3.605,.473,'Hiwa   Reception',black)
  back.sign(9.415,45.294,.143,3.722,.37,'Student Plaza   →',guard)
  side.sign(34.329,45.323,.136,3.183,.382,'Symonds Street',black)
  cafe(f)
}
