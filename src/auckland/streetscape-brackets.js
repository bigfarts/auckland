// Measured fittings on public street poles. The generated distribution
// survey supplies the longer corridors. Match its original points before
// adjusting either end. New posts require independent photographic and
// point-cloud observations. See scripts/auckland/street-brackets.md.
export const sideSpan='side-bracket',crossSpan='cross-bracket'

// x, z in viewer metres, nominal pin height above pavement and measured
// fittings. The final optional pair identifies an existing surveyed post.
// eye is the drop to a small side bracket. gap separates two crossarms.
// Lamp dimensions are the drop from the pins and reach to the fitting.
const posts=[
  [16799.2,4515.2,8.9,{gap:2.27,lamp:[.26,2.17]}],
  [16827.5,4495.5,8.5,{gap:1.96,stub:2.38,lamp:[.28,2.12]},16827.6,4495.8],
  [16854.9,4475.9,8.8,{gap:1.43,stub:1.95},16855.6,4474.8],
  [16882.5,4456,8.7,{gap:1.98,lamp:[.19,2.35]},16881.5,4455.7],
  [16912.6,4434.2,8.6,{gap:1.54},16911.5,4433.6],
  [16937.6,4415.9,8.8,{gap:1.27,lamp:[2.59,1.71]},16937.4,4416.6],
  [16964.8,4397,8.5,{gap:1.26},16965.4,4396.2],
  [16987.1,4384.1,8.6,{gap:1.42}],
  [16814.1,4487.5,7.3,{eye:1.05,coat:2,arm:[.81,-.59]}],
  [16833,4473.9,7.1,{eye:1.08,arm:[.81,-.59]}],
  [16859.4,4454.9,6.6,{eye:1.11,arm:[.96,.29]}],
  [16896.5,4427.7,6.7,{eye:1.13,coat:1.6,arm:[.81,-.59],box:true}],
  [16907.7,4419.2,7.9,{reach:1.37,bend:1.24,panel:[16907.4,4418,'PW 17',4.61]}]
]
// Each new span is written to both intersected sheets. Keep the original
// runs from 1 to 4 and 5 to 6. Shallow drops can change sag by strand.
const spans=[
  [0,1],[4,5],[6,7],
  [8,9,sideSpan],[9,10,sideSpan],[10,11,sideSpan,[.63,1.13,1.29,1.63]],
  [8,1,crossSpan,[.82,.9,.95,.99]],[10,2,crossSpan,[.87,.98,1.03,1.05]],
  [11,4,crossSpan,[.47,.54]]
]

const keyOf=([x,z])=>Math.floor(x/1200)+'_'+Math.floor(z/1200)
const pages=new Set(posts.map(keyOf))
export function bracketSurvey(sheet,key,overhead){
  if(!pages.has(key))return
  const [i,j]=key.split('_').map(Number)
  const local=(x,z)=>[Math.round(10*x)-12000*i,Math.round(10*z)-12000*j]
  const point=([x,z])=>local(x,z)
  for(const record of posts){
    const [x,z,h,detail,oldX,oldZ]=record
    const [u,v]=local(x,z)
    if(oldX!==undefined){
      const [a,b]=local(oldX,oldZ)
      for(const [k,,tag,line] of sheet.l){
        if(k!==15||tag!==overhead)continue
        for(let m=0;m<line.length;m+=2)if(line[m]===a&&line[m+1]===b){
          line[m]=u;line[m+1]=v
        }
      }
      if(keyOf(record)!==key)continue
      const p=sheet.p.find(([k,m,n,,tag])=>k===15&&m===a&&n===b&&tag===overhead)
      if(p){
        p[1]=u;p[2]=v;p[3]=Math.round(h*10);p[5]=detail
        continue
      }
    }
    if(keyOf(record)===key)sheet.p.push([detail.panel?4:15,u,v,Math.round(h*10),'measured-post',detail])
  }
  for(const [a,b,tag=overhead,sags] of spans){
    if(keyOf(posts[a])!==key&&keyOf(posts[b])!==key)continue
    sheet.l.push([15,0,tag,[...point(posts[a]),...point(posts[b])],sags])
  }
}
