import {northWalk,southWalk,waddonFrame,waddonRows,byWaddon} from './streetscape-waddon.js'
import {deck} from './airport-finish.js'

const sealed='#00edff',aggregate='#00f212'
const white=deck.roadWhite
function walk(g,spans,v){
  const depth=2.446
  for(let i=0;i<spans.length;i++){
    const [a,b,n,limit]=spans[i]
    g.fillStyle=aggregate
    g.fillRect(a,v,b-a,depth)
    // Control joints and the narrow white border on each buff panel.
    const count=Math.ceil((b-a)/2.397)
    g.fillStyle='#18ed12'
    for(let j=1;j<count;j++)g.fillRect(a+(b-a)*j/count-.015,v,.03,depth)
    g.fillStyle=white
    g.fillRect(a-.021,v-.044,b-a+.042,.093)
    g.fillRect(a-.021,v+depth-.046,b-a+.042,.092)
    if(!n)continue
    // This is an aisle crossing. It runs parallel to Waddon Place
    // on the parking deck, not over either live through lane.
    const end=limit??spans[i+1][0]
    const pitch=(end-b)/(n-.554)
    g.fillStyle=sealed
    g.fillRect(b,v-.236,end-b,depth+.47)
    g.fillStyle=white
    for(let j=0;j<n;j++)g.fillRect(b+pitch*j,v-.016,pitch*.446,depth+.032)
  }
}

// Preserve the public route, the central transverse crossing and its
// signs. Only the photographed banks, their aisles and paired walkways
// use the forecourt finish. Carriageway paint retains its own mask.
export function waddonPaint(g,b){
  if(!byWaddon(b))return
  g.save()
  waddonFrame(g)
  g.fillStyle=sealed
  for(const [l,r,t,d] of [
    [-97,46.6,-24.58,-.878],[64.54,133.18,-26.05,-.878],
    [45.4,53.08,-24.31,-1.45],
    [-143.8,-128.41,12.46,27.5],[-128.47,-74,9.975,28.22],
    [-75.46,-61.37,9.975,30.372],[-61.58,36.385,9.975,32.732],
    [36.38,47.9,9.975,14.12],[64.71,135.27,9.975,32.837]
  ])g.fillRect(l,t,r-l,d-t)
  g.beginPath()
  g.moveTo(-158.56,13.5);g.lineTo(-143.74,13.5)
  g.lineTo(-143.74,26.62);g.lineTo(-154.13,26.62);g.closePath()
  g.fill()

  g.fillStyle=white
  for(const {u,v,d,n,left,right} of waddonRows){
    // The dividers taper to short T marks on the eastern half.
    const tail=d>0&&u>70?2.89:3.019
    const end=d*n
    g.fillRect(u-.051,Math.min(v,v+end),.102,Math.abs(end))
    for(let j=0;j<=n;j++){
      const z=v+d*j
      const x=j<=left?tail:.021,y=j<=right?tail:.021
      g.fillRect(u-x,z-.048,x+y,.096)
    }
    if(d<0)g.fillRect(u-4.557,v+end-.812,9.114,.102)
  }
  if(b.level<2){
    // Directional arrows in the wider, one-way service aisles.
    for(const [x,z,s] of [[25.22,19.69,-1],[30.46,21.81,1],[68.56,13.72,-1],[68.56,24.45,-1]]){
      g.fillRect(x-.069,Math.min(z,z-s*3.97),.138,3.97)
      g.beginPath()
      g.moveTo(x,z+s*.497);g.lineTo(x+.283,z-s*.673)
      g.lineTo(x,z-s*.558);g.lineTo(x-.283,z-s*.673)
      g.fill()
    }
  }
  walk(g,northWalk,-3.28)
  walk(g,southWalk,9.983)
  g.restore()
}
