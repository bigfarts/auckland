// Measured turf stripes. See scripts/auckland/field-lines.md for
// orthophoto traces, an independent laser check and the rejected layout.
import {fieldFrames,fieldSoccer} from './streetscape-field-kit.js'

// Way ID, nominal width in mm, longitudinal strokes and cross strokes.
// Each row has its own intercept (cm), drift (1/10000), then the start
// and end of every painted stretch (dm). Keep the uneven gaps and the
// slight skew of the actual lines, including the two cross-field games.
export const pitchLines=[
  [56060377,102,
    [
      [-3396,20,-69,1075],
      [3369,40,-70,1067],
      [-2896,16,50,100,181,260,364,442,465,544,566,641,743,826,902,955],
      [-1894,4,50,105,177,260,359,436,466,544,568,640,745,826,893,954],
      [1882,25,49,109,178,261,344,436,458,531,568,639,734,821,896,952],
      [2873,27,49,106,183,266,357,440,464,536,568,645,738,824,899,950]
    ],
    [
      [-689,-8,-340,337],
      [-5,-44,-340,337],
      [2192,1,-340,338],
      [5006,-85,-339,339],
      [7814,-130,-339,341],
      [10015,-114,-338,341],
      [10703,-113,-338,342],
      [504,-3,-314,-258,-229,-152,-83,-22,6,63,147,221,258,320],
      [3999,-44,-322,-254,-226,-154,-128,-70,-40,15,59,116,149,227,252,327],
      [6024,-25,-325,-259,-228,-156,-119,-67,-35,22,59,118,152,222,248,321],
      [9509,-56,-320,-251,-224,-148,-76,-18,7,65,150,223,250,325]
    ]],
  [53544116,119,
    [
      [-3303,8,24,496,514,987],
      [-2799,0,23,495,513,986],
      [-2098,-1,22,62,94,146,186,239,276,328,371,423,446,494,512,556,572,628,662,718,746,796,852,909,934,985],
      [-1006,4,32,61,100,151,186,238,270,326,358,408,438,493,511,558,601,656,692,739,772,824,854,907,940,984],
      [-13,10,19,491,509,982],
      [990,4,31,76,106,165,188,237,274,329,348,406,437,490,508,539,551,595,615,663,698,748,780,827,864,899,925,981],
      [2087,6,16,44,56,114,128,187,204,257,292,343,369,418,436,488,506,550,586,643,682,735,766,818,855,902,940,979],
      [2788,4,15,487,505,978],
      [3294,6,14,486,505,978]
    ],
    [
      [193,-145,-331,330],
      [4906,-150,-330,330],
      [5099,-138,-330,330],
      [9816,-140,-330,330]
    ]],
  [714628367,106,
    [
      [-2223,3,0,602],
      [2203,-17,-3,600],
      [-1491,76,0,165],
      [-1470,-2,433,601],
      [1437,61,-3,165],
      [1458,5,433,600],
      [-986,131,-1,54],
      [-1067,181,543,601],
      [932,11,-2,55],
      [899,92,542,600]
    ],
    [
      [-9,-76,-223,221],
      [2988,-26,-223,220],
      [6002,-43,-223,220],
      [1642,-12,-148,145],
      [4332,2,-148,147],
      [538,15,-98,94],
      [5430,-49,-97,95]
    ]]
]

const fields=pitchLines.map(([id,width,along,across])=>{
  const row=fieldFrames.find(q=>q[0]===id)??fieldSoccer.find(q=>q[0]===id)
  const [,[x,z],[X,Z]]=row
  const d=Math.hypot(X-x,Z-z)
  return {x,z,X,Z,cx:(x+X)/2,cz:(z+Z)/2,tx:(Z-z)/d,tz:(x-X)/d,width,along,across}
})

function stripes(g,lines,long){
  for(const row of lines){
    const b=row[0]*.01,k=row[1]*.0001
    for(let i=2;i<row.length;i+=2){
      const u=.1*row[i],v=.1*row[i+1]
      if(long){
        g.moveTo(b+k*u,u)
        g.lineTo(b+k*v,v)
      }else{
        g.moveTo(u,b+k*u)
        g.lineTo(v,b+k*v)
      }
    }
  }
}

export function pitchPaint(g,b,pad){
  const reach=b.size*.5+pad+68
  for(const q of fields){
    if(Math.abs(q.cx-b.cx)>reach||Math.abs(q.cz-b.cz)>reach)continue
    if(b.region.blocked(q.cx,q.cz,.25)||b.region.blocked(q.x,q.z,.25)||b.region.blocked(q.X,q.Z,.25))continue
    g.save()
    g.transform(q.tx,q.tz,-q.tz,q.tx,q.x,q.z)
    // Stay inside the G32 short lawn family even at full coverage.
    g.strokeStyle='rgb(4,32,10)'
    g.lineWidth=q.width*.001
    g.lineCap='butt'
    g.setLineDash([])
    g.beginPath()
    stripes(g,q.along,true)
    stripes(g,q.across,false)
    g.stroke()
    g.restore()
  }
}
