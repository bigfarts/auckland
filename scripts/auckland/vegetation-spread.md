# Roadside crown widths

This offline check compares foliage at walking distance with the LINZ
Auckland 2024 one metre first-return surface. The source files are the
13 complete DSM grids and the supplementary blocks listed in
[the roof survey](roof-primary.md). See [credits](../../public/credits.txt)
for the CC BY 4.0 attribution. No point-cloud or photograph download
is required for this check.

Run from the repository root with Node, Python, NumPy and Rasterio.
Use a temporary working directory for the three intermediate files.
The complete grids go in `DSM`. Set `BLOCKS` to the existing range cache
or omit the option to process only the complete grids.

```sh
node scripts/auckland/vegetation-spread-rows.mjs > "$WORK/trees.jsonl"
python3 scripts/auckland/vegetation-spread.py "$WORK/trees.jsonl" "$DSM" "$WORK/chips.bin" --blocks "$BLOCKS"
node scripts/auckland/vegetation-spread-fit.mjs "$WORK/chips.bin" > "$WORK/fitted.jsonl"
node scripts/auckland/vegetation-spread-pack.mjs "$WORK/fitted.jsonl" > "$WORK/spread.js"
diff -u src/auckland/vegetation-spread-data.js "$WORK/spread.js"
node test/vegetation-spread.mjs --all
```

A broad peak over a driveway can merge several trees and a hedge.
The first pass selects anonymous broadleaf peaks close to ordinary
roads. The second pass fits the walk's existing instance, including its
clearance cuts, to its local ground height. Each cell receives the top
of the projected leaf vertices. Cells over a building, nearer a competing
peak or substantially above this tree are excluded. Tests compare both
occupied cells and the absolute error in the upper surface, clipped to
one tree height. The two candidate width factors are 0.9 and 0.8.
Each must improve both tests in the fitting and confirmation bins.

The split uses the world metre cell with column x and row z. The
remainder of x + 3z modulo 5 selects fitting bins 0 through 2,
confirmation bin 3 or evaluation bin 4. The last bin is used only to
report results. These are checks within the same survey that located
the original peaks. Nearby cells are correlated.

In the recorded pass, 3,793 crowns qualified. Their evaluation cells
had 28,714 footprint disagreements before fitting and 18,677 after.
Pooled intersection over union rose from 0.592 to 0.669. The number
of disagreements fell for 3,138 trees, rose for 256 and was unchanged
for 399. The algorithm improves oversized projected foliage in aggregate.
It cannot identify species or locate hidden trunks from first returns.

The browser consumes only eight bytes per accepted stem before encoding.
Records contain a 2 cm position within the sheet, a quarter-metre height,
two decimetre radii, the original form and the chosen contraction.
The walking and regional packets use the same correction. Previously
measured specimens, unresolved cases and the distant stand surface retain
their original dimensions. The correction leaves stem position, height,
lean, seasonal family and number of leaves unchanged. It also contracts
the corresponding estimated trunk diameter and contact footprint.
