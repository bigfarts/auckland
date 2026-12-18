import {interchange,curvedRamp} from './station-transfer.js'

// Main street access is from the south side. The opposite edge has a
// narrow gate onto the existing rail crossing at the end of the yard.
export const strandLobby=5.154
export function strandAccess(connect){
  const {walk,end,floor}=interchange(connect,'The Strand')
  const open={rails:0},exit={...open,exit:1}
  const a=end(-74.93,-.073)
  walk(a,[-103.563,-.384,6.471],2.146,{rails:3,glass:false})
  walk([-103.584,-.386,6.47],[-112.379,.378,6.044],2.177,{...exit,rails:1})
  walk(end(75.246,-.062),[90.813,-.129,5.317],2.348,{glass:false})
  walk([90.739,-.129,5.319],[92.79,-.135,5.269],2.288,exit)
  walk([92.784,-.11,5.266],[92.81,2.649,5.291],2.274,exit)

  // Three entrances from the sill, kerb and parking apron.
  walk(end(-65.014,1.652,1),[-77.496,25.929,6.314],2.547,exit)
  walk(end(8.112,1.491,1),[-4.837,20.171,6.344],2.841,open)
  walk([-4.837,20.171,6.344],[-11.481,20.104,6.207],2.523,open)
  walk([-11.481,20.104,6.207],[-11.548,22.696,6.035],2.456,exit)
  walk([-4.837,20.171,6.344],[2.197,20.124,6.286],2.57,open)
  walk([2.197,20.124,6.286],[2.353,29.322,6.262],2.388,exit)
  walk([-11.481,20.104,6.207],[-56.084,19.799,6.412],2.415,open)
  walk([-32.037,19.921,6.329],[-31.843,26.965,6.213],2.42,exit)

  curvedRamp(walk,[end(88.841,1.132,1),[91.33,16.748,5.584],[95.43,17.04,5.449],
    [105.086,20.486,5.404],[115.529,21.196,5.276],[124.8,21.572,5.092],
    [130.496,21.891,4.974],[135.885,22.173,strandLobby]],2.282,{rails:0})
  walk([91.381,16.749,5.541],[92.783,14.067,5.338],2.371,exit)
  walk([131.941,27.293,4.776],[130.493,21.896,4.961],3.197,{exit:0,rails:0})
  walk([131.941,27.293,4.776],[134.769,27.303,5.084],2.826,exit)
  // The public entrance runs through the original glazed return
  // between the signal room and the check-in and cafe wing.
  const h=strandLobby
  floor(135.774,141.117,20.989,23.677,h,{l:true,r:true},{closed:true,indoor:true})
  floor(141.085,144.648,20.986,28.224,h,{l:true,b:true},{closed:true,indoor:true})
  floor(138.927,144.672,28.162,35.257,h,{a:[[141.06,144.656]],l:[[32.267,35.241]],r:true},{closed:true,indoor:true})
  floor(136.517,138.98,32.289,35.257,h,{r:true},{closed:true,indoor:true})
}
