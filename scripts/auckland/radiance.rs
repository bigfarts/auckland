//! Local diffuse transport for the Auckland walk. Two nested survey grids.
//! Each parallel ray is advanced in digital straight segments. The outgoing
//! value in a cell becomes the incoming value of the next cell, so the work
//! is linear in volume and angular resolution, independent of ray length.
//! The inner grid takes its boundary condition from the corresponding rays
//! on the outer grid. No camera depth, screen-space probes or read-back.
use std::arch::wasm32::*;
use std::cell::RefCell;
use std::f32::consts::PI;

const LIMIT: usize = 256;
#[inline(always)]
fn scale(c: v128, weight: f32) -> v128 {
    f32x4_mul(c, f32x4_splat(weight))
}
#[inline(always)]
fn dot(p: [f32; 3], v: v128) -> f32 {
    p[0] * f32x4_extract_lane::<0>(v)
        + p[1] * f32x4_extract_lane::<1>(v)
        + p[2] * f32x4_extract_lane::<2>(v)
}
#[inline(always)]
fn lerp(a: f32, b: f32, t: f32) -> f32 {
    a + t * (b - a)
}

#[derive(Clone, Copy)]
struct Sum {
    rgb: v128,    // incoming radiance and fraction of rays reaching sky
    moment: v128, // first directional moment, green-weighted
}
impl Sum {
    fn zero() -> Sum {
        Sum {
            rgb: f32x4_splat(0.),
            moment: f32x4_splat(0.),
        }
    }
}
struct Grid {
    n: usize,
    h: usize,
    pitch: usize,
    voxels: Vec<u32>, // linear albedo in the low 24 bits, opacity above it
    direct: Vec<f32>,
    radiance: Vec<v128>,
    energy: Vec<Sum>,
    rays: Vec<v128>, // one-cell apron on all six faces
    shell: Vec<(usize, usize)>,
}
impl Grid {
    fn new(n: usize, h: usize) -> Self {
        let count = n * n * h;
        let pitch = n + 2;
        Self {
            n,
            h,
            pitch,
            voxels: vec![0; count],
            direct: vec![0.; count],
            radiance: vec![f32x4_splat(0.); count],
            energy: vec![Sum::zero(); count],
            rays: vec![f32x4_splat(0.); pitch * pitch * (h + 2)],
            shell: Vec::with_capacity(2 * n * n + 4 * n * h + 16 * n),
        }
    }
    // Indices for a ghost cell and the containing cell in the coarser grid.
    // The two layers share the same centre and axes, X east, Z south, Y up.
    fn connect(&mut self, ratio: f32, above: usize) {
        self.shell.clear();
        let (p, h) = (self.pitch, self.h);
        let map = |i: usize, m: usize| -> usize {
            (m as f32 + ((i as f32 - 0.5) - m as f32) / ratio).floor() as usize + 1
        };
        let b = self.n / 2;
        for y in 0..h + 2 {
            for z in 0..p {
                for x in 0..p {
                    if x > 0 && x + 1 < p && z > 0 && z + 1 < p && y > 0 && y <= h {
                        continue;
                    }
                    let outer = (map(y, above) * p + map(z, b)) * p + map(x, b);
                    self.shell.push(((y * p + z) * p + x, outer));
                }
            }
        }
    }
    // Visibility for the *indirect* source term. Attenuation in vegetation
    // is exponential per metre. Direct highlights still use the mesh PCF.
    // Choose the major axis before interpolating from the previous plane.
    // Elevations below 45 degrees can otherwise give negative flux or
    // sample a row that has not yet been traversed.
    fn sunlight(&mut self, sun: [f32; 3], parent: Option<&Grid>) {
        let (n, p, h) = (self.n, self.pitch, self.h);
        let [x, z, y] = sun;
        let signed = |d: f32, stride: usize| {
            if d < 0. {
                -(stride as isize)
            } else {
                stride as isize
            }
        };
        let sx = signed(x, 1);
        let sz = signed(z, p);
        let sy = (p * p) as isize;
        let (x, z) = (x.abs(), z.abs());
        let (step, da, db, major, a, b) = if y >= x.max(z) {
            (sy, sx, sz, y, x, z)
        } else if z >= x {
            (sz, sx, sy, z, x, y)
        } else {
            (sx, sz, sy, x, z, y)
        };
        let (du, dv) = (a / major, b / major);
        // Travel through a partially covered cell is longer on an oblique
        // path. Tabulate Beer–Lambert transmittance per opacity class.
        let mut transmittance = [0.; 256];
        for (i, t) in transmittance.iter_mut().enumerate().take(250) {
            *t = (1. - i as f32 / 250.).powf(major.recip());
        }
        for &(i, j) in &self.shell {
            self.rays[i] = if let Some(grid) = parent {
                grid.rays[j]
            } else {
                f32x4_splat(1.)
            };
        }
        for y in (0..h).rev() {
            for lz in 0..n {
                let z = if sz > 0 { n - lz - 1 } else { lz };
                let k = ((y + 1) * p + z + 1) * p + 1;
                let start = (y * n + z) * n;
                for lx in 0..n {
                    let x = if sx > 0 { n - lx - 1 } else { lx };
                    let i = start + x;
                    let prev = (k + x) as isize + step;
                    let v = |d: isize| f32x4_extract_lane::<0>(self.rays[(prev + d) as usize]);
                    let flux = lerp(lerp(v(0), v(da), du), lerp(v(db), v(da + db), du), dv);
                    self.direct[i] = flux;
                    let t = transmittance[(self.voxels[i] >> 24) as usize];
                    self.rays[k + x] = f32x4_splat(flux * t);
                }
            }
        }
    }
    fn normal(&self, i: usize, x: usize, z: usize, y: usize, ground: bool) -> [f32; 3] {
        let n = self.n;
        let occurs = |j: usize| if self.voxels[j] >> 24 >= 250 { 1. } else { 0. };
        let diff = |p: usize, dim: usize, step: usize| -> f32 {
            let a = if p > 0 { occurs(i - step) } else { 1. };
            let b = if p + 1 < dim { occurs(i + step) } else { 1. };
            a - b
        };
        let w = if ground { 0.31 } else { 1. };
        let nx = diff(x, n, 1) * w;
        let nz = diff(z, n, n) * w;
        let ny = if ground { 1. } else { diff(y, self.h, n * n) };
        let inv = 1. / (nx * nx + nz * nz + ny * ny).max(0.1).sqrt();
        [nx * inv, nz * inv, ny * inv]
    }
    fn scatter(&mut self, sun: [f32; 3], solar: v128, previous: usize) {
        let n = self.n;
        let indirect = 1. / previous.max(1) as f32;
        for y in 0..self.h {
            for z in 0..n {
                for x in 0..n {
                    let i = (y * n + z) * n + x;
                    let cell = self.voxels[i];
                    let sum = self.energy[i];
                    self.energy[i] = Sum::zero();
                    if cell == 0 {
                        self.radiance[i] = f32x4(0., 0., 0., 1.);
                        continue;
                    }
                    let tag = cell >> 24;
                    let leaf = tag < 250;
                    let opacity = tag.min(250) as f32 / 250.;
                    let surface = self.normal(i, x, z, y, tag == 255);
                    let cosine = if leaf {
                        0.49
                    } else {
                        (surface[0] * sun[0] + surface[1] * sun[1] + surface[2] * sun[2]).max(0.)
                    };
                    let beam = scale(solar, self.direct[i] * cosine);
                    let previous_light = if previous == 0 {
                        // Stable residual for orders past the explicit bounce.
                        scale(
                            f32x4(1., 1., 0.96, 0.),
                            if leaf {
                                0.11
                            } else {
                                0.049 + 0.078 * surface[2].max(0.)
                            },
                        )
                    } else {
                        let m =
                            dot(surface, sum.moment) / f32x4_extract_lane::<1>(sum.rgb).max(0.0001);
                        let gain = if leaf {
                            0.94
                        } else {
                            (1. + 1.9 * m).clamp(0.14, 2.9)
                        };
                        scale(sum.rgb, indirect * gain)
                    };
                    let color = scale(
                        f32x4(
                            (cell & 255) as f32,
                            ((cell >> 8) & 255) as f32,
                            ((cell >> 16) & 255) as f32,
                            0.,
                        ),
                        opacity / 255.,
                    );
                    let source = f32x4_mul(color, f32x4_add(beam, previous_light));
                    self.radiance[i] = f32x4_replace_lane::<3>(source, 1. - opacity);
                }
            }
        }
    }
    // Monotone traversal makes every dependency available even for X-major
    // rays. Walk contiguous rows for all orientations, including +/- X.
    #[inline(always)]
    fn ray<const FORWARD: bool, const MAJOR: usize>(&mut self, dir: v128) {
        let (n, h, p) = (self.n, self.h, self.pitch);
        let dx = f32x4_extract_lane::<0>(dir);
        let dz = f32x4_extract_lane::<1>(dir);
        let dy = f32x4_extract_lane::<2>(dir);
        let dominant = dx.abs().max(dz.abs()).max(dy.abs());
        let mut moves = [0isize; LIMIT];
        let component = |d: f32, j: usize| -> isize {
            let q = d / dominant;
            ((j + 1) as f32 * q).round() as isize - (j as f32 * q).round() as isize
        };
        for (j, m) in moves
            .iter_mut()
            .enumerate()
            .take(if MAJOR == 2 { h } else { n })
        {
            *m = component(dx, j) + p as isize * (component(dz, j) + p as isize * component(dy, j));
        }
        for ly in 0..h {
            let y = if dy > 0. { h - ly - 1 } else { ly };
            for lz in 0..n {
                let z = if dz > 0. { n - lz - 1 } else { lz };
                let start = (y * n + z) * n;
                let offset = ((y + 1) * p + z + 1) * p + 1;
                let plane = if MAJOR == 2 { ly } else { lz };
                for lx in 0..n {
                    let x = if FORWARD { lx } else { n - lx - 1 };
                    let i = start + x;
                    let id = offset + x;
                    let incoming = self.rays
                        [((id as isize) + moves[if MAJOR == 0 { lx } else { plane }]) as usize];
                    let source = self.radiance[i];
                    let t = f32x4_extract_lane::<3>(source);
                    self.rays[id] =
                        f32x4_add(f32x4_replace_lane::<3>(source, 0.), scale(incoming, t));
                    let acc = &mut self.energy[i];
                    acc.rgb = f32x4_add(acc.rgb, incoming);
                    acc.moment =
                        f32x4_add(acc.moment, scale(dir, f32x4_extract_lane::<1>(incoming)));
                }
            }
        }
    }
    fn trace(&mut self, dir: v128, sky: v128, parent: Option<&Grid>) {
        if let Some(coarse) = parent {
            for &(i, j) in &self.shell {
                self.rays[i] = coarse.rays[j];
            }
        } else {
            for &(i, _) in &self.shell {
                self.rays[i] = sky;
            }
        }
        let dx = f32x4_extract_lane::<0>(dir);
        let z = f32x4_extract_lane::<1>(dir).abs();
        let y = f32x4_extract_lane::<2>(dir).abs();
        if y >= z && y >= dx.abs() {
            self.ray::<true, 2>(dir)
        } else if z >= dx.abs() {
            self.ray::<true, 1>(dir)
        } else if dx <= 0. {
            self.ray::<true, 0>(dir)
        } else {
            self.ray::<false, 0>(dir)
        }
    }
    // The last set of digital rays leaves speckles where only a few
    // directions see daylight under an eave. Reconstruct the fine sky
    // and colour integrals together, before dividing by the green sum.
    // Only adjacent empty cells can exchange energy. Keep beam visibility
    // separate so the contact shadows retain their exact boundaries.
    #[inline(always)]
    fn nearby(&self, i: usize, source: &[Sum]) -> Sum {
        let n = self.n;
        let plane = n * n;
        let centre = source[i];
        let x = i % n;
        let z = i / n % n;
        if self.voxels[i] != 0
            || i < plane
            || i >= self.energy.len() - plane
            || x == 0
            || x + 1 == n
            || z == 0
            || z + 1 == n
        {
            return centre;
        }
        let mut rgb = scale(centre.rgb, 2.);
        let mut moment = scale(centre.moment, 2.);
        let mut w = 2.;
        for j in [i - 1, i + 1, i - n, i + n, i - plane, i + plane] {
            if self.voxels[j] == 0 {
                rgb = f32x4_add(rgb, source[j].rgb);
                moment = f32x4_add(moment, source[j].moment);
                w += 1.;
            }
        }
        Sum {
            rgb: scale(rgb, 1. / w),
            moment: scale(moment, 1. / w),
        }
    }
    fn finish(&self, nr: usize, out: &mut [u32], base: Option<&[Sum]>) {
        // Square-root encoding preserves information in deep shadow. Store
        // open-sky fraction separately for glossy materials and foliage.
        let count = self.energy.len();
        let factor = 1. / (1.69 * nr as f32);
        let byte = |v: f32| -> u32 { (v + 0.5).clamp(0., 255.) as u32 };
        let word = |rgb: v128, alpha: f32| -> u32 {
            byte(f32x4_extract_lane::<0>(rgb))
                | byte(f32x4_extract_lane::<1>(rgb)) << 8
                | byte(f32x4_extract_lane::<2>(rgb)) << 16
                | byte(alpha * 255.) << 24
        };
        for (i, &centre) in self.energy.iter().enumerate() {
            let Sum { rgb, moment } = if let Some(neighbourhood) = base {
                let first = neighbourhood[i];
                let t = (2. - f32x4_extract_lane::<3>(first.rgb) * (6. / nr as f32)).clamp(0., 1.);
                if t > 0. && self.voxels[i] == 0 {
                    let second = self.nearby(i, neighbourhood);
                    let blend = |a, b| f32x4_add(a, scale(f32x4_sub(b, a), t));
                    Sum {
                        rgb: blend(first.rgb, second.rgb),
                        moment: blend(first.moment, second.moment),
                    }
                } else {
                    first
                }
            } else {
                centre
            };
            let color = scale(f32x4_sqrt(scale(rgb, factor)), 255.);
            let m = scale(moment, 127. / f32x4_extract_lane::<1>(rgb).max(0.0001));
            out[i] = word(color, self.direct[i]);
            out[i + count] = word(
                f32x4_add(m, f32x4_splat(127.)),
                f32x4_extract_lane::<3>(rgb) / nr as f32,
            );
        }
    }
}

