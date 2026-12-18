// Old Arts, 22 Princes Street. Axes and stone heights follow the 2024
// campus point cloud and university-clock.js. The University archive
// shows separate uplighting of the lower crown and the upper octagon.
// The warm white hue and evening schedule are representative.
import {worldPoint,glennFrame} from './university-glenn-plan.js'
import {knee,turn,rise} from './night-lamps-chevron.js'

const theta=.36765,c=Math.cos(theta),s=Math.sin(theta)
export function campusWash(site){
  const u=11.42,v=-.445
  const x=1743.1+c*u-s*v,z=-683.85+s*u+c*v
  site(x,z,56.21,-theta-Math.PI*.5,8,19.18,31.245,19.18)
  site(1743.1-c*3.721+s*.412,-683.85-s*3.721-c*.412,46.046,
    -theta-Math.PI*.5,9,9.896,8.96,10.21)
  const entrance=Math.PI-.94133
  site(1852.735+3.647*Math.sin(entrance),-725.825+3.647*Math.cos(entrance),37.11,
    entrance,10,8.926,5.512,9.41)
  const [a,b]=worldPoint(6,11)
  site(a,b,29.287,-glennFrame[2],11,58.27,14.625,54.68)
  site(1877.376,-375.541,29.076,-Math.PI*.5,12,37.81,11.948,16.94)
  const [d,e]=worldPoint(-31.264,-20.287)
  site(d,e,24.581,-glennFrame[2]-Math.PI*.5,13,26.031,7.24,15.33)
  site(knee[0]+1.728*Math.cos(turn),knee[2]-1.728*Math.sin(turn),knee[1]-4.654,
    turn,14,4.683,rise+4.744,2.208)
}
