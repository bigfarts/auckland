// Te Papa Rāhui o Ashley Park. Fitted to both synthetic fields in the
// 2024–25 urban aerials, independently checked against laser intensity.
// Metres in the western pitch frame. See scripts/auckland/ashley-fields.md.
export const ashleyFrame=[-882.4865,-18624.0108,.99794637,-.06405504]
export const ashleyTurf=[
  [-35,-64],[46.8,-64],[46.8,-53],[105.73,-53],[105.73,-16.5],
  [108.73,-16.5],[108.73,16.5],[105.73,16.5],[105.73,53],
  [-35,53],[-35,16.5],[-38,16.5],[-38,-16.5],[-35,-16.5],
]
const surround=[
  [-38.4,-68.15],[50.9,-68.15],[50.9,-56.2],[109,-56.2],
  [109,-22.4],[112,-20],[112,20],[109,22.8],[109,56],
  [-38.4,56],[-38.4,22.7],[-41.5,20],[-41.5,-18],[-38.4,-21],
]

// Sunlit G, 100 + 2.625 n, 3.5 m grid (hex). Excludes the cricket mat, painted
// lines and strong shadows. Same nap and concrete channels as greens.
export const ashleyTone=[
  '77765544444554445555555476555423455445568','88887666666666667777665576555423455445568',
  '89998777777767776677888776555423455445568','68b9410123521222569889aa76555423455445568',
  '79975324431134348788abaa96444332454344578','898643235432333476778a9864334332342132469',
  '888753344322343576679b8763223210221122368','787653344333344575678a8763222221222122358',
  '887654445444555675578a7664233332333232358','786544444555544455589a7553223444432232369',
  '87654444544555445557896553223344543332269','77654444544555445558896553323444554332269',
  '776544455556654465689a7554324445554343268','67565445555665556669aa7554324555554443368',
  '67665455666666556669aa8665334555655444467','786655666677765666689a9875335566655544467',
  '987755667667765676789a9876435554544443358','988765677667775677789aa986435554554433467',
  '998865778767876688889aaa96435545665443356','987655667667754576789a9874224433543321246',
  '88776566787765567779ab9874223444533222347','78776566666666567779aba875223334444333357',
  '7887656666666656777aaba885324444545454458','89876567766666567779aba875323333445443457',
  '89876567765666567789aba875223333444433357','988765567655555677789a9875213322333333357',
  '9a876556764445467779aa9875213432322233468','aa9877777755655777789aa876325543434443468',
  '8a9876787545665797789a9886324542444454468','9ba98778853787679879aa9986436633544455469',
  '8aa9988997678878a889aa9898658854656576667','8baaaaabb8679889ba99aaa9a8669854786688768',
  '8accccccb8679999bbcaaaccba99a9878988bba78',
]

function perimeter(g,points){
  g.beginPath()
  g.moveTo(...points[0])
  for(let i=1;i<points.length;i++)g.lineTo(...points[i])
  g.closePath()
}

// A single offscreen mask for the active worker. One sample every
// 87.5 cm, with a border to extend the colour beyond the clipped turf.
let nap
function fieldMask(){
  if(nap)return nap
  const w=173,h=141
  nap=new OffscreenCanvas(w,h)
  const g=nap.getContext('2d',{alpha:false})
  const image=g.createImageData(w,h),data=image.data
  const values=ashleyTone.map(row=>Array.from(row,d=>parseInt(d,16)*.5))
  for(let j=0;j<h;j++){
    const v=Math.max(0,Math.min(32,(j-6)/4)),y=Math.min(31,Math.floor(v))
    const a=values[y],b=values[y+1]
    for(let i=0;i<w;i++){
      const u=Math.max(0,Math.min(40,(i-6)/4)),x=Math.min(39,Math.floor(u))
      const left=a[x]+(b[x]-a[x])*(v-y),right=a[x+1]+(b[x+1]-a[x+1])*(v-y)
      const value=left+(right-left)*(u-x)
      // Distribute the quantisation error in the mask, preserving
      // the two colour differences against the original measurement.
      const n=j*w+i
      let bits=n^(n<<13)
      bits^=bits>>>17
      bits^=bits<<5
      const dither=(Math.imul(bits,2654435761)&65535)/65536-.5
      const green=Math.round(value+.7*dither),error=5.25*(green-value)
      data[4*n]=Math.round(21+error*.5)
      data[4*n+1]=190+green
      data[4*n+2]=242+Math.round((5+1.3125*value+error)/4.6)
      data[4*n+3]=255
    }
  }
  g.putImageData(image,0,0)
  return nap
}

function runOff(g){
  perimeter(g,surround)
  g.fillStyle='rgb(8,201,242)'
  g.fill()
  perimeter(g,ashleyTurf)
  g.save()
  g.clip()
  g.imageSmoothingEnabled=true
  g.drawImage(fieldMask(),-40.6875,-67.6875,151.375,123.375)
  g.restore()
}

function lines(g){
  const circle=(x,z,r,start=0,end=Math.PI*2)=>{
    g.moveTo(x+r*Math.cos(start),z+r*Math.sin(start))
    g.arc(x,z,r,start,end)
  }
  const line=(x,z,a,b)=>{g.moveTo(x,z);g.lineTo(a,b)}
  // The two directions of the batting strip have different brightness.
  g.fillStyle='rgb(25,198,246)'
  g.fillRect(34,-12.5,2.75,25)
  g.fillStyle='rgb(26,200,247)'
  g.fillRect(34,0,2.75,12.5)
  g.lineCap='butt'
  g.lineJoin='miter'
  g.beginPath()
  g.strokeStyle='rgb(9,204,252)'
  g.lineWidth=.105
  circle(35.365,0,49.93)
  g.stroke()
  g.beginPath()
  g.strokeStyle='rgb(8,211,242)'
  g.lineWidth=.112
  for(const x of [0,70.73]){
    g.rect(x-31.97,-50,63.94,100)
    line(x-31.97,0,x+31.97,0)
    circle(x,0,9.11)
    for(const sign of [-1,1]){
      const z=50*sign
      // Three sides only. Leave the goal line as a single stroke.
      for(const [w,d] of [[20.14,16.45],[9.11,5.44]]){
        g.moveTo(x-w,z)
        g.lineTo(x-w,z-sign*d)
        g.lineTo(x+w,z-sign*d)
        g.lineTo(x+w,z)
      }
      const start=-sign*Math.PI*.5
      circle(x,39*sign,9.08,start-.927,start+.927)
      for(const s of [-1,1]){
        const edge=x+s*31.97
        const a=(sign<0?(s>0?.5:0):(s>0?1:1.5))*Math.PI
        circle(edge,z,.96,a,a+Math.PI*.5)
      }
    }
  }
  g.stroke()
  g.beginPath()
  g.lineWidth=.1
  for(const x of [-33.05,103.67])for(const s of [-1,1]){
    const out=x<0?-1:1
    const near=s*(x<0?5.06:5),far=near+12*s
    for(let j=0;j<12;j+=2)line(x,near+j*s,x,near+(j+1)*s)
    for(const offset of [1,3])line(x+out*offset,near,x+out*(offset+1),near)
    line(x,far,x+out,far)
  }
  g.stroke()
}

export function ashleySurface(g,b,pad){
  const r=b.size*.5+pad
  if(Math.abs(b.cx+848)>r+82||Math.abs(b.cz+18632)>r+70)return
  const [x,z,c,s]=ashleyFrame
  g.save()
  g.transform(c,s,-s,c,x,z)
  g.setLineDash([])
  runOff(g)
  lines(g)
  g.restore()
}
