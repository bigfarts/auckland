// Off-street parking on the surveyed shop aisles at Māngere, in the
// same wheel-contact and model scale system as other public bays.
// The compact occupancy string stores a model and orientation inferred
// for each space. Regenerate with scripts/auckland/waddon-parking.mjs.
import {bayPose,bayCar} from './parking-bay.js'
import {bayInSheet,waddonBays,byWaddon} from './streetscape-waddon.js'

const codes='DgMBAAQADAAFAwUGBQsAAQUFAA0GBgYLBQAEAAMAAwMAAAMFAQQMCQABBQMBAAAAAAAAAAAFAAADBQwAAAAAAAAADAQABAAJBAMDBQYDAAAFAQUBBAAAAwAABgAABAQAAAQABAADBQALDAAAAAwADAAAAAEDBAAAAAAABQwFBQADAAAGAwQDAQABAQMEBQYMAwYABgEMAAMAAAQGDAEFBgAGBgEMAQsOBgYFBQYEAAMOCQYMAwAFBQAABgQDBgABDQsGAAMOAAEAAQILBQUGAwAGAQQEBQMBBQYOBgYEAA4LBAABBAQEAQsEAwAGDgQFBAABBQEGBgANDgMGBQAAAAAEAAYABQ4ABgABAAAAAAAABgMJAAUAAAAECQEEAwEBBgMGBgAAAA0BDQUECwALAwsOAAU='
const pages=new WeakMap()
function selection(tile){
  // Six 14 mm steps away from the closed end of each bay.
  const hits=[],bits=atob(codes)
  let i=0
  for(const bay of waddonBays()){
    const code=bits.charCodeAt(i++)
    if(!code)continue
    hits.push(bayPose(tile,bayInSheet(tile,bay.frame),code-(6<<8)))
  }
  pages.set(tile,hits)
  return hits
}
export function* waddonParked(b){
  if(!byWaddon(b))return
  const tile=b.region.at(4167,12752)
  if(!tile)return
  for(const p of pages.get(tile)||selection(tile))if(b.covers(p.x,p.z))yield p
}

export function waddonCars(b){
  for(const p of waddonParked(b)){
    const car=bayCar(b,p)
    if(car)b.cars.push(car)
  }
}
