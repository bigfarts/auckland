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
  return kind==='lime'?2:kind==='poplar'?3:
    kind==='young'||kind==='standard'||kind==='verge'?4:
    kind==='plane'||kind==='avenue'||kind.startsWith('vault')?1:
    kind==='coast'||kind==='rock'?5:0
}
