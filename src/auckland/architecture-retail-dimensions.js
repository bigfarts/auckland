// Metres along the actual outward facing wall, and NZVD2016 elevations.
// Plans, photo sources and uncertainty in scripts/auckland/retail-elevations.md.
// A shade length of zero indicates a plain recessed head.
export const shopWalls={
  '-944458570':{
    stamp:294333270,companion:-1585467823,
    base:15.7,edgeHeight:11.3,top:14.2,rows:[[21.31,23.037],[24.54,26.344]],
    body:0x873822,ground:0xe3d9c4,trim:0x303334,datum:20.54,
    edges:[
      // Te Oneroa Way, north to south. Four openings precede the
      // vertical panel, three follow it. Paired leaves under a fanlight.
      {width:38.52,shade:.677,blades:[7.506,16.195,24.398,31.459],drains:[9.012,27.856],
        upper:[[2.75,3.96,1],[4.63,5.83,1],[6.51,7.71,1],[9.24,15.72,9],
          [17.32,18.52,1],[19.25,20.45,1],[21.18,22.38,1],[23.11,24.31,1],
          [31.08,32.28,1],[33.01,34.21,1],[34.94,36.14,1]],
        panel:[27.89,30.38,20.689,27.507],
        shop:[[1.56,6.91,14.68,17.937,6],[9.74,15.08,15.166,18.357,6],
          [18.06,23.56,15.664,18.803,6],[25.36,27.716,16.05,18.862,2],[31.114,36.68,16.478,19.563,6]]},
      // The south gables overlook the return of the footpath canopy.
      {width:13.64,shade:0,ties:[.662,1.014,9.046,13.328],drains:[6.948],
        upper:[[.961,8.362,6]],shop:[[2.4,5.14,17.559,19.481,2,'fixed']]},
      // The back wall is not resolved in the two street photographs.
      // Retain an estimate, separately marked and without shop signs.
      {width:38.62,estimate:true,shade:0,
        upper:[[2.35,5.87,3],[8.91,13.11,4],[15.91,22.03,5],[25.37,29.57,4],[32.78,36.3,3]],
        shop:[[4.71,5.89,16.39,18.65,1,'service'],[32.95,34.28,14.984,17.485,1,'service']]},
      {width:13.74,shade:.828,drains:[6.97],
        upper:[[5.62,12.694,5]],shop:[[8.426,11.47,14.655,17.921,3,'fixed']]}
    ]
  }
}

// Use the source canopy edge to align a second slab across sloping ground.
// 'along' is the horizontal distance to the break measured from its start.
export const coverSteps={
  '-1585467823':{stamp:3808041560,edge:0,along:14.972,depth:.197,lower:19.55,upper:20.66,rim:0xe9e7df}
}
