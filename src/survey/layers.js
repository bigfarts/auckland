// Colours pair a bright line for imagery with a dark line for pale maps.
const mint=['#86eed1','#097763'],sky=['#83cfff','#246896'],apricot=['#ffc187','#ac5e1e']
const rose=['#ff918b','#b94243'],ash=['#e6e4df','#746f69']
export const layers={
  laser:{title:'Laser survey',key:e=>e.state,items:{
    edges:['Height and edges',...mint],volume:['Height detected',...sky],
    mixed:['Mixed readings',...apricot],low:['Little height',...rose],sparse:['Too few readings',...ash]
  }},
  outline:{title:'LINZ outlines',key:e=>e.agreement,items:{
    close:['Close match',...mint],different:['Outline differs',...apricot],
    invalid:['Invalid source',...rose],unknown:['No comparison',...ash]
  }},
  roof:{title:'Roof geometry',key:e=>e.roof,items:{
    stepped:['Stepped levels',...mint],fitted:['Fitted slopes',...sky],modelled:['Modelled form',...ash]
  }},
  street:{title:'Façade evidence',key:e=>e.windows?'observed':e.walls||e.open?'surface':e.finish?'mapped':'none',items:{
    observed:['Windows from photos',...mint],surface:['Exterior from photos',...sky],
    mapped:['Mapped finish',...apricot],none:['No linked record',...ash]
  }}
}
export const pending=['Loading records',...ash]
export const noCheck=['No matching record',...ash]
export function style(layer,e){
  return e&&layer.items[layer.key(e)]||noCheck
}
