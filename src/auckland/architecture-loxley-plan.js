// Two stacked apartment wings on the falling ground behind Tennyson
// Avenue. Way 1066063480 locates the group. Its southern volume is
// derived from the same way and the second roof, not a separate OSM ID.
// The pedestrian bridges cross the open court above standing height.
import {apartmentSite} from './architecture-apartment-site.js'

const rect=(u,v,x,z)=>[[u,v],[u,z],[x,z],[x,v]]
const id=-1066063480
const front=[[-.78,2.62],[-.78,10.65],[1.18,10.65],[1.18,16.18],
  [-.78,16.18],[-.78,22.92],[27.77,22.92],[27.77,2.62]]
const upper=[[-.78,4.58],[-.78,11.49],[1.31,11.49],[1.31,22.92],[17.41,22.92],
  [17.41,22.54],[24.18,22.54],[24.18,19.08],[27.77,19.08],[27.77,5.18],
  [24.9,5.18],[24.9,2.68],[20.54,2.68],[20.54,5.7],[18.92,5.7],
  [18.92,2.68],[11.33,2.68],[11.33,5.56],[9.71,5.56],[9.71,2.68],[2.12,2.68],[2.12,4.58]]
const rear=[[-.39,28.78],[-.39,41.42],[26.71,41.42],[26.71,28.78],
  [16.21,28.78],[16.21,26.78],[10.71,26.78],[10.71,28.78]]
const back=rear.map(([u,v])=>[Math.max(u,10.61),v])

// The upper two floors are set back at different heights. The vehicle
// shutter at grade is farther east than the west walls of the suites.
export const loxley=apartmentSite({
  name:'The Loxley',i:1,j:-6,axis:[2002.6,-6889.45,-27.06*Math.PI/180],
  stamp:2041563395,counts:[134742,177438],
  routes:[[7633156,1263444602],[1257632182,1316422352],[1416527429,3532328680]],
  former:[
    [3820328,2493009133,2276390574,[27563,72,1074739630]],
    [3820330,870076993,1663721592,[27689,22,1990951026]],
    [3820331,3118507010,1458469495,[27711,78,1612069781]],
    [3820332,747114408,2780644324,[27789,176,1376821527]],
    [-165245250597,552465327,3350954724,[134146,137,2091805029]]
  ],
  units:[
    {id,base:14.775,eave:26.815,peak:30.63,tone:0xe1e0de,levels:5,trace:front,
      tiers:[[26.815,rect(-.78,2.62,27.77,22.92)],[30.38,upper],[30.63,rect(12.6,13.01,15.69,16.64)]],
      walks:[rect(-4.5,10.54,1.31,16.29),rect(6.31,-5.03,7.71,2.82),rect(14.19,-5.08,15.81,2.82),
        rect(22.69,-5.12,24.15,2.82),rect(27.67,-5.12,29.27,15.68),rect(-.61,.77,27.71,2.71)]},
    {id:id-310000000000,parent:id,base:11.765,eave:23.905,peak:27.22,tone:0xc7c5c1,levels:5,trace:rear,
      tiers:[[23.905,rear],[27.22,back]],walks:[rect(-4.5,24.02,15.23,25.94),rect(10.75,22.85,13.21,26.89)]}
  ]
})
