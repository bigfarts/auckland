// Exact observed plans, including the prior AKV2 ownership. Coordinates
// are local dm. See scripts/auckland/pavilion-survey.md and public/credits.txt.
// © OpenStreetMap contributors, Auckland Council and LINZ.
const kiosk='Container in the Square Café'
// Footprint and ownership of the adjoining single-storey restaurant.
// The unmodified record keys both its original use and 2024 roof fit.
export const marketHost={
  stamp:37058045,span:[32768,131,1517057069],
  r:[4034183,[11315,9439,11280,9427,11266,9466,11090,9402,11131,9288,11307,9352,11294,9388,11328,9401],
    34,44,85,7896701,4,1,1]
}
export const pavilionPages={
  // The transparent roofs on the pedestrian area beside the Sentinel
  // are independent of the building and have a different edge pitch.
  '1_-7':{size:[118895,155991],sites:[{
    way:625058995,pad:3849148039,host:[-238804933,3834379437],neighbour:[3789294,3391740385],
    span:[117380,111,3833519263],
    before:1195376696,original:[175,37,45,7901582,1,1,1,'',[],[],[-80,15,10,42,54,86]],
    stamp:3577505435,
    r:[-165243322648,[8576,9636,8647,9754,8710,9717,8639,9599],176,39,45,0x87a399,11,1,0,'',[],[]],
    awning:{glazed:true,metal:0x828c8b,bays:2}
  },{
    way:625058995,pad:3849148039,host:[-238804933,3834379437],neighbour:[3789294,3391740385],
    span:[117682,126,920357697],
    before:3508551753,original:[176,37,45,8361108,1,1,2,'',[],[],[231,28,8,43,111,-18,29,7,21,124,25]],
    stamp:232970967,
    r:[-165243298821,[8391,9383,8462,9501,8525,9464,8454,9346],176,39,45,0x87a399,11,1,0,'',[],[]],
    awning:{glazed:true,metal:0x828c8b,bays:2}
  }]},
  '0_-1':{size:[89236,118104],sites:[{
    way:1089409204,pad:534257493,prior:true,span:[76904,166,4113201428],
    before:2589987168,original:[208,29,38,12226176,4,1,2,kiosk,[],[],[170,-20,11,-31,-25,72]],
    stamp:1560733393,
    r:[3972604,[11918,7476,11972,7427,11888,7337,11834,7386],208,30,42,0xc53636,4,1,1,kiosk,
      [],[],[188,23,12,83,120,5]],
    container:{edge:1,paint:0xc42432,lettering:'BAR & CAFE',width:4.48,bays:2}
  }]},
  '0_-2':{size:[43698,62178],sites:[{
    pad:1684674881,host:[marketHost.r[0],marketHost.stamp],span:[32899,54,2473184459],
    before:1799110220,original:[32,26,86,13026490,1,1,2],
    stamp:2866574373,
    r:[4034185,[11146,9217,11341,9286,11321,9342,11126,9273],32,29,36,0xd4c9c1,11,1,3,'',[],[]],
    awning:{bays:5,folds:6,shade:0xb8aea6,canvas:0xeee7e1,metal:0x494747}
  }]}
}
