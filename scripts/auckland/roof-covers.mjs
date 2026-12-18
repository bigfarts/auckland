// Visual survey of isolated roof returns in LINZ layer 121752, Auckland
// Council / Aerial Surveys 2024–25, CC BY 4.0.
// https://data.linz.govt.nz/layer/121752-auckland-0075m-urban-aerial-photos-2024-2025/
//
// Each observation is a 92 px (6.9 m) window in the native 7.5 cm RGB
// orthophoto, before any downsampling. With u,v in dm and shift in 25 cm,
// centre at E=1756000+1200*i+.1*u-.25*shift[0] and
// N=5919600-1200*j-.1*v+.25*shift[1]. Keep the same order as measured().
// The key covers the unedited plan, heights and image registration.
// A change to any of these leaves the whole group in survey-only form.
//
// r = round cap (optional common diameter in dm), R = wide 14 dm cap,
// t = small weathered metal cowl, w = closed rectangular lid, . = unknown.
// x = no discrete unit. These are roof or translucent panel seams, seen
// both as continuous lines on the roof and at native pixel resolution.
const observations=new Map([
  [-180306514907,[1817108249,'wwwwwww']],
  [-1213499611,[734262042,'rrrrrr',11]],
  [-1090635257,[270831312,'rrrxrrrr',11]],
  [-814853172,[1519439891,'wwww']],
  [-755813732,[1904136444,'wwwww']],
  [3679819,[3756508323,'..w.w......w']],
  [3707304,[959879104,'ww....']],
  [3714075,[4114329172,'ww.wxx.']],
  [3714698,[3279946605,'rrw']],
  [3724859,[370038343,'r.rr']],
  [3773135,[920766261,'x...']],
  [3788128,[3329758330,'....w....w']],
  [3788300,[1628553650,'wwwwwwwwww']],
  [3788309,[1854680953,'...w..w.']],
  [3788326,[686738372,'..r.',11]],
  [3788678,[1185860325,'w...']],
  [3805023,[3068129430,'w.w']],
  [3824425,[3744063794,'ww..r']],
  [3854163,[4193988778,'.r.']],
  [3882228,[568926296,'wwwwwwwww']],
  [3952308,[1626344101,'rww']],
  [3958931,[2384956015,'wrrr']],
  [3974693,[3473228545,'ww.xx']],
  [3994781,[3232594921,'ww.rw']],
  [3994857,[287200743,'.rrrr']],
  [4013460,[1450727619,'w.ww']],
  [4013462,[3489547787,'....r.r']],
  [4015959,[177906117,'t.ttt.ttt']],
  [4021463,[1456314394,'ww.w.']],
  [4038300,[1218283481,'.ww.ww.ww..']],
  [4050517,[1930219835,'...w']],
  [4051212,[3843820318,'www.ww']],
  [4059572,[552038866,'rrrrrw..',10]],
  [4059614,[1777500424,'rrrrwr',10]],
  [4059971,[1492227845,'wwwwwww']],
  [4059972,[1581657533,'..tt']],
  [4064886,[1189707664,'.....tww.w']],
  [4072060,[122260934,'.w..']],
  [4072576,[3714206166,'rrr',9]],
  [4080002,[2316457984,'ww.']],
  [4088630,[2488971951,'..www.www.www...']],
  [4090924,[3771833575,'wwt.wwr.']],
  [4094623,[598052309,'r...r..']],
  [4101089,[2104772706,'rrrrrrrrrrrrrrr',12]],
  [4111717,[491767693,'RRRRRR...wwR']],
  [4123696,[845627830,'rw.w',20]],
  [4124532,[1753580101,'rrrrrrrrrrrr',11]],
  [4137205,[4282562255,'RRr']],
  [4137768,[2590628918,'rrrrr',10]],
  [4154137,[1199167901,'wwwwwwww']],
  [4154213,[3098938390,'xxxx']],
  [4162147,[3961293087,'...w.']],
  [4162191,[1098421652,'.wr.rrr',8]],
  [4678911,[2564356200,'x.....']],
  [4985246,[1103614163,'rr..',7]],
])

export function roofCovers(id,units,shift){
  const entry=observations.get(id)
  if(!entry||!units)return [units]
  const [original,shapes,diameter]=entry
  let hash=2166136261
  for(const value of [...units,...shift])hash=Math.imul(hash^value,16777619)
  if((hash>>>0)!==original||shapes.length*5+1!==units.length)return [units]
  const fitted=[units[0]]
  let covers=''
  for(let j=0;j<shapes.length;j++){
    const kind=shapes[j]
    if(kind==='x')continue
    const k=1+5*j
    const size=kind==='t'?8:kind==='R'?14:kind==='r'?diameter:0
    fitted.push(units[k],units[k+1],size||units[k+2],size||units[k+3],units[k+4])
    covers+=kind==='R'?'r':kind
  }
  return covers.length?[fitted,/[^.]/.test(covers)?covers:null]:[]
}
