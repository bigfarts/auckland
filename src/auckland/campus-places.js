// Public City Campus approaches. These are places to stand, independent
// of the cadastral centroids, and feed both search and the map. Angles
// are in the regional frame. Building codes follow the University map.
const sites=[
  ['University of Auckland','ClockTower','105','Princes Street',
    [1709.6538,-697.17371,-1.93845,.33523],'clock tower old arts building te whare wānanga o tāmaki makaurau'],
  ['General Library','General Library','109','Alfred Street',
    [1778.135,-542.133,1.069,.108],'university library'],
  ['Old Government House','Old Government House','102','Waterloo Quadrant',
    [1883.26277,-735.42751,1.87865,.138],'ogh staff common room'],
  ['Student Quad','Quad','','Alfred Street',
    [1702.029,-500.023,-2.54666,.142],'student commons quadrangle ausa'],
  ['Kate Edger Information Commons','Kate Edger','315','Symonds Street',
    [1788.1,-494.91,-2.98,.21],'keic kate edgar'],
  ['Sir Owen G Glenn Building','Business School','260','Grafton Road',
    [1924.77,-417.60,2.80424,.22],'oggb owen glenn business school'],
  ['Science Centre','Science Centre','302','Symonds Street',
    [1663.93,-262.6522,.0992,.324],'faculty of science'],
  ['Engineering','Engineering','405','Grafton Road',
    [1879.0521,-390.0285,1.8089,.336],'faculty of engineering'],
  ['Engineering Lecture Theatre 401-439','Lecture Theatre 439','401','Symonds Street',
    [1728.3569,-353.7169,-2.2707,.077],'colony lecture theatre engineering 439 neon foyer 22 symonds street'],
  ['Wellesley Street East Footbridge','Wellesley footbridge','','Albert Park',
    [1520.76,-409.85,-.216,.143],'wellesley bridge aut albert park crossing'],
  ['Symonds Street overbridge','Symonds crossing','','Wellesley Street East',
    [1647.77603,-258.83369,2.00682,-.048],'wellesley bridge tunnel underpass']
]

export const campusPlaces=sites.map(([name,caption,building,street,[x,z,...pose],names],i)=>{
  const campus=!!building||caption==='Quad'
  const sub=i===0?'City Campus · ClockTower · 105':building?'Building '+building+' · '+street:street
  const aliases=[names,caption,street,building?'B'+building:'',campus?'University of Auckland UoA City Campus':''].join(' ')
  return {name,sub,x,z,pose,marker:true,campus,caption,aliases,building,zoom:i===0?.839:1.39}
})

// Place symbols on actual public approaches, leaving the current road,
// selected pin, rail stops and controls priority. Labels and symbols are
// independently tappable parts of one destination.
export function campusSymbols(ctx,project,w,h,scale,mini,layout){
  if(scale<(mini?.53:.122))return
  placeSymbols(ctx,campusPlaces.filter((p,i)=>p.campus&&(!i||scale>=(mini?.55:.483))),project,w,h,scale,mini,layout)
}
export function placeSymbols(ctx,places,project,w,h,scale,mini,{reserve,hits,pick,font}){
  const icons=[]
  const r=mini?6.7:9.2
  ctx.save()
  for(const place of places){
    const [x,y]=project(place.x,place.z)
    const selected=place.name===pick?.name
    if(x<r+3||x>w-r-3||y<r+3||y>h-r-3)continue
    if(!selected&&!reserve(x,y,r+3,r+3))continue
    icons.push({place,x,y,selected})
    if(!mini)hits?.push({place,x,y,r:r+5.4})
    if(selected)continue
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(r,r)
    ctx.fillStyle=place.memorial?(mini?'#efdbbc':'#805537'):(mini?'#b7d4fc':'#385887')
    ctx.strokeStyle=mini?'#202f42':'#fff'
    ctx.lineWidth=.172
    ctx.beginPath()
    ctx.arc(0,0,1,0,Math.PI*2)
    ctx.fill();ctx.stroke()
    ctx.fillStyle=mini?'#202f42':'#fff'
    if(place.symbol==='lamp'){
      ctx.fillRect(-.066,-.554,.132,1.034)
      ctx.fillRect(-.401,-.271,.802,.102)
      ctx.fillRect(-.252,.416,.504,.165)
      for(let i=-1;i<2;i++){
        ctx.beginPath()
        ctx.arc(i*.416,i?-.107:-.455,.187,0,Math.PI*2)
        ctx.fill()
      }
      ctx.restore()
      continue
    }
    if(place.memorial){
      ctx.beginPath()
      ctx.moveTo(-.23,.234);ctx.lineTo(-.151,-.437);ctx.lineTo(0,-.665)
      ctx.lineTo(.151,-.437);ctx.lineTo(.23,.234);ctx.closePath();ctx.fill()
      ctx.fillRect(-.33,.233,.66,.134)
      ctx.fillRect(-.521,.431,1.042,.129)
      ctx.restore()
      continue
    }
    ctx.beginPath()
    ctx.moveTo(-.81,-.205);ctx.lineTo(0,-.597);ctx.lineTo(.81,-.205);ctx.lineTo(0,.18)
    ctx.closePath();ctx.fill()
    ctx.beginPath()
    ctx.moveTo(-.47,.074);ctx.lineTo(0,.314);ctx.lineTo(.47,.074);ctx.lineTo(.47,.379)
    ctx.quadraticCurveTo(0,.647,-.47,.379)
    ctx.closePath();ctx.fill()
    ctx.fillRect(.61,-.172,.092,.53)
    ctx.restore()
  }
  ctx.font=(mini?'600 10.5px ':'600 12px ')+font
  ctx.textBaseline='middle'
  ctx.textAlign='center'
  ctx.lineJoin='round'
  ctx.lineWidth=mini?3:3.75
  ctx.strokeStyle=mini?'#142b33':'#f9f9f5'
  ctx.fillStyle=places[0]?.memorial?(mini?'#f5e3c9':'#6c462d'):(mini?'#c6dffa':'#274873')
  let count=0
  icons.sort((a,b)=>Number(b.selected)-Number(a.selected))
  for(const {place,x,y} of icons){
    if(mini&&count>0)break
    const label=place.memorial||scale>=.483?place.caption:place.name
    const l=ctx.measureText(label).width*.5+3
    const gap=r+4
    for(const [a,b] of [[x+gap+l,y],[x-gap-l,y],[x,y-gap-7],[x,y+gap+7]]){
      if(a<l+2||a>w-l-2||b<10||b>h-10||!reserve(a,b,l,8))continue
      ctx.strokeText(label,a,b)
      ctx.fillText(label,a,b)
      if(!mini)hits?.push({place,x:a,y:b,w:l,h:10})
      count++
      break
    }
  }
  ctx.restore()
}
