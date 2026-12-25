// 13 Mahunga Drive. The 2017 remnant sits inside the footprint of
// the current warehouse. The office steps back under its upper floor.
import {depotSite} from './architecture-depot-plan.js'

export const axis=[3751,9799.7,Math.atan2(-10.91,43.89)+.038]
export const l=5.16,t=8.96,r=43.89,d=37.19,ridge=23.06,cap=16.835
export const top=(x,z)=>cap-.06721*Math.abs(z-ridge)
export const dock=(x,z)=>13.829-.0669*z
export const office=(x,z)=>10.209+.0745*x+.00086*z
export const screen=[[r,20.64],[r,d],[51.72,d],[50.02,20.64]]
export const lobby=[[r,22.11],[r,d],[51.22,d],[49.66,22.11]]
export const mahunga=depotSite({
  i:3,j:8,axis,stamp:3052566438,counts:[57535,76185],
  former:[[4161649,157090640,null,[40882,22,1712479128]]],
  routes:[[603069306,3224974887],[603069311,826489545],[613114609,4043785899],
    [1428432986,2502840415],[1428432987,61479319],[1511159898,3153411879]],
  cuts:[[54.32,11.24,60.83,10.46,3.68]],
  units:[{
    id:-329287762,base:6.5,eave:15.89,peak:cap+.063,tone:0xe6e5df,
    trace:[[l,t],[l,d],lobby[2],lobby[3],lobby[0],[r,t]],
    yards:[[[4.48,-3.84],[4.48,9.19],[43.65,9.19],[43.65,22.22],[49.66,22.22],
      [50.42,21.26],[49.92,19.78],[49.92,16.76],[50.68,15.67],
      [54.76,15.27],[56.23,14.73],[60.91,15.26],[59.54,5.31],
      [54.02,7.79],[50.61,7.91],[48.19,5.32],[47.84,-3.84]],
      [[50.05,21.76],[49.39,22.12],[51.08,35.67],[52.2,35.33],[50.77,21.77]]],
    // Keep the narrow left-hand bay vacant. Its centre fails the
    // generic wall and vegetation clearances.
    bays:[[48.44,18.37,2.56,0,1]]
  }]
})
export const point=mahunga.point
