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

// Sunlit G, 100 + 5.25 n, 7 m grid. Excludes the cricket mat, painted
// lines and strong shadows. Same nap and concrete channels as greens.
export const ashleyTone=[
  '333222223322422122234','444333333444422122234','452121123445422122234',
  '442121223344311111124','432222223344311111124','432222323343212222114',
  '332223323343212222224','332233333344322332223','433333433344422222223',
  '443343434445422232223','443333333455311222113','443333333465422222224',
  '443333333455311122223','543332223455312111124','554442334455422222224',
  '554443445455434333334','456653445555545444544',
]

function perimeter(g,points){
  g.beginPath()
  g.moveTo(...points[0])
  for(let i=1;i<points.length;i++)g.lineTo(...points[i])
  g.closePath()
}

function runOff(g){
  perimeter(g,surround)
  g.fillStyle='rgb(8,201,242)'
  g.fill()
  perimeter(g,ashleyTurf)
  g.save()
  g.clip()
  // Overlap adjoining gradients within the clip so that a rotated
  // antialiased edge cannot expose the hardstanding below the turf.
  for(let j=-1;j<=33;j++){
    const row=Math.max(0,Math.floor(j/2))
    const a=ashleyTone[row],b=ashleyTone[Math.min(16,Math.ceil(j/2))]
    const ramp=g.createLinearGradient(-35,0,105,0)
    for(let i=0;i<=20;i++){
      const green=190+Math.round((Number(a[i])+Number(b[i]))*.5)
      ramp.addColorStop(i/20,'rgb(21,'+green+',244)')
    }
    g.fillStyle=ramp
    g.fillRect(-38.2,j*3.5-63.75,147.2,4.05)
  }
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
