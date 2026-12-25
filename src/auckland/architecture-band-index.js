// This inventory retains each row's own fitted roof and archived span.
// Only photographic observations on the matching registered wall enter it.
import {bandPages as straight,bandSpans as spans} from './architecture-band-data.js'
import {bandPages as crossing,bandSpans as crossSpans} from './architecture-cross-data.js'
import {bandPages as detached,bandSpans as detachedSpans} from './architecture-frontage-data.js'
import {bandPages as verandas,bandSpans as verandaSpans} from './architecture-veranda-data.js'
import {bandPages as covered,bandSpans as coveredSpans} from './architecture-covered-row-data.js'
import {bandPages as patio,bandSpans as patioSpans} from './architecture-patio-pitch.js'
export const bandPages={...straight,...crossing,...detached,...verandas,...covered,...patio}
export const bandSpans={...spans,...crossSpans,...detachedSpans,...verandaSpans,...coveredSpans,...patioSpans}
