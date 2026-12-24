// Preload during survey replay. Keep earlier edits and exclude this
// generated overlay from the old walking geometry and occupied spans.
import {warehouseRanges} from '../../src/auckland/architecture-warehouse-data.js'
for(const key of Object.keys(warehouseRanges))delete warehouseRanges[key]
