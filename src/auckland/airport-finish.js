import {origin} from './airport-plan.js'

// Uses the existing hardstand mask, including the fine moving paint
// sheet. The two channels left free for paving seams and colour are
// linear, so their ratios survive mipmaps and antialiased stroke edges.
// Decks using this palette have E9 green at rest. Red is stripe coverage,
// green its hue and blue the binder material and tyre contamination.
export const deck={
  concrete:'#00e9bf',tar:'#00e9ff',old:'#00e9b4',rubber:'#00e985',
  white:'#25fdbf',amber:'#25ddbf',red:'#25c9bf',green:'#25e9bf',blue:'#25f2bf',
  roadWhite:'#25fdff',roadAmber:'#25ddff',roadRed:'#25c9ff'
}

// Slab axes are independent of the clearway and of the paint drawing
// code. Additional paved sites can use their own civil survey frame.
export const deckLayouts=[
  {origin,rect:[-1960,-210,1850,1000],joint:[5.272,5.81]},
  // Bledisloe to Fergusson. The quays already have separate slab axes
  // for the north, west and inner aprons. Only opt into paint here.
  {origin:[2680,-1410,0],rect:[-783,-450,798,471]},
  // Public mobility bays beside the Fickling Convention Centre.
  {origin:[476,5732,0],rect:[-8,-15,9,15]},
  // Drury mobility bank, aisle crossings and cross-hatched islands.
  {origin:[17504.2,27884.6,.25819288],rect:[-.24,-79.44,140.12,1.83]},
  // Maungawhau road thresholds, mobility spaces and upper approach.
  {origin:[1188,2173,0],rect:[-67,-111,70,111]},
  {origin:[1184,2345,1.055],rect:[-61,-11,64,20]},
  // 35 Landing Drive. Two opposed mobility rows and the tactile pads.
  {origin:[1467.51,14698.917,-.312606985],rect:[-7,-65,7,-24],joint:[4.26,4.43]},
  // Yellow mobility stencils at the Mahunga Drive factory.
  {origin:[3776,9766,0],rect:[-4,-5.5,4,5.5]}
]