struct Field {
    close: Grid,
    wide: Grid,
    angles: Vec<f32>,
    output: Vec<u32>,
}
thread_local! {
    static DATA: RefCell<Option<Field>>=const{RefCell::new(None)};
}
#[no_mangle]
pub extern "C" fn prepare(n: usize, h: usize, ratio: f32, below: usize) -> *mut f32 {
    assert!(n >= 8 && n <= 160 && h >= 8 && h <= 96 && ratio >= 2. && below >= 1 && below < h);
    DATA.with(|slot| {
        let mut close = Grid::new(n, h);
        let mut wide = Grid::new(n, h);
        close.connect(ratio, below);
        wide.connect(ratio, below);
        let mut f = Field {
            close,
            wide,
            angles: vec![0.; LIMIT * 6],
            output: vec![0; n * n * h * 4],
        };
        let pointer = f.angles.as_mut_ptr();
        *slot.borrow_mut() = Some(f);
        pointer
    })
}
#[no_mangle]
pub extern "C" fn geometry(index: usize) -> *mut u32 {
    DATA.with(|slot| {
        let mut state = slot.borrow_mut();
        let f = state.as_mut().unwrap();
        let grid = if index == 0 {
            &mut f.close
        } else {
            &mut f.wide
        };
        grid.voxels.fill(0);
        grid.voxels.as_mut_ptr()
    })
}
#[no_mangle]
pub extern "C" fn solve(first: usize, last: usize, sx: f32, sz: f32, sy: f32) -> *const u32 {
    solve_lit(first, last, sx, sz, sy, 1., 1., 1., 1., 1., 1.)
}

