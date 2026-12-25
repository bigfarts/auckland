import {teamBank} from './streetscape-team-bank.js'
import {publicSteps} from './streetscape-public-steps.js'
import {survey,junctions} from './streetscape-survey.js'
import {signposts} from './streetscape-signs.js'
import {utilities} from './streetscape-power.js'
import {pocketPlanting} from './streetscape-pockets.js'
import {boundaries} from './streetscape-fronts.js'
import {furniture} from './streetscape-furniture.js'
import {domainArt} from './streetscape-domain-art.js'
import {streetMonuments} from './streetscape-monuments.js'
import {bluestone} from './streetscape-albert.js'
import {forkSigns} from './streetscape-gantries.js'
import {underpasses} from './streetscape-underpasses.js'
import {siloPlaza} from './streetscape-plaza.js'
import {workshopBarrier} from './quay-workshop-paint.js'
import {ballStops} from './streetscape-ball-stops.js'
import {hockeyGoals} from './streetscape-hockey.js'
import {fieldEquipment} from './streetscape-field-kit.js'
import {sportsGrounds} from './streetscape-court-kit.js'
import {riverheadPlay} from './streetscape-riverhead.js'
import {campusPaths} from './university-levels.js'
import {campusLampPosts} from './night-lamps-campus.js'
import {princesDetail} from './streetscape-princes-side.js'
import {campusStreet} from './streetscape-campus.js'
import {campusQuad} from './streetscape-campus-quad.js'
import {barrackWall} from './streetscape-barracks.js'
import {railways} from './streetscape-track.js'
import {station} from './streetscape-lynn-station.js'
import {levelCrossings} from './streetscape-crossing.js'

export function streetscape(b){
  const all=survey(b,b.level===2?24:31)
  if(b.level<2)all.nodes=junctions(b)
  signposts(b,all)
  utilities(b,all)
  furniture(b,all)
  boundaries(b,all)
  if(!b.level)pocketPlanting(b)
  streetMonuments(b)
  domainArt(b)
  bluestone(b)
  underpasses(b)
  forkSigns(b)
  siloPlaza(b)
  workshopBarrier(b)
  sportsGrounds(b)
  fieldEquipment(b)
  ballStops(b)
  hockeyGoals(b)
  teamBank(b)
  riverheadPlay(b)
  princesDetail(b)
  barrackWall(b)
  if(b.level<2){
    campusStreet(b)
    campusQuad(b)
    campusPaths(b)
    publicSteps(b)
    campusLampPosts(b)
  }
  railways(b)
  levelCrossings(b)
  station(b)
}
