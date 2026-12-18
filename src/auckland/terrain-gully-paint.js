// Lane guides fitted to the separate upper road surface. Following its
// crown in metre space keeps the markings off the motorway below.
import {gullyPoint as at,margins,mainLip,eastLip} from './terrain-gully.js'

const white=0xdcdace,faded=0xb9b8ac,yellow=0xd2a94a
const mix=(a,b,f)=>a+(b-a)*f

function stroke(b,points,w=.113,col=white,dash=0,repeat=0,h=.015){
  let distance=0
  for(let i=1;i<points.length;i++){
    const [a,l]=points[i-1],[e,r]=points[i]
    const span=Math.hypot(e-a,r-l)
    if(span<.001)continue
    const tu=(e-a)/span,tv=(r-l)/span
    const mark=(d,width)=>at(a+tu*d-tv*width,l+tv*d+tu*width,h)
    const periods=repeat?1+Math.floor((span+distance%repeat)/repeat):1
    for(let k=0;k<periods;k++){
      const start=repeat?k*repeat-distance%repeat:0
      const first=Math.max(0,start),last=repeat?Math.min(span,start+dash):span
      const n=Math.ceil((last-first)/1.153)
      for(let j=0;j<n;j++){
        const d=mix(first,last,j/n),f=mix(first,last,(j+1)/n)
        if(f>d+.0001)b.face('stripe',col,mark(d,-w*.5),mark(f,-w*.5),mark(f,w*.5),mark(d,w*.5))
      }
    }
    distance+=span
  }
}

function guides(b){
  const solid=(...p)=>stroke(b,p,.125)
  const dash=(...p)=>stroke(b,p,.125,faded,3.2,9.94)
  solid([-27,-9.16],[0,-8.38],[15,-7.84],[17,-8.01],[19,-8.65],[21,-9.92],
    [22.63,-11.48],[24.05,-13.74],[26.23,-18.29],[29.67,-26.09])
  dash([-27,-5.83],[0,-5.15],[14,-4.62])
  stroke(b,[[15.9,-7.37],[35,-6.77],[51.18,-6.2]],.135,faded,1.24,3.85)
  solid([-27,-2.57],[5,-1.65],[18,-1.16],[22.4,-.542],[26.84,.37],[23.51,.996],[-27,-.69])
  stroke(b,[[20.24,1],[20.23,10.92]],.296)
  for(const v of [3.55,6.86]){
    stroke(b,[[-27,v-1.1],[-.32,v]],.124,white,3.06,9.79)
    solid([4.68,v+.16],[20.21,v+.77])
  }
  solid([33.1,-24.73],[30.65,-15.61])
  stroke(b,[[26.4,-17.37],[32.93,-14.83]],.285)
  stroke(b,[[41.63,-17.56],[48.33,-15.65]],.285)
  solid([47.38,-24.03],[44.98,-16.58])
  solid([35.44,-24.17],[32.08,-14.15],[31.41,-11.79],[31.43,-10.42],[31.9,-9.21],
    [32.65,-8.33],[33.88,-7.92],[35.04,-8.01],[36.45,-8.53],[38.26,-10.3],[39.7,-12.54],[41.5,-16.94],[44.33,-25.16])
  solid([51.12,-22.71],[48.61,-14.98],[47.96,-12.49],[48.28,-10.35],[49.52,-8.71],
    [51.12,-7.09],[53,-6.602],[56,-6.43],...mainLip.slice(12,20).map(([u,v])=>[u,v+1.49]),
    [99.48,-12.43],[105.78,-14.36])
  stroke(b,[[55.32,-6.51],[55.31,.19]],.288)
  for(const strip of margins.slice(1)){
    const lower=strip.map(([u,l])=>[u,l-.342]),upper=strip.map(([u,,r])=>[u,r+.368])
    stroke(b,lower);stroke(b,upper)
  }
  const east=eastLip.slice(4,-1).map(([u,v])=>[u,v-1.24])
  const lane=w=>east.filter(([u])=>u>=55).map(([u,v])=>[u,v-w*(u>98?1.067:1)])
  solid([55.33,-3.04],[60,-3.09],[65,-3.37],[70,-3.79],[75,-4.28],[78,-4.72])
  dash([82,-5.31],[88,-6.6])
  const outer=lane(3.28)
  // The lane paint breaks for the long route legends.
  dash(...outer.filter(([u])=>u>=75))
  const inner=lane(6.72)
  dash(...inner.filter(([u])=>u>=65&&u<=70))
  dash(...inner.filter(([u])=>u>=106))
  solid([80,2.66],[84.31,1.94],[90.67,.55],[94.88,-.38],[98.57,-1.42],
    [99.63,-1.88],[100.44,-2.52],[105.95,-7.02])
  stroke(b,[[89.63,-1.79],[90.37,.63]],.26)
  // Curving splitter and give-way triangle on the south-west inlet.
  solid([106.05,-36.39],[110.97,-35.2],[114.58,-34.42])
  solid([105.78,-14.36],[109.62,-15.01],[115.51,-17.53],
    [120.21,-19.58],[126.15,-22.23],[131.95,-25.18],[143.32,-29.81])
  solid([105.78,-14.36],[108.72,-24.07],[110.52,-29.31],
    [112.16,-27.28],[113.75,-25.48],[115.62,-24.04],[117.63,-22.88],
    [120.12,-22.17],[122.48,-22.03],[126.15,-22.23])
  stroke(b,[[110.97,-35.12],[111.23,-32.69],[111.46,-30.75],[112.09,-28.83],[113.12,-27]],.128)
  stroke(b,[[115.62,-29.28],[112.35,-26.72]],.289)
  solid([117.93,-25.61],[117.21,-24.22],[120.95,-24.01],[117.93,-25.61])
  stroke(b,[[118.02,-25.53],[117.48,-24.26]],.468)
  stroke(b,[[121.32,-21.97],[123.16,-20.98],[121.01,-19.99]],.435,faded)
  stroke(b,[[114.93,-23.35],[116.37,-22.24]],.447,faded)
  stroke(b,[[110.89,-16.01],[112.11,-16.04]],.427,faded)
  stroke(b,[[116.31,-18.47],[117.75,-18.56]],.438,faded)
  dash([107.8,-11.43],[117,-14.61],[127,-18.55],[143.21,-26.15])
}

