/**
 * Internal TypeScript port of Karney's order-6 geodesic solver.
 * Derived from GeographicLib geodesic 2.2.0 (2011–2022, Charles Karney), MIT.
 * Algorithm: https://doi.org/10.1007/s00190-012-0578-z
 * See THIRD_PARTY_NOTICES.md. No runtime package or global namespace is used.
 */
export const digits = 53;
export const epsilon = Math.pow(0.5, digits - 1);
export const degree = Math.PI / 180;
export function sq(x: number) {
    return x * x;
}
export function hypot(x: number, y: number) {
    // Built in Math.hypot give incorrect results from GeodSolve92.
    return Math.sqrt(x * x + y * y);
}
export const cbrt = Math.cbrt;
export const log1p = Math.log1p;
export const atanh = Math.atanh;
export function copysign(x: number, y: number) {
    return Math.abs(x) * (y < 0 || (y === 0 && 1 / y < 0) ? -1 : 1);
}
export function sum(u: number, v: number) {
    var s = u + v,
        up = s - v,
        vpp = s - up,
        t;
    up -= u;
    vpp -= v;
    // if s = 0, then t = 0 and give t the same sign as s
    t = s ? 0 - (up + vpp) : s;
    // u + v =       s      + t
    //       = round(u + v) + t
    return { s: s, t: t };
}
export function polyval(N: number, p: number[], s: number, x: number) {
    var y = N < 0 ? 0 : p[s++];
    while (--N >= 0) y = y * x + p[s++];
    return y;
}
export function AngRound(x: number) {
    // The makes the smallest gap in x = 1/16 - nextafter(1/16, 0) = 1/2^57 for
    // reals = 0.7 pm on the earth if x is an angle in degrees.  (This is about
    // 1000 times more resolution than we get with angles around 90 degrees.)
    // We use this to avoid having to deal with near singular cases when x is
    // non-zero but tiny (e.g., 1.0e-200).  This converts -0 to +0; however
    // tiny negative numbers get converted to -0.
    var z = 1 / 16,
        y = Math.abs(x);
    // The compiler mustn't "simplify" z - (z - y) to y
    y = y < z ? z - (z - y) : y;
    return copysign(y, x);
}
export function remainder(x: number, y: number) {
    x %= y;
    return x < -y / 2 ? x + y : x < y / 2 ? x : x - y;
}
export function AngNormalize(x: number) {
    // Place angle in [-180, 180].
    var y = remainder(x, 360);
    return Math.abs(y) === 180 ? copysign(180, x) : y;
}
export function LatFix(x: number) {
    // Replace angle with NaN if outside [-90, 90].
    return Math.abs(x) > 90 ? NaN : x;
}
export function AngDiff(x: number, y: number) {
    // Compute y - x and reduce to [-180,180] accurately.
    var r = sum(remainder(-x, 360), remainder(y, 360)),
        d,
        e;
    r = sum(remainder(r.s, 360), r.t);
    d = r.s;
    e = r.t;
    // Fix the sign if d = -180, 0, 180.
    if (d === 0 || Math.abs(d) === 180)
        // If e == 0, take sign from y - x
        // else (e != 0, implies d = +/-180), d and e must have opposite signs
        d = copysign(d, e === 0 ? y - x : -e);
    return { d: d, e: e };
}
export function sincosd(x: number) {
    // In order to minimize round-off errors, this function exactly reduces
    // the argument to the range [-45, 45] before converting it to radians.
    var d, r, q, s, c, sinx, cosx;
    d = x % 360;
    q = Math.round(d / 90); // If d is NaN this returns NaN
    d -= 90 * q;
    // now abs(d) <= 45
    r = d * degree;
    // Possibly could call the gnu extension sincos
    s = Math.sin(r);
    c = Math.cos(r);
    if (Math.abs(d) === 45) {
        c = Math.sqrt(0.5);
        s = copysign(c, r);
    } else if (Math.abs(d) === 30) {
        c = Math.sqrt(0.75);
        s = copysign(0.5, r);
    }
    switch (q & 3) {
        case 0:
            sinx = s;
            cosx = c;
            break;
        case 1:
            sinx = c;
            cosx = -s;
            break;
        case 2:
            sinx = -s;
            cosx = -c;
            break;
        default:
            sinx = -c;
            cosx = s;
            break; // case 3
    }
    cosx += 0;
    if (sinx === 0) sinx = copysign(sinx, x);
    return { s: sinx, c: cosx };
}
export function sincosde(x: number, t: number) {
    // In order to minimize round-off errors, this function exactly reduces
    // the argument to the range [-45, 45] before converting it to radians.
    var d, r, q, s, c, sinx, cosx;
    d = x % 360;
    q = Math.round(d / 90); // If d is NaN this returns NaN
    d = AngRound(d - 90 * q + t);
    // now abs(d) <= 45
    r = d * degree;
    // Possibly could call the gnu extension sincos
    s = Math.sin(r);
    c = Math.cos(r);
    if (Math.abs(d) === 45) {
        c = Math.sqrt(0.5);
        s = copysign(c, r);
    } else if (Math.abs(d) === 30) {
        c = Math.sqrt(0.75);
        s = copysign(0.5, r);
    }
    switch (q & 3) {
        case 0:
            sinx = s;
            cosx = c;
            break;
        case 1:
            sinx = c;
            cosx = -s;
            break;
        case 2:
            sinx = -s;
            cosx = -c;
            break;
        default:
            sinx = -c;
            cosx = s;
            break; // case 3
    }
    cosx += 0;
    if (sinx === 0) sinx = copysign(sinx, x + t);
    return { s: sinx, c: cosx };
}
export function atan2d(y: number, x: number) {
    // In order to minimize round-off errors, this function rearranges the
    // arguments so that result of atan2 is in the range [-pi/4, pi/4] before
    // converting it to degrees and mapping the result to the correct
    // quadrant.
    var q = 0,
        ang;
    if (Math.abs(y) > Math.abs(x)) {
        [y, x] = [x, y];
        q = 2;
    } // swap(x, y)
    if (copysign(1, x) < 0) {
        x = -x;
        ++q;
    }
    // here x >= 0 and x >= abs(y), so angle is in [-pi/4, pi/4]
    ang = Math.atan2(y, x) / degree;
    switch (q) {
        // Note that atan2d(-0.0, 1.0) will return -0.  However, we expect that
        // atan2d will not be called with y = -0.  If need be, include
        //
        //   case 0: ang = 0 + ang; break;
        //
        // and handle mpfr as in AngRound.
        case 1:
            ang = copysign(180, y) - ang;
            break;
        case 2:
            ang = 90 - ang;
            break;
        case 3:
            ang = -90 + ang;
            break;
        default:
            break;
    }
    return ang;
}
