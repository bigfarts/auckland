import {interchange} from './station-transfer.js'
import {flights,steelDeck} from './station-crossings.js'

export const mainLevels={Middlemore:16.769,Manurewa:34.632,'Sylvia Park':16.719,Pukekohe:67.188}
const glass={glass:true}
const open={l:true,a:true,b:true,r:true}
const steel={glass:false}
const bridge={panel:true,noPiers:true}

function middlemore(connect){
  const site=interchange(connect,'Middlemore')
  const {walk,steps,floor,end}=site
  const h=mainLevels.Middlemore
  // The main bridge over the third main has access from both station
  // forecourts and an intermediate stair on the rebuilt island.
  walk(end(9.693,-.747),[9.871,-4.593,10.495],2.609,{rails:0,exit:1})
  walk([9.793,-4.593,10.495],[11.943,-4.596,10.526],2.507,{rails:0})
  steps([11.943,-4.596,10.526],[19.164,-4.443,13.881],2.348,steel)
  floor(19.092,21.707,-5.71,1.926,13.881,{l:true})
  steps([19.143,.637,13.881],[14.764,.624,h],2.329,steel)
  floor(11.978,14.815,-.586,2.184,h,{r:true,a:true,b:true})
  steelDeck(site,[13.514,2.117,h],[13.367,13.716,h],2.914)
  floor(11.92,14.985,13.634,16.782,h,open)
  flights(site,end(4.43,-.137,1),[12.006,15.492,h],2.716,2)
  steelDeck(site,[13.346,16.709,h],[13.129,20.461,h],2.891)
  steelDeck(site,[13.129,20.461,h],[10.442,23.737,h],2.891)
  floor(8.953,11.958,22.954,25.995,h,open)
  flights(site,[11.901,24.556,h],[28.702,24.273,10.767],2.529,2,{exit:1})

  // Far end second footbridge reached along the two platform tails.
  const j=16.486
  walk(end(-83.732,.672),[-112.312,-.282,9.807],2.196,steel)
  walk(end(-84.707,-1.247,1),[-112.49,14.816,10.486],2.002,steel)
  flights(site,[-112.312,-.282,9.807],[-126.612,.029,j],2.127,2)
  floor(-129.074,-126.544,-1.187,1.387,j,{r:true,b:true})
  walk([-127.774,1.293,j],[-127.846,13.478,j],2.339,bridge)
  floor(-129.117,-126.562,13.389,15.972,j,{r:true,a:true})
  flights(site,[-112.49,14.816,10.486],[-126.61,14.715,j],2.041,2)
}

function sylviaPark(connect){
  const site=interchange(connect,'Sylvia Park')
  const {walk,steps,floor,end}=site
  const h=mainLevels['Sylvia Park']
  steps(end(28.297,-.177),[44.542,-.216,h],2.556,steel)
  floor(44.473,47.091,-1.563,1.376,h,{l:true,r:true,b:true})
  walk([45.879,1.294,h],[48.264,8.875,h],2.633,bridge)
  floor(47.379,50.038,8.712,11.161,h,{a:true,l:true,b:true,r:true})
  steps([49.972,9.921,h],[59.511,9.471,12.768],2.04,steel)
  floor(59.438,61.742,8.298,13.035,12.768,{l:true})
  steps([59.506,11.758,12.768],[52.413,11.839,9.274],2.062,steel)
  walk([52.413,11.839,9.274],[50.909,13.013,9.106],2.596,{exit:1,rails:0})
}

function manurewa(connect){
  const {end,steps,walk}=interchange(connect,'Manurewa')
  const h=mainLevels.Manurewa
  walk([-42.776,-26.054,32.401],[-42.184,-4.78,h],5.625,{exit:0,glass:false})
  walk([-42.184,-4.78,h],[-41.829,14.28,h],5.625,{glass:false})
  walk([-41.829,14.28,h],[-41.548,32.14,32.221],5.625,steel)
  walk([-41.548,32.14,32.221],[-41.549,37.522,31.221],5.538,{exit:1,glass:false})
  walk(end(-37.635,-2.259),[-37.617,-5.32,29.489],2.536,{rails:0})
  steps([-37.617,-5.32,29.489],[-38.012,-18.367,32.158],2.531,{...steel,exit:1})
  walk(end(-42.491,1.01,1),[-37.261,15.692,29.583],2.557,{rails:0})
  steps([-37.261,15.692,29.583],[-37.025,28.87,31.323],2.498,{...steel,exit:1})
  // Offset open ramps beside the two covered stair flights.
  walk(end(-33.94,-2.201),[-34.825,-6.913,29.753],2.473,{rails:0})
  walk([-34.825,-6.913,29.753],[-34.903,-14.1,31.417],2.484,steel)
  walk([-34.903,-14.1,31.417],[-35.191,-18.152,32.154],2.509,{exit:1,glass:false})
  walk(end(-39.067,1.126,1),[-34.086,17.817,29.579],2.321,{rails:0})
  walk([-34.086,17.817,29.579],[-33.94,23.928,30.661],2.302,{exit:1,glass:false})
}

function pukekohe(connect){
  const {walk,steps,end,floor}=interchange(connect,'Pukekohe')
  const h=mainLevels.Pukekohe
  const through={a:true,b:true}
  // The two islands are staggered. Each stair points away from the
  // main bridge and the lifts are on the opposite side from the stair.
  floor(35.581,39.272,-2.017,1.643,h,open)
  steps(end(19.104,-.211),[34.626,-.184,h],2.943)
  walk([34.626,-.184,h],[35.639,-.196,h],2.947,glass)
  walk([39.213,-.237,h],[49.034,-.327,h],2.973,glass)
  walk([37.487,1.561,h],[37.516,15.558,h],3.528,{noPiers:true})
  walk([37.451,-1.954,h],[37.456,-18.845,h],3.511,{noPiers:true})
  floor(35.572,39.291,-23.423,-18.781,h,open)
  walk([35.636,-20.262,h],[34.873,-20.208,h],2.462,glass)
  walk([39.211,-21.632,h],[40.902,-21.607,h],2.908,glass)
  steps(end(-30.51,-.514,1),[40.902,-21.607,h],2.911)
  // Western gate on Station Road at the top of the cutting.
  walk([37.437,-23.346,h],[37.388,-35.994,h],3.502,{noPiers:true})
  floor(35.481,39.152,-38.737,-35.931,h,{...through,r:true})
  steps([39.058,-37.371,h],[42.221,-37.374,65.299],2.419,{exit:1})
  // Eastern bus interchange. The stairs double back around the landing.
  floor(35.577,39.363,15.478,18.324,h,open)
  steps([39.295,16.953,h],[44.749,16.938,64.336],2.578)
  floor(44.691,47.636,15.485,24.205,64.336,{l:true})
  steps([44.762,22.731,64.336],[37.414,22.811,61.163],2.653)
  walk([35.824,22.658,61.16],[35.835,26.319,61.213],3.107,{exit:1,rails:0})
  walk([37.414,22.811,61.163],[33.754,22.464,61.156],3.025,{exit:1,rails:0})
}

export function mainLineAccess(connect){
  middlemore(connect)
  sylviaPark(connect)
  manurewa(connect)
  pukekohe(connect)
}
