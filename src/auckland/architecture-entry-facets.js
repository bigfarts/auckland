import {facadeModel} from './architecture-primary.js'

// A new roof survey does not locate a doorway or the floor at a landing.
// Bind only the pitch arrays from the checked entry review. A stale
// footprint cannot inherit the marker because its planes won't apply.
const retained=new WeakSet()
export function markEntryPitch(pitch){
  retained.add(pitch)
}
export function markEntryPage(page){
  if(page)for(let k=2;k<page.length;k++)markEntryPitch(page[k][3][12])
  return page
}

export function entranceModel(m){
  return retained.has(m.r[12])?facadeModel(m):m
}
