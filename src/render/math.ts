/** Shared matrix helpers. Matrices are column-major Float32Array(16), GL clip space (z in -w..w), right-handed view. No allocation. */
type Num3 = ArrayLike<number>;

/** fovy in radians. */
export function perspective(out: Float32Array, fovy: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  out.fill(0);
  out[0] = f / aspect; out[5] = f; out[10] = (far + near) * nf; out[11] = -1; out[14] = 2 * far * near * nf;
  return out;
}

/** World -> view matrix for a camera at eye looking at target (camera looks along its -z). */
export function lookAt(out: Float32Array, eye: Num3, target: Num3, up: Num3): Float32Array {
  const ex = eye[0], ey = eye[1], ez = eye[2];
  let zx = ex - target[0], zy = ey - target[1], zz = ez - target[2];
  let l = Math.hypot(zx, zy, zz);
  if (l < 1e-9) { zz = 1; l = 1; }
  zx /= l; zy /= l; zz /= l;
  let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
  l = Math.hypot(xx, xy, xz);
  if (l < 1e-6) { // looking straight along up: any perpendicular will do
    if (Math.abs(zx) < 0.9) { xx = 0; xy = zz; xz = -zy; } else { xx = -zz; xy = 0; xz = zx; }
    l = Math.hypot(xx, xy, xz);
  }
  xx /= l; xy /= l; xz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
  out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
  out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
  out[12] = -(xx * ex + xy * ey + xz * ez); out[13] = -(yx * ex + yy * ey + yz * ez); out[14] = -(zx * ex + zy * ey + zz * ez); out[15] = 1;
  return out;
}

/** out = a * b (b applies first). out may alias a or b. */
export function mul(out: Float32Array, a: ArrayLike<number>, b: ArrayLike<number>): Float32Array {
  const a0 = a[0], a1 = a[1], a2 = a[2], a3 = a[3], a4 = a[4], a5 = a[5], a6 = a[6], a7 = a[7];
  const a8 = a[8], a9 = a[9], a10 = a[10], a11 = a[11], a12 = a[12], a13 = a[13], a14 = a[14], a15 = a[15];
  for (let c = 0; c < 16; c += 4) {
    const x = b[c], y = b[c + 1], z = b[c + 2], w = b[c + 3];
    out[c] = a0 * x + a4 * y + a8 * z + a12 * w;
    out[c + 1] = a1 * x + a5 * y + a9 * z + a13 * w;
    out[c + 2] = a2 * x + a6 * y + a10 * z + a14 * w;
    out[c + 3] = a3 * x + a7 * y + a11 * z + a15 * w;
  }
  return out;
}

/** Model matrix from position, unit quaternion (x,y,z,w) and uniform scale. */
export function compose(out: Float32Array, pos: Num3, quat: ArrayLike<number>, scale: number): Float32Array {
  const x = quat[0], y = quat[1], z = quat[2], w = quat[3], s = scale, s2 = 2 * scale;
  out[0] = s - s2 * (y * y + z * z); out[1] = s2 * (x * y + z * w); out[2] = s2 * (x * z - y * w); out[3] = 0;
  out[4] = s2 * (x * y - z * w); out[5] = s - s2 * (x * x + z * z); out[6] = s2 * (y * z + x * w); out[7] = 0;
  out[8] = s2 * (x * z + y * w); out[9] = s2 * (y * z - x * w); out[10] = s - s2 * (x * x + y * y); out[11] = 0;
  out[12] = pos[0]; out[13] = pos[1]; out[14] = pos[2]; out[15] = 1;
  return out;
}

/** Six normalised planes (a,b,c,d) x 6 into Float32Array(24): left, right, bottom, top, near, far. Inside where a*x+b*y+c*z+d >= 0;
 *  a sphere is outside if that is < -radius for any plane. */
export function frustumPlanes(out: Float32Array, m: ArrayLike<number>): Float32Array {
  for (let i = 0; i < 6; i++) {
    const r = i >> 1, s = i & 1 ? -1 : 1;
    const a = m[3] + s * m[r], b = m[7] + s * m[4 + r], c = m[11] + s * m[8 + r], d = m[15] + s * m[12 + r];
    const l = 1 / (Math.hypot(a, b, c) || 1), o = i * 4;
    out[o] = a * l; out[o + 1] = b * l; out[o + 2] = c * l; out[o + 3] = d * l;
  }
  return out;
}

/** General inverse; returns false (out untouched) if singular. */
export function invert(out: Float32Array, m: ArrayLike<number>): boolean {
  const a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5], g = m[6], h = m[7];
  const i = m[8], j = m[9], k = m[10], l = m[11], n = m[12], o = m[13], p = m[14], q = m[15];
  const A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g;
  const G = i * o - j * n, H = i * p - k * n, I = i * q - l * n, J = j * p - k * o, K = j * q - l * o, L = k * q - l * p;
  let t = A * L - B * K + C * J + D * I - E * H + F * G;
  if (!t) return false;
  t = 1 / t;
  out[0] = (f * L - g * K + h * J) * t; out[1] = (c * K - b * L - d * J) * t; out[2] = (o * F - p * E + q * D) * t; out[3] = (k * E - j * F - l * D) * t;
  out[4] = (g * I - e * L - h * H) * t; out[5] = (a * L - c * I + d * H) * t; out[6] = (p * C - n * F - q * B) * t; out[7] = (i * F - k * C + l * B) * t;
  out[8] = (e * K - f * I + h * G) * t; out[9] = (b * I - a * K - d * G) * t; out[10] = (n * E - o * C + q * A) * t; out[11] = (j * C - i * E - l * A) * t;
  out[12] = (f * H - e * J - g * G) * t; out[13] = (a * J - b * H + c * G) * t; out[14] = (o * B - n * D - p * A) * t; out[15] = (i * D - j * B + k * A) * t;
  return true;
}
