// The calendar belongs to the Auckland observer. In particular 1 January
// begins thirteen hours earlier than the UTC date embedded in a share link.
export function canopyDay(date){
  const [year,month,day]=date.split('-').map(Number)
  return (Date.UTC(year,month-1,day)-Date.UTC(year,0,0))/86400000
}

// Earliest fall is day 112 minus the maximum 13-day tree offset.
// At most 74 days on the ground after the last fall on day 169+13.
export const fallenLeavesVisible=day=>day>=99&&day<256

// Use the same deciduous population for canopy loss and the carpet
// below. The coastal flowering forms keep their leaves in winter.
export function seasonalFamily(form){
  const kind=form.startsWith('road-')?form.slice(5):form
  return kind==='lime'||kind==='trailing'?2:kind==='poplar'?3:
    kind==='young'||kind==='standard'||kind==='verge'?4:
    kind==='plane'||kind==='avenue'||kind.startsWith('vault')?1:
    kind==='coast'||kind==='rock'?5:0
}

// Quantise in the same world frame as WGSL treePhase. Both the fallen
// leaves and the diffuse light grid need the same phase as the canopy.
const fract=x=>x-Math.floor(x)
const f=Math.fround
export function treePhase(u,v){
  const a=fract(f(Math.round(u*2)*f(.1031))),b=fract(f(Math.round(v*2)*f(.11369)))
  return fract(f(f(a*f(6.731))+f(b*f(8.731))))
}

// All deciduous cohorts are in the same state on these plateaus, even
// at the two extremes of the thirteen-day phase shift.
export function lightDay(day){
  if(!Number.isFinite(day)||day<=90||day>=343)return 46
  return day>=182&&day<=239?193:Math.floor(day)
}
