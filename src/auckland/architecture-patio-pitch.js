// Fitted to the roof and ground echoes, with the run of glazing bars
// checked in the 2024 aerial. See scripts/auckland/patio-pitch.md.
// All heights are relative to the frame's archived ground datum.
const id=4100745
const recovered=[31,420,-48,50,-127,-112,106,-67,47,-140,-99,78,50,40,137,187,-90]
const old=[390,31,76,6580076,1,1,2]
const footprint=[11744,4062,11788,4073,11783,4090,11812,4097,11817,4080,
  11861,4091,11828,4226,11770,4212,11766,4226,11707,4211]
const r=[id,footprint,390,55,85,6580076,1,2,2]
const skyline=[id,footprint,390,55,85,5987939,1,2,2,[15526883,575,12]]
const west=[8.512157,.464799,0],rear=[2.25749,.00061,-.43401]
const sections={
  base:[14380.631,13605.856,.97070771,.24026347],levels:2,clearAprons:[0,2],
  roofs:[
    [[-6.58,6.64,-16.281,-3.055],[west,[8.562083,-.464799,0],
      [13.03155,0,.464799],[4.042598,0,-.464799]]],
    [[-6.58,.721,-17.65,-11.83],[west,[5.801146,-.464799,0]]],
    [[1.46,6.64,-3.78,-1.53],[rear,[5.5607,-.4176,0]]],
    [[-6.58,-1.39,-3.78,-1.53],[rear,[5.7943,.4654,0]]]
  ],
  joints:[[0,2,6.1,-3.61,1.477,-3.597],[0,3,-1.507,-3.612,-6,-3.61]],
  // A vertical cluster offset from the end of the garage wall. The
  // downpipe and its turn under the measured eave are interpretations.
  pipes:[[2,5.716,4.972,.546,5.372]],
  underlap:[],cover:{2:'archIron',3:'archIron'},
  // Back edge of each bank, including the recessed centre, followed
  // by the outer beam and the framing seen beneath the tilted sheet.
  lightRoof:{
    plane:[2.96961,-.00160,-.09118],ends:[-6.13,-1.52,1.46,6.26],
    from:[-1.63,-3.65,-1.63],bars:[-6.13,.729,17],to:1.905,
    seats:[-6.04,-1.56,1.54,6.16],metal:0xd9dcda,glass:0x5e656c
  },
  // The paved approach establishes the side and span of the garage.
  // Both opening widths and the pedestrian door position are estimates.
  approach:{lane:[282597417,3533251036,1546308673],door:[0,2.023,1.043],bay:[2,.054,4.87]}
}
const plan={id,before:2756871430,stamp:3915019879,
  original:[...old,'',[],[],null,[60,11790,4075,9,7,11],recovered],
  coarse:[...old,null,null,null,null,null,recovered],r,volumes:true,retainFinish:true,
  edge:[1,[0,1],[0,1],[0,2],2,2,0,3,3,[0,1,3]],sections}
export const bandPages={'11_11':{plans:[plan],drop:[]}}
// Only supersede this pre-existing recovered ridge on the packed sheet.
// Any other prior range or a changed survey keeps its own geometry.
const previous=[id,[11771,4240,11775,4223,11828,4237,11876,4060,11746,4026,11694,4219],
  390,31,81,5987939,1,1,2,[15526883,575,12],null,null,null,null,recovered]
export const bandSpans={'11_11':[225079,291561,[5690,82,3991256543,skyline,previous]]}
