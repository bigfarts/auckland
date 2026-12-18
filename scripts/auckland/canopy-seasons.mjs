// Recreate the distant stand table from the same effective AKV2 tree
// records as the worker, without recomputing street tree positions.
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {amendedCanopy} from '../../src/auckland/canopy-changes.js'
import {groves,pages,treePage,loadChanges,seasonalTable} from './canopy-tables.mjs'

const changes=loadChanges(),season=seasonalTable()
for(const id of pages)season.record(id,amendedCanopy(treePage(id),changes))
writeFileSync(process.argv[2]||join(groves,'seasons.bin'),season.finish())
