import {openingFrame} from './panorama.js'

// Just camera positions in survey coordinates. They pass through the same
// loader, proximity rules and lighting as an arbitrary map selection.
const places=[
  ['Picton Street','Freemans Bay',[-231.21135,-54.90023,-1.1706,-0.007]],
  ['Alma Street','Northcote Point',[-105.4,-3563.13,-1.693,.104]],
  ['Dominion Road','Mount Eden',[-186.37,2992.6,2.869,.039]],
  ['New Lynn Station','New Lynn',[-5876.223,5705.295,1.368,-.07]],
  ['Church Street','Devonport',[4703.778,-3179.5806,.2596,.0427]],
  ['Harbour Bridge','Waitematā Harbour',openingFrame],
  ['Downtown Ferry Terminal','Pier 2 · Auckland Central',[1568.09,-1562.57,2.91,-.028]],
  ['Selwyn Road','Cockle Bay',[16493.6954,4571.8179,2.2089,.0656]],
  ['Auckland Airport','International Terminal',[2690.38803,16470.16401,3.04045,.156]]
]
export const viewpoints=places.map(([name,sub,pose])=>({name,sub,pose}))
export const locations=viewpoints.map(p=>p.pose)
export const asPlace=({name,sub,pose:[x,z,...pose]})=>({name,sub,x,z,pose})