// The same radiant flux that illuminates visible surfaces also excites
// the red, green and blue secondary sources. The camera response is
// intentionally left to the renderer.
#[no_mangle]
pub extern "C" fn solve_lit(
    first: usize,
    last: usize,
    sx: f32,
    sz: f32,
    sy: f32,
    red: f32,
    green: f32,
    blue: f32,
    sky_r: f32,
    sky_g: f32,
    sky_b: f32,
) -> *const u32 {
    let l2 = sx * sx + sz * sz + sy * sy;
    assert!(
        first > 0 && last > 0 && first + last <= LIMIT && sy >= 0. && l2 > 1.0e-9 && l2.is_finite()
    );
    DATA.with(|slot| {
        let mut state = slot.borrow_mut();
        let Field {
            close,
            wide,
            angles,
            output,
        } = state.as_mut().unwrap();
        let inv = 1. / l2.sqrt();
        let sun = [sx * inv, sz * inv, sy * inv];
        let solar = scale(f32x4(red, green * 0.956, blue * 0.863, 0.), 8.52 / PI);
        wide.sunlight(sun, None);
        close.sunlight(sun, Some(wide));
        for (from, count) in [(0, first), (first, last)] {
            wide.scatter(sun, solar, from);
            close.scatter(sun, solar, from);
            for v in angles[from * 6..(from + count) * 6].chunks_exact(6) {
                let direction = f32x4(v[0], v[1], v[2], 0.);
                let sky = f32x4(
                    v[3] * sky_r,
                    v[4] * sky_g,
                    v[5] * sky_b,
                    if v[2] > 0. { 1. } else { 0. },
                );
                wide.trace(direction, sky, None);
                close.trace(direction, sky, Some(wide));
            }
        }
        // Reuse the completed wide grid for a second, sheltered-only
        // pass over the fine volume. No extra allocation or beam tracing.
        wide.finish(last, &mut output[close.energy.len() * 2..], None);
        for (i, q) in wide.energy.iter_mut().enumerate() {
            *q = close.nearby(i, &close.energy);
        }
        close.finish(last, output, Some(&wide.energy));
        output.as_ptr()
    })
}