function crosshatch(b){
  // Intersect two sets of parallel lines with the skewed yellow box.
  const p=[[88.37,-10.08],[89.84,-3.61],[107.26,-7.91],[105.78,-14.36]]
  stroke(b,[...p,p[0]],.118,yellow)
  for(const angle of [-1.02,.548]){
    const cos=Math.cos(angle),sin=Math.sin(angle)
    for(let i=-10;i<=10;i++){
      const off=([u,v])=>sin*(u-98)-cos*(v+9)-1.291*i
      const hits=[]
      for(let k=0;k<p.length;k++){
        const a=p[k],d=p[(k+1)%p.length]
        const l=off(a),r=off(d)
        if((l<0)!==(r<0))hits.push(a.map((x,j)=>mix(x,d[j],l/(l-r))))
      }
      if(hits.length===2)stroke(b,hits,.108,0xbfa257)
    }
  }
}

function arrow(b,u,v,t,turn=0){
  const c=Math.cos(t),s=Math.sin(t)
  const p=(a,l)=>[u+c*a-s*l,v+s*a+c*l]
  const d=turn*.594
  stroke(b,[p(-2.544,0),p(-1,0),p(-.53,d*.26),p(.09,d*.86),p(.817,d)],.211,white)
  b.face('stripe',white,at(...p(.814,d-.423),.017),at(...p(2.49,d),.017),at(...p(.814,d+.423),.017))
}

// Elongated legends read square from a car. Horizontal strokes need
// more paint depth in perspective than the long stems.
const glyphs={
  M:['0008549890'],W:['0810549098'],Y:['085498','5450'],
  S:['980804949000'],T:['0898','5850'],H:['0008','9098','0494'],
  N:['00089098'],E:['98080090','0474'],
  G:['980800909454'],F:['000898','0474']
}
function word(b,u,v,t,text){
  const c=Math.cos(t),s=Math.sin(t)
  for(let i=0;i<text.length;i++){
    for(const path of glyphs[text[i]]){
      const place=k=>{
        const a=(+path[k+1]-4)*.307,l=(i-(text.length-1)/2)*.567+(+path[k]-4.5)*.0437
        return [u+c*a+s*l,v+s*a-c*l]
      }
      for(let k=0;k<path.length-2;k+=2){
        const width=path[k+1]===path[k+3]?.231:.113
        stroke(b,[place(k),place(k+2)],width,faded)
      }
    }
  }
}
export function gullyMarkings(b){
  guides(b)
  crosshatch(b)
  for(let l of [2.22,5.536,8.867])arrow(b,7.08,l,.042)
  for(let v of [-5.11,-1.724])arrow(b,64.35,v,Math.PI-.066)
  arrow(b,81.4,1.25,-.153,-1)
  arrow(b,81.24,4.13,-.153)
  arrow(b,84.16,7.25,-.157,1)
  arrow(b,117.72,-7.815,-.319,-1)
  arrow(b,118.52,-4.694,-.307)
  arrow(b,119.95,-1.928,-.287,1)
  if(b.level===2)return
  for(const row of [
    [-20.77,4.46,.049,'MWY'],[-12.9,4.63,.047,'STH'],[-12.7,1.25,.043,'NTH'],
    [-.42,4.98,.042,'GFTN'],[-.37,1.69,.041,'WEST'],
    [56.75,3.226,-.006,'MWY'],[56.75,6.414,-.006,'MWY'],
    [63.94,3.076,-.038,'NTH'],[64.2,6.186,-.038,'STH'],
    [73.57,2.083,-.124,'WEST'],[74.03,5.372,-.124,'GFTN']
  ])word(b,...row)
}
