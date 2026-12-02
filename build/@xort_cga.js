(function(global, factory) {
	typeof exports === "object" && typeof module !== "undefined" ? factory(exports) : typeof define === "function" && define.amd ? define(["exports"], factory) : (global = typeof globalThis !== "undefined" ? globalThis : global || self, factory(global.cga = {}));
})(this, function(exports) {
	Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
	// \0rolldown/runtime.js
	var __create = Object.create;
	var __defProp = Object.defineProperty;
	var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
	var __getOwnPropNames = Object.getOwnPropertyNames;
	var __getProtoOf = Object.getPrototypeOf;
	var __hasOwnProp = Object.prototype.hasOwnProperty;
	var __commonJSMin = (cb, mod) => () => (mod || (cb((mod = { exports: {} }).exports, mod, mod.exports), cb = null), mod.exports);
	var __exportAll = (all, flags) => {
		let target = Object.setPrototypeOf({}, null);
		for (var name in all) __defProp(target, name, {
			get: all[name],
			enumerable: true
		});
		if (!(flags & 1)) __defProp(target, Symbol.toStringTag, { value: "Module" });
		return flags & 2 ? target : Object.preventExtensions(target);
	};
	var __copyProps = (to, from, except, desc) => {
		if (from && typeof from === "object" || typeof from === "function") {
			for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) {
				desc = __getOwnPropDesc(from, key);
				__defProp(to, key, {
					get: desc && desc.get && !desc.configurable ? desc.get : () => from[key],
					enumerable: !desc || desc.enumerable
				});
			}
		}
		return to;
	};
	var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
		value: mod,
		enumerable: true
	}) : target, mod));
	// src/alg/queries.ts
	/** Squared distances are always measured from the returned witnesses. */
	function distanceResult(a, b, parameters = [0, 0]) {
		const distanceSqr = a.distanceToSquared(b);
		return {
			distance: Math.sqrt(distanceSqr),
			distanceSqr,
			closests: [a, b],
			parameters
		};
	}
	/** Exact piecewise-quadratic minimization against an axis-aligned box. */
	function linearBox(origin, direction, min, max, box) {
		if (box.isEmpty()) throw new RangeError("Cannot query an empty box");
		const breaks = [min, max];
		for (const axis of [
			"x",
			"y",
			"z"
		]) if (direction[axis] !== 0) for (const bound of [box.min[axis], box.max[axis]]) {
			const t = (bound - origin[axis]) / direction[axis];
			if (t > min && t < max) breaks.push(t);
		}
		breaks.sort((a, b) => a - b);
		let best;
		const consider = (t) => {
			if (!Number.isFinite(t)) return;
			const point = origin.clone().add(direction.clone().multiplyScalar(t));
			const result = distanceResult(point, point.clone().clamp(box.min, box.max), [t, 0]);
			if (!best || result.distanceSqr < best.distanceSqr) best = result;
		};
		for (const t of breaks) consider(t);
		for (let i = 0; i + 1 < breaks.length; i++) {
			const lo = breaks[i], hi = breaks[i + 1];
			const sample = !Number.isFinite(lo) ? !Number.isFinite(hi) ? 0 : hi - 1 : !Number.isFinite(hi) ? lo + 1 : (lo + hi) / 2;
			let a = 0, b = 0;
			for (const axis of [
				"x",
				"y",
				"z"
			]) {
				const value = origin[axis] + sample * direction[axis];
				const bound = value < box.min[axis] ? box.min[axis] : value > box.max[axis] ? box.max[axis] : void 0;
				if (bound !== void 0) {
					a += direction[axis] * direction[axis];
					b += direction[axis] * (origin[axis] - bound);
				}
			}
			consider(a ? Math.max(lo, Math.min(hi, -b / a)) : sample);
		}
		return best;
	}
	function reverseDistance(result) {
		return {
			...result,
			closests: [result.closests[1], result.closests[0]],
			parameters: [result.parameters[1], result.parameters[0]]
		};
	}
	/** Minimize |p+s*u-q-t*v| on a rectangle, including unbounded domains. */
	function linearDistance(p, u, smin, smax, q, v, tmin, tmax) {
		const w = p.clone().sub(q);
		const a = u.lengthSq(), b = u.dot(v), c = v.lengthSq();
		const d = u.dot(w), e = v.dot(w);
		const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
		let best;
		const consider = (s, t) => {
			const result = distanceResult(p.clone().add(u.clone().multiplyScalar(s)), q.clone().add(v.clone().multiplyScalar(t)), [s, t]);
			if (!best || result.distanceSqr < best.distanceSqr) best = result;
		};
		if (a === 0) return distanceResult(p.clone(), q.clone().add(v.clone().multiplyScalar(c ? clamp(e / c, tmin, tmax) : 0)), [0, c ? clamp(e / c, tmin, tmax) : 0]);
		if (c === 0) return reverseDistance(linearDistance(q, v, tmin, tmax, p, u, smin, smax));
		const cross = u.clone().cross(v), det = cross.lengthSq();
		if (det > 0) {
			const s = v.clone().cross(w).dot(cross) / det;
			const t = u.clone().cross(w).dot(cross) / det;
			if (s >= smin && s <= smax && t >= tmin && t <= tmax) consider(s, t);
		}
		for (const s of [smin, smax]) if (Number.isFinite(s)) consider(s, clamp((b * s + e) / c, tmin, tmax));
		for (const t of [tmin, tmax]) if (Number.isFinite(t)) consider(clamp((b * t - d) / a, smin, smax), t);
		if (!best) {
			const s = clamp((b * clamp(0, tmin, tmax) - d) / a, smin, smax);
			consider(s, clamp((b * s + e) / c, tmin, tmax));
		}
		return best;
	}
	function pointTriangle(point, triangle) {
		const a = triangle[0], b = triangle[1], c = triangle[2];
		const ab = b.clone().sub(a), ac = c.clone().sub(a), n = ab.clone().cross(ac);
		const n2 = n.lengthSq(), ap = point.clone().sub(a);
		if (n2 > 0) {
			const t1 = ap.clone().cross(ac).dot(n) / n2;
			const t2 = ab.clone().cross(ap).dot(n) / n2;
			if (t1 >= 0 && t2 >= 0 && t1 + t2 <= 1) {
				const weights = [
					1 - t1 - t2,
					t1,
					t2
				];
				return {
					...distanceResult(point.clone(), a.clone().add(ab.multiplyScalar(t1)).add(ac.multiplyScalar(t2)), [0, weights]),
					triangleParameters: weights
				};
			}
		}
		let best;
		for (let i = 0; i < 3; i++) {
			const j = (i + 1) % 3;
			const result = linearDistance(point, v3(), 0, 0, triangle[i], triangle[j].clone().sub(triangle[i]), 0, 1);
			if (!best || result.distanceSqr < best.distanceSqr) {
				const weights = [
					0,
					0,
					0
				];
				weights[i] = 1 - result.parameters[1];
				weights[j] = result.parameters[1];
				result.triangleParameters = weights;
				result.parameters = [0, weights];
				best = result;
			}
		}
		return best;
	}
	function linearTriangle(origin, direction, min, max, triangle) {
		const normal = triangle[1].clone().sub(triangle[0]).cross(triangle[2].clone().sub(triangle[0]));
		const denominator = normal.dot(direction);
		if (denominator !== 0) {
			const t = normal.dot(triangle[0].clone().sub(origin)) / denominator;
			if (t >= min && t <= max) {
				const point = origin.clone().add(direction.clone().multiplyScalar(t));
				const hit = pointTriangle(point, triangle);
				const ap = point.clone().sub(triangle[0]);
				const b = ap.clone().cross(triangle[2].clone().sub(triangle[0])).dot(normal) / normal.lengthSq();
				const c = triangle[1].clone().sub(triangle[0]).cross(ap).dot(normal) / normal.lengthSq();
				if (b >= 0 && c >= 0 && b + c <= 1) return {
					...distanceResult(point, point.clone(), [t, hit.triangleParameters]),
					triangleParameters: hit.triangleParameters
				};
			}
		}
		let best;
		for (let i = 0; i < 3; i++) {
			const j = (i + 1) % 3;
			const result = linearDistance(origin, direction, min, max, triangle[i], triangle[j].clone().sub(triangle[i]), 0, 1);
			if (!best || result.distanceSqr < best.distanceSqr) {
				const weights = [
					0,
					0,
					0
				];
				weights[i] = 1 - result.parameters[1];
				weights[j] = result.parameters[1];
				result.triangleParameters = weights;
				result.parameters[1] = weights;
				best = result;
			}
		}
		for (const t of direction.lengthSq() === 0 ? [0] : [min, max]) if (Number.isFinite(t)) {
			const result = pointTriangle(origin.clone().add(direction.clone().multiplyScalar(t)), triangle);
			if (result.distanceSqr < best.distanceSqr) {
				result.parameters[0] = t;
				best = result;
			}
		}
		return best;
	}
	function linearPlane(origin, direction, min, max, plane) {
		const denominator = plane.normal.dot(direction);
		const t = denominator === 0 ? Math.max(min, Math.min(max, 0)) : Math.max(min, Math.min(max, -(plane.normal.dot(origin) + plane.w) / denominator));
		const result = origin.clone().add(direction.clone().multiplyScalar(t)).distancePlane(plane);
		result.parameters = [t, 0];
		return result;
	}
	/** Distance between closed balls swept along the two witness sets. */
	function roundedDistance(axis, radiusA, radiusB) {
		if (radiusA < 0 || radiusB < 0 || !Number.isFinite(radiusA + radiusB)) throw new RangeError("Radii must be finite and non-negative");
		const a = axis.closests[0], b = axis.closests[1];
		const length = a.distanceTo(b), signedDistance = length - radiusA - radiusB;
		const direction = length ? b.clone().sub(a).multiplyScalar(1 / length) : v3(1, 0, 0);
		const first = a.clone().add(direction.clone().multiplyScalar(Math.min(radiusA, length)));
		const second = signedDistance <= 0 ? first.clone() : b.clone().sub(direction.multiplyScalar(radiusB));
		return {
			...axis,
			...distanceResult(first, second, axis.parameters),
			signedDistance,
			interior: signedDistance < 0
		};
	}
	function polylineDistance(points, query) {
		if (!points.length) throw new RangeError("A polyline requires at least one point");
		let best;
		for (let i = 0; i < Math.max(1, points.length - 1); i++) {
			const result = query(points[i], points[Math.min(i + 1, points.length - 1)]);
			if (!best || result.distanceSqr < best.distanceSqr) {
				result.segmentIndex = i;
				best = result;
			}
		}
		return best;
	}
	// src/alg/query.ts
	/** Uniform entry point; also resolves symmetric queries defined on one operand. */
	function distance(a, b, options = {}) {
		const name = (value) => value.kind;
		if (typeof a.queryCurved === "function") return a.queryCurved(b, options);
		if (typeof b.queryCurved === "function") return reverseDistance(b.queryCurved(a, options));
		if (typeof a.queryCompound === "function") return a.queryCompound(b, options);
		if (typeof b.queryCompound === "function") return reverseDistance(b.queryCompound(a, options));
		const first = a["distance" + name(b)];
		if (typeof first === "function") return first.call(a, b);
		const second = b["distance" + name(a)];
		if (typeof second === "function") return reverseDistance(second.call(b, a));
		throw new RangeError(`Unsupported distance query: ${name(a)} / ${name(b)}`);
	}
	function intersects(a, b, tolerance = 1e-8) {
		if (tolerance < 0 || !Number.isFinite(tolerance)) throw new RangeError("Tolerance must be finite and non-negative");
		return distance(a, b).distance <= tolerance;
	}
	// src/math/Math.ts
	var delta4 = 1e-4;
	var delta5 = 1e-5;
	var delta6 = 1e-6;
	var delta7 = 1e-7;
	var delta8 = 1e-8;
	var delta9 = 1e-9;
	/**
	* pi
	*
	* @type {Number}
	* @constant
	*/
	var PI = Math.PI;
	/**
	* 1/pi
	*
	* @type {Number}
	* @constant
	*/
	var ONE_OVER_PI = 1 / Math.PI;
	/**
	* pi/2
	*
	* @type {Number}
	* @constant
	*/
	var PI_OVER_TWO = Math.PI / 2;
	/**
	* pi/3
	*
	* @type {Number}
	* @constant
	*/
	var PI_OVER_THREE = Math.PI / 3;
	/**
	* pi/4
	*
	* @type {Number}
	* @constant
	*/
	var PI_OVER_FOUR = Math.PI / 4;
	/**
	* pi/6
	*
	* @type {Number}
	* @constant
	*/
	var PI_OVER_SIX = Math.PI / 6;
	/**
	* 3pi/2
	*
	* @type {Number}
	* @constant
	*/
	var THREE_PI_OVER_TWO = 3 * Math.PI / 2;
	/**
	* 2pi
	*
	* @type {Number}
	* @constant
	*/
	var PI_TWO = 2 * Math.PI;
	/**
	* 1/2pi
	*
	* @type {Number}
	* @constant
	*/
	var ONE_OVER_TWO_PI = 1 / (2 * Math.PI);
	/**
	* The number of radians in a degree.
	*
	* @type {Number}
	* @constant
	*/
	var RADIANS_PER_DEGREE = Math.PI / 180;
	/**
	* The number of degrees in a radian.
	*
	* @type {Number}
	* @constant
	*/
	var DEGREES_PER_RADIAN = 180 / Math.PI;
	/**
	* The number of radians in an arc second.
	*
	* @type {Number}
	* @constant
	*/
	var RADIANS_PER_ARCSECOND = RADIANS_PER_DEGREE / 3600;
	function sign(value) {
		return value >= 0 ? 1 : -1;
	}
	function approximateEqual(v1, v2, precision = delta4) {
		return Math.abs(v1 - v2) < precision;
	}
	function clamp(value, min, max) {
		return Math.max(min, Math.min(max, value));
	}
	function lerp(x, y, t) {
		return (1 - t) * x + t * y;
	}
	function smoothstep(x, min, max) {
		if (x <= min) return 0;
		if (x >= max) return 1;
		x = (x - min) / (max - min);
		return x * x * (3 - 2 * x);
	}
	function smootherstep(x, min, max) {
		if (x <= min) return 0;
		if (x >= max) return 1;
		x = (x - min) / (max - min);
		return x * x * x * (x * (x * 6 - 15) + 10);
	}
	function randInt(low, high) {
		return low + Math.floor(Math.random() * (high - low + 1));
	}
	/**
	* 生成一个low~high之间的浮点数
	* @param {*} low
	* @param {*} high
	*/
	function randFloat(low, high) {
		return low + Math.random() * (high - low);
	}
	function isPowerOfTwo(value) {
		return Number.isSafeInteger(value) && value > 0 && 2 ** Math.round(Math.log2(value)) === value;
	}
	function ceilPowerOfTwo(value) {
		return Math.pow(2, Math.ceil(Math.log(value) / Math.LN2));
	}
	function floorPowerOfTwo(value) {
		return Math.pow(2, Math.floor(Math.log(value) / Math.LN2));
	}
	function toRadians(degrees) {
		return degrees * RADIANS_PER_DEGREE;
	}
	function ToDegrees(radians) {
		return radians * DEGREES_PER_RADIAN;
	}
	function toFixed(obj, fractionDigits = 4) {
		if (!Number.isInteger(fractionDigits) || fractionDigits < 0 || fractionDigits > 100) throw new RangeError("fractionDigits must be an integer in [0, 100]");
		if (typeof obj === "number") return Number(obj.toFixed(fractionDigits));
		for (const key of [
			"x",
			"y",
			"z",
			"w"
		]) if (typeof obj[key] === "number") obj[key] = Number(obj[key].toFixed(fractionDigits));
		return obj;
	}
	/**
	* 数组中所有数字或者向量固定位数
	* @param {Array} array
	* @param {Number} precision
	*/
	function toFixedAry(array, precision = 4) {
		for (let i = 0; i < array.length; i++) {
			const e = array[i];
			if (e instanceof Array) toFixedAry(e, precision);
			else array[i] = toFixed(e, precision);
		}
		return array;
	}
	// src/math/Quat.ts
	var Quat = class Quat {
		_x;
		_y;
		_z;
		_w;
		isQuat = true;
		constructor(_x = 0, _y = 0, _z = 0, _w = 1) {
			this._x = _x;
			this._y = _y;
			this._z = _z;
			this._w = _w;
		}
		get x() {
			return this._x;
		}
		set x(value) {
			if (this._x !== value) this._x = value;
		}
		get y() {
			return this._y;
		}
		set y(value) {
			if (this._y !== value) this._y = value;
		}
		get z() {
			return this._z;
		}
		set z(value) {
			if (this._z !== value) this._z = value;
		}
		get w() {
			return this._w;
		}
		set w(value) {
			if (this._w !== value) this._w = value;
		}
		static slerp(qa, qb, qm, t) {
			return qm.copy(qa).slerp(qb, t);
		}
		static slerpFlat(dst, dstOffset, src0, srcOffset0, src1, srcOffset1, t) {
			var x0 = src0[srcOffset0 + 0], y0 = src0[srcOffset0 + 1], z0 = src0[srcOffset0 + 2], w0 = src0[srcOffset0 + 3], x1 = src1[srcOffset1 + 0], y1 = src1[srcOffset1 + 1], z1 = src1[srcOffset1 + 2], w1 = src1[srcOffset1 + 3];
			if (w0 !== w1 || x0 !== x1 || y0 !== y1 || z0 !== z1) {
				var s = 1 - t, cos = x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1, dir = cos >= 0 ? 1 : -1, sqrSin = 1 - cos * cos;
				if (sqrSin > Number.EPSILON) {
					var sin = Math.sqrt(sqrSin), len = Math.atan2(sin, cos * dir);
					s = Math.sin(s * len) / sin;
					t = Math.sin(t * len) / sin;
				}
				var tDir = t * dir;
				x0 = x0 * s + x1 * tDir;
				y0 = y0 * s + y1 * tDir;
				z0 = z0 * s + z1 * tDir;
				w0 = w0 * s + w1 * tDir;
				if (s === 1 - t) {
					var f = 1 / Math.sqrt(x0 * x0 + y0 * y0 + z0 * z0 + w0 * w0);
					x0 *= f;
					y0 *= f;
					z0 *= f;
					w0 *= f;
				}
			}
			dst[dstOffset] = x0;
			dst[dstOffset + 1] = y0;
			dst[dstOffset + 2] = z0;
			dst[dstOffset + 3] = w0;
		}
		static multiplyQuatsFlat(dst, dstOffset, src0, srcOffset0, src1, srcOffset1) {
			var x0 = src0[srcOffset0];
			var y0 = src0[srcOffset0 + 1];
			var z0 = src0[srcOffset0 + 2];
			var w0 = src0[srcOffset0 + 3];
			var x1 = src1[srcOffset1];
			var y1 = src1[srcOffset1 + 1];
			var z1 = src1[srcOffset1 + 2];
			var w1 = src1[srcOffset1 + 3];
			dst[dstOffset] = x0 * w1 + w0 * x1 + y0 * z1 - z0 * y1;
			dst[dstOffset + 1] = y0 * w1 + w0 * y1 + z0 * x1 - x0 * z1;
			dst[dstOffset + 2] = z0 * w1 + w0 * z1 + x0 * y1 - y0 * x1;
			dst[dstOffset + 3] = w0 * w1 - x0 * x1 - y0 * y1 - z0 * z1;
			return dst;
		}
		set(x, y, z, w) {
			this._x = x;
			this._y = y;
			this._z = z;
			this._w = w;
			return this;
		}
		clone() {
			return new Quat(this._x, this._y, this._z, this._w);
		}
		copy(quat) {
			this._x = quat.x;
			this._y = quat.y;
			this._z = quat.z;
			this._w = quat.w;
			return this;
		}
		setFromEuler(euler, update) {
			var x = euler._x, y = euler._y, z = euler._z, order = euler.order;
			var cos = Math.cos;
			var sin = Math.sin;
			var c1 = cos(x / 2);
			var c2 = cos(y / 2);
			var c3 = cos(z / 2);
			var s1 = sin(x / 2);
			var s2 = sin(y / 2);
			var s3 = sin(z / 2);
			if (order === "XYZ") {
				this._x = s1 * c2 * c3 + c1 * s2 * s3;
				this._y = c1 * s2 * c3 - s1 * c2 * s3;
				this._z = c1 * c2 * s3 + s1 * s2 * c3;
				this._w = c1 * c2 * c3 - s1 * s2 * s3;
			} else if (order === "YXZ") {
				this._x = s1 * c2 * c3 + c1 * s2 * s3;
				this._y = c1 * s2 * c3 - s1 * c2 * s3;
				this._z = c1 * c2 * s3 - s1 * s2 * c3;
				this._w = c1 * c2 * c3 + s1 * s2 * s3;
			} else if (order === "ZXY") {
				this._x = s1 * c2 * c3 - c1 * s2 * s3;
				this._y = c1 * s2 * c3 + s1 * c2 * s3;
				this._z = c1 * c2 * s3 + s1 * s2 * c3;
				this._w = c1 * c2 * c3 - s1 * s2 * s3;
			} else if (order === "ZYX") {
				this._x = s1 * c2 * c3 - c1 * s2 * s3;
				this._y = c1 * s2 * c3 + s1 * c2 * s3;
				this._z = c1 * c2 * s3 - s1 * s2 * c3;
				this._w = c1 * c2 * c3 + s1 * s2 * s3;
			} else if (order === "YZX") {
				this._x = s1 * c2 * c3 + c1 * s2 * s3;
				this._y = c1 * s2 * c3 + s1 * c2 * s3;
				this._z = c1 * c2 * s3 - s1 * s2 * c3;
				this._w = c1 * c2 * c3 - s1 * s2 * s3;
			} else if (order === "XZY") {
				this._x = s1 * c2 * c3 - c1 * s2 * s3;
				this._y = c1 * s2 * c3 - s1 * c2 * s3;
				this._z = c1 * c2 * s3 + s1 * s2 * c3;
				this._w = c1 * c2 * c3 + s1 * s2 * s3;
			}
			return this;
		}
		setFromAxisAngle(axis, angle) {
			var halfAngle = angle / 2, s = Math.sin(halfAngle);
			this._x = axis.x * s;
			this._y = axis.y * s;
			this._z = axis.z * s;
			this._w = Math.cos(halfAngle);
			return this;
		}
		setFromRotationMat(m) {
			var te = m.elements, m11 = te[0], m12 = te[4], m13 = te[8], m21 = te[1], m22 = te[5], m23 = te[9], m31 = te[2], m32 = te[6], m33 = te[10], trace = m11 + m22 + m33, s;
			if (trace > 0) {
				s = .5 / Math.sqrt(trace + 1);
				this._w = .25 / s;
				this._x = (m32 - m23) * s;
				this._y = (m13 - m31) * s;
				this._z = (m21 - m12) * s;
			} else if (m11 > m22 && m11 > m33) {
				s = 2 * Math.sqrt(1 + m11 - m22 - m33);
				this._w = (m32 - m23) / s;
				this._x = .25 * s;
				this._y = (m12 + m21) / s;
				this._z = (m13 + m31) / s;
			} else if (m22 > m33) {
				s = 2 * Math.sqrt(1 + m22 - m11 - m33);
				this._w = (m13 - m31) / s;
				this._x = (m12 + m21) / s;
				this._y = .25 * s;
				this._z = (m23 + m32) / s;
			} else {
				s = 2 * Math.sqrt(1 + m33 - m11 - m22);
				this._w = (m21 - m12) / s;
				this._x = (m13 + m31) / s;
				this._y = (m23 + m32) / s;
				this._z = .25 * s;
			}
			return this;
		}
		setFromUnitVecs(vFrom, vTo) {
			var EPS = 1e-6;
			var r = vFrom.dot(vTo) + 1;
			if (r < EPS) {
				r = 0;
				if (Math.abs(vFrom.x) > Math.abs(vFrom.z)) {
					this._x = -vFrom.y;
					this._y = vFrom.x;
					this._z = 0;
					this._w = r;
				} else {
					this._x = 0;
					this._y = -vFrom.z;
					this._z = vFrom.y;
					this._w = r;
				}
			} else {
				this._x = vFrom.y * vTo.z - vFrom.z * vTo.y;
				this._y = vFrom.z * vTo.x - vFrom.x * vTo.z;
				this._z = vFrom.x * vTo.y - vFrom.y * vTo.x;
				this._w = r;
			}
			return this.normalize();
		}
		angleTo(q) {
			return 2 * Math.acos(Math.abs(clamp(this.dot(q), -1, 1)));
		}
		rotateTowards(q, step) {
			var angle = this.angleTo(q);
			if (angle === 0) return this;
			var t = Math.min(1, step / angle);
			this.slerp(q, t);
			return this;
		}
		inverse() {
			return this.conjugate();
		}
		invert() {
			return this.conjugate();
		}
		conjugate() {
			this._x *= -1;
			this._y *= -1;
			this._z *= -1;
			return this;
		}
		dot(v) {
			return this._x * v._x + this._y * v._y + this._z * v._z + this._w * v._w;
		}
		lengthSq() {
			return this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w;
		}
		length() {
			return Math.sqrt(this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w);
		}
		normalize() {
			var l = this.length();
			if (l === 0) {
				this._x = 0;
				this._y = 0;
				this._z = 0;
				this._w = 1;
			} else {
				l = 1 / l;
				this._x = this._x * l;
				this._y = this._y * l;
				this._z = this._z * l;
				this._w = this._w * l;
			}
			return this;
		}
		multiply(q, p) {
			if (p !== void 0) return this.multiplyQuats(q, p);
			return this.multiplyQuats(this, q);
		}
		premultiply(q) {
			return this.multiplyQuats(q, this);
		}
		multiplyQuats(a, b) {
			var qax = a._x, qay = a._y, qaz = a._z, qaw = a._w;
			var qbx = b._x, qby = b._y, qbz = b._z, qbw = b._w;
			this._x = qax * qbw + qaw * qbx + qay * qbz - qaz * qby;
			this._y = qay * qbw + qaw * qby + qaz * qbx - qax * qbz;
			this._z = qaz * qbw + qaw * qbz + qax * qby - qay * qbx;
			this._w = qaw * qbw - qax * qbx - qay * qby - qaz * qbz;
			return this;
		}
		slerp(qb, t) {
			if (t === 0) return this;
			if (t === 1) return this.copy(qb);
			var x = this._x, y = this._y, z = this._z, w = this._w;
			var cosHalfTheta = w * qb._w + x * qb._x + y * qb._y + z * qb._z;
			if (cosHalfTheta < 0) {
				this._w = -qb._w;
				this._x = -qb._x;
				this._y = -qb._y;
				this._z = -qb._z;
				cosHalfTheta = -cosHalfTheta;
			} else this.copy(qb);
			if (cosHalfTheta >= 1) {
				this._w = w;
				this._x = x;
				this._y = y;
				this._z = z;
				return this;
			}
			var sqrSinHalfTheta = 1 - cosHalfTheta * cosHalfTheta;
			if (sqrSinHalfTheta <= Number.EPSILON) {
				var s = 1 - t;
				this._w = s * w + t * this._w;
				this._x = s * x + t * this._x;
				this._y = s * y + t * this._y;
				this._z = s * z + t * this._z;
				this.normalize();
				return this;
			}
			var sinHalfTheta = Math.sqrt(sqrSinHalfTheta);
			var halfTheta = Math.atan2(sinHalfTheta, cosHalfTheta);
			var ratioA = Math.sin((1 - t) * halfTheta) / sinHalfTheta, ratioB = Math.sin(t * halfTheta) / sinHalfTheta;
			this._w = w * ratioA + this._w * ratioB;
			this._x = x * ratioA + this._x * ratioB;
			this._y = y * ratioA + this._y * ratioB;
			this._z = z * ratioA + this._z * ratioB;
			return this;
		}
		equals(quat) {
			return quat._x === this._x && quat._y === this._y && quat._z === this._z && quat._w === this._w;
		}
		fromArray(array, offset = 0) {
			this._x = array[offset];
			this._y = array[offset + 1];
			this._z = array[offset + 2];
			this._w = array[offset + 3];
			return this;
		}
		toArray(array = [], offset = 0) {
			array[offset] = this._x;
			array[offset + 1] = this._y;
			array[offset + 2] = this._z;
			array[offset + 3] = this._w;
			return array;
		}
	};
	function quat(x, y, z, w) {
		return new Quat(x, y, z, w);
	}
	// src/math/Vec3.ts
	var Vec3 = class Vec3 {
		_x;
		_y;
		_z;
		queryDistance(other, options = {}) {
			return distance(this, other, options);
		}
		constructor(_x = 0, _y = 0, _z = 0) {
			this._x = _x;
			this._y = _y;
			this._z = _z;
		}
		get x() {
			return this._x;
		}
		set x(value) {
			if (this._x !== value) this._x = value;
		}
		get y() {
			return this._y;
		}
		set y(value) {
			if (this._y !== value) this._y = value;
		}
		get z() {
			return this._z;
		}
		set z(value) {
			if (this._z !== value) this._z = value;
		}
		static isVec3(v) {
			return !isNaN(v.x) && !isNaN(v.y) && !isNaN(v.z) && isNaN(v.w);
		}
		get isVec3() {
			return true;
		}
		static get Up() {
			return new Vec3(0, 1, 0);
		}
		static get Down() {
			return new Vec3(0, 1, 0);
		}
		static get UnitX() {
			return new Vec3(1, 0, 0);
		}
		static get UnitY() {
			return new Vec3(0, 1, 0);
		}
		static get UnitZ() {
			return new Vec3(0, 0, 1);
		}
		set(x, y, z) {
			this._x = x;
			this._y = y;
			this._z = z;
			return this;
		}
		setScalar(scalar) {
			this._x = scalar;
			this._y = scalar;
			this._z = scalar;
			return this;
		}
		setComponent(index, value) {
			switch (index) {
				case 0:
					this._x = value;
					break;
				case 1:
					this._y = value;
					break;
				case 2:
					this._z = value;
					break;
				default: throw new Error("index is out of range: " + index);
			}
			return this;
		}
		getComponent(index) {
			switch (index) {
				case 0: return this._x;
				case 1: return this._y;
				case 2: return this._z;
				default: throw new Error("index is out of range: " + index);
			}
		}
		clone() {
			return new Vec3(this._x, this._y, this._z);
		}
		copy(v) {
			this._x = v.x;
			this._y = v.y;
			this._z = v.z;
			return this;
		}
		add(v, w) {
			if (w !== void 0) {
				console.warn("Vec3: .add() now only accepts one argument. Use .addVecs( a, b ) instead.");
				return this.addVecs(v, w);
			}
			this._x += v.x;
			this._y += v.y;
			this._z += v.z;
			return this;
		}
		addScalar(s) {
			this._x += s;
			this._y += s;
			this._z += s;
			return this;
		}
		addVecs(a, b) {
			this._x = a.x + b.x;
			this._y = a.y + b.y;
			this._z = a.z + b.z;
			return this;
		}
		addScaledVec(v, s) {
			this._x += v.x * s;
			this._y += v.y * s;
			this._z += v.z * s;
			return this;
		}
		sub(v, w) {
			if (w !== void 0) {
				console.warn("Vec3: .sub() now only accepts one argument. Use .subVecs( a, b ) instead.");
				return this.subVecs(v, w);
			}
			this._x -= v.x;
			this._y -= v.y;
			this._z -= v.z;
			return this;
		}
		subScalar(s) {
			this._x -= s;
			this._y -= s;
			this._z -= s;
			return this;
		}
		subVecs(a, b) {
			this._x = a.x - b.x;
			this._y = a.y - b.y;
			this._z = a.z - b.z;
			return this;
		}
		multiply(v, w) {
			if (w !== void 0) return this.multiplyVecs(v, w);
			this._x *= v.x;
			this._y *= v.y;
			this._z *= v.z;
			return this;
		}
		multiplyScalar(scalar) {
			this._x *= scalar;
			this._y *= scalar;
			this._z *= scalar;
			return this;
		}
		multiplyVecs(a, b) {
			this._x = a.x * b.x;
			this._y = a.y * b.y;
			this._z = a.z * b.z;
			return this;
		}
		applyEuler(euler) {
			if (!(euler && euler.isEuler)) console.error("Vec3: .applyEuler() now expects an Euler rotation rather than a Vec3 and order.");
			return this.applyQuat(_quat.setFromEuler(euler));
		}
		applyAxisAngle(axis, angle) {
			return this.applyQuat(_quat.setFromAxisAngle(axis, angle));
		}
		applyNormalMat(m) {
			return this.applyMat3(m).normalize();
		}
		applyMat3(m) {
			var x = this._x, y = this._y, z = this._z;
			var e = m.elements;
			this._x = e[0] * x + e[3] * y + e[6] * z;
			this._y = e[1] * x + e[4] * y + e[7] * z;
			this._z = e[2] * x + e[5] * y + e[8] * z;
			return this;
		}
		applyMat4(m) {
			var x = this._x, y = this._y, z = this._z;
			var e = m.elements;
			var w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]);
			this._x = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w;
			this._y = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w;
			this._z = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;
			return this;
		}
		applyQuat(q) {
			var x = this._x, y = this._y, z = this._z;
			var qx = q.x, qy = q.y, qz = q.z, qw = q.w;
			var ix = qw * x + qy * z - qz * y;
			var iy = qw * y + qz * x - qx * z;
			var iz = qw * z + qx * y - qy * x;
			var iw = -qx * x - qy * y - qz * z;
			this._x = ix * qw + iw * -qx + iy * -qz - iz * -qy;
			this._y = iy * qw + iw * -qy + iz * -qx - ix * -qz;
			this._z = iz * qw + iw * -qz + ix * -qy - iy * -qx;
			return this;
		}
		project(camera) {
			return this.applyMat4(camera.matrixWorldInverse).applyMat4(camera.projectionMat);
		}
		unproject(camera) {
			return this.applyMat4(camera.projectionMatInverse).applyMat4(camera.matrixWorld);
		}
		transformDirection(m) {
			var x = this._x, y = this._y, z = this._z;
			var e = m.elements;
			this._x = e[0] * x + e[4] * y + e[8] * z;
			this._y = e[1] * x + e[5] * y + e[9] * z;
			this._z = e[2] * x + e[6] * y + e[10] * z;
			return this.normalize();
		}
		divide(v) {
			this._x /= v.x;
			this._y /= v.y;
			this._z /= v.z;
			return this;
		}
		divideScalar(scalar) {
			return this.multiplyScalar(1 / scalar);
		}
		min(v) {
			this._x = Math.min(this._x, v.x);
			this._y = Math.min(this._y, v.y);
			this._z = Math.min(this._z, v.z);
			return this;
		}
		max(v) {
			this._x = Math.max(this._x, v.x);
			this._y = Math.max(this._y, v.y);
			this._z = Math.max(this._z, v.z);
			return this;
		}
		clamp(min, max) {
			this._x = Math.max(min.x, Math.min(max.x, this._x));
			this._y = Math.max(min.y, Math.min(max.y, this._y));
			this._z = Math.max(min.z, Math.min(max.z, this._z));
			return this;
		}
		clampScalar(minVal, maxVal) {
			this._x = Math.max(minVal, Math.min(maxVal, this._x));
			this._y = Math.max(minVal, Math.min(maxVal, this._y));
			this._z = Math.max(minVal, Math.min(maxVal, this._z));
			return this;
		}
		clampLength(min, max) {
			var length = this.length();
			return this.divideScalar(length || 1).multiplyScalar(Math.max(min, Math.min(max, length)));
		}
		floor() {
			this._x = Math.floor(this._x);
			this._y = Math.floor(this._y);
			this._z = Math.floor(this._z);
			return this;
		}
		ceil() {
			this._x = Math.ceil(this._x);
			this._y = Math.ceil(this._y);
			this._z = Math.ceil(this._z);
			return this;
		}
		round() {
			this._x = Math.round(this._x);
			this._y = Math.round(this._y);
			this._z = Math.round(this._z);
			return this;
		}
		roundToZero() {
			this._x = this._x < 0 ? Math.ceil(this._x) : Math.floor(this._x);
			this._y = this._y < 0 ? Math.ceil(this._y) : Math.floor(this._y);
			this._z = this._z < 0 ? Math.ceil(this._z) : Math.floor(this._z);
			return this;
		}
		negate() {
			this._x = -this._x;
			this._y = -this._y;
			this._z = -this._z;
			return this;
		}
		dot(v) {
			return this._x * v.x + this._y * v.y + this._z * v.z;
		}
		lengthSq() {
			return this._x * this._x + this._y * this._y + this._z * this._z;
		}
		length() {
			return Math.sqrt(this._x * this._x + this._y * this._y + this._z * this._z);
		}
		manhattanLength() {
			return Math.abs(this._x) + Math.abs(this._y) + Math.abs(this._z);
		}
		normalize(robust = false) {
			return this.divideScalar(this.length() || 1);
		}
		setLength(length) {
			return this.normalize().multiplyScalar(length);
		}
		lerp(v, alpha) {
			this._x += (v.x - this._x) * alpha;
			this._y += (v.y - this._y) * alpha;
			this._z += (v.z - this._z) * alpha;
			return this;
		}
		lerpVecs(v1, v2, alpha) {
			return this.subVecs(v2, v1).multiplyScalar(alpha).add(v1);
		}
		slerp(v2, radian) {
			return this.slerpVecs(this, v2, radian);
		}
		/**
		*  v1 到 v2 选择angle弧度  v1，v2构成一个平面
		* @param v1
		* @param v2
		* @param alpha
		* @returns
		*/
		slerpVecs(v1, v2, radian) {
			this.crossVecs(v1, v2).normalize();
			_quat.setFromAxisAngle(this, radian);
			this.applyQuat(_quat);
		}
		cross(v, w) {
			if (w !== void 0) {
				console.warn("Vec3: .cross() now only accepts one argument. Use .crossVecs( a, b ) instead.");
				return this.crossVecs(v, w);
			}
			return this.crossVecs(this, v);
		}
		crossVecs(a, b) {
			var ax = a.x, ay = a.y, az = a.z;
			var bx = b.x, by = b.y, bz = b.z;
			this._x = ay * bz - az * by;
			this._y = az * bx - ax * bz;
			this._z = ax * by - ay * bx;
			return this;
		}
		projectOnVec(vec) {
			var scalar = vec.dot(this) / vec.lengthSq();
			return this.copy(vec).multiplyScalar(scalar);
		}
		/**
		* 投影到法线的所在平面  相当于平面上距离点最近的点
		* @param planeNormal
		* @returns
		*/
		projectOnPlaneNormal(normal, w = 0) {
			const lengthSq = normal.lengthSq();
			if (!lengthSq) throw new RangeError("Plane normal must be non-zero");
			return this.sub(normal.clone().multiplyScalar((normal.dot(this) + w) / lengthSq));
		}
		/**
		* 投影到平面
		* @param normal 正交化的法线
		* @param w  距离
		* @returns
		*/
		projectOnPlaneNormalDis(normal, w) {
			return this.projectOnPlaneNormal(normal, -w);
		}
		/**
		* 投影到平面
		* @param plane 平面
		* @returns
		*/
		projectOnPlane(plane) {
			return this.copy(this.distancePlane(plane).closests[1]);
		}
		/**
		* 从指定方向线(斜线，也可能是法线)上投影到平面
		* @param planeNormal
		* @param dir
		*/
		projectDirectionOnPlane(plane, dir) {
			const denominator = plane.normal.dot(dir);
			if (denominator === 0) throw new RangeError("Projection direction is parallel to the plane");
			return this.add(dir.clone().multiplyScalar(-(plane.normal.dot(this) + plane.w) / denominator));
		}
		reflect(normal) {
			return this.sub(_vec.copy(normal).multiplyScalar(2 * this.dot(normal)));
		}
		/**
		* 两个向量的夹角
		* @param v
		* @param normal
		* @returns
		*/
		angleTo(v, normal) {
			if (normal) return this.angleToEx(v, normal);
			var theta = this.dot(v) / Math.sqrt(this.lengthSq() * v.lengthSq());
			return Math.acos(clamp(theta, -1, 1));
		}
		/**
		* 一个向量到另一个向量的角度
		* @param v
		* @param normal
		* @returns
		*/
		angleToEx(v, normal) {
			var theta = this.dot(v) / Math.sqrt(this.lengthSq() * v.lengthSq());
			if (this.clone().cross(v).dot(normal) > 0) return Math.acos(clamp(theta, -1, 1));
			else return Math.PI * 2 - Math.acos(clamp(theta, -1, 1));
		}
		distanceTo(v) {
			return Math.sqrt(this.distanceToSquared(v));
		}
		distanceToSquared(v) {
			var dx = this._x - v.x, dy = this._y - v.y, dz = this._z - v.z;
			return dx * dx + dy * dy + dz * dz;
		}
		manhattanDistanceTo(v) {
			return Math.abs(this._x - v.x) + Math.abs(this._y - v.y) + Math.abs(this._z - v.z);
		}
		setFromSpherical(s) {
			return this.setFromSphericalCoords(s.radius, s.phi, s.theta);
		}
		setFromSphericalCoords(radius, phi, theta) {
			var sinPhiRadius = Math.sin(phi) * radius;
			this._x = sinPhiRadius * Math.sin(theta);
			this._y = Math.cos(phi) * radius;
			this._z = sinPhiRadius * Math.cos(theta);
			return this;
		}
		setFromCylindrical(c) {
			return this.setFromCylindricalCoords(c.radius, c.theta, c.y);
		}
		setFromCylindricalCoords(radius, theta, y) {
			this._x = radius * Math.sin(theta);
			this._y = y;
			this._z = radius * Math.cos(theta);
			return this;
		}
		setFromMatPosition(m) {
			var e = m.elements;
			this._x = e[12];
			this._y = e[13];
			this._z = e[14];
			return this;
		}
		setFromMatScale(m) {
			var sx = this.setFromMatColumn(m, 0).length();
			var sy = this.setFromMatColumn(m, 1).length();
			var sz = this.setFromMatColumn(m, 2).length();
			this._x = sx;
			this._y = sy;
			this._z = sz;
			return this;
		}
		setFromMatColumn(m, index) {
			return this.fromArray(m.elements, index * 4);
		}
		equals(v) {
			return v.x === this._x && v.y === this._y && v.z === this._z;
		}
		fromArray(array, offset) {
			if (offset === void 0) offset = 0;
			this._x = array[offset];
			this._y = array[offset + 1];
			this._z = array[offset + 2];
			return this;
		}
		toArray(array = [], offset = 0) {
			array[offset] = this._x;
			array[offset + 1] = this._y;
			array[offset + 2] = this._z;
			return array;
		}
		fromBufferAttribute(attribute, index, offset) {
			if (offset !== void 0) console.warn("Vec3: offset has been removed from .fromBufferAttribute().");
			this._x = attribute.getX(index);
			this._y = attribute.getY(index);
			this._z = attribute.getZ(index);
			return this;
		}
		toFixed(fractionDigits) {
			if (fractionDigits !== void 0) {
				this._x = parseFloat(this._x.toFixed(fractionDigits));
				this._y = parseFloat(this._y.toFixed(fractionDigits));
				this._z = parseFloat(this._z.toFixed(fractionDigits));
			}
			return this;
		}
		distancePoint(point) {
			return distanceResult(this.clone(), point.clone(), [0, 0]);
		}
		distanceVec3(point) {
			return this.distancePoint(point);
		}
		/**
		* 点到直线的距离  point distance to Line
		* @param line
		*/
		distanceLine(line) {
			return linearDistance(this, v3(), 0, 0, line.origin, line.direction, -1e400, 1e400);
		}
		/**
		* Test success
		* 到射线的距离
		* @param  {Line} line
		* @returns {Object} lineParameter 最近点的参数  lineClosest 最近点  distanceSqr 到最近点距离的平方  distance 到最近点距离
		*/
		distanceRay(ray) {
			return linearDistance(this, v3(), 0, 0, ray.origin, ray.direction, 0, 1e400);
		}
		/**
		* Test success
		* 到线段的距离
		* @param  {Line} line
		* @returns {Object} lineParameter 最近点的参数  lineClosest 最近点  distanceSqr 到最近点距离的平方  distance 到最近点距离
		*/
		distanceSegment(segment) {
			return linearDistance(this, v3(), 0, 0, segment.p0, segment.p1.clone().sub(segment.p0), 0, 1);
		}
		/**
		* 点与线段的距离
		* @param plane
		*/
		distancePlane(plane) {
			const n2 = plane.normal.lengthSq();
			if (!n2) throw new RangeError("Plane normal must be non-zero");
			const value = this.dot(plane.normal) + plane.w;
			const closest = this.clone().sub(plane.normal.clone().multiplyScalar(value / n2));
			return {
				...distanceResult(this.clone(), closest, [0, 0]),
				signedDistance: value / Math.sqrt(n2)
			};
		}
		/**
		* 点与圆圈的距离
		* @param {*} circle
		* @param {*} disk
		* @returns {} result
		*/
		distanceCircle(circle) {
			const normal = circle.normal.clone().normalize();
			const offset = this.clone().sub(circle.center);
			const radial = offset.clone().sub(normal.clone().multiplyScalar(normal.dot(offset)));
			const equidistant = radial.lengthSq() <= 1e-24 * Math.max(1, offset.lengthSq());
			if (equidistant) radial.crossVecs(normal, Math.abs(normal.x) < .9 ? Vec3.UnitX : Vec3.UnitY);
			const closest = circle.closestPoint(this);
			return {
				...distanceResult(this.clone(), closest, [0, 0]),
				circleClosest: closest,
				equidistant
			};
		}
		/**
		* 点与圆盘的距离
		* @param {*} Disk
		* @returns {} result
		*/
		distanceDisk(disk) {
			const normal = disk.normal.clone().normalize(), offset = this.clone().sub(disk.center);
			const signedDistance = normal.dot(offset), radial = offset.sub(normal.multiplyScalar(signedDistance));
			if (radial.length() > disk.radius) radial.normalize().multiplyScalar(disk.radius);
			const closest = disk.center.clone().add(radial);
			return {
				...distanceResult(this.clone(), closest, [0, 0]),
				diskClosest: closest,
				signedDistance
			};
		}
		/**
		* 点与线段的距离
		* 点与折线的距离 测试排除法，平均比线性检索(暴力法)要快两倍以上
		* @param { Polyline | Vec3[]} polyline
		*/
		distancePolyline(polyline) {
			return polylineDistance(Array.isArray(polyline) ? polyline : polyline.array, (a, b) => (() => {
				const d = b.clone().sub(a), t = clamp(this.clone().sub(a).dot(d) / (d.lengthSq() || 1), 0, 1);
				return distanceResult(this.clone(), a.clone().add(d.multiplyScalar(t)), [0, t]);
			})());
		}
		/**
		* 点到三角形的距离
		* @param {Triangle} triangle
		*/
		distanceTriangle(triangle) {
			return pointTriangle(this, triangle);
		}
		/**
		* 点到矩形的距离
		* @param  {Rectangle} rectangle
		*/
		distanceRectangle(rectangle) {
			const local = this.clone().sub(rectangle.center), axes = rectangle.axis, extent = rectangle.extent;
			const coordinates = axes.map((axis, i) => Math.max(-extent[i], Math.min(extent[i], local.dot(axis))));
			const closest = rectangle.center.add(axes[0].clone().multiplyScalar(coordinates[0])).add(axes[1].clone().multiplyScalar(coordinates[1]));
			return {
				...distanceResult(this.clone(), closest, [0, coordinates]),
				rectangleParameters: coordinates
			};
		}
		/**
		* 点到胶囊的距离
		* @param {Capsule} capsule
		*/
		distanceCapsule(capsule) {
			return roundedDistance(this.distanceSegment(capsule), 0, capsule.radius);
		}
		distanceSphere(sphere) {
			return roundedDistance(distanceResult(this.clone(), sphere.center.clone()), 0, sphere.radius);
		}
		distanceBox(box) {
			return reverseDistance(box.distancePoint(this));
		}
		kind = "Point";
		toJSON() {
			return {
				kind: this.kind,
				vertices: [this.toArray()]
			};
		}
	};
	var _vec = v3();
	var _quat = quat();
	function v3(x, y, z) {
		return new Vec3(x, y, z);
	}
	// src/math/Mat4.ts
	var Mat4 = class Mat4 {
		elements = [
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			0,
			1
		];
		isMat4 = true;
		constructor() {
			if (arguments.length > 0) console.error(" Mat4: the constructor no longer reads arguments. use .set() instead.");
		}
		set(n11, n12, n13, n14, n21, n22, n23, n24, n31, n32, n33, n34, n41, n42, n43, n44) {
			var te = this.elements;
			te[0] = n11;
			te[4] = n12;
			te[8] = n13;
			te[12] = n14;
			te[1] = n21;
			te[5] = n22;
			te[9] = n23;
			te[13] = n24;
			te[2] = n31;
			te[6] = n32;
			te[10] = n33;
			te[14] = n34;
			te[3] = n41;
			te[7] = n42;
			te[11] = n43;
			te[15] = n44;
			return this;
		}
		static get Identity() {
			return new Mat4();
		}
		identity() {
			this.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
			return this;
		}
		clone() {
			return new Mat4().fromArray(this.elements);
		}
		copy(m) {
			var te = this.elements;
			var me = m.elements;
			te[0] = me[0];
			te[1] = me[1];
			te[2] = me[2];
			te[3] = me[3];
			te[4] = me[4];
			te[5] = me[5];
			te[6] = me[6];
			te[7] = me[7];
			te[8] = me[8];
			te[9] = me[9];
			te[10] = me[10];
			te[11] = me[11];
			te[12] = me[12];
			te[13] = me[13];
			te[14] = me[14];
			te[15] = me[15];
			return this;
		}
		copyPosition(m) {
			var te = this.elements, me = m.elements;
			te[12] = me[12];
			te[13] = me[13];
			te[14] = me[14];
			return this;
		}
		extractBasis(xAxis, yAxis, zAxis) {
			xAxis.setFromMatColumn(this, 0);
			yAxis.setFromMatColumn(this, 1);
			zAxis.setFromMatColumn(this, 2);
			return this;
		}
		makeBasis(xAxis, yAxis, zAxis) {
			this.set(xAxis.x, yAxis.x, zAxis.x, 0, xAxis.y, yAxis.y, zAxis.y, 0, xAxis.z, yAxis.z, zAxis.z, 0, 0, 0, 0, 1);
			return this;
		}
		extractRotation(m) {
			var te = this.elements;
			var me = m.elements;
			var scaleX = 1 / _v1.setFromMatColumn(m, 0).length();
			var scaleY = 1 / _v1.setFromMatColumn(m, 1).length();
			var scaleZ = 1 / _v1.setFromMatColumn(m, 2).length();
			te[0] = me[0] * scaleX;
			te[1] = me[1] * scaleX;
			te[2] = me[2] * scaleX;
			te[3] = 0;
			te[4] = me[4] * scaleY;
			te[5] = me[5] * scaleY;
			te[6] = me[6] * scaleY;
			te[7] = 0;
			te[8] = me[8] * scaleZ;
			te[9] = me[9] * scaleZ;
			te[10] = me[10] * scaleZ;
			te[11] = 0;
			te[12] = 0;
			te[13] = 0;
			te[14] = 0;
			te[15] = 1;
			return this;
		}
		makeRotationFromEuler(euler) {
			if (!(euler && euler.isEuler)) console.error(" Mat4: .makeRotationFromEuler() now expects a Euler rotation rather than a Vec3 and order.");
			var te = this.elements;
			var x = euler.x, y = euler.y, z = euler.z;
			var a = Math.cos(x), b = Math.sin(x);
			var c = Math.cos(y), d = Math.sin(y);
			var e = Math.cos(z), f = Math.sin(z);
			if (euler.order === "XYZ") {
				var ae = a * e, af = a * f, be = b * e, bf = b * f;
				te[0] = c * e;
				te[4] = -c * f;
				te[8] = d;
				te[1] = af + be * d;
				te[5] = ae - bf * d;
				te[9] = -b * c;
				te[2] = bf - ae * d;
				te[6] = be + af * d;
				te[10] = a * c;
			} else if (euler.order === "YXZ") {
				var ce = c * e, cf = c * f, de = d * e, df = d * f;
				te[0] = ce + df * b;
				te[4] = de * b - cf;
				te[8] = a * d;
				te[1] = a * f;
				te[5] = a * e;
				te[9] = -b;
				te[2] = cf * b - de;
				te[6] = df + ce * b;
				te[10] = a * c;
			} else if (euler.order === "ZXY") {
				var ce = c * e, cf = c * f, de = d * e, df = d * f;
				te[0] = ce - df * b;
				te[4] = -a * f;
				te[8] = de + cf * b;
				te[1] = cf + de * b;
				te[5] = a * e;
				te[9] = df - ce * b;
				te[2] = -a * d;
				te[6] = b;
				te[10] = a * c;
			} else if (euler.order === "ZYX") {
				var ae = a * e, af = a * f, be = b * e, bf = b * f;
				te[0] = c * e;
				te[4] = be * d - af;
				te[8] = ae * d + bf;
				te[1] = c * f;
				te[5] = bf * d + ae;
				te[9] = af * d - be;
				te[2] = -d;
				te[6] = b * c;
				te[10] = a * c;
			} else if (euler.order === "YZX") {
				var ac = a * c, ad = a * d, bc = b * c, bd = b * d;
				te[0] = c * e;
				te[4] = bd - ac * f;
				te[8] = bc * f + ad;
				te[1] = f;
				te[5] = a * e;
				te[9] = -b * e;
				te[2] = -d * e;
				te[6] = ad * f + bc;
				te[10] = ac - bd * f;
			} else if (euler.order === "XZY") {
				var ac = a * c, ad = a * d, bc = b * c, bd = b * d;
				te[0] = c * e;
				te[4] = -f;
				te[8] = d * e;
				te[1] = ac * f + bd;
				te[5] = a * e;
				te[9] = ad * f - bc;
				te[2] = bc * f - ad;
				te[6] = b * e;
				te[10] = bd * f + ac;
			}
			te[3] = 0;
			te[7] = 0;
			te[11] = 0;
			te[12] = 0;
			te[13] = 0;
			te[14] = 0;
			te[15] = 1;
			return this;
		}
		makeRotationFromQuat(q) {
			return this.compose(_zero, q, _one);
		}
		lookAt(eye, target, up) {
			var te = this.elements;
			_z.subVecs(eye, target);
			if (_z.lengthSq() === 0) _z.z = 1;
			_z.normalize();
			_x.crossVecs(up, _z);
			if (_x.lengthSq() === 0) {
				if (Math.abs(up.z) === 1) _z.x += 1e-4;
				else _z.z += 1e-4;
				_z.normalize();
				_x.crossVecs(up, _z);
			}
			_x.normalize();
			_y.crossVecs(_z, _x);
			te[0] = _x.x;
			te[4] = _y.x;
			te[8] = _z.x;
			te[1] = _x.y;
			te[5] = _y.y;
			te[9] = _z.y;
			te[2] = _x.z;
			te[6] = _y.z;
			te[10] = _z.z;
			return this;
		}
		multiply(m, n) {
			if (n !== void 0) return this.multiplyMats(m, n);
			return this.multiplyMats(this, m);
		}
		premultiply(m) {
			return this.multiplyMats(m, this);
		}
		multiplyMats(a, b) {
			var ae = a.elements;
			var be = b.elements;
			var te = this.elements;
			var a11 = ae[0], a12 = ae[4], a13 = ae[8], a14 = ae[12];
			var a21 = ae[1], a22 = ae[5], a23 = ae[9], a24 = ae[13];
			var a31 = ae[2], a32 = ae[6], a33 = ae[10], a34 = ae[14];
			var a41 = ae[3], a42 = ae[7], a43 = ae[11], a44 = ae[15];
			var b11 = be[0], b12 = be[4], b13 = be[8], b14 = be[12];
			var b21 = be[1], b22 = be[5], b23 = be[9], b24 = be[13];
			var b31 = be[2], b32 = be[6], b33 = be[10], b34 = be[14];
			var b41 = be[3], b42 = be[7], b43 = be[11], b44 = be[15];
			te[0] = a11 * b11 + a12 * b21 + a13 * b31 + a14 * b41;
			te[4] = a11 * b12 + a12 * b22 + a13 * b32 + a14 * b42;
			te[8] = a11 * b13 + a12 * b23 + a13 * b33 + a14 * b43;
			te[12] = a11 * b14 + a12 * b24 + a13 * b34 + a14 * b44;
			te[1] = a21 * b11 + a22 * b21 + a23 * b31 + a24 * b41;
			te[5] = a21 * b12 + a22 * b22 + a23 * b32 + a24 * b42;
			te[9] = a21 * b13 + a22 * b23 + a23 * b33 + a24 * b43;
			te[13] = a21 * b14 + a22 * b24 + a23 * b34 + a24 * b44;
			te[2] = a31 * b11 + a32 * b21 + a33 * b31 + a34 * b41;
			te[6] = a31 * b12 + a32 * b22 + a33 * b32 + a34 * b42;
			te[10] = a31 * b13 + a32 * b23 + a33 * b33 + a34 * b43;
			te[14] = a31 * b14 + a32 * b24 + a33 * b34 + a34 * b44;
			te[3] = a41 * b11 + a42 * b21 + a43 * b31 + a44 * b41;
			te[7] = a41 * b12 + a42 * b22 + a43 * b32 + a44 * b42;
			te[11] = a41 * b13 + a42 * b23 + a43 * b33 + a44 * b43;
			te[15] = a41 * b14 + a42 * b24 + a43 * b34 + a44 * b44;
			return this;
		}
		multiplyScalar(s) {
			var te = this.elements;
			te[0] *= s;
			te[4] *= s;
			te[8] *= s;
			te[12] *= s;
			te[1] *= s;
			te[5] *= s;
			te[9] *= s;
			te[13] *= s;
			te[2] *= s;
			te[6] *= s;
			te[10] *= s;
			te[14] *= s;
			te[3] *= s;
			te[7] *= s;
			te[11] *= s;
			te[15] *= s;
			return this;
		}
		applyToBufferAttribute(attribute) {
			for (var i = 0, l = attribute.count; i < l; i++) {
				_v1.x = attribute.getX(i);
				_v1.y = attribute.getY(i);
				_v1.z = attribute.getZ(i);
				_v1.applyMat4(this);
				attribute.setXYZ(i, _v1.x, _v1.y, _v1.z);
			}
			return attribute;
		}
		determinant() {
			var te = this.elements;
			var n11 = te[0], n12 = te[4], n13 = te[8], n14 = te[12];
			var n21 = te[1], n22 = te[5], n23 = te[9], n24 = te[13];
			var n31 = te[2], n32 = te[6], n33 = te[10], n34 = te[14];
			var n41 = te[3], n42 = te[7], n43 = te[11], n44 = te[15];
			return n41 * (+n14 * n23 * n32 - n13 * n24 * n32 - n14 * n22 * n33 + n12 * n24 * n33 + n13 * n22 * n34 - n12 * n23 * n34) + n42 * (+n11 * n23 * n34 - n11 * n24 * n33 + n14 * n21 * n33 - n13 * n21 * n34 + n13 * n24 * n31 - n14 * n23 * n31) + n43 * (+n11 * n24 * n32 - n11 * n22 * n34 - n14 * n21 * n32 + n12 * n21 * n34 + n14 * n22 * n31 - n12 * n24 * n31) + n44 * (-n13 * n22 * n31 - n11 * n23 * n32 + n11 * n22 * n33 + n13 * n21 * n32 - n12 * n21 * n33 + n12 * n23 * n31);
		}
		transpose() {
			var te = this.elements;
			var tmp = te[1];
			te[1] = te[4];
			te[4] = tmp;
			tmp = te[2];
			te[2] = te[8];
			te[8] = tmp;
			tmp = te[6];
			te[6] = te[9];
			te[9] = tmp;
			tmp = te[3];
			te[3] = te[12];
			te[12] = tmp;
			tmp = te[7];
			te[7] = te[13];
			te[13] = tmp;
			tmp = te[11];
			te[11] = te[14];
			te[14] = tmp;
			return this;
		}
		setPosition(x, y, z) {
			var te = this.elements;
			if (x.isVec3) {
				te[12] = x.x;
				te[13] = x.y;
				te[14] = x.z;
			} else if (y !== void 0 && z !== void 0) {
				te[12] = x;
				te[13] = y;
				te[14] = z;
			} else if (x.x !== void 0 && x.y !== void 0 && x.z !== void 0) {
				te[12] = x.x;
				te[13] = x.y;
				te[14] = x.z;
			}
			return this;
		}
		/**
		* 矩阵求逆
		* @returns  自己
		*/
		invert() {
			const te = this.elements, n11 = te[0], n21 = te[1], n31 = te[2], n41 = te[3], n12 = te[4], n22 = te[5], n32 = te[6], n42 = te[7], n13 = te[8], n23 = te[9], n33 = te[10], n43 = te[11], n14 = te[12], n24 = te[13], n34 = te[14], n44 = te[15], t11 = n23 * n34 * n42 - n24 * n33 * n42 + n24 * n32 * n43 - n22 * n34 * n43 - n23 * n32 * n44 + n22 * n33 * n44, t12 = n14 * n33 * n42 - n13 * n34 * n42 - n14 * n32 * n43 + n12 * n34 * n43 + n13 * n32 * n44 - n12 * n33 * n44, t13 = n13 * n24 * n42 - n14 * n23 * n42 + n14 * n22 * n43 - n12 * n24 * n43 - n13 * n22 * n44 + n12 * n23 * n44, t14 = n14 * n23 * n32 - n13 * n24 * n32 - n14 * n22 * n33 + n12 * n24 * n33 + n13 * n22 * n34 - n12 * n23 * n34;
			const det = n11 * t11 + n21 * t12 + n31 * t13 + n41 * t14;
			if (det === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
			const detInv = 1 / det;
			te[0] = t11 * detInv;
			te[1] = (n24 * n33 * n41 - n23 * n34 * n41 - n24 * n31 * n43 + n21 * n34 * n43 + n23 * n31 * n44 - n21 * n33 * n44) * detInv;
			te[2] = (n22 * n34 * n41 - n24 * n32 * n41 + n24 * n31 * n42 - n21 * n34 * n42 - n22 * n31 * n44 + n21 * n32 * n44) * detInv;
			te[3] = (n23 * n32 * n41 - n22 * n33 * n41 - n23 * n31 * n42 + n21 * n33 * n42 + n22 * n31 * n43 - n21 * n32 * n43) * detInv;
			te[4] = t12 * detInv;
			te[5] = (n13 * n34 * n41 - n14 * n33 * n41 + n14 * n31 * n43 - n11 * n34 * n43 - n13 * n31 * n44 + n11 * n33 * n44) * detInv;
			te[6] = (n14 * n32 * n41 - n12 * n34 * n41 - n14 * n31 * n42 + n11 * n34 * n42 + n12 * n31 * n44 - n11 * n32 * n44) * detInv;
			te[7] = (n12 * n33 * n41 - n13 * n32 * n41 + n13 * n31 * n42 - n11 * n33 * n42 - n12 * n31 * n43 + n11 * n32 * n43) * detInv;
			te[8] = t13 * detInv;
			te[9] = (n14 * n23 * n41 - n13 * n24 * n41 - n14 * n21 * n43 + n11 * n24 * n43 + n13 * n21 * n44 - n11 * n23 * n44) * detInv;
			te[10] = (n12 * n24 * n41 - n14 * n22 * n41 + n14 * n21 * n42 - n11 * n24 * n42 - n12 * n21 * n44 + n11 * n22 * n44) * detInv;
			te[11] = (n13 * n22 * n41 - n12 * n23 * n41 - n13 * n21 * n42 + n11 * n23 * n42 + n12 * n21 * n43 - n11 * n22 * n43) * detInv;
			te[12] = t14 * detInv;
			te[13] = (n13 * n24 * n31 - n14 * n23 * n31 + n14 * n21 * n33 - n11 * n24 * n33 - n13 * n21 * n34 + n11 * n23 * n34) * detInv;
			te[14] = (n14 * n22 * n31 - n12 * n24 * n31 - n14 * n21 * n32 + n11 * n24 * n32 + n12 * n21 * n34 - n11 * n22 * n34) * detInv;
			te[15] = (n12 * n23 * n31 - n13 * n22 * n31 + n13 * n21 * n32 - n11 * n23 * n32 - n12 * n21 * n33 + n11 * n22 * n33) * detInv;
			return this;
		}
		getInverse(m, throwOnDegenerate = true) {
			var te = this.elements, me = m.elements, n11 = me[0], n21 = me[1], n31 = me[2], n41 = me[3], n12 = me[4], n22 = me[5], n32 = me[6], n42 = me[7], n13 = me[8], n23 = me[9], n33 = me[10], n43 = me[11], n14 = me[12], n24 = me[13], n34 = me[14], n44 = me[15], t11 = n23 * n34 * n42 - n24 * n33 * n42 + n24 * n32 * n43 - n22 * n34 * n43 - n23 * n32 * n44 + n22 * n33 * n44, t12 = n14 * n33 * n42 - n13 * n34 * n42 - n14 * n32 * n43 + n12 * n34 * n43 + n13 * n32 * n44 - n12 * n33 * n44, t13 = n13 * n24 * n42 - n14 * n23 * n42 + n14 * n22 * n43 - n12 * n24 * n43 - n13 * n22 * n44 + n12 * n23 * n44, t14 = n14 * n23 * n32 - n13 * n24 * n32 - n14 * n22 * n33 + n12 * n24 * n33 + n13 * n22 * n34 - n12 * n23 * n34;
			var det = n11 * t11 + n21 * t12 + n31 * t13 + n41 * t14;
			if (det === 0) {
				var msg = " Mat4: .getInverse() can't invert matrix, determinant is 0";
				if (throwOnDegenerate === true) throw new Error(msg);
				else console.warn(msg);
				return this.identity();
			}
			var detInv = 1 / det;
			te[0] = t11 * detInv;
			te[1] = (n24 * n33 * n41 - n23 * n34 * n41 - n24 * n31 * n43 + n21 * n34 * n43 + n23 * n31 * n44 - n21 * n33 * n44) * detInv;
			te[2] = (n22 * n34 * n41 - n24 * n32 * n41 + n24 * n31 * n42 - n21 * n34 * n42 - n22 * n31 * n44 + n21 * n32 * n44) * detInv;
			te[3] = (n23 * n32 * n41 - n22 * n33 * n41 - n23 * n31 * n42 + n21 * n33 * n42 + n22 * n31 * n43 - n21 * n32 * n43) * detInv;
			te[4] = t12 * detInv;
			te[5] = (n13 * n34 * n41 - n14 * n33 * n41 + n14 * n31 * n43 - n11 * n34 * n43 - n13 * n31 * n44 + n11 * n33 * n44) * detInv;
			te[6] = (n14 * n32 * n41 - n12 * n34 * n41 - n14 * n31 * n42 + n11 * n34 * n42 + n12 * n31 * n44 - n11 * n32 * n44) * detInv;
			te[7] = (n12 * n33 * n41 - n13 * n32 * n41 + n13 * n31 * n42 - n11 * n33 * n42 - n12 * n31 * n43 + n11 * n32 * n43) * detInv;
			te[8] = t13 * detInv;
			te[9] = (n14 * n23 * n41 - n13 * n24 * n41 - n14 * n21 * n43 + n11 * n24 * n43 + n13 * n21 * n44 - n11 * n23 * n44) * detInv;
			te[10] = (n12 * n24 * n41 - n14 * n22 * n41 + n14 * n21 * n42 - n11 * n24 * n42 - n12 * n21 * n44 + n11 * n22 * n44) * detInv;
			te[11] = (n13 * n22 * n41 - n12 * n23 * n41 - n13 * n21 * n42 + n11 * n23 * n42 + n12 * n21 * n43 - n11 * n22 * n43) * detInv;
			te[12] = t14 * detInv;
			te[13] = (n13 * n24 * n31 - n14 * n23 * n31 + n14 * n21 * n33 - n11 * n24 * n33 - n13 * n21 * n34 + n11 * n23 * n34) * detInv;
			te[14] = (n14 * n22 * n31 - n12 * n24 * n31 - n14 * n21 * n32 + n11 * n24 * n32 + n12 * n21 * n34 - n11 * n22 * n34) * detInv;
			te[15] = (n12 * n23 * n31 - n13 * n22 * n31 + n13 * n21 * n32 - n11 * n23 * n32 - n12 * n21 * n33 + n11 * n22 * n33) * detInv;
			return this;
		}
		scale(v) {
			var te = this.elements;
			var x = v.x, y = v.y, z = v.z;
			te[0] *= x;
			te[4] *= y;
			te[8] *= z;
			te[1] *= x;
			te[5] *= y;
			te[9] *= z;
			te[2] *= x;
			te[6] *= y;
			te[10] *= z;
			te[3] *= x;
			te[7] *= y;
			te[11] *= z;
			return this;
		}
		getMaxScaleOnAxis() {
			var te = this.elements;
			var scaleXSq = te[0] * te[0] + te[1] * te[1] + te[2] * te[2];
			var scaleYSq = te[4] * te[4] + te[5] * te[5] + te[6] * te[6];
			var scaleZSq = te[8] * te[8] + te[9] * te[9] + te[10] * te[10];
			return Math.sqrt(Math.max(scaleXSq, scaleYSq, scaleZSq));
		}
		makeTranslation(x, y, z) {
			this.set(1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z, 0, 0, 0, 1);
			return this;
		}
		makeRotationX(theta) {
			var c = Math.cos(theta), s = Math.sin(theta);
			this.set(1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1);
			return this;
		}
		makeRotationY(theta) {
			var c = Math.cos(theta), s = Math.sin(theta);
			this.set(c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1);
			return this;
		}
		makeRotationZ(theta) {
			var c = Math.cos(theta), s = Math.sin(theta);
			this.set(c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
			return this;
		}
		makeRotationAxis(axis, angle) {
			var c = Math.cos(angle);
			var s = Math.sin(angle);
			var t = 1 - c;
			var x = axis.x, y = axis.y, z = axis.z;
			var tx = t * x, ty = t * y;
			this.set(tx * x + c, tx * y - s * z, tx * z + s * y, 0, tx * y + s * z, ty * y + c, ty * z - s * x, 0, tx * z - s * y, ty * z + s * x, t * z * z + c, 0, 0, 0, 0, 1);
			return this;
		}
		makeScale(x, y, z) {
			this.set(x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1);
			return this;
		}
		/**
		*  6个参数 都是由两个值来影响  [v1][v2]  v1表示v2轴在v1轴产生效果
		* @param xy
		* @param xz
		* @param yx
		* @param yz
		* @param zx
		* @param zy
		* @returns
		*/
		makeShear(xy, xz, yx, yz, zx, zy) {
			this.set(1, yx, zx, 0, xy, 1, zy, 0, xz, yz, 1, 0, 0, 0, 0, 1);
			return this;
		}
		compose(position, quat, scale) {
			var te = this.elements;
			var x = quat._x, y = quat._y, z = quat._z, w = quat._w;
			var x2 = x + x, y2 = y + y, z2 = z + z;
			var xx = x * x2, xy = x * y2, xz = x * z2;
			var yy = y * y2, yz = y * z2, zz = z * z2;
			var wx = w * x2, wy = w * y2, wz = w * z2;
			var sx = scale.x, sy = scale.y, sz = scale.z;
			te[0] = (1 - (yy + zz)) * sx;
			te[1] = (xy + wz) * sx;
			te[2] = (xz - wy) * sx;
			te[3] = 0;
			te[4] = (xy - wz) * sy;
			te[5] = (1 - (xx + zz)) * sy;
			te[6] = (yz + wx) * sy;
			te[7] = 0;
			te[8] = (xz + wy) * sz;
			te[9] = (yz - wx) * sz;
			te[10] = (1 - (xx + yy)) * sz;
			te[11] = 0;
			te[12] = position.x;
			te[13] = position.y;
			te[14] = position.z;
			te[15] = 1;
			return this;
		}
		decompose(position, quat, scale) {
			var te = this.elements;
			var sx = _v1.set(te[0], te[1], te[2]).length();
			var sy = _v1.set(te[4], te[5], te[6]).length();
			var sz = _v1.set(te[8], te[9], te[10]).length();
			if (this.determinant() < 0) sx = -sx;
			position.x = te[12];
			position.y = te[13];
			position.z = te[14];
			_m1$1.copy(this);
			var invSX = 1 / sx;
			var invSY = 1 / sy;
			var invSZ = 1 / sz;
			_m1$1.elements[0] *= invSX;
			_m1$1.elements[1] *= invSX;
			_m1$1.elements[2] *= invSX;
			_m1$1.elements[4] *= invSY;
			_m1$1.elements[5] *= invSY;
			_m1$1.elements[6] *= invSY;
			_m1$1.elements[8] *= invSZ;
			_m1$1.elements[9] *= invSZ;
			_m1$1.elements[10] *= invSZ;
			quat.setFromRotationMat(_m1$1);
			scale.x = sx;
			scale.y = sy;
			scale.z = sz;
			return this;
		}
		makePerspective(left, right, top, bottom, near, far) {
			if (far === void 0) console.warn(" Mat4: .makePerspective() has been redefined and has a new signature. Please check the docs.");
			var te = this.elements;
			var x = 2 * near / (right - left);
			var y = 2 * near / (top - bottom);
			var a = (right + left) / (right - left);
			var b = (top + bottom) / (top - bottom);
			var c = -(far + near) / (far - near);
			var d = -2 * far * near / (far - near);
			te[0] = x;
			te[4] = 0;
			te[8] = a;
			te[12] = 0;
			te[1] = 0;
			te[5] = y;
			te[9] = b;
			te[13] = 0;
			te[2] = 0;
			te[6] = 0;
			te[10] = c;
			te[14] = d;
			te[3] = 0;
			te[7] = 0;
			te[11] = -1;
			te[15] = 0;
			return this;
		}
		makeOrthographic(left, right, top, bottom, near, far) {
			var te = this.elements;
			var w = 1 / (right - left);
			var h = 1 / (top - bottom);
			var p = 1 / (far - near);
			var x = (right + left) * w;
			var y = (top + bottom) * h;
			var z = (far + near) * p;
			te[0] = 2 * w;
			te[4] = 0;
			te[8] = 0;
			te[12] = -x;
			te[1] = 0;
			te[5] = 2 * h;
			te[9] = 0;
			te[13] = -y;
			te[2] = 0;
			te[6] = 0;
			te[10] = -2 * p;
			te[14] = -z;
			te[3] = 0;
			te[7] = 0;
			te[11] = 0;
			te[15] = 1;
			return this;
		}
		equals(matrix) {
			var te = this.elements;
			var me = matrix.elements;
			for (var i = 0; i < 16; i++) if (te[i] !== me[i]) return false;
			return true;
		}
		fromArray(array, offset = 0) {
			for (var i = 0; i < 16; i++) this.elements[i] = array[i + offset];
			return this;
		}
		toArray(array = [], offset = 0) {
			var te = this.elements;
			array[offset] = te[0];
			array[offset + 1] = te[1];
			array[offset + 2] = te[2];
			array[offset + 3] = te[3];
			array[offset + 4] = te[4];
			array[offset + 5] = te[5];
			array[offset + 6] = te[6];
			array[offset + 7] = te[7];
			array[offset + 8] = te[8];
			array[offset + 9] = te[9];
			array[offset + 10] = te[10];
			array[offset + 11] = te[11];
			array[offset + 12] = te[12];
			array[offset + 13] = te[13];
			array[offset + 14] = te[14];
			array[offset + 15] = te[15];
			return array;
		}
	};
	var _v1 = v3();
	var _m1$1 = m4();
	m4();
	var _zero = v3(0, 0, 0);
	var _one = v3(1, 1, 1);
	var _x = v3();
	var _y = v3();
	var _z = v3();
	function m4() {
		return new Mat4();
	}
	// src/math/Euler.ts
	var _matrix = m4();
	var _Quat = quat();
	var DefaultOrder = "XYZ";
	var Euler = class Euler {
		_x;
		_y;
		_z;
		_order;
		isEuler = true;
		constructor(_x = 0, _y = 0, _z = 0, _order = DefaultOrder) {
			this._x = _x;
			this._y = _y;
			this._z = _z;
			this._order = _order;
		}
		get x() {
			return this._x;
		}
		set x(value) {
			if (this._x !== value) this._x = value;
		}
		get y() {
			return this._y;
		}
		set y(value) {
			if (this._y !== value) this._y = value;
		}
		get z() {
			return this._z;
		}
		set z(value) {
			if (this._z !== value) this._z = value;
		}
		get order() {
			return this._order;
		}
		set order(value) {
			if (this._order !== value) this._order = value;
		}
		set(x, y, z, order) {
			this._x = x;
			this._y = y;
			this._z = z;
			this._order = order || this._order;
			return this;
		}
		clone() {
			return new Euler(this._x, this._y, this._z, this._order);
		}
		copy(Euler) {
			this._x = Euler._x;
			this._y = Euler._y;
			this._z = Euler._z;
			this._order = Euler._order;
			return this;
		}
		setFromRotationMat(m, order, update) {
			var te = m.elements;
			var m11 = te[0], m12 = te[4], m13 = te[8];
			var m21 = te[1], m22 = te[5], m23 = te[9];
			var m31 = te[2], m32 = te[6], m33 = te[10];
			order = order || this._order;
			if (order === "XYZ") {
				this._y = Math.asin(clamp(m13, -1, 1));
				if (Math.abs(m13) < .9999999) {
					this._x = Math.atan2(-m23, m33);
					this._z = Math.atan2(-m12, m11);
				} else {
					this._x = Math.atan2(m32, m22);
					this._z = 0;
				}
			} else if (order === "YXZ") {
				this._x = Math.asin(-clamp(m23, -1, 1));
				if (Math.abs(m23) < .9999999) {
					this._y = Math.atan2(m13, m33);
					this._z = Math.atan2(m21, m22);
				} else {
					this._y = Math.atan2(-m31, m11);
					this._z = 0;
				}
			} else if (order === "ZXY") {
				this._x = Math.asin(clamp(m32, -1, 1));
				if (Math.abs(m32) < .9999999) {
					this._y = Math.atan2(-m31, m33);
					this._z = Math.atan2(-m12, m22);
				} else {
					this._y = 0;
					this._z = Math.atan2(m21, m11);
				}
			} else if (order === "ZYX") {
				this._y = Math.asin(-clamp(m31, -1, 1));
				if (Math.abs(m31) < .9999999) {
					this._x = Math.atan2(m32, m33);
					this._z = Math.atan2(m21, m11);
				} else {
					this._x = 0;
					this._z = Math.atan2(-m12, m22);
				}
			} else if (order === "YZX") {
				this._z = Math.asin(clamp(m21, -1, 1));
				if (Math.abs(m21) < .9999999) {
					this._x = Math.atan2(-m23, m22);
					this._y = Math.atan2(-m31, m11);
				} else {
					this._x = 0;
					this._y = Math.atan2(m13, m33);
				}
			} else if (order === "XZY") {
				this._z = Math.asin(-clamp(m12, -1, 1));
				if (Math.abs(m12) < .9999999) {
					this._x = Math.atan2(m32, m22);
					this._y = Math.atan2(m13, m11);
				} else {
					this._x = Math.atan2(-m23, m33);
					this._y = 0;
				}
			} else console.warn("Euler: .setFromRotationMat() given unsupported order: " + order);
			this._order = order;
			if (update !== false) return this;
		}
		setFromQuat(q, order, update) {
			_matrix.makeRotationFromQuat(q);
			return this.setFromRotationMat(_matrix, order, update);
		}
		setFromVec3(v, order) {
			return this.set(v.x, v.y, v.z, order || this._order);
		}
		reorder(newOrder) {
			_Quat.setFromEuler(this);
			return this.setFromQuat(_Quat, newOrder);
		}
		equals(Euler) {
			return Euler._x === this._x && Euler._y === this._y && Euler._z === this._z && Euler._order === this._order;
		}
		fromArray(array) {
			this._x = array[0];
			this._y = array[1];
			this._z = array[2];
			if (array[3] !== void 0) this._order = array[3];
			return this;
		}
		toArray(array = [], offset = 0) {
			array[offset] = this._x;
			array[offset + 1] = this._y;
			array[offset + 2] = this._z;
			array[offset + 3] = this._order;
			return array;
		}
		toVec3(optionalResult) {
			if (optionalResult) return optionalResult.set(this._x, this._y, this._z);
			else return v3(this._x, this._y, this._z);
		}
	};
	function euler(x, y, z) {
		return new Euler(x, y, z);
	}
	// src/math/Mat3.ts
	var _Vec = v3();
	var Mat3 = class Mat3 {
		elements = [
			1,
			0,
			0,
			0,
			1,
			0,
			0,
			0,
			1
		];
		isMat3 = true;
		constructor() {
			if (arguments.length > 0) console.error("Mat3: the constructor no longer reads arguments. use .set() instead.");
		}
		set(n11, n12, n13, n21, n22, n23, n31, n32, n33) {
			var te = this.elements;
			te[0] = n11;
			te[1] = n21;
			te[2] = n31;
			te[3] = n12;
			te[4] = n22;
			te[5] = n32;
			te[6] = n13;
			te[7] = n23;
			te[8] = n33;
			return this;
		}
		identity() {
			this.set(1, 0, 0, 0, 1, 0, 0, 0, 1);
			return this;
		}
		clone() {
			return new Mat3().fromArray(this.elements);
		}
		copy(m) {
			var te = this.elements;
			var me = m.elements;
			te[0] = me[0];
			te[1] = me[1];
			te[2] = me[2];
			te[3] = me[3];
			te[4] = me[4];
			te[5] = me[5];
			te[6] = me[6];
			te[7] = me[7];
			te[8] = me[8];
			return this;
		}
		setFromMat4(m) {
			var me = m.elements;
			this.set(me[0], me[4], me[8], me[1], me[5], me[9], me[2], me[6], me[10]);
			return this;
		}
		applyToBufferAttribute(attribute) {
			for (var i = 0, l = attribute.count; i < l; i++) {
				_Vec.x = attribute.getX(i);
				_Vec.y = attribute.getY(i);
				_Vec.z = attribute.getZ(i);
				_Vec.applyMat3(this);
				attribute.setXYZ(i, _Vec.x, _Vec.y, _Vec.z);
			}
			return attribute;
		}
		multiply(m) {
			return this.multiplyMatrices(this, m);
		}
		premultiply(m) {
			return this.multiplyMatrices(m, this);
		}
		multiplyMatrices(a, b) {
			var ae = a.elements;
			var be = b.elements;
			var te = this.elements;
			var a11 = ae[0], a12 = ae[3], a13 = ae[6];
			var a21 = ae[1], a22 = ae[4], a23 = ae[7];
			var a31 = ae[2], a32 = ae[5], a33 = ae[8];
			var b11 = be[0], b12 = be[3], b13 = be[6];
			var b21 = be[1], b22 = be[4], b23 = be[7];
			var b31 = be[2], b32 = be[5], b33 = be[8];
			te[0] = a11 * b11 + a12 * b21 + a13 * b31;
			te[3] = a11 * b12 + a12 * b22 + a13 * b32;
			te[6] = a11 * b13 + a12 * b23 + a13 * b33;
			te[1] = a21 * b11 + a22 * b21 + a23 * b31;
			te[4] = a21 * b12 + a22 * b22 + a23 * b32;
			te[7] = a21 * b13 + a22 * b23 + a23 * b33;
			te[2] = a31 * b11 + a32 * b21 + a33 * b31;
			te[5] = a31 * b12 + a32 * b22 + a33 * b32;
			te[8] = a31 * b13 + a32 * b23 + a33 * b33;
			return this;
		}
		multiplyScalar(s) {
			var te = this.elements;
			te[0] *= s;
			te[3] *= s;
			te[6] *= s;
			te[1] *= s;
			te[4] *= s;
			te[7] *= s;
			te[2] *= s;
			te[5] *= s;
			te[8] *= s;
			return this;
		}
		determinant() {
			var te = this.elements;
			var a = te[0], b = te[1], c = te[2], d = te[3], e = te[4], f = te[5], g = te[6], h = te[7], i = te[8];
			return a * e * i - a * f * h - b * d * i + b * f * g + c * d * h - c * e * g;
		}
		getInverse(matrix, throwOnDegenerate = false) {
			if (matrix && matrix.isMat4) console.error("Mat3: .getInverse() no longer takes a Mat4 argument.");
			var me = matrix.elements, te = this.elements, n11 = me[0], n21 = me[1], n31 = me[2], n12 = me[3], n22 = me[4], n32 = me[5], n13 = me[6], n23 = me[7], n33 = me[8], t11 = n33 * n22 - n32 * n23, t12 = n32 * n13 - n33 * n12, t13 = n23 * n12 - n22 * n13, det = n11 * t11 + n21 * t12 + n31 * t13;
			if (det === 0) {
				var msg = "Mat3: .getInverse() can't invert matrix, determinant is 0";
				if (throwOnDegenerate === true) throw new Error(msg);
				else console.warn(msg);
				return this.identity();
			}
			var detInv = 1 / det;
			te[0] = t11 * detInv;
			te[1] = (n31 * n23 - n33 * n21) * detInv;
			te[2] = (n32 * n21 - n31 * n22) * detInv;
			te[3] = t12 * detInv;
			te[4] = (n33 * n11 - n31 * n13) * detInv;
			te[5] = (n31 * n12 - n32 * n11) * detInv;
			te[6] = t13 * detInv;
			te[7] = (n21 * n13 - n23 * n11) * detInv;
			te[8] = (n22 * n11 - n21 * n12) * detInv;
			return this;
		}
		transpose() {
			var tmp, m = this.elements;
			tmp = m[1];
			m[1] = m[3];
			m[3] = tmp;
			tmp = m[2];
			m[2] = m[6];
			m[6] = tmp;
			tmp = m[5];
			m[5] = m[7];
			m[7] = tmp;
			return this;
		}
		getNormalMat(mat4) {
			return this.setFromMat4(mat4).getInverse(this).transpose();
		}
		transposeIntoArray(r) {
			var m = this.elements;
			r[0] = m[0];
			r[1] = m[3];
			r[2] = m[6];
			r[3] = m[1];
			r[4] = m[4];
			r[5] = m[7];
			r[6] = m[2];
			r[7] = m[5];
			r[8] = m[8];
			return this;
		}
		setUvTransform(tx, ty, sx, sy, rotation, cx, cy) {
			var c = Math.cos(rotation);
			var s = Math.sin(rotation);
			this.set(sx * c, sx * s, -sx * (c * cx + s * cy) + cx + tx, -sy * s, sy * c, -sy * (-s * cx + c * cy) + cy + ty, 0, 0, 1);
		}
		scale(sx, sy) {
			var te = this.elements;
			te[0] *= sx;
			te[3] *= sx;
			te[6] *= sx;
			te[1] *= sy;
			te[4] *= sy;
			te[7] *= sy;
			return this;
		}
		rotate(theta) {
			var c = Math.cos(theta);
			var s = Math.sin(theta);
			var te = this.elements;
			var a11 = te[0], a12 = te[3], a13 = te[6];
			var a21 = te[1], a22 = te[4], a23 = te[7];
			te[0] = c * a11 + s * a21;
			te[3] = c * a12 + s * a22;
			te[6] = c * a13 + s * a23;
			te[1] = -s * a11 + c * a21;
			te[4] = -s * a12 + c * a22;
			te[7] = -s * a13 + c * a23;
			return this;
		}
		translate(tx, ty) {
			var te = this.elements;
			te[0] += tx * te[2];
			te[3] += tx * te[5];
			te[6] += tx * te[8];
			te[1] += ty * te[2];
			te[4] += ty * te[5];
			te[7] += ty * te[8];
			return this;
		}
		equals(matrix) {
			var te = this.elements;
			var me = matrix.elements;
			for (var i = 0; i < 9; i++) if (te[i] !== me[i]) return false;
			return true;
		}
		fromArray(array, offset = 0) {
			for (var i = 0; i < 9; i++) this.elements[i] = array[i + offset];
			return this;
		}
		toArray(array = [], offset = 0) {
			var te = this.elements;
			array[offset] = te[0];
			array[offset + 1] = te[1];
			array[offset + 2] = te[2];
			array[offset + 3] = te[3];
			array[offset + 4] = te[4];
			array[offset + 5] = te[5];
			array[offset + 6] = te[6];
			array[offset + 7] = te[7];
			array[offset + 8] = te[8];
			return array;
		}
	};
	function m3() {
		return new Mat3();
	}
	// src/math/Vec2.ts
	var Vec2 = class Vec2 {
		_x;
		_y;
		isVec2 = true;
		constructor(_x = 0, _y = 0) {
			this._x = _x;
			this._y = _y;
		}
		get x() {
			return this._x;
		}
		set x(value) {
			if (this._x !== value) this._x = value;
		}
		get y() {
			return this._y;
		}
		set y(value) {
			if (this._y !== value) this._y = value;
		}
		static isVec2(v) {
			return !isNaN(v.x) && !isNaN(v.y) && isNaN(v.z) && isNaN(v.w);
		}
		get width() {
			return this._x;
		}
		set width(value) {
			this._x = value;
		}
		get height() {
			return this._y;
		}
		set height(value) {
			this._y = value;
		}
		static get UnitX() {
			return new Vec2(1, 0);
		}
		static get UnitY() {
			return new Vec2(0, 1);
		}
		set(x, y) {
			this._x = x;
			this._y = y;
			return this;
		}
		setScalar(scalar) {
			this._x = scalar;
			this._y = scalar;
			return this;
		}
		setX(x) {
			this._x = x;
			return this;
		}
		setY(y) {
			this._y = y;
			return this;
		}
		setComponent(index, value) {
			switch (index) {
				case 0:
					this._x = value;
					break;
				case 1:
					this._y = value;
					break;
				default: throw new Error("index is out of range: " + index);
			}
			return this;
		}
		getComponent(index) {
			switch (index) {
				case 0: return this._x;
				case 1: return this._y;
				default: throw new Error("index is out of range: " + index);
			}
		}
		clone() {
			return new Vec2(this._x, this._y);
		}
		copy(v) {
			this._x = v.x;
			this._y = v.y;
			return this;
		}
		add(v, w) {
			if (w !== void 0) {
				console.warn("Vec2: .add() now only accepts one argument. Use .addVecs( a, b ) instead.");
				return this.addVecs(v, w);
			}
			this._x += v.x;
			this._y += v.y;
			return this;
		}
		addScalar(s) {
			this._x += s;
			this._y += s;
			return this;
		}
		addVecs(a, b) {
			this._x = a.x + b.x;
			this._y = a.y + b.y;
			return this;
		}
		addScaledVec(v, s) {
			this._x += v.x * s;
			this._y += v.y * s;
			return this;
		}
		sub(v, w) {
			if (w !== void 0) {
				console.warn("Vec2: .sub() now only accepts one argument. Use .subVecs( a, b ) instead.");
				return this.subVecs(v, w);
			}
			this._x -= v.x;
			this._y -= v.y;
			return this;
		}
		subScalar(s) {
			this._x -= s;
			this._y -= s;
			return this;
		}
		subVecs(a, b) {
			this._x = a.x - b.x;
			this._y = a.y - b.y;
			return this;
		}
		multiply(v) {
			this._x *= v.x;
			this._y *= v.y;
			return this;
		}
		multiplyScalar(scalar) {
			this._x *= scalar;
			this._y *= scalar;
			return this;
		}
		divide(v) {
			this._x /= v.x;
			this._y /= v.y;
			return this;
		}
		divideScalar(scalar) {
			return this.multiplyScalar(1 / scalar);
		}
		applyMat3(m) {
			var x = this._x, y = this._y;
			var e = m.elements;
			this._x = e[0] * x + e[3] * y + e[6];
			this._y = e[1] * x + e[4] * y + e[7];
			return this;
		}
		min(v) {
			this._x = Math.min(this._x, v.x);
			this._y = Math.min(this._y, v.y);
			return this;
		}
		max(v) {
			this._x = Math.max(this._x, v.x);
			this._y = Math.max(this._y, v.y);
			return this;
		}
		clamp(min, max) {
			this._x = Math.max(min.x, Math.min(max.x, this._x));
			this._y = Math.max(min.y, Math.min(max.y, this._y));
			return this;
		}
		clampScalar(minVal, maxVal) {
			this._x = Math.max(minVal, Math.min(maxVal, this._x));
			this._y = Math.max(minVal, Math.min(maxVal, this._y));
			return this;
		}
		clampLength(min, max) {
			var length = this.length();
			return this.divideScalar(length || 1).multiplyScalar(Math.max(min, Math.min(max, length)));
		}
		floor() {
			this._x = Math.floor(this._x);
			this._y = Math.floor(this._y);
			return this;
		}
		ceil() {
			this._x = Math.ceil(this._x);
			this._y = Math.ceil(this._y);
			return this;
		}
		round() {
			this._x = Math.round(this._x);
			this._y = Math.round(this._y);
			return this;
		}
		roundToZero() {
			this._x = this._x < 0 ? Math.ceil(this._x) : Math.floor(this._x);
			this._y = this._y < 0 ? Math.ceil(this._y) : Math.floor(this._y);
			return this;
		}
		negate() {
			this._x = -this._x;
			this._y = -this._y;
			return this;
		}
		dot(v) {
			return this._x * v.x + this._y * v.y;
		}
		cross(v) {
			return this._x * v.y - this._y * v.x;
		}
		lengthSq() {
			return this._x * this._x + this._y * this._y;
		}
		length() {
			return Math.sqrt(this._x * this._x + this._y * this._y);
		}
		manhattanLength() {
			return Math.abs(this._x) + Math.abs(this._y);
		}
		normalize() {
			return this.divideScalar(this.length() || 1);
		}
		angle() {
			var angle = Math.atan2(this._y, this._x);
			if (angle < 0) angle += 2 * Math.PI;
			return angle;
		}
		distanceTo(v) {
			return Math.sqrt(this.distanceToSquared(v));
		}
		distanceToSquared(v) {
			var dx = this._x - v.x, dy = this._y - v.y;
			return dx * dx + dy * dy;
		}
		manhattanDistanceTo(v) {
			return Math.abs(this._x - v.x) + Math.abs(this._y - v.y);
		}
		setLength(length) {
			return this.normalize().multiplyScalar(length);
		}
		lerp(v, alpha) {
			this._x += (v.x - this._x) * alpha;
			this._y += (v.y - this._y) * alpha;
			return this;
		}
		lerpVecs(v1, v2, alpha) {
			return this.subVecs(v2, v1).multiplyScalar(alpha).add(v1);
		}
		equals(v) {
			return v.x === this._x && v.y === this._y;
		}
		fromArray(array, offset = 0) {
			this._x = array[offset];
			this._y = array[offset + 1];
			return this;
		}
		toArray(array = [], offset = 0) {
			array[offset] = this._x;
			array[offset + 1] = this._y;
			return array;
		}
		fromBufferAttribute(attribute, index, offset) {
			if (offset !== void 0) console.warn("Vec2: offset has been removed from .fromBufferAttribute().");
			this._x = attribute.getX(index);
			this._y = attribute.getY(index);
			return this;
		}
		rotateAround(center, angle) {
			var c = Math.cos(angle), s = Math.sin(angle);
			var x = this._x - center.x;
			var y = this._y - center.y;
			this._x = x * c - y * s + center.x;
			this._y = x * s + y * c + center.y;
			return this;
		}
	};
	function v2() {
		return new Vec2();
	}
	// src/math/Vec4.ts
	var Vec4 = class Vec4 {
		_x;
		_y;
		_z;
		_w;
		isVec4 = true;
		constructor(_x = 0, _y = 0, _z = 0, _w = 1) {
			this._x = _x;
			this._y = _y;
			this._z = _z;
			this._w = _w;
		}
		get x() {
			return this._x;
		}
		set x(value) {
			if (this._x !== value) this._x = value;
		}
		get y() {
			return this._y;
		}
		set y(value) {
			if (this._y !== value) this._y = value;
		}
		get z() {
			return this._z;
		}
		set z(value) {
			if (this._z !== value) this._z = value;
		}
		get w() {
			return this._w;
		}
		set w(value) {
			if (this._w !== value) this._w = value;
		}
		static isVec4(v) {
			return !isNaN(v.x) && !isNaN(v.y) && !isNaN(v.z) && !isNaN(v.w);
		}
		get width() {
			return this._z;
		}
		set width(value) {
			this._z = value;
		}
		get height() {
			return this._w;
		}
		set height(value) {
			this._w = value;
		}
		set(x, y, z, w) {
			this._x = x;
			this._y = y;
			this._z = z;
			this._w = w;
			return this;
		}
		setScalar(scalar) {
			this._x = scalar;
			this._y = scalar;
			this._z = scalar;
			this._w = scalar;
			return this;
		}
		setX(x) {
			this._x = x;
			return this;
		}
		setY(y) {
			this._y = y;
			return this;
		}
		setZ(z) {
			this._z = z;
			return this;
		}
		setW(w) {
			this._w = w;
			return this;
		}
		setComponent(index, value) {
			switch (index) {
				case 0:
					this._x = value;
					break;
				case 1:
					this._y = value;
					break;
				case 2:
					this._z = value;
					break;
				case 3:
					this._w = value;
					break;
				default: throw new Error("index is out of range: " + index);
			}
			return this;
		}
		getComponent(index) {
			switch (index) {
				case 0: return this._x;
				case 1: return this._y;
				case 2: return this._z;
				case 3: return this._w;
				default: throw new Error("index is out of range: " + index);
			}
		}
		clone() {
			return new Vec4(this._x, this._y, this._z, this._w);
		}
		copy(v) {
			this._x = v.x;
			this._y = v.y;
			this._z = v.z;
			this._w = v.w !== void 0 ? v.w : 1;
			return this;
		}
		add(v, w) {
			if (w !== void 0) {
				console.warn("Vec4: .add() now only accepts one argument. Use .addVecs( a, b ) instead.");
				return this.addVecs(v, w);
			}
			this._x += v.x;
			this._y += v.y;
			this._z += v.z;
			this._w += v.w;
			return this;
		}
		addScalar(s) {
			this._x += s;
			this._y += s;
			this._z += s;
			this._w += s;
			return this;
		}
		addVecs(a, b) {
			this._x = a.x + b.x;
			this._y = a.y + b.y;
			this._z = a.z + b.z;
			this._w = a.w + b.w;
			return this;
		}
		addScaledVec(v, s) {
			this._x += v.x * s;
			this._y += v.y * s;
			this._z += v.z * s;
			this._w += v.w * s;
			return this;
		}
		sub(v, w) {
			if (w !== void 0) return this.subVecs(v, w);
			this._x -= v.x;
			this._y -= v.y;
			this._z -= v.z;
			this._w -= v.w;
			return this;
		}
		subScalar(s) {
			this._x -= s;
			this._y -= s;
			this._z -= s;
			this._w -= s;
			return this;
		}
		subVecs(a, b) {
			this._x = a.x - b.x;
			this._y = a.y - b.y;
			this._z = a.z - b.z;
			this._w = a.w - b.w;
			return this;
		}
		multiplyScalar(scalar) {
			this._x *= scalar;
			this._y *= scalar;
			this._z *= scalar;
			this._w *= scalar;
			return this;
		}
		applyMat4(m) {
			var x = this._x, y = this._y, z = this._z, w = this._w;
			var e = m.elements;
			this._x = e[0] * x + e[4] * y + e[8] * z + e[12] * w;
			this._y = e[1] * x + e[5] * y + e[9] * z + e[13] * w;
			this._z = e[2] * x + e[6] * y + e[10] * z + e[14] * w;
			this._w = e[3] * x + e[7] * y + e[11] * z + e[15] * w;
			return this;
		}
		divideScalar(scalar) {
			return this.multiplyScalar(1 / scalar);
		}
		setAxisAngleFromQuat(q) {
			this._w = 2 * Math.acos(q.w);
			var s = Math.sqrt(1 - q.w * q.w);
			if (s < 1e-4) {
				this._x = 1;
				this._y = 0;
				this._z = 0;
			} else {
				this._x = q.x / s;
				this._y = q.y / s;
				this._z = q.z / s;
			}
			return this;
		}
		setAxisAngleFromRotationMat(m) {
			var angle, x, y, z, epsilon = .01, epsilon2 = .1, te = m.elements, m11 = te[0], m12 = te[4], m13 = te[8], m21 = te[1], m22 = te[5], m23 = te[9], m31 = te[2], m32 = te[6], m33 = te[10];
			if (Math.abs(m12 - m21) < epsilon && Math.abs(m13 - m31) < epsilon && Math.abs(m23 - m32) < epsilon) {
				if (Math.abs(m12 + m21) < epsilon2 && Math.abs(m13 + m31) < epsilon2 && Math.abs(m23 + m32) < epsilon2 && Math.abs(m11 + m22 + m33 - 3) < epsilon2) {
					this.set(1, 0, 0, 0);
					return this;
				}
				angle = Math.PI;
				var xx = (m11 + 1) / 2;
				var yy = (m22 + 1) / 2;
				var zz = (m33 + 1) / 2;
				var xy = (m12 + m21) / 4;
				var xz = (m13 + m31) / 4;
				var yz = (m23 + m32) / 4;
				if (xx > yy && xx > zz) {
					if (xx < epsilon) {
						x = 0;
						y = .707106781;
						z = .707106781;
					} else {
						x = Math.sqrt(xx);
						y = xy / x;
						z = xz / x;
					}
				} else if (yy > zz) {
					if (yy < epsilon) {
						x = .707106781;
						y = 0;
						z = .707106781;
					} else {
						y = Math.sqrt(yy);
						x = xy / y;
						z = yz / y;
					}
				} else if (zz < epsilon) {
					x = .707106781;
					y = .707106781;
					z = 0;
				} else {
					z = Math.sqrt(zz);
					x = xz / z;
					y = yz / z;
				}
				this.set(x, y, z, angle);
				return this;
			}
			var s = Math.sqrt((m32 - m23) * (m32 - m23) + (m13 - m31) * (m13 - m31) + (m21 - m12) * (m21 - m12));
			if (Math.abs(s) < .001) s = 1;
			this._x = (m32 - m23) / s;
			this._y = (m13 - m31) / s;
			this._z = (m21 - m12) / s;
			this._w = Math.acos((m11 + m22 + m33 - 1) / 2);
			return this;
		}
		min(v) {
			this._x = Math.min(this._x, v.x);
			this._y = Math.min(this._y, v.y);
			this._z = Math.min(this._z, v.z);
			this._w = Math.min(this._w, v.w);
			return this;
		}
		max(v) {
			this._x = Math.max(this._x, v.x);
			this._y = Math.max(this._y, v.y);
			this._z = Math.max(this._z, v.z);
			this._w = Math.max(this._w, v.w);
			return this;
		}
		clamp(min, max) {
			this._x = Math.max(min.x, Math.min(max.x, this._x));
			this._y = Math.max(min.y, Math.min(max.y, this._y));
			this._z = Math.max(min.z, Math.min(max.z, this._z));
			this._w = Math.max(min.w, Math.min(max.w, this._w));
			return this;
		}
		clampScalar(minVal, maxVal) {
			this._x = Math.max(minVal, Math.min(maxVal, this._x));
			this._y = Math.max(minVal, Math.min(maxVal, this._y));
			this._z = Math.max(minVal, Math.min(maxVal, this._z));
			this._w = Math.max(minVal, Math.min(maxVal, this._w));
			return this;
		}
		clampLength(min, max) {
			var length = this.length();
			return this.divideScalar(length || 1).multiplyScalar(Math.max(min, Math.min(max, length)));
		}
		floor() {
			this._x = Math.floor(this._x);
			this._y = Math.floor(this._y);
			this._z = Math.floor(this._z);
			this._w = Math.floor(this._w);
			return this;
		}
		ceil() {
			this._x = Math.ceil(this._x);
			this._y = Math.ceil(this._y);
			this._z = Math.ceil(this._z);
			this._w = Math.ceil(this._w);
			return this;
		}
		round() {
			this._x = Math.round(this._x);
			this._y = Math.round(this._y);
			this._z = Math.round(this._z);
			this._w = Math.round(this._w);
			return this;
		}
		roundToZero() {
			this._x = this._x < 0 ? Math.ceil(this._x) : Math.floor(this._x);
			this._y = this._y < 0 ? Math.ceil(this._y) : Math.floor(this._y);
			this._z = this._z < 0 ? Math.ceil(this._z) : Math.floor(this._z);
			this._w = this._w < 0 ? Math.ceil(this._w) : Math.floor(this._w);
			return this;
		}
		negate() {
			this._x = -this._x;
			this._y = -this._y;
			this._z = -this._z;
			this._w = -this._w;
			return this;
		}
		dot(v) {
			return this._x * v.x + this._y * v.y + this._z * v.z + this._w * v.w;
		}
		lengthSq() {
			return this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w;
		}
		length() {
			return Math.sqrt(this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w);
		}
		manhattanLength() {
			return Math.abs(this._x) + Math.abs(this._y) + Math.abs(this._z) + Math.abs(this._w);
		}
		normalize() {
			return this.divideScalar(this.length() || 1);
		}
		setLength(length) {
			return this.normalize().multiplyScalar(length);
		}
		lerp(v, alpha) {
			this._x += (v.x - this._x) * alpha;
			this._y += (v.y - this._y) * alpha;
			this._z += (v.z - this._z) * alpha;
			this._w += (v.w - this._w) * alpha;
			return this;
		}
		lerpVecs(v1, v2, alpha) {
			return this.subVecs(v2, v1).multiplyScalar(alpha).add(v1);
		}
		equals(v) {
			return v.x === this._x && v.y === this._y && v.z === this._z && v.w === this._w;
		}
		fromArray(array, offset = 0) {
			this._x = array[offset];
			this._y = array[offset + 1];
			this._z = array[offset + 2];
			this._w = array[offset + 3];
			return this;
		}
		toArray(array = [], offset = 0) {
			array[offset] = this._x;
			array[offset + 1] = this._y;
			array[offset + 2] = this._z;
			array[offset + 3] = this._w;
			return array;
		}
		fromBufferAttribute(attribute, index, offset) {
			if (offset !== void 0) console.warn("Vec4: offset has been removed from .fromBufferAttribute().");
			this._x = attribute.getX(index);
			this._y = attribute.getY(index);
			this._z = attribute.getZ(index);
			this._w = attribute.getW(index);
			return this;
		}
	};
	function v4(x, y, z, w) {
		return new Vec4(x, y, z, w);
	}
	// src/utils/array.ts
	Array.prototype.get = function(index) {
		if (index < 0) index = this.length + index;
		return this[index];
	};
	Array.prototype.last = function() {
		return this.get(-1);
	};
	/**
	* 遍历多级数组中所有对象
	* @param {Array} array
	* @param {Function} method
	*/
	function forall(array, method) {
		for (let i = 0; i < array.length; i++) {
			const ele = array[i];
			method(ele, i, array);
			if (Array.isArray(ele)) forall(ele, method);
		}
	}
	function flat(array) {
		if (array.flat) return array.flat(1e400);
		return array.reduce((pre, cur) => {
			return pre.concat(Array.isArray(cur) ? flat(cur) : cur);
		});
	}
	/**
	* 分类
	* example:
	*      var arry = [1,2,3,4,5,6]
	*      var result = classify(array,(a)={return a%2===0})
	*
	* @param {Array} array
	* @param {Function} classifyMethod  分类方法
	*/
	function classify(array, classifyMethod) {
		const result = [];
		for (const value of array) {
			const group = result.find((group) => classifyMethod(value, group[0], group));
			if (group) group.push(value);
			else result.push([value]);
		}
		return result;
	}
	/**
	* 去掉重复元素
	* @param {Array} array
	* @param {Function} uniqueMethod  去重复
	* @param {Function} sortMethod 排序 存在就先排序再去重复
	*/
	function unique(array, uniqueMethod, sortMethod) {
		if (sortMethod) {
			array.sort(sortMethod);
			for (let i = 0; i < array.length; i++) for (let j = i + 1; j < array.length; j++) if (uniqueMethod(array[i], array[j]) === true) {
				array.splice(j, 1);
				j--;
			} else break;
			return array;
		}
		for (let i = 0; i < array.length; i++) for (let j = i + 1; j < array.length; j++) if (uniqueMethod(array[i], array[j]) === true) {
			array.splice(j, 1);
			j--;
		}
		return array;
	}
	// src/math/Color.ts
	var Color = class Color {
		_r = 0;
		_g = 0;
		_b = 0;
		_a = 1;
		constructor(r = 0, g = 0, b = 0, a = 1) {
			this._r = r;
			this._g = g;
			this._b = b;
			this._a = a;
		}
		get isColor() {
			return true;
		}
		get r() {
			return this._r;
		}
		set r(value) {
			if (this._r !== value) this._r = value;
		}
		get g() {
			return this._g;
		}
		set g(value) {
			if (this._g !== value) this._g = value;
		}
		get b() {
			return this._b;
		}
		set b(value) {
			if (this._b !== value) this._b = value;
		}
		get a() {
			return this._a;
		}
		set a(value) {
			if (this._a !== value) this._a = value;
		}
		set(value) {
			if (value && value.isColor) this.copy(value);
			else if (typeof value === "number") this.setHex(value);
			if (typeof value === "string") {
				if (value.indexOf("#") === 0) this.setHexCssString(value);
				else console.error("未匹配的颜色数据");
			}
			return this;
		}
		setHex(hex) {
			hex = Math.floor(hex);
			this._r = (hex >> 16 & 255) / 255;
			this._g = (hex >> 8 & 255) / 255;
			this._b = (hex & 255) / 255;
			return this;
		}
		setHexCssString(style) {
			const hex = /^\#([A-Fa-f\d]+)$/.exec(style)[1];
			const size = hex.length;
			if (size === 3) {
				this.r = parseInt(hex.charAt(0) + hex.charAt(0), 16) / 255;
				this.g = parseInt(hex.charAt(1) + hex.charAt(1), 16) / 255;
				this.b = parseInt(hex.charAt(2) + hex.charAt(2), 16) / 255;
				return this;
			} else if (size === 6) {
				this.r = parseInt(hex.charAt(0) + hex.charAt(1), 16) / 255;
				this.g = parseInt(hex.charAt(2) + hex.charAt(3), 16) / 255;
				this.b = parseInt(hex.charAt(4) + hex.charAt(5), 16) / 255;
				return this;
			} else if (size === 4) {
				this.r = parseInt(hex.charAt(0) + hex.charAt(0), 16) / 255;
				this.g = parseInt(hex.charAt(1) + hex.charAt(1), 16) / 255;
				this.b = parseInt(hex.charAt(2) + hex.charAt(2), 16) / 255;
				this.a = parseInt(hex.charAt(3) + hex.charAt(3), 16) / 255;
				return this;
			} else if (size === 8) {
				this.r = parseInt(hex.charAt(0) + hex.charAt(1), 16) / 255;
				this.g = parseInt(hex.charAt(2) + hex.charAt(3), 16) / 255;
				this.b = parseInt(hex.charAt(4) + hex.charAt(5), 16) / 255;
				this.a = parseInt(hex.charAt(6) + hex.charAt(7), 16) / 255;
				return this;
			}
		}
		setRGB(r, g, b, a = 1) {
			this._r = r;
			this._g = g;
			this._b = b;
			this._a = a;
			return this;
		}
		clone() {
			return new this.constructor(this.r, this.g, this.b, this.a);
		}
		lerp(other, t) {
			this.r += (other.r - this.r) * t;
			this.g += (other.g - this.g) * t;
			this.b += (other.b - this.b) * t;
			this.a += (other.a - this.a) * t;
			return this;
		}
		getHex() {
			return this.floatToByte(this.r) << 16 | this.floatToByte(this.g) << 8 | this.floatToByte(this.b);
		}
		copy(color) {
			this._r = color.r;
			this._g = color.g;
			this._b = color.b;
			this._a = color.a;
			return this;
		}
		equals(c) {
			return c.r === this.r && c.g === this.g && c.b === this.b && c.a === this.a;
		}
		toArray(array = [], offset = 0) {
			array[offset] = this.r;
			array[offset + 1] = this.g;
			array[offset + 2] = this.b;
			array[offset + 3] = this.a;
			return array;
		}
		fromArray(array = [], offset = 0) {
			this.r = array[offset];
			this.g = array[offset + 1];
			this.b = array[offset + 2];
			if (array.length >= 4 + offset) this.a = array[offset + 3];
			return array;
		}
		byteToFloat(val) {
			return val / 255;
		}
		floatToByte(val) {
			return Math.round(Math.max(0, Math.min(1, val)) * 255);
		}
		getHexCssString() {
			let r = this.floatToByte(this._r).toString(16);
			if (r.length < 2) r = `0${r}`;
			let g = this.floatToByte(this._g).toString(16);
			if (g.length < 2) g = `0${g}`;
			let b = this.floatToByte(this._b).toString(16);
			if (b.length < 2) b = `0${b}`;
			if (this._a < 1) {
				let hexAlpha = this.floatToByte(this._a).toString(16);
				if (hexAlpha.length < 2) hexAlpha = `0${hexAlpha}`;
				return `#${r}${g}${b}${hexAlpha}`;
			}
			return `#${r}${g}${b}`;
		}
		toJSON() {
			return this.getHexCssString();
		}
		static get White() {
			return Object.freeze(new Color(1, 1, 1));
		}
		static get Red() {
			return new Color(1, 0, 0);
		}
		static get Green() {
			return new Color(0, 1, 0);
		}
		static get Blue() {
			return new Color(0, 0, 1);
		}
	};
	// src/struct/3d/FixedVertices.ts
	/** A fixed-size geometry owns its vertices; array operations cannot change its arity. */
	var FixedVertices = class {
		queryDistance(other, options = {}) {
			return distance(this, other, options);
		}
		vertices;
		constructor(points) {
			this.vertices = points.map((point) => point.clone());
			for (let i = 0; i < points.length; i++) Object.defineProperty(this, i, {
				enumerable: true,
				get: () => this.vertices[i]
			});
		}
		get length() {
			return this.vertices.length;
		}
		[Symbol.iterator]() {
			return this.vertices[Symbol.iterator]();
		}
		map(callback) {
			return this.vertices.map(callback);
		}
		forEach(callback) {
			this.vertices.forEach(callback);
		}
		slice(start, end) {
			return this.vertices.slice(start, end);
		}
		toArray() {
			return this.vertices.map((point) => point.clone());
		}
	};
	// src/struct/3d/Segment.ts
	var Segment = class Segment extends FixedVertices {
		normal;
		/**
		* 线段
		* @param  {Point|Vec3} p0
		* @param  {Point|Vec3} p1
		*/
		constructor(p0 = v3(), p1 = v3()) {
			super([p0, p1]);
		}
		set(p0, p1) {
			p0 = p0.clone();
			p1 = p1.clone();
			this[0].copy(p0);
			this[1].copy(p1);
			return this;
		}
		get center() {
			return this.p0.clone().add(this.p1).multiplyScalar(.5);
		}
		get extentDirection() {
			return this.p1.clone().sub(this.p0);
		}
		get extentSqr() {
			return this.p0.distanceToSquared(this.p1);
		}
		get extent() {
			return Math.sqrt(this.extentSqr);
		}
		get direction() {
			return this.extentDirection.normalize();
		}
		get p0() {
			return this[0];
		}
		set p0(v) {
			this[0].copy(v);
		}
		get p1() {
			return this[1];
		}
		set p1(v) {
			this[1].copy(v);
		}
		offset(distance, normal = Vec3.UnitY) {
			const vdir = this.direction.clone().applyAxisAngle(normal, Math.PI / 2);
			vdir.normalize().multiplyScalar(distance);
			this.p0.add(vdir);
			this.p1.add(vdir);
			return this;
		}
		/**
		* 线段到线段的距离
		* @param  {Segment} segment
		*/
		distanceSegment(segment) {
			return linearDistance(this.p0, this.p1.clone().sub(this.p0), 0, 1, segment.p0, segment.p1.clone().sub(segment.p0), 0, 1);
		}
		distancePlane(plane) {
			return linearPlane(this.p0, this.p1.clone().sub(this.p0), 0, 1, plane);
		}
		intersectSegment(segment, tolerance = 1e-8) {
			const distance = this.distanceSegment(segment);
			const colinear = this.p1.clone().sub(this.p0).cross(segment.p1.clone().sub(segment.p0)).lengthSq() <= tolerance * tolerance * this.extentSqr * segment.extentSqr && (this.extentSqr > 0 ? segment.p0.distanceLine({
				origin: this.p0,
				direction: this.direction
			}).distance <= tolerance : segment.extentSqr > 0 ? this.p0.distanceLine({
				origin: segment.p0,
				direction: segment.direction
			}).distance <= tolerance : this.p0.distanceTo(segment.p0) <= tolerance);
			const intersected = distance.distance <= tolerance;
			const points = [];
			if (intersected && colinear) {
				for (const point of [
					this.p0,
					this.p1,
					segment.p0,
					segment.p1
				]) if (point.distanceSegment(this).distance <= tolerance && point.distanceSegment(segment).distance <= tolerance && !points.some((p) => p.distanceTo(point) <= tolerance)) points.push(point.clone());
				points.sort((a, b) => a.clone().sub(this.p0).dot(this.direction) - b.clone().sub(this.p0).dot(this.direction));
			} else if (intersected) points.push(distance.closests[0].clone());
			return {
				...distance,
				colinear,
				intersected,
				points
			};
		}
		distancePoint(point) {
			return reverseDistance(point.distanceSegment(this));
		}
		distanceLine(line) {
			return reverseDistance(line.distanceSegment(this));
		}
		distanceRay(ray) {
			return reverseDistance(ray.distanceSegment(this));
		}
		distanceTriangle(triangle) {
			return linearTriangle(this.p0, this.p1.clone().sub(this.p0), 0, 1, triangle);
		}
		intersectPlane(plane) {
			return plane.intersectSegmentLw(this);
		}
		distanceSphere(sphere) {
			return roundedDistance(reverseDistance(sphere.center.distanceSegment(this)), 0, sphere.radius);
		}
		distanceCapsule(capsule) {
			return roundedDistance(this.distanceSegment(capsule), 0, capsule.radius);
		}
		copy(source) {
			this.set(source.p0, source.p1);
			return this;
		}
		clone() {
			return new Segment(this.p0, this.p1);
		}
		kind = "Segment";
		distanceBox(box) {
			return linearBox(this.p0, this.p1.clone().sub(this.p0), 0, 1, box);
		}
		distanceRectangle(rectangle) {
			return reverseDistance(rectangle.distanceSegment(this));
		}
		toJSON() {
			return {
				kind: this.kind,
				vertices: this.toArray().map((p) => p.toArray())
			};
		}
	};
	function segment(p0, p1) {
		return new Segment(p0, p1);
	}
	// src/struct/3d/Triangle.ts
	var Triangle = class Triangle extends FixedVertices {
		constructor(a, b, c) {
			super([
				a,
				b,
				c
			]);
		}
		get p0() {
			return this[0];
		}
		get p1() {
			return this[1];
		}
		get p2() {
			return this[2];
		}
		distanceTriangle(triangle) {
			let best;
			for (let i = 0; i < 3; i++) {
				const j = (i + 1) % 3;
				const a = linearTriangle(this[i], this[j].clone().sub(this[i]), 0, 1, triangle);
				const b = linearTriangle(triangle[i], triangle[j].clone().sub(triangle[i]), 0, 1, this);
				const weights = (t) => {
					const w = [
						0,
						0,
						0
					];
					w[i] = 1 - t;
					w[j] = t;
					return w;
				};
				a.parameters[0] = weights(a.parameters[0]);
				b.parameters[0] = weights(b.parameters[0]);
				for (const r of [a, reverseDistance(b)]) if (!best || r.distanceSqr < best.distanceSqr) best = r;
			}
			best.triangleParameters = best.parameters[1];
			return best;
		}
		distancePoint(point) {
			return reverseDistance(point.distanceTriangle(this));
		}
		distanceSegment(segment) {
			return reverseDistance(segment.distanceTriangle(this));
		}
		distancePlane(plane) {
			let best;
			for (let i = 0; i < 3; i++) {
				const result = new Segment(this[i], this[(i + 1) % 3]).distancePlane(plane);
				if (!best || result.distanceSqr < best.distanceSqr) best = result;
			}
			best.parameters[0] = best.closests[0].distanceTriangle(this).triangleParameters;
			return best;
		}
		set(a, b, c) {
			this[0].copy(a);
			this[1].copy(b);
			this[2].copy(c);
			return this;
		}
		copy(source) {
			return this.set(source[0], source[1], source[2]);
		}
		clone() {
			return new Triangle(this[0], this[1], this[2]);
		}
		distanceLine(line) {
			return reverseDistance(line.distanceTriangle(this));
		}
		distanceRay(ray) {
			return reverseDistance(ray.distanceTriangle(this));
		}
		kind = "Triangle";
		distanceSphere(sphere) {
			return reverseDistance(sphere.distanceTriangle(this));
		}
		distanceCapsule(capsule) {
			return reverseDistance(capsule.distanceTriangle(this));
		}
		distanceRectangle(rectangle) {
			return reverseDistance(rectangle.distanceTriangle(this));
		}
		toJSON() {
			return {
				kind: this.kind,
				vertices: this.toArray().map((p) => p.toArray())
			};
		}
	};
	// src/alg/polygon-kernel.ts
	var cross = (a, b, c) => (b.X - a.X) * (c.Y - a.Y) - (b.Y - a.Y) * (c.X - a.X);
	var distance$1 = (a, b) => Math.hypot(a.X - b.X, a.Y - b.Y);
	var signedArea = (ring) => ring.reduce((sum, p, i) => {
		const q = ring[(i + 1) % ring.length];
		return sum + p.X * q.Y - q.X * p.Y;
	}, 0) / 2;
	function inside(point, rings) {
		let result = false;
		for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
			const a = ring[i], b = ring[j];
			if (a.Y > point.Y !== b.Y > point.Y && point.X < (b.X - a.X) * (point.Y - a.Y) / (b.Y - a.Y) + a.X) result = !result;
		}
		return result;
	}
	function winding(point, rings) {
		let value = 0;
		for (const ring of rings) for (let i = 0; i < ring.length; i++) {
			const a = ring[i], b = ring[(i + 1) % ring.length];
			if (a.Y <= point.Y && b.Y > point.Y && cross(a, b, point) > 0) value++;
			if (a.Y > point.Y && b.Y <= point.Y && cross(a, b, point) < 0) value--;
		}
		return value;
	}
	function segmentDistance(p, a, b) {
		const x = b.X - a.X, y = b.Y - a.Y, d = x * x + y * y, t = d ? Math.max(0, Math.min(1, ((p.X - a.X) * x + (p.Y - a.Y) * y) / d)) : 0;
		return Math.hypot(p.X - a.X - t * x, p.Y - a.Y - t * y);
	}
	function cleanRing(input, tolerance = 0) {
		const ring = [];
		for (const p of input) if (!ring.length || distance$1(p, ring.at(-1)) > tolerance) ring.push({ ...p });
		if (ring.length > 1 && distance$1(ring[0], ring.at(-1)) <= tolerance) ring.pop();
		let changed = true;
		while (changed && ring.length > 2) {
			changed = false;
			for (let i = 0; i < ring.length; i++) if (segmentDistance(ring[i], ring[(i + ring.length - 1) % ring.length], ring[(i + 1) % ring.length]) <= tolerance) {
				ring.splice(i, 1);
				changed = true;
				break;
			}
		}
		return ring;
	}
	function split(a, b) {
		const rx = a.b.X - a.a.X, ry = a.b.Y - a.a.Y, sx = b.b.X - b.a.X, sy = b.b.Y - b.a.Y, qx = b.a.X - a.a.X, qy = b.a.Y - a.a.Y;
		const denominator = rx * sy - ry * sx, tolerance = Number.EPSILON * 16 * (Math.abs(rx * sy) + Math.abs(ry * sx));
		if (Math.abs(denominator) > tolerance) {
			const t = (qx * sy - qy * sx) / denominator, u = (qx * ry - qy * rx) / denominator;
			if (t >= -1e-12 && t <= 1 + 1e-12 && u >= -1e-12 && u <= 1 + 1e-12) {
				a.cuts.push(Math.max(0, Math.min(1, t)));
				b.cuts.push(Math.max(0, Math.min(1, u)));
			}
			return;
		}
		if (Math.abs(qx * ry - qy * rx) > Number.EPSILON * 32 * (Math.abs(qx * ry) + Math.abs(qy * rx) + 1)) return;
		const add = (edge, p) => {
			const dx = edge.b.X - edge.a.X, dy = edge.b.Y - edge.a.Y, t = Math.abs(dx) > Math.abs(dy) ? (p.X - edge.a.X) / dx : (p.Y - edge.a.Y) / dy;
			if (Number.isFinite(t) && t >= 0 && t <= 1) edge.cuts.push(t);
		};
		add(a, b.a);
		add(a, b.b);
		add(b, a.a);
		add(b, a.b);
	}
	/** Extract oriented boundaries of a Boolean predicate over a split arrangement. */
	function arrangement(rings, filled) {
		const edges = [];
		let extent = 1;
		for (const ring of rings) for (let i = 0; i < ring.length; i++) {
			const a = ring[i], b = ring[(i + 1) % ring.length];
			extent = Math.max(extent, Math.abs(a.X), Math.abs(a.Y));
			if (distance$1(a, b) > 0) edges.push({
				a,
				b,
				cuts: [0, 1]
			});
		}
		for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) split(edges[i], edges[j]);
		const epsilon = Math.max(1e-4, extent * Number.EPSILON * 512), snap = Math.max(1e-6, extent * Number.EPSILON * 64);
		const key = (p) => `${Math.round(p.X / snap)},${Math.round(p.Y / snap)}`;
		const links = [], unique = /* @__PURE__ */ new Set(), nodes = /* @__PURE__ */ new Map();
		const node = (p) => {
			const ix = Math.round(p.X / snap), iy = Math.round(p.Y / snap);
			for (let x = ix - 1; x <= ix + 1; x++) for (let y = iy - 1; y <= iy + 1; y++) {
				const found = nodes.get(`${x},${y}`);
				if (found && distance$1(found, p) <= snap) return found;
			}
			nodes.set(key(p), p);
			return p;
		};
		for (const edge of edges) {
			const cuts = [...new Set(edge.cuts)].sort((a, b) => a - b), dx = edge.b.X - edge.a.X, dy = edge.b.Y - edge.a.Y;
			for (let i = 1; i < cuts.length; i++) {
				if (cuts[i] - cuts[i - 1] < 1e-13) continue;
				let a = node({
					X: edge.a.X + dx * cuts[i - 1],
					Y: edge.a.Y + dy * cuts[i - 1]
				}), b = node({
					X: edge.a.X + dx * cuts[i],
					Y: edge.a.Y + dy * cuts[i]
				});
				const length = distance$1(a, b);
				if (length <= epsilon * .01) continue;
				const mid = {
					X: (a.X + b.X) / 2,
					Y: (a.Y + b.Y) / 2
				}, offset = Math.min(epsilon, length * 1e-4), nx = -(b.Y - a.Y) / length * offset, ny = (b.X - a.X) / length * offset;
				const left = filled({
					X: mid.X + nx,
					Y: mid.Y + ny
				});
				if (left === filled({
					X: mid.X - nx,
					Y: mid.Y - ny
				})) continue;
				if (!left) [a, b] = [b, a];
				const from = key(a), to = key(b), id = from + ">" + to;
				if (from === to || unique.has(id)) continue;
				unique.add(id);
				links.push({
					a,
					b,
					from,
					to,
					used: false
				});
			}
		}
		const outgoing = /* @__PURE__ */ new Map();
		for (const link of links) {
			const bucket = outgoing.get(link.from);
			if (bucket) bucket.push(link);
			else outgoing.set(link.from, [link]);
		}
		const output = [];
		for (const first of links) {
			if (first.used) continue;
			const ring = [];
			let edge = first;
			for (let count = 0; count <= links.length; count++) {
				edge.used = true;
				ring.push(edge.a);
				if (edge.to === first.from) break;
				const candidates = (outgoing.get(edge.to) ?? []).filter((e) => !e.used);
				if (!candidates.length) throw new Error("Polygon arrangement has an open boundary");
				const reverse = Math.atan2(edge.a.Y - edge.b.Y, edge.a.X - edge.b.X), turn = (e) => ((reverse - Math.atan2(e.b.Y - e.a.Y, e.b.X - e.a.X)) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
				candidates.sort((a, b) => turn(a) - turn(b));
				edge = candidates[0];
			}
			const cleaned = cleanRing(ring, epsilon * .1);
			if (cleaned.length >= 3 && Math.abs(signedArea(cleaned)) > epsilon * epsilon) output.push(cleaned);
		}
		return output;
	}
	function booleanRings(subject, clip, operation) {
		return arrangement([...subject, ...clip], (p) => {
			const a = inside(p, subject), b = inside(p, clip);
			switch (operation) {
				case "intersection": return a && b;
				case "union": return a || b;
				case "difference": return a && !b;
				case "xor": return a !== b;
			}
		});
	}
	function offsetRing(points, delta, join, miterLimit, closed) {
		const count = points.length, output = [];
		const direction = (a, b) => {
			const length = distance$1(a, b);
			return {
				X: (b.X - a.X) / length,
				Y: (b.Y - a.Y) / length
			};
		};
		const corner = (i) => {
			const p = points[i], previous = direction(points[(i + count - 1) % count], p), next = direction(p, points[(i + 1) % count]);
			const a = {
				X: p.X + previous.Y * delta,
				Y: p.Y - previous.X * delta
			}, b = {
				X: p.X + next.Y * delta,
				Y: p.Y - next.X * delta
			};
			const determinant = previous.X * next.Y - previous.Y * next.X, dot = previous.X * next.X + previous.Y * next.Y;
			if (Math.abs(determinant) < 1e-12 && dot > 0) {
				output.push(a);
				return;
			}
			let intersection;
			if (Math.abs(determinant) > 1e-12) {
				const t = ((b.X - a.X) * next.Y - (b.Y - a.Y) * next.X) / determinant;
				intersection = {
					X: a.X + previous.X * t,
					Y: a.Y + previous.Y * t
				};
			}
			if (determinant * delta < 0 && intersection) {
				output.push(intersection);
				return;
			}
			if (join === 2 && intersection && distance$1(intersection, p) <= Math.abs(delta) * miterLimit) {
				output.push(intersection);
				return;
			}
			const start = Math.atan2(a.Y - p.Y, a.X - p.X);
			let sweep = Math.atan2(b.Y - p.Y, b.X - p.X) - start;
			if (delta > 0) while (sweep < 0) sweep += Math.PI * 2;
			else while (sweep > 0) sweep -= Math.PI * 2;
			if (join === 1) {
				const steps = Math.max(1, Math.ceil(Math.abs(sweep) / (Math.PI / 24)));
				for (let k = 0; k <= steps; k++) {
					const angle = start + sweep * k / steps;
					output.push({
						X: p.X + Math.abs(delta) * Math.cos(angle),
						Y: p.Y + Math.abs(delta) * Math.sin(angle)
					});
				}
			} else {
				const shift = Math.abs(delta) * Math.tan(Math.min(Math.PI - 1e-4, Math.abs(sweep)) / 4);
				output.push({
					X: a.X + previous.X * shift,
					Y: a.Y + previous.Y * shift
				}, {
					X: b.X - next.X * shift,
					Y: b.Y - next.Y * shift
				});
			}
		};
		if (!closed) {
			const d = direction(points[0], points[1]);
			output.push({
				X: points[0].X + d.Y * delta,
				Y: points[0].Y - d.X * delta
			});
		}
		for (let i = closed ? 0 : 1; i < (closed ? count : count - 1); i++) corner(i);
		if (!closed) {
			const d = direction(points[count - 2], points[count - 1]);
			output.push({
				X: points[count - 1].X + d.Y * delta,
				Y: points[count - 1].Y - d.X * delta
			});
		}
		return output;
	}
	function offsetRings(input, delta, join, end, miterLimit) {
		const rings = input.map((r) => cleanRing(r, 0)).filter((r) => r.length >= (end === 4 ? 3 : 2));
		if (!rings.length) return [];
		if (delta === 0) return end === 4 ? rings : [];
		if (end === 4) {
			const offsets = rings.map((ring, i) => {
				const depth = rings.filter((r, j) => j !== i && inside(ring[0], [r])).length;
				return signedArea(ring) > 0 === (depth % 2 === 0) ? ring : [...ring].reverse();
			}).map((r) => offsetRing(r, delta, join, miterLimit, true));
			const result = arrangement(offsets, (p) => winding(p, offsets) > 0);
			if (delta >= 0) return result;
			return result.filter((r) => inside(r[0], rings) && rings.every((original) => original.every((a, i) => segmentDistance(r[0], a, original[(i + 1) % original.length]) >= -delta - 1e-5)));
		}
		if (delta < 0) return [];
		const outlines = [];
		for (const ring of rings) {
			if (end === 3) {
				const outer = offsetRing(ring, delta, join, miterLimit, true), inner = offsetRing(ring, -delta, join, miterLimit, true);
				outlines.push(outer, inner.reverse());
				continue;
			}
			const points = ring.map((p) => ({ ...p }));
			if (end === 0 || end === 6) {
				const a = points[0], b = points[1], z = points.at(-1), y = points.at(-2), l = distance$1(a, b), k = distance$1(z, y), startDirection = {
					X: (b.X - a.X) / l,
					Y: (b.Y - a.Y) / l
				}, endDirection = {
					X: (z.X - y.X) / k,
					Y: (z.Y - y.Y) / k
				};
				a.X -= startDirection.X * delta;
				a.Y -= startDirection.Y * delta;
				z.X += endDirection.X * delta;
				z.Y += endDirection.Y * delta;
			}
			const right = offsetRing(points, delta, join, miterLimit, false), left = offsetRing([...points].reverse(), delta, join, miterLimit, false), outline = [...right];
			const cap = (center, from, to) => {
				const start = Math.atan2(from.Y - center.Y, from.X - center.X);
				for (let i = 1; i < 24; i++) {
					const a = start + Math.PI * i / 24;
					outline.push({
						X: center.X + delta * Math.cos(a),
						Y: center.Y + delta * Math.sin(a)
					});
				}
				outline.push(to);
			};
			if (end === 1) cap(points.at(-1), right.at(-1), left[0]);
			outline.push(...left);
			if (end === 1) cap(points[0], left.at(-1), right[0]);
			outlines.push(signedArea(outline) > 0 ? outline : outline.reverse());
		}
		return arrangement(outlines, (p) => winding(p, outlines) !== 0);
	}
	// src/alg/ear-triangulation.ts
	/** Project-owned ear clipping with visible bridges for holes.
	* Indices reference the original concatenated rings. Accepts simple, disjoint
	* rings; normalize self intersections before calling triangulation. */
	var orient$1 = (a, b, c) => (b.X - a.X) * (c.Y - a.Y) - (b.Y - a.Y) * (c.X - a.X);
	var same = (a, b) => a.X === b.X && a.Y === b.Y;
	function between(a, b, p, epsilon) {
		return Math.abs(orient$1(a, b, p)) <= epsilon && p.X >= Math.min(a.X, b.X) && p.X <= Math.max(a.X, b.X) && p.Y >= Math.min(a.Y, b.Y) && p.Y <= Math.max(a.Y, b.Y);
	}
	function crosses(a, b, c, d, epsilon) {
		if (same(a, c) || same(a, d) || same(b, c) || same(b, d)) return false;
		const ac = orient$1(a, b, c), ad = orient$1(a, b, d), ca = orient$1(c, d, a), cb = orient$1(c, d, b);
		return (ac > epsilon && ad < -epsilon || ac < -epsilon && ad > epsilon) && (ca > epsilon && cb < -epsilon || ca < -epsilon && cb > epsilon) || between(a, b, c, epsilon) || between(a, b, d, epsilon) || between(c, d, a, epsilon) || between(c, d, b, epsilon);
	}
	function triangulateRings(input) {
		let index = 0;
		const rings = input.map((ring) => {
			const values = ring.map((p) => ({
				...p,
				index: index++
			}));
			return values.filter((p, i) => !same(p, values[(i + values.length - 1) % values.length]));
		});
		if (!rings.length || rings[0].length < 3) return [];
		let extent = 0;
		for (const ring of rings) for (const p of ring) {
			if (!Number.isFinite(p.X) || !Number.isFinite(p.Y)) throw new RangeError("Triangulation coordinates must be finite");
			extent = Math.max(extent, Math.abs(p.X), Math.abs(p.Y));
		}
		if (!extent) return [];
		for (const ring of rings) for (const p of ring) {
			p.X /= extent;
			p.Y /= extent;
		}
		const epsilon = Number.EPSILON * 16;
		const boundaries = rings.filter((r) => r.length >= 3);
		if (!boundaries.length) return [];
		for (const ring of boundaries) if (new Set(ring.map((p) => `${p.X},${p.Y}`)).size !== ring.length) throw new RangeError("Triangulation requires simple rings without repeated vertices");
		for (const ring of boundaries) if (ring.some((p) => !Number.isFinite(p.X) || !Number.isFinite(p.Y))) throw new RangeError("Triangulation coordinates must be finite");
		for (let r = 0; r < boundaries.length; r++) for (let s = r + 1; s < boundaries.length; s++) {
			const a = boundaries[r], b = boundaries[s];
			if (a.some((p, i) => b.some((q, j) => same(p, q) || crosses(p, a[(i + 1) % a.length], q, b[(j + 1) % b.length], epsilon)))) throw new RangeError("Triangulation rings must not touch or intersect");
			if (r > 0 && (inside(a[0], [b]) || inside(b[0], [a]))) throw new RangeError("Triangulation holes must not overlap or nest");
		}
		for (const ring of boundaries) for (let i = 0; i < ring.length; i++) for (let j = i + 1; j < ring.length; j++) if (j !== i + 1 && !(i === 0 && j === ring.length - 1) && crosses(ring[i], ring[(i + 1) % ring.length], ring[j], ring[(j + 1) % ring.length], epsilon)) throw new RangeError("Triangulation requires simple rings");
		let polygon = signedArea(boundaries[0]) > 0 ? [...boundaries[0]] : [...boundaries[0]].reverse();
		const holes = boundaries.slice(1).map((r) => signedArea(r) < 0 ? [...r] : [...r].reverse()).sort((a, b) => Math.max(...b.map((p) => p.X)) - Math.max(...a.map((p) => p.X)));
		for (const hole of holes) {
			if (!hole.every((p) => inside(p, [boundaries[0]]))) throw new RangeError("Hole must be strictly inside the boundary");
			let hi = 0;
			hole.forEach((p, i) => {
				if (p.X > hole[hi].X || p.X === hole[hi].X && p.Y < hole[hi].Y) hi = i;
			});
			const h = hole[hi];
			let best = -1, length = 1e400;
			for (let i = 0; i < polygon.length; i++) {
				const candidate = polygon[i], d = (candidate.X - h.X) ** 2 + (candidate.Y - h.Y) ** 2;
				if (d >= length) continue;
				if (!inside({
					X: (h.X + candidate.X) / 2,
					Y: (h.Y + candidate.Y) / 2
				}, boundaries)) continue;
				if ([...boundaries, polygon].some((r) => r.some((a, j) => crosses(h, candidate, a, r[(j + 1) % r.length], epsilon)))) continue;
				best = i;
				length = d;
			}
			if (best < 0) throw new RangeError("Holes must be disjoint and admit a visible bridge");
			const walk = [
				...hole.slice(hi),
				...hole.slice(0, hi),
				h
			];
			polygon = [
				...polygon.slice(0, best + 1),
				...walk,
				polygon[best],
				...polygon.slice(best + 1)
			];
		}
		const triangles = [];
		while (polygon.length > 3) {
			let found = false;
			for (let i = 0; i < polygon.length; i++) {
				const previous = (i + polygon.length - 1) % polygon.length, next = (i + 1) % polygon.length, a = polygon[previous], b = polygon[i], c = polygon[next];
				if (orient$1(a, b, c) <= epsilon) continue;
				if (polygon.some((p, j) => j !== previous && j !== i && j !== next && !same(p, a) && !same(p, b) && !same(p, c) && orient$1(a, b, p) >= -epsilon && orient$1(b, c, p) >= -epsilon && orient$1(c, a, p) >= -epsilon)) continue;
				triangles.push(a.index, b.index, c.index);
				polygon.splice(i, 1);
				found = true;
				break;
			}
			if (!found) {
				const collinear = polygon.findIndex((b, i) => {
					const a = polygon[(i + polygon.length - 1) % polygon.length], c = polygon[(i + 1) % polygon.length];
					return same(a, b) || same(b, c) || Math.abs(orient$1(a, b, c)) <= epsilon && between(a, c, b, epsilon);
				});
				if (collinear < 0) throw new RangeError("Polygon is degenerate or contains intersecting holes");
				polygon.splice(collinear, 1);
			}
		}
		if (polygon.length === 3 && orient$1(polygon[0], polygon[1], polygon[2]) > epsilon) triangles.push(...polygon.map((p) => p.index));
		return triangles;
	}
	// src/alg/trianglution.ts
	/**
	* 自有 TypeScript 三角剖分：耳切法与可见桥孔洞连接。
	* @param {Array} boundary 边界
	* @param {Array<Array>} holes 洞的数组
	* @param {options:{feature,dim,normal}} feature 选择平平面
	* @returns {Array<Number>} 三角形索引数组
	*/
	function triangulation(boundary, holes = [], options = {}) {
		if (boundary.length < 3) return [];
		const feature = options.feature || "xyz";
		if (![
			"xy",
			"xz",
			"yz",
			"xyz"
		].includes(feature)) throw new RangeError("Invalid projection feature");
		if ([boundary, ...holes].flat().some((p) => ![
			p.x,
			p.y,
			p.z
		].every(Number.isFinite))) throw new RangeError("Triangulation coordinates must be finite");
		let rings = [boundary, ...holes];
		if (feature === "xyz") {
			const normal = (options.normal || recognitionPlane(boundary).normal).clone().normalize();
			if (!normal.lengthSq() || ![
				normal.x,
				normal.y,
				normal.z
			].every(Number.isFinite)) throw new RangeError("Triangulation normal must be finite and non-zero");
			if (rings.flat().some((p) => Math.abs(p.clone().sub(boundary[0]).dot(normal)) > 1e-6)) throw new RangeError("Triangulation rings must be coplanar");
			rings = rings.map((ring) => ring.map((p) => p.clone().applyQuat(new Quat().setFromUnitVecs(normal, Vec3.UnitZ))));
		}
		const axes = feature === "xyz" ? "xy" : feature, origin = rings[0][0];
		return triangulateRings(rings.map((ring) => ring.map((p) => ({
			X: p[axes[0]] - origin[axes[0]],
			Y: p[axes[1]] - origin[axes[1]]
		}))));
	}
	// src/alg/curved.ts
	var TAU = 2 * Math.PI;
	var bestOf = (results) => results.reduce((a, b) => a.distanceSqr <= b.distanceSqr ? a : b);
	/** Roots on a finite interval, isolated using derivative roots (degree <= 4). */
	function roots(coefficients, lo, hi) {
		let scale = Math.max(...coefficients.map(Math.abs));
		if (!scale) return [];
		let c = coefficients.map((v) => v / scale);
		while (c.length > 1 && Math.abs(c.at(-1)) < 1e-15) c.pop();
		if (c.length === 1) return [];
		if (c.length === 2) {
			const x = -c[0] / c[1];
			return x >= lo && x <= hi ? [x] : [];
		}
		const evalAt = (x) => c.reduceRight((sum, value) => sum * x + value, 0), cuts = [
			lo,
			...roots(c.slice(1).map((v, i) => v * (i + 1)), lo, hi),
			hi
		], result = cuts.filter((x) => Math.abs(evalAt(x)) < 1e-13);
		for (let i = 0; i + 1 < cuts.length; i++) {
			let a = cuts[i], b = cuts[i + 1], fa = evalAt(a), fb = evalAt(b);
			if (fa * fb >= 0) continue;
			for (let j = 0; j < 70; j++) {
				const mid = (a + b) / 2, f = evalAt(mid);
				if (fa * f <= 0) {
					b = mid;
					fb = f;
				} else {
					a = mid;
					fa = f;
				}
			}
			result.push((a + b) / 2);
		}
		return result;
	}
	function multiply(a, b) {
		const result = Array(a.length + b.length - 1).fill(0);
		a.forEach((x, i) => b.forEach((y, j) => result[i + j] += x * y));
		return result;
	}
	/** Global line/ray/segment-to-arc minimization via a quartic and endpoint candidates. */
	function linearCircle(origin, direction, min, max, circle) {
		const a = direction.lengthSq();
		if (!a) return reverseDistance(circle.distancePoint(origin));
		const center = circle.center.clone().sub(origin).dot(direction) / a, half = circle.radius / Math.sqrt(a);
		const lo = Math.max(min, center - half), hi = Math.min(max, center + half);
		const evaluate = (t) => {
			const p = origin.clone().add(direction.clone().multiplyScalar(t)), r = reverseDistance(circle.distancePoint(p));
			r.parameters[0] = t;
			return r;
		};
		if (lo >= hi) return evaluate(Math.max(min, Math.min(max, center)));
		const middle = (lo + hi) / 2, width = (hi - lo) / 2, u = direction.clone().multiplyScalar(width), w = origin.clone().add(direction.clone().multiplyScalar(middle)).sub(circle.center), n = circle.normal;
		const aa = u.lengthSq(), b = w.dot(u), cc = aa - u.dot(n) ** 2, d = w.dot(u) - w.dot(n) * u.dot(n), e = w.lengthSq() - w.dot(n) ** 2;
		const polynomial = multiply([
			b * b,
			2 * aa * b,
			aa * aa
		], [
			e,
			2 * d,
			cc
		]);
		multiply([d, cc], [d, cc]).forEach((value, i) => polynomial[i] -= circle.radius ** 2 * value);
		const candidates = [
			lo,
			hi,
			...roots(polynomial, -1, 1).map((t) => middle + width * t)
		];
		if (cc > 0) candidates.push(Math.max(lo, Math.min(hi, middle - width * d / cc)));
		for (const angle of [circle.startAngle, circle.startAngle + circle.lengthAngle]) {
			const t = circle.pointAt(angle).clone().sub(origin).dot(direction) / a;
			candidates.push(Math.max(min, Math.min(max, t)));
		}
		return bestOf(candidates.map(evaluate));
	}
	/** Convex differentiable squared distance along a linear primitive. */
	function linearDisk(origin, direction, min, max, disk) {
		const a = direction.lengthSq();
		if (!a) return reverseDistance(disk.distancePoint(origin));
		const center = disk.center.clone().sub(origin).dot(direction) / a, half = disk.radius / Math.sqrt(a);
		let lo = Math.max(min, Math.min(max, center - half)), hi = Math.max(min, Math.min(max, center + half));
		const evaluate = (t) => {
			const p = origin.clone().add(direction.clone().multiplyScalar(t)), r = reverseDistance(disk.distancePoint(p));
			r.parameters[0] = t;
			return r;
		};
		for (let i = 0; i < 90; i++) {
			const mid = lo + (hi - lo) / 2, r = evaluate(mid);
			if (r.closests[0].clone().sub(r.closests[1]).dot(direction) > 0) hi = mid;
			else lo = mid;
		}
		return bestOf([evaluate(lo), evaluate(hi)]);
	}
	function curvePlane(curve, plane) {
		const n = plane.normal.clone().normalize(), signed = plane.signedDistanceToPoint(curve.center), projection = n.clone().sub(curve.normal.clone().multiplyScalar(n.dot(curve.normal)));
		if (curve.kind === "Disk") {
			const p = curve.center.clone(), length = projection.length();
			if (length) p.add(projection.multiplyScalar(-Math.max(-curve.radius * length, Math.min(curve.radius * length, signed)) / (length * length)));
			return distanceResult(p, p.clone().projectOnPlane(plane));
		}
		const circle = curve, [u, v] = circle.basis(), a = circle.radius * u.dot(n), b = circle.radius * v.dot(n), m = Math.hypot(a, b), phase = Math.atan2(b, a), angles = [
			circle.startAngle,
			circle.startAngle + circle.lengthAngle,
			phase,
			phase + Math.PI
		];
		if (m && Math.abs(signed) <= m) {
			const theta = Math.acos(Math.max(-1, Math.min(1, -signed / m)));
			angles.push(phase + theta, phase - theta);
		}
		return bestOf(angles.filter((angle) => circle.containsAngle(angle)).map((angle) => {
			const p = circle.pointAt(angle);
			return distanceResult(p, p.clone().projectOnPlane(plane), [angle, 0]);
		}));
	}
	function decomposed(other) {
		if (other.kind === "Shape") {
			const shape = other, points = [shape.array, ...shape.holes].flat(), ids = shape.triangulate();
			return Array.from({ length: ids.length / 3 }, (_, i) => new Triangle(points[ids[i * 3]], points[ids[i * 3 + 1]], points[ids[i * 3 + 2]]));
		}
		if (other.kind === "Polyline") {
			const points = other.array;
			if (points.length < 2) throw new RangeError("Polyline needs two points");
			return points.slice(1).map((p, i) => new Segment(points[i], p));
		}
		if (other.kind === "Polygon") {
			const points = other.array, ids = triangulation(points);
			if (!ids.length) throw new RangeError("Polygon needs a nondegenerate contour");
			return Array.from({ length: ids.length / 3 }, (_, i) => new Triangle(points[ids[i * 3]], points[ids[i * 3 + 1]], points[ids[i * 3 + 2]]));
		}
	}
	function chordDistance(a, b, other) {
		const direction = b.clone().sub(a);
		if (other.kind === "Circle") return linearCircle(a, direction, 0, 1, other);
		if (other.kind === "Disk") return linearDisk(a, direction, 0, 1, other);
		const segment = new Segment(a, b), method = other.distanceSegment;
		if (typeof method === "function") return reverseDistance(method.call(other, segment));
		const fn = segment["distance" + other.kind];
		if (typeof fn === "function") return fn.call(segment, other);
		throw new RangeError(`Unsupported chord query: ${other.kind}`);
	}
	/** Certified adaptive arc/chord bounds. errorBound is an absolute distance bound. */
	function circleDistance(circle, other, options = {}) {
		const pieces = decomposed(other);
		if (pieces) return bestOf(pieces.map((piece) => circleDistance(circle, piece, options)));
		if (other.kind === "Point") return circle.distancePoint(other);
		if (other.kind === "Plane") return curvePlane(circle, other);
		if (other.kind === "Sphere") return roundedDistance(circle.distancePoint(other.center), 0, other.radius);
		if (other.kind === "Capsule") return roundedDistance(circleDistance(circle, new Segment(other.p0, other.p1), options), 0, other.radius);
		if ([
			"Line",
			"Ray",
			"Segment"
		].includes(other.kind)) {
			const linear = other;
			return reverseDistance(linearCircle(linear.origin ?? linear.p0, other.kind === "Segment" ? linear.p1.clone().sub(linear.p0) : linear.direction, other.kind === "Line" ? -1e400 : 0, other.kind === "Segment" ? 1 : 1e400, circle));
		}
		const tolerance = options.tolerance ?? 1e-8 * Math.max(1, circle.radius), maximum = options.maximumIterations ?? 1e5;
		if (!Number.isFinite(tolerance) || tolerance <= 0 || !Number.isSafeInteger(maximum) || maximum < 1) throw new RangeError("Invalid curved query options");
		const evaluate = (angle) => {
			const p = circle.pointAt(angle), r = reverseDistance(other.distancePoint(p));
			r.parameters[0] = angle;
			return r;
		};
		let best = evaluate(circle.startAngle);
		if (!circle.radius || !circle.lengthAngle) return {
			...best,
			errorBound: 0,
			iterations: 0
		};
		const heap = [];
		const push = (interval) => {
			heap.push(interval);
			let i = heap.length - 1;
			while (i > 0) {
				const parent = i - 1 >> 1;
				if (heap[parent].lower <= interval.lower) break;
				heap[i] = heap[parent];
				i = parent;
			}
			heap[i] = interval;
		};
		const pop = () => {
			const first = heap[0], last = heap.pop();
			if (heap.length) {
				let i = 0;
				while (i * 2 + 1 < heap.length) {
					let child = i * 2 + 1;
					if (child + 1 < heap.length && heap[child + 1].lower < heap[child].lower) child++;
					if (last.lower <= heap[child].lower) break;
					heap[i] = heap[child];
					i = child;
				}
				heap[i] = last;
			}
			return first;
		};
		const interval = (lo, hi) => {
			for (const angle of [
				lo,
				(lo + hi) / 2,
				hi
			]) {
				const result = evaluate(angle);
				if (result.distance < best.distance) best = result;
			}
			const lower = Math.max(0, chordDistance(circle.pointAt(lo), circle.pointAt(hi), other).distance - circle.radius * (1 - Math.cos((hi - lo) / 2)));
			if (lower < best.distance) push({
				lo,
				hi,
				lower
			});
		};
		const span = Math.sign(circle.lengthAngle) * Math.min(Math.abs(circle.lengthAngle), TAU), count = Math.max(1, Math.ceil(Math.abs(span) / (Math.PI / 2)));
		for (let i = 0; i < count; i++) {
			const a = circle.startAngle + span * i / count, b = circle.startAngle + span * (i + 1) / count;
			interval(Math.min(a, b), Math.max(a, b));
		}
		let iterations = 0;
		while (heap.length && best.distance - heap[0].lower > tolerance && iterations++ < maximum) {
			const node = pop(), mid = (node.lo + node.hi) / 2;
			interval(node.lo, mid);
			interval(mid, node.hi);
		}
		const errorBound = heap.length ? Math.max(0, best.distance - heap[0].lower) : 0;
		if (errorBound > tolerance) throw new RangeError(`Arc distance did not converge; remaining distance bound ${errorBound}`);
		return {
			...best,
			errorBound,
			iterations
		};
	}
	function support(shape, direction) {
		const object = shape;
		if (shape.kind === "Disk") {
			const radial = direction.clone().sub(object.normal.clone().multiplyScalar(direction.dot(object.normal)));
			return object.center.clone().add(radial.normalize().multiplyScalar(object.radius));
		}
		if (shape.kind === "Box") {
			if (object.isEmpty()) throw new RangeError("Cannot query an empty box");
			return new Vec3(...[
				"x",
				"y",
				"z"
			].map((axis) => direction[axis] >= 0 ? object.max[axis] : object.min[axis]));
		}
		if (shape.kind === "Triangle" || shape.kind === "Rectangle") return Array.from({ length: shape.kind === "Triangle" ? 3 : 4 }, (_, i) => object[i]).reduce((a, b) => a.dot(direction) > b.dot(direction) ? a : b).clone();
		throw new RangeError(`Unsupported convex support: ${shape.kind}`);
	}
	function solveLinear(matrix, rhs) {
		const a = matrix.map((row, i) => [...row, rhs[i]]), n = rhs.length;
		for (let i = 0; i < n; i++) {
			let pivot = i;
			for (let j = i + 1; j < n; j++) if (Math.abs(a[j][i]) > Math.abs(a[pivot][i])) pivot = j;
			if (Math.abs(a[pivot][i]) < 1e-25) return void 0;
			[a[i], a[pivot]] = [a[pivot], a[i]];
			const scale = a[i][i];
			for (let k = i; k <= n; k++) a[i][k] /= scale;
			for (let j = 0; j < n; j++) if (j !== i) {
				const coefficient = a[j][i];
				for (let k = i; k <= n; k++) a[j][k] -= coefficient * a[i][k];
			}
		}
		return a.map((row) => row[n]);
	}
	function closestSimplex(points) {
		let best;
		for (let mask = 1; mask < 1 << points.length; mask++) {
			const subset = points.filter((_, i) => mask & 1 << i);
			if (subset.length > 4) continue;
			const origin = subset[0].v, axes = subset.slice(1).map((p) => p.v.clone().sub(origin)), solution = axes.length ? solveLinear(axes.map((a) => axes.map((b) => a.dot(b))), axes.map((a) => -a.dot(origin))) : [];
			if (!solution) continue;
			const weights = [1 - solution.reduce((s, x) => s + x, 0), ...solution];
			if (weights.some((w) => w < -1e-10)) continue;
			const positive = weights.map((w) => Math.max(0, w)), sum = positive.reduce((s, x) => s + x, 0);
			positive.forEach((w, i) => positive[i] = w / sum);
			const v = subset.reduce((s, p, i) => s.add(p.v.clone().multiplyScalar(positive[i])), new Vec3());
			if (!best || v.lengthSq() < best.v.lengthSq()) best = {
				points: subset,
				weights: positive,
				v
			};
		}
		return best;
	}
	/** GJK closest witnesses with a support-plane distance certificate. */
	function convexDisk(disk, other, options) {
		const tolerance = options.tolerance ?? 1e-8 * Math.max(1, disk.radius), max = options.maximumIterations ?? 2048;
		if (!Number.isFinite(tolerance) || tolerance <= 0 || !Number.isSafeInteger(max) || max < 1) throw new RangeError("Invalid curved query options");
		const sample = (d) => {
			const a = support(disk, d.clone().negate()), b = support(other, d);
			return {
				a,
				b,
				v: a.clone().sub(b)
			};
		};
		let simplex = closestSimplex([sample(new Vec3(1, 0, 0))]);
		for (let iterations = 0; iterations < max; iterations++) {
			const upper = simplex.v.length(), p = upper ? sample(simplex.v) : void 0, errorBound = upper - (p ? Math.max(0, simplex.v.dot(p.v) / upper) : 0);
			if (errorBound <= tolerance) {
				const a = new Vec3(), b = new Vec3();
				simplex.points.forEach((p, i) => {
					a.add(p.a.clone().multiplyScalar(simplex.weights[i]));
					b.add(p.b.clone().multiplyScalar(simplex.weights[i]));
				});
				return {
					...distanceResult(a, b),
					errorBound,
					iterations
				};
			}
			simplex = closestSimplex([...simplex.points.filter((_, i) => simplex.weights[i] > 1e-12), p]);
		}
		throw new RangeError("Convex disk distance did not converge");
	}
	function diskDistance(disk, other, options = {}) {
		const pieces = decomposed(other);
		if (pieces) return bestOf(pieces.map((piece) => diskDistance(disk, piece, options)));
		if (other.kind === "Point") return disk.distancePoint(other);
		if (other.kind === "Circle") return reverseDistance(circleDistance(other, disk, options));
		if (other.kind === "Plane") return curvePlane(disk, other);
		if (other.kind === "Sphere") return roundedDistance(disk.distancePoint(other.center), 0, other.radius);
		if (other.kind === "Capsule") return roundedDistance(diskDistance(disk, new Segment(other.p0, other.p1), options), 0, other.radius);
		if ([
			"Line",
			"Ray",
			"Segment"
		].includes(other.kind)) {
			const linear = other;
			return reverseDistance(linearDisk(linear.origin ?? linear.p0, other.kind === "Segment" ? linear.p1.clone().sub(linear.p0) : linear.direction, other.kind === "Line" ? -1e400 : 0, other.kind === "Segment" ? 1 : 1e400, disk));
		}
		return convexDisk(disk, other, options);
	}
	// src/struct/3d/Circle.ts
	var Circle = class Circle {
		center;
		radius;
		normal;
		queryCurved(other, options = {}) {
			return circleDistance(this, other, options);
		}
		queryDistance(other, options = {}) {
			return distance(this, other, options);
		}
		basis() {
			const u = Vec3.UnitX.sub(this.normal.clone().multiplyScalar(this.normal.x));
			if (u.lengthSq() < 1e-20) u.copy(Vec3.UnitY).sub(this.normal.clone().multiplyScalar(this.normal.y));
			u.normalize();
			return [u, this.normal.clone().cross(u)];
		}
		pointAt(angle) {
			const [u, v] = this.basis();
			return this.center.clone().add(u.multiplyScalar(this.radius * Math.cos(angle))).add(v.multiplyScalar(this.radius * Math.sin(angle)));
		}
		containsAngle(angle) {
			if (![
				this.startAngle,
				this.lengthAngle,
				angle
			].every(Number.isFinite)) throw new RangeError("Arc angles must be finite");
			if (Math.abs(this.lengthAngle) >= Math.PI * 2 - 1e-14) return true;
			const direction = Math.sign(this.lengthAngle) || 1, delta = ((angle - this.startAngle) * direction % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
			return delta <= Math.abs(this.lengthAngle) + 1e-14 || Math.PI * 2 - delta < 1e-14;
		}
		closestPoint(point) {
			const offset = point.clone().sub(this.center), [u, v] = this.basis(), angle = Math.atan2(offset.dot(v), offset.dot(u));
			if (this.containsAngle(angle)) return this.pointAt(angle);
			const a = this.pointAt(this.startAngle), b = this.pointAt(this.startAngle + this.lengthAngle);
			return point.distanceToSquared(a) <= point.distanceToSquared(b) ? a : b;
		}
		startAngle = 0;
		lengthAngle = Math.PI * 2;
		radiusSqr = 0;
		/**
		* 圆圈
		* @param  {Vec3} center 中心点
		* @param  {Vec3} normal 法线
		* @param  {Number} radius 半径
		*/
		constructor(center = new Vec3(), radius = 0, startAngle = 0, lengthAngle = Math.PI * 2, normal = Vec3.UnitY) {
			this.center = center;
			this.radius = radius;
			this.normal = normal;
			this.startAngle = startAngle;
			this.lengthAngle = lengthAngle;
			this.center = center.clone();
			this.normal = normal.clone().normalize();
			this.set(center, radius, normal);
		}
		area() {
			return Math.PI * this.radius * this.radius;
		}
		/**
		* 两个点
		* @param fixp0
		* @param fixp1
		* @param movep
		* @param normal
		*/
		arc1(fixp0, fixp1, movep, normal) {
			this.setFrom3Points(fixp0, fixp1, movep);
			if (normal) this.normal.copy(normal).normalize();
			const [u, v] = this.basis(), theta = (point) => {
				const p = point.clone().sub(this.center);
				return Math.atan2(p.dot(v), p.dot(u));
			}, positive = (value) => (value % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
			this.startAngle = theta(fixp0);
			const end = positive(theta(fixp1) - this.startAngle), middle = positive(theta(movep) - this.startAngle);
			this.lengthAngle = middle <= end ? end : end - Math.PI * 2;
			return this;
		}
		/**
		* 全两个点确定半径，后面点确定 弧度 ,只需要检测鼠标移动时鼠标是否跨过第一条半径即可确定顺逆时针
		* @param fixp0
		* @param fixp1
		* @param movep
		*/
		arc2(center, fixp1, movep, ccw = false, normal = this.normal) {
			this.set(center, center.distanceTo(fixp1), normal);
			const a = fixp1.clone().sub(center), b = movep.clone().sub(center);
			let angle = Math.atan2(this.normal.dot(a.clone().cross(b)), a.dot(b));
			if (ccw && angle < 0) angle += 2 * Math.PI;
			if (!ccw && angle > 0) angle -= 2 * Math.PI;
			const [u, v] = this.basis();
			this.startAngle = Math.atan2(a.dot(v), a.dot(u));
			this.lengthAngle = angle;
			return this;
		}
		setFrom3Points(p0, p1, p2, normal) {
			const a = p1.clone().sub(p0), b = p2.clone().sub(p0), cross = a.clone().cross(b), n2 = cross.lengthSq();
			if (!n2) throw new RangeError("Three non-collinear points are required");
			const center = b.clone().cross(cross).multiplyScalar(a.lengthSq()).add(cross.clone().cross(a).multiplyScalar(b.lengthSq())).multiplyScalar(.5 / n2).add(p0);
			return this.set(center, center.distanceTo(p0), normal || cross);
		}
		/**
		* 将圆环或者圆弧转化为路径点，生成XY平面上得三维点
		* @param center 中心点
		* @param radius 半径
		* @param startAngle 起始角 右手坐标系 以X正坐标轴为起点 单位弧度
		* @param lengthAngle 弧度长度   单位弧度
		* @param segment 分段
		*/
		static toVecs(center, radius, startAngle = 0, lengthAngle = Math.PI * 2, up = Vec3.UnitY, segment = 16) {
			if (!Number.isSafeInteger(segment) || segment < 1) throw new RangeError("Circle segments must be a positive integer");
			const circle = new Circle(center, radius, startAngle, lengthAngle, up);
			return Array.from({ length: segment + 1 }, (_, i) => circle.pointAt(startAngle + lengthAngle * i / segment));
		}
		/**
		* 在p点延伸a，b两个方向，生成半径为r的圆弧，圆弧所在位置在a,b向量的内夹角
		* @param p 位置
		* @param a a方向
		* @param b b方向
		* @param r 圆弧半径
		*/
		static PAdBdtoVecs(p, a, b, r, segment = 3) {
			const angle = a.angleTo(b);
			const d = r / Math.tan(angle / 2);
			const cr = r / Math.sin(angle / 2);
			const c = a.clone().add(b).normalize().multiplyScalar(cr).add(p);
			const cd1 = a.clone().multiplyScalar(d).add(p).sub(c).normalize();
			const cd2 = b.clone().multiplyScalar(d).add(p).sub(c).normalize();
			const up = cd1.clone().cross(cd2).normalize();
			const q = quat().setFromUnitVecs(up, Vec3.UnitY);
			cd1.applyQuat(q);
			cd2.applyQuat(q);
			const startAngle = Vec3.UnitX.angleToEx(cd1, Vec3.UnitY);
			const lengthAngle = Vec3.UnitX.angleToEx(cd2, Vec3.UnitY) - startAngle;
			return this.toVecs(c, r, startAngle, lengthAngle, up, segment);
		}
		static PApBptoVecs(p, a, b, r, segment = 3) {
			const pa = a.clone().sub(p).normalize();
			const pb = b.clone().sub(p).normalize();
			return Circle.PAdBdtoVecs(p, pa, pb, r, segment);
		}
		set(center, radius, normal = this.normal) {
			if (radius < 0 || !Number.isFinite(radius) || !Number.isFinite(normal.lengthSq()) || !normal.lengthSq() || ![
				center.x,
				center.y,
				center.z,
				this.startAngle,
				this.lengthAngle
			].every(Number.isFinite)) throw new RangeError("Circle requires non-negative radius and non-zero normal");
			this.center.copy(center);
			this.radius = radius;
			this.radiusSqr = radius * radius;
			this.normal.copy(normal).normalize();
			return this;
		}
		copy(source) {
			this.set(source.center, source.radius, source.normal);
			this.startAngle = source.startAngle;
			this.lengthAngle = source.lengthAngle;
			return this;
		}
		clone() {
			return new Circle().copy(this);
		}
		distancePoint(point) {
			return reverseDistance(point.distanceCircle(this));
		}
		kind = "Circle";
		toJSON() {
			return {
				kind: this.kind,
				vertices: [this.center.toArray()],
				normal: this.normal.toArray(),
				radius: this.radius,
				startAngle: this.startAngle,
				lengthAngle: this.lengthAngle
			};
		}
	};
	function circle(center, radius) {
		return new Circle(center, radius);
	}
	// src/struct/tree.ts
	var Tree = class {
		/**
		* N个子节点
		*/
		N = 2048;
		/**
		* 最大深度
		*/
		maxDepth = 8;
		/**
		* 子节点
		*/
		children;
		/**
		* 容器，用来放满足该层级条件的数据
		*/
		items = [];
		get objects() {
			return [...this.items];
		}
		constructor(N) {
			this.N = N === void 0 ? this.N : N;
			this.children = new Array(this.N);
		}
		add(obj) {
			this.items.push(obj);
			return this;
		}
		remove(obj) {
			const index = this.items.indexOf(obj);
			if (index >= 0) {
				this.items.splice(index, 1);
				return true;
			}
			return this.children.some((child) => child ? child.remove(obj) : false);
		}
		find(condition) {
			const predicate = typeof condition === "function" ? condition : (obj) => obj === condition;
			const result = this.items.filter(predicate);
			for (const child of this.children) if (child) result.push(...child.find(condition));
			return result;
		}
	};
	// src/struct/polyTree.ts
	var PolyTree = class extends Tree {
		contours = [];
		buildContours(rings, tolerance = 1e-8) {
			if (!Number.isFinite(tolerance) || tolerance < 0) throw new RangeError("Invalid containment tolerance");
			if (!rings.length) {
				this.contours = [];
				return this;
			}
			const plane = recognitionPlane(rings[0]);
			if (rings.some((r) => r.length < 3 || r.some((p) => Math.abs(plane.signedDistanceToPoint(p)) > tolerance))) throw new RangeError("Contours must be nondegenerate and coplanar");
			const entries = rings.map((ring) => {
				const contour = ring.map((p) => p.clone()), polygon = new Polygon(contour);
				let area = 0;
				for (let i = 0; i < contour.length; i++) area += contour[i].clone().cross(contour[(i + 1) % contour.length]).dot(plane.normal);
				return {
					node: {
						contour,
						children: [],
						depth: 0,
						isHole: false
					},
					polygon,
					area: Math.abs(area / 2)
				};
			});
			for (let i = 0; i < entries.length; i++) for (let j = 0; j < i; j++) for (let a = 0; a < entries[i].node.contour.length; a++) for (let b = 0; b < entries[j].node.contour.length; b++) {
				const x = entries[i].node.contour, y = entries[j].node.contour;
				if (new Segment(x[a], x[(a + 1) % x.length]).distanceSegment(new Segment(y[b], y[(b + 1) % y.length])).distance <= tolerance) throw new RangeError("Contour boundaries must not intersect or touch");
			}
			for (const entry of entries) {
				const parents = entries.filter((candidate) => candidate.area > entry.area && entry.node.contour.every((p) => candidate.polygon.containsPoint(p, tolerance))).sort((a, b) => a.area - b.area);
				if (parents.length) {
					entry.node.parent = parents[0].node;
					parents[0].node.children.push(entry.node);
				}
			}
			const visit = (node, depth) => {
				node.depth = depth;
				node.isHole = depth % 2 === 1;
				node.children.forEach((child) => visit(child, depth + 1));
			};
			this.contours = entries.filter((entry) => !entry.node.parent).map((entry) => entry.node);
			this.contours.forEach((node) => visit(node, 0));
			return this;
		}
		containsPoint(point, tolerance = 1e-8) {
			const visit = (node) => {
				if (!new Polygon(node.contour).containsPoint(point, tolerance)) return void 0;
				for (const child of node.children) {
					const result = visit(child);
					if (result !== void 0) return result;
				}
				return !node.isHole;
			};
			return this.contours.some((node) => visit(node) === true);
		}
		constructor() {
			super();
		}
		add(obj) {
			return super.add(obj);
		}
		remove(obj) {
			return super.remove(obj);
		}
		find(condition) {
			return super.find(condition);
		}
	};
	// src/alg/mesh-split.ts
	/** Cap closed manifold cuts, including disjoint contours and nested holes. */
	function capGeometrySplit(plane, positive, negative, tolerance = 1e-8) {
		if (!Number.isFinite(tolerance) || tolerance <= 0) throw new RangeError("Cut tolerance must be positive and finite");
		if (!positive.position.length || !negative.position.length) return;
		const vertices = [], edges = /* @__PURE__ */ new Map();
		const vertex = (p) => {
			const found = vertices.findIndex((v) => v.distanceTo(p) <= tolerance);
			if (found >= 0) return found;
			vertices.push(p);
			return vertices.length - 1;
		};
		const indices = positive.index ?? Array.from({ length: positive.position.length / 3 }, (_, i) => i);
		for (let i = 0; i < indices.length; i += 3) for (let j = 0; j < 3; j++) {
			const p = new Vec3().fromArray(positive.position, indices[i + j] * 3), q = new Vec3().fromArray(positive.position, indices[i + (j + 1) % 3] * 3);
			if (Math.abs(plane.signedDistanceToPoint(p)) > tolerance || Math.abs(plane.signedDistanceToPoint(q)) > tolerance || p.distanceTo(q) <= tolerance) continue;
			const a = vertex(p), b = vertex(q), key = a < b ? `${a},${b}` : `${b},${a}`, entry = edges.get(key);
			if (entry) entry.count++;
			else edges.set(key, {
				a,
				b,
				count: 1
			});
		}
		const adjacency = /* @__PURE__ */ new Map();
		for (const { a, b, count } of edges.values()) if (count % 2 === 1) {
			adjacency.set(a, [...adjacency.get(a) ?? [], b]);
			adjacency.set(b, [...adjacency.get(b) ?? [], a]);
		}
		if ([...adjacency.values()].some((neighbors) => neighbors.length !== 2)) throw new RangeError("Capping requires a closed manifold cut");
		const used = /* @__PURE__ */ new Set(), rings = [];
		for (const start of adjacency.keys()) {
			if (used.has(start)) continue;
			const ring = [];
			let current = start, previous = -1;
			do {
				if (used.has(current)) throw new RangeError("Cut contour is not simple");
				used.add(current);
				ring.push(vertices[current]);
				const next = adjacency.get(current).find((value) => value !== previous);
				previous = current;
				current = next;
			} while (current !== start);
			if (ring.length >= 3) rings.push(ring);
		}
		const tree = new PolyTree().buildContours(rings, tolerance / 4), normal = plane.normal.clone().normalize(), u = normal.clone().cross(Math.abs(normal.x) < .9 ? Vec3.UnitX : Vec3.UnitY).normalize(), v = normal.clone().cross(u);
		const append = (target, points, ids, sign) => {
			for (let i = 0; i < ids.length; i += 3) {
				const face = ids.slice(i, i + 3), [a, b, c] = face.map((index) => points[index]);
				if (b.clone().sub(a).cross(c.clone().sub(a)).dot(normal) * sign < 0) [face[1], face[2]] = [face[2], face[1]];
				for (const index of face) {
					const p = points[index];
					target.index.push(target.position.length / 3);
					target.position.push(p.x, p.y, p.z);
					target.normal?.push(normal.x * sign, normal.y * sign, normal.z * sign);
					target.uv?.push(p.dot(u), p.dot(v));
					target.uv2?.push(p.dot(u), p.dot(v));
					target.tangent?.push(u.x, u.y, u.z, sign);
				}
			}
		};
		const visit = (node) => {
			if (!node.isHole) {
				const holes = node.children.filter((child) => child.isHole).map((child) => child.contour), points = [node.contour, ...holes].flat(), ids = triangulation(node.contour, holes, { normal });
				append(positive, points, ids, -1);
				append(negative, points, ids, 1);
			}
			node.children.forEach(visit);
		};
		tree.contours.forEach(visit);
	}
	// src/struct/data/type.ts
	var IntersectType = /* @__PURE__ */ function(IntersectType) {
		IntersectType[IntersectType["None"] = 0] = "None";
		IntersectType[IntersectType["Parallel"] = 1] = "Parallel";
		IntersectType[IntersectType["Perpendicular"] = 2] = "Perpendicular";
		IntersectType[IntersectType["Collineation"] = 3] = "Collineation";
		return IntersectType;
	}({});
	var Orientation = /* @__PURE__ */ function(Orientation) {
		Orientation[Orientation["None"] = -1] = "None";
		Orientation[Orientation["Positive"] = 1] = "Positive";
		Orientation[Orientation["Negative"] = 2] = "Negative";
		Orientation[Orientation["Common"] = 3] = "Common";
		Orientation[Orientation["Intersect"] = 3] = "Intersect";
		return Orientation;
	}({});
	// src/struct/3d/Plane.ts
	/** Plane equation: normal.dot(point) + w = 0. */
	var Plane = class Plane {
		queryDistance(other, options = {}) {
			return distance(this, other, options);
		}
		normal;
		w;
		constructor(normal = Vec3.UnitZ, w = 0) {
			this.normal = normal.clone();
			this.w = w;
			this.validate();
		}
		validate() {
			if (!(this.normal.lengthSq() > 0) || !Number.isFinite(this.normal.lengthSq()) || !Number.isFinite(this.w)) throw new RangeError("Plane requires a finite non-zero normal and finite w");
		}
		get origin() {
			return this.normal.clone().multiplyScalar(-this.w / this.normal.lengthSq());
		}
		static setFromPointNormal(point, normal) {
			return new Plane().setFromPointNormal(point, normal);
		}
		setFromPointNormal(point, normal) {
			return this.set(normal, -point.dot(normal));
		}
		set(normal, w) {
			this.normal.copy(normal);
			this.w = w;
			this.validate();
			return this;
		}
		copy(plane) {
			return this.set(plane.normal, plane.w);
		}
		clone() {
			return new Plane().copy(this);
		}
		setComponents(x, y, z, w) {
			return this.set(v3(x, y, z), w);
		}
		normalize() {
			const length = this.normal.length();
			this.validate();
			this.normal.multiplyScalar(1 / length);
			this.w /= length;
			return this;
		}
		setFromThreePoint(a, b, c) {
			return this.setFromPointNormal(a, b.clone().sub(a).cross(c.clone().sub(a)).normalize());
		}
		negate() {
			this.normal.negate();
			this.w = -this.w;
			return this;
		}
		signedDistanceToPoint(point) {
			this.validate();
			return (this.normal.dot(point) + this.w) / this.normal.length();
		}
		frontback(point) {
			const d = this.signedDistanceToPoint(point);
			return Math.abs(d) < 1e-4 ? 0 : d < 0 ? -1 : 1;
		}
		distancePoint(point) {
			return reverseDistance(point.distancePlane(this));
		}
		distanceRay(ray) {
			return reverseDistance(ray.distancePlane(this));
		}
		distanceLine(line) {
			return reverseDistance(line.distancePlane(this));
		}
		distanceSegment(segment) {
			return reverseDistance(segment.distancePlane(this));
		}
		distanceTriangle(triangle) {
			return reverseDistance(triangle.distancePlane(this));
		}
		distancePlane(plane) {
			const n = this.normal.clone().cross(plane.normal), n2 = n.lengthSq();
			if (n2 === 0) return this.origin.distancePlane(plane);
			const point = plane.normal.clone().multiplyScalar(-this.w).add(this.normal.clone().multiplyScalar(plane.w)).cross(n).multiplyScalar(1 / n2);
			return distanceResult(point, point.clone(), [0, 0]);
		}
		intersectSegmentLw(segment) {
			const a = segment[0], b = segment[1], da = this.signedDistanceToPoint(a), db = this.signedDistanceToPoint(b);
			if (Math.abs(da) < 1e-4 && Math.abs(db) < 1e-4) return [a.clone(), b.clone()];
			if (Math.abs(da) < 1e-4) return a.clone();
			if (Math.abs(db) < 1e-4) return b.clone();
			return da < 0 === db < 0 ? null : a.clone().lerp(b, da / (da - db));
		}
		intersectLine(line, result) {
			return line.intersectPlane(this, result);
		}
		intersectRay(ray, result) {
			return ray.intersectPlane(this, result);
		}
		splitSegment(segment) {
			const result = this.splitConvexPolygon([segment[0], segment[1]]), hit = this.intersectSegmentLw(segment);
			return {
				...result,
				intersectPoint: hit && !Array.isArray(hit) ? hit : void 0
			};
		}
		splitTriangle(triangle, tolerance = delta4) {
			return this.splitConvexPolygon([
				triangle[0],
				triangle[1],
				triangle[2]
			], tolerance);
		}
		/** Ordered polygons on either side; cut vertices are included in both. */
		splitConvexPolygon(polygon, tolerance = delta4) {
			if (!Number.isFinite(tolerance) || tolerance <= 0) throw new RangeError("Split tolerance must be positive and finite");
			const result = {
				positive: [],
				negative: [],
				common: [],
				orientation: Orientation.None
			};
			if (!polygon.length) return result;
			const distances = polygon.map((p) => this.signedDistanceToPoint(p));
			const hasPositive = distances.some((d) => d >= tolerance), hasNegative = distances.some((d) => d <= -tolerance);
			result.orientation = hasPositive && hasNegative ? Orientation.Intersect : hasPositive ? Orientation.Positive : hasNegative ? Orientation.Negative : Orientation.Common;
			const pushUnique = (array, point) => {
				if (!array.some((p) => p.distanceToSquared(point) < 1e-20)) array.push(point.clone());
			};
			for (let i = 0; i < polygon.length; i++) {
				const a = polygon[i], da = distances[i], j = (i + 1) % polygon.length, db = distances[j];
				if (da > -tolerance && hasPositive) pushUnique(result.positive, a);
				if (da < tolerance && hasNegative) pushUnique(result.negative, a);
				if (Math.abs(da) < tolerance) pushUnique(result.common, a);
				if (da >= tolerance && db <= -tolerance || da <= -tolerance && db >= tolerance) {
					const hit = a.clone().lerp(polygon[j], da / (da - db));
					pushUnique(result.positive, hit);
					pushUnique(result.negative, hit);
					pushUnique(result.common, hit);
				}
			}
			return result;
		}
		orientationPoint(point) {
			const d = this.signedDistanceToPoint(point);
			return Math.abs(d) < 1e-4 ? Orientation.Common : d < 0 ? Orientation.Negative : Orientation.Positive;
		}
		/** Split a triangle mesh, interpolating attributes; optional closed manifold caps. */
		static splitGeometry(plane, geometry, options = {}) {
			const output = {
				positive: {
					position: [],
					index: []
				},
				negative: {
					position: [],
					index: []
				},
				common: {
					position: [],
					index: []
				}
			};
			const indices = geometry.index || Array.from({ length: geometry.position.length / 3 }, (_, i) => i);
			if (indices.length % 3) throw new RangeError("Triangle indices must be a multiple of three");
			if (geometry.position.length % 3 || !geometry.position.every(Number.isFinite) || indices.some((index) => !Number.isInteger(index) || index < 0 || index >= geometry.position.length / 3)) throw new RangeError("Invalid mesh coordinates or indices");
			const channels = [
				["normal", 3],
				["uv", 2],
				["uv2", 2],
				["tangent", 4]
			];
			for (const [channel, dim] of channels) if (geometry[channel] && geometry[channel].length !== geometry.position.length / 3 * dim) throw new RangeError(`Invalid ${channel} attribute count`);
			for (let i = 0; i < indices.length; i += 3) {
				const ids = indices.slice(i, i + 3), points = ids.map((index) => v3().fromArray(geometry.position, index * 3));
				const triangle = new Triangle(points[0], points[1], points[2]), split = plane.splitTriangle(triangle, options.tolerance ?? 1e-8);
				for (const key of [
					"positive",
					"negative",
					"common"
				]) {
					const polygon = split[key], target = output[key];
					for (let j = 1; j + 1 < polygon.length; j++) for (const point of [
						polygon[0],
						polygon[j],
						polygon[j + 1]
					]) {
						target.index.push(target.position.length / 3);
						target.position.push(point.x, point.y, point.z);
						const weights = point.distanceTriangle(triangle).triangleParameters;
						for (const [channel, dim] of channels) if (geometry[channel]) {
							const values = target[channel] || (target[channel] = []);
							for (let k = 0; k < dim; k++) values.push(ids.reduce((sum, index, t) => sum + weights[t] * geometry[channel][index * dim + k], 0));
						}
					}
				}
			}
			if (options.cap) capGeometrySplit(plane, output.positive, output.negative, options.tolerance);
			return output;
		}
		kind = "Plane";
		toJSON() {
			return {
				kind: this.kind,
				vertices: [],
				normal: this.normal.toArray(),
				w: this.w
			};
		}
	};
	// src/utils/types.ts
	function isDefined(value) {
		return value !== void 0 && value !== null;
	}
	// src/alg/common.ts
	/**
	* 数组深度复制
	* @param {Array} array
	*/
	function clone(array) {
		if (!isDefined(array)) return array;
		if (Array.isArray(array)) {
			var result = new Array();
			for (let i = 0; i < array.length; i++) result[i] = clone(array[i]);
			return result;
		} else if (array.clone) return array.clone();
		else return array;
	}
	/**
	* 点排序函数 xyz 有序排序回调
	* @param {Vector*} a
	* @param {Vector*} b
	*/
	function vectorCompare(a, b) {
		if (a.x === b.x) {
			if (a.z !== void 0 && a.y === b.y) return a.z - b.z;
			else return a.y - b.y;
		} else return a.x - b.x;
	}
	/**
	* 计算包围盒
	* @param {*} points  点集
	* @returns {Array[min,max]} 返回最小最大值
	*/
	function boundingBox(points) {
		const min = new Vec3(1e400, 1e400, 1e400);
		const max = new Vec3(-1e400, -1e400, -1e400);
		for (let i = 0; i < points.length; i++) {
			min.min(points[i]);
			max.max(points[i]);
		}
		return [min, max];
	}
	/**
	*
	* @param {*} points
	* @param {*} quat
	* @param {Boolean} ref 是否是引用
	*/
	function applyQuat(points, quat, ref = true) {
		if (ref) {
			points.flat(1e400).forEach((point) => {
				point.applyQuat(quat);
			});
			return points;
		}
		return applyQuat(clone(points), quat);
	}
	/**
	* 平移
	* @param {*} points
	* @param {*} distance
	* @param {*} ref
	*/
	function translate(points, distance, ref = true) {
		if (ref) {
			points.flat(1e400).forEach((point) => {
				point.add(distance);
			});
			return points;
		}
		return translate(clone(points), distance);
	}
	/**
	* 旋转
	* @param {*} points
	* @param {*} axis
	* @param {*} angle
	* @param {*} ref
	*/
	function rotate(points, axis, angle, ref = true) {
		return applyQuat(points, new Quat().setFromAxisAngle(axis, angle), ref);
	}
	/**
	* 两个向量之间存在的旋转量来旋转点集
	* @param {*} points
	* @param {*} axis
	* @param {*} angle
	* @param {*} ref
	*/
	function rotateByUnitVectors(points, vFrom, vTo, ref = true) {
		return applyQuat(points, new Quat().setFromUnitVecs(vFrom, vTo), ref);
	}
	/**
	* 缩放
	* @param {*} points
	* @param {*} axis
	* @param {*} angle
	* @param {*} ref
	*/
	function scale(points, _scale, ref = true) {
		if (ref) {
			points.flat(1e400).forEach((point) => {
				point.multiply(_scale);
			});
			return points;
		}
		return scale(clone(points), _scale);
	}
	/**
	* 响应矩阵
	* @param {*} points
	* @param {*} axis
	* @param {*} angle
	* @param {*} ref
	*/
	function applyMatrix4(points, matrix, ref = true) {
		if (ref) {
			points.flat(1e400).forEach((point) => {
				point.applyMat4(matrix);
			});
			return points;
		}
		return applyMatrix4(clone(points), matrix);
	}
	/**
	* 简化点集数组，折线，路径
	* @param {*} points 点集数组，折线，路径 ,继承Array
	* @param {*} maxDistance  简化最大距离
	* @param {*} maxAngle  简化最大角度
	*/
	function simplifyPointList(points, maxDistance = .1, maxAngle = Math.PI / 180 * 5) {
		for (let i = 0; i < points.length - 1; i++) {
			const P = points[i];
			const nextP = points[i + 1];
			if (P.distanceTo(nextP) < maxDistance) {
				if (i === 0) points.splice(i + 1, 1);
				else if (i === points.length - 2) points.splice(i, 1);
				else points.splice(i, 2, P.clone().add(nextP).multiplyScalar(.5));
				i--;
			}
		}
		for (let i = 1; i < points.length - 1; i++) {
			const preP = points[i - 1];
			const P = points[i];
			const nextP = points[i + 1];
			if (Math.acos(P.clone().sub(preP).normalize().dot(nextP.clone().sub(P).normalize())) < maxAngle) {
				points.splice(i, 1);
				i--;
			}
		}
		return points;
	}
	/**
	* 以某个平面生成对称镜像
	* @param {*} points  点集
	* @param {*} plane 对称镜像平面
	*/
	function reverseOnPlane(points, plane, ref = true) {
		const output = ref ? points : clone(points);
		for (const point of output) {
			const projection = point.clone().projectOnPlane(plane);
			point.copy(projection.multiplyScalar(2).sub(point));
		}
		return output;
	}
	/**
	* 投影到平面
	* @param {*} points 点集
	* @param {*} plane  投影平面
	* @param {*} projectDirect  默认是法线的方向
	*/
	function projectOnPlane(points, plane, direction = plane.normal, ref = true) {
		const output = ref ? points : clone(points);
		if (!plane.normal.dot(direction)) throw new RangeError("Projection direction is parallel to plane");
		output.forEach((point) => point.projectDirectionOnPlane(plane, direction));
		return output;
	}
	/**
	* 计算共面点集所在的平面
	* @param {Array<Vec3|Point>} points
	*/
	function recognitionPlane(points) {
		if (points.length < 3) throw new RangeError("At least three non-collinear points are required");
		const a = points[0];
		let b = a;
		for (const p of points) if (a.distanceToSquared(p) > a.distanceToSquared(b)) b = p;
		let c = a, area = 0;
		for (const p of points) {
			const value = b.clone().sub(a).cross(p.clone().sub(a)).lengthSq();
			if (value > area) {
				area = value;
				c = p;
			}
		}
		if (area === 0) throw new RangeError("Collinear points do not define a unique plane");
		return new Plane().setFromThreePoint(a, b, c);
	}
	/**
	* 判断所有点是否在同一个平面
	* @param {Array<Vec3|Point>} points
	* @param {*} precision
	* @returns {Boolean|Plane} 如果在同一个平面返回所在平面，否则返回false
	*/
	function isInOnePlane(points, precision = delta4) {
		const plane = recognitionPlane(points);
		return points.every((point) => Math.abs(plane.signedDistanceToPoint(point)) <= precision) ? plane : false;
	}
	/**
	* 判断多边是否共线:
	* 考虑情况点之间的距离应该大于最小容忍值
	* @param  {...Vec3[]} ps
	*/
	function pointsCollinear(...points) {
		if (points.length < 3) return true;
		const a = points[0], b = points.find((p) => p.distanceToSquared(a) > 0);
		if (!b) return true;
		const direction = b.clone().sub(a);
		return points.every((p) => direction.clone().cross(p.clone().sub(a)).lengthSq() <= delta4 * delta4 * direction.lengthSq());
	}
	/**
	* 三点计算圆
	* @param p0
	* @param p1
	* @param p2
	*/
	function calcCircleFromThreePoint(p0, p1, p2) {
		return new Circle().setFrom3Points(p0, p1, p2);
	}
	function angle(v0, v1, normal) {
		return v0.angleTo(v1, normal);
	}
	// src/alg/planar.ts
	/** Local orthonormal projection and quantization; precision is 1/scale. */
	function coordinates(rings, normal, scale = 1e6) {
		if (!(scale > 0) || !Number.isFinite(scale)) throw new RangeError("Scale must be finite and positive");
		const points = rings.flat(), origin = points[0] ?? v3(), n = normal?.clone().normalize() ?? (points.length >= 3 ? recognitionPlane(points).normal : Vec3.UnitZ);
		if (!n.lengthSq() || ![
			n.x,
			n.y,
			n.z
		].every(Number.isFinite)) throw new RangeError("Normal must be finite and non-zero");
		const u = n.clone().cross(Math.abs(n.x) < .9 ? Vec3.UnitX : Vec3.UnitY).normalize(), v = n.clone().cross(u);
		const paths = rings.map((ring) => ring.map((point) => {
			const offset = point.clone().sub(origin);
			if (Math.abs(offset.dot(n)) > 1e-6) throw new RangeError("Paths must be coplanar");
			const X = Math.round(offset.dot(u) * scale), Y = Math.round(offset.dot(v) * scale);
			if (!Number.isSafeInteger(X) || !Number.isSafeInteger(Y) || Math.max(Math.abs(X), Math.abs(Y)) > 1e14) throw new RangeError("Coordinates exceed clipping precision range");
			return {
				X,
				Y
			};
		}));
		const restore = (output) => output.map((ring) => ring.map((p) => origin.clone().add(u.clone().multiplyScalar(Math.round(p.X) / scale)).add(v.clone().multiplyScalar(Math.round(p.Y) / scale))));
		return {
			paths,
			restore,
			scale
		};
	}
	/** Even-odd Boolean clipping, including self intersections, holes and shared edges.
	* Project-owned TypeScript arrangement, O(E²) edge intersection phase. */
	function clipPolygons(subject, clip, operation = "intersection", normal, scale = 1e6) {
		if (![
			"intersection",
			"union",
			"difference",
			"xor"
		].includes(operation)) throw new RangeError("Unknown clipping operation");
		if (!subject.length && !clip.length) return [];
		const mapped = coordinates([...subject, ...clip], normal, scale);
		return mapped.restore(booleanRings(mapped.paths.slice(0, subject.length), mapped.paths.slice(subject.length), operation));
	}
	/** Offset with miter/square/round joins. Round arcs use at most 7.5° steps. */
	function offsetPaths(rings, delta, normal, join = 2, end = 4, miterLimit = 2, scale = 1e6) {
		if (!Number.isFinite(delta) || !Number.isFinite(miterLimit) || miterLimit < 1 || ![
			0,
			1,
			2
		].includes(join) || !Number.isInteger(end) || end < 0 || end > 6 || Math.abs(delta * scale) > 1e14) throw new RangeError("Invalid offset, join, end or miter limit");
		if (!rings.length) return [];
		const mapped = coordinates(rings, normal, scale);
		return mapped.restore(offsetRings(mapped.paths, delta * scale, join, end, miterLimit));
	}
	function cleanPolygon(points, tolerance = 1e-6, normal) {
		if (tolerance < 0 || !Number.isFinite(tolerance)) throw new RangeError("Tolerance must be finite and non-negative");
		if (points.length < 3) return points.map((p) => p.clone());
		const mapped = coordinates([points], normal);
		return mapped.restore([cleanRing(mapped.paths[0], tolerance * mapped.scale)])[0];
	}
	function simplifyPolygon(points, normal) {
		if (points.length < 3) return [];
		return clipPolygons([points], [], "union", normal);
	}
	// src/struct/data/extrusion.ts
	var JoinType = /* @__PURE__ */ function(JoinType) {
		JoinType[JoinType["Square"] = 0] = "Square";
		JoinType[JoinType["Round"] = 1] = "Round";
		JoinType[JoinType["Miter"] = 2] = "Miter";
		JoinType[JoinType["Bevel"] = 0] = "Bevel";
		return JoinType;
	}({});
	var EndType = /* @__PURE__ */ function(EndType) {
		EndType[EndType["Square"] = 0] = "Square";
		EndType[EndType["Round"] = 1] = "Round";
		EndType[EndType["Butt"] = 2] = "Butt";
		EndType[EndType["etClosedLine"] = 3] = "etClosedLine";
		EndType[EndType["etClosedPolygon"] = 4] = "etClosedPolygon";
		EndType[EndType["etOpenButt"] = 5] = "etOpenButt";
		EndType[EndType["etOpenSquare"] = 6] = "etOpenSquare";
		return EndType;
	}({});
	// src/struct/data/ArrayList.ts
	var ArrayList = class {
		_array;
		isArrayList = true;
		constructor(data) {
			this._array = new Array();
			if (Array.isArray(data)) data.forEach((v) => this._array.push(clone(v)));
			else if (data?.isArrayList === true) (data?._array).forEach((v) => this._array.push(clone(v)));
		}
		get array() {
			return this._array;
		}
		set array(val) {
			this._array = val;
		}
		get length() {
			return this._array.length;
		}
		get last() {
			return this.get(-1);
		}
		get first() {
			return this._array[0];
		}
		map(callbackfn) {
			return this._array.map(callbackfn);
		}
		push(...values) {
			this._array.push(...values);
		}
		reverse() {
			this._array.reverse();
			return this;
		}
		pop() {
			return Array.prototype.pop.apply(this._array);
		}
		unshift(...items) {
			return this._array.unshift(...items);
		}
		insertAt(i, ...value) {
			this._array.splice(i, 0, ...value);
		}
		splice(start, deleteCount, ...items) {
			this._array.splice(start, deleteCount, ...items);
		}
		get(index) {
			if (index < 0) index = this._array.length + index;
			return this._array[index];
		}
		/**
		* 遍历
		* @param {*} method
		*/
		forall(method) {
			for (let i = 0; i < this._array.length; i++) method(this._array[i]);
		}
		/**
		* 克隆
		*/
		clone() {
			return new this.constructor(clone(this._array));
		}
		/**
		* 分类
		* example:
		*      var arry = [1,2,3,4,5,6]
		*      var result = classify(this._array,(a)={return a%2===0})
		*
		* @param {Function} classifyMethod  分类方法
		*/
		classify(classifyMethod) {
			const groups = [];
			for (const value of this._array) {
				const group = groups.find((group) => classifyMethod(value, group[0], group));
				if (group) group.push(value);
				else groups.push([value]);
			}
			return groups;
		}
		/**
		* 去掉重复元素
		* @param {Function} uniqueMethod  去重复
		* @param {Function} sortMethod 排序
		*/
		unique(uniqueMethod, sortMethod) {
			if (sortMethod) {
				this._array.sort(sortMethod);
				for (let i = 0; i < this._array.length; i++) for (let j = i + 1; j < this._array.length; j++) if (uniqueMethod(this._array[i], this._array[j]) === true) {
					this._array.splice(j, 1);
					j--;
				} else break;
				return this;
			}
			for (let i = 0; i < this._array.length; i++) for (let j = i + 1; j < this._array.length; j++) if (uniqueMethod(this._array[i], this._array[j]) === true) {
				this._array.splice(j, 1);
				j--;
			}
			return this;
		}
	};
	// src/struct/3d/Polyline.ts
	var ClipType = /* @__PURE__ */ function(ClipType) {
		ClipType[ClipType["Intersection"] = 0] = "Intersection";
		ClipType[ClipType["Union"] = 1] = "Union";
		ClipType[ClipType["Difference"] = 2] = "Difference";
		ClipType[ClipType["Xor"] = 3] = "Xor";
		return ClipType;
	}({});
	/**
	*  线段正反原则：右手坐标系中，所在平面为XZ平面，把指向方向看着负Z轴，x正为正方向，x负为负方向
	*/
	var Polyline = class Polyline extends ArrayList {
		queryCompound(other, options = {}) {
			const points = this.array;
			if (!points.length) throw new RangeError("Cannot query an empty polyline");
			if (points.length === 1) return distance(points[0], other, options);
			let best;
			for (let i = 1; i < points.length; i++) {
				const result = distance(new Segment(points[i - 1], points[i]), other, options);
				result.parameters[0] = [i - 1, result.parameters[0]];
				if (!best || result.distance < best.distance) best = result;
			}
			return best;
		}
		queryDistance(other, options = {}) {
			return distance(this, other, options);
		}
		kind = "Polyline";
		isCoPlanar;
		isPolyline = true;
		normal;
		constructor(vs, normal = Vec3.UnitY) {
			super(vs);
			this.normal = normal.clone().normalize();
			this.isCoPlanar = true;
		}
		static CleanPolygon(points, delta = 1e-6) {
			return cleanPolygon(points, delta);
		}
		static OffsetPaths(paths, delta, jointype = JoinType.Square, endtype = EndType.etClosedPolygon, limit = 2) {
			return offsetPaths(paths, delta, void 0, jointype, endtype, limit);
		}
		static SimplifyPolygon(points) {
			return simplifyPolygon(points);
		}
		/**
		* 偏移
		* @param {Number} distance  偏移距离
		* @param {Vector3} normal  折线所在平面法线
		*/
		offset(distance, normal = this.normal, endtype = EndType.Butt, jointype = JoinType.Miter) {
			if (this.length < 2) return new Polyline();
			const rings = offsetPaths([this.array], distance, normal, jointype, endtype);
			if (rings.length > 1) throw new RangeError("Offset produced multiple contours; use offsetPaths");
			return new Polyline(rings[0] || [], normal);
		}
		/**
		* 圆角   将折线拐点圆角化
		* @param {Number} useDistance 圆角段距离
		* @param {Number} segments 分切割段数
		*/
		corner(useDistance, normal = this.normal) {
			if (useDistance < 0) throw new RangeError("Corner distance must be non-negative");
			if (this.length < 3 || useDistance === 0) return this.clone();
			const points = [this.first.clone()];
			for (let i = 1; i < this.length - 1; i++) {
				const a = this.get(i - 1), p = this.get(i), b = this.get(i + 1), u = a.clone().sub(p), v = b.clone().sub(p);
				const d = Math.min(useDistance, u.length() / 2, v.length() / 2);
				u.normalize();
				v.normalize();
				const angle = u.angleTo(v);
				if (!d || Math.abs(Math.sin(angle)) < 1e-10) {
					points.push(p.clone());
					continue;
				}
				d * Math.tan(angle / 2);
				const center = p.clone().add(u.clone().add(v).normalize().multiplyScalar(d / Math.cos(angle / 2)));
				const first = p.clone().add(u.clone().multiplyScalar(d)), last = p.clone().add(v.clone().multiplyScalar(d));
				const start = first.clone().sub(center), end = last.clone().sub(center), axis = start.clone().cross(end).normalize();
				const sweep = start.angleTo(end);
				for (let j = 0; j <= 8; j++) points.push(start.clone().applyAxisAngle(axis, sweep * j / 8).add(center));
			}
			points.push(this.last.clone());
			return new Polyline(points, normal);
		}
		set(points) {
			this.array = points.map((p) => p.clone());
			return this;
		}
		copy(source) {
			this.normal.copy(source.normal);
			return this.set(source.array);
		}
		clone() {
			return new this.constructor(this.array.map((p) => p.clone()), this.normal.clone());
		}
		distancePoint(point) {
			return reverseDistance(point.distancePolyline(this));
		}
		toJSON() {
			return {
				kind: this.kind,
				vertices: this.array.map((p) => p.toArray()),
				normal: this.normal.toArray()
			};
		}
	};
	// src/struct/3d/Polygon.ts
	var Polygon = class Polygon extends Polyline {
		queryCompound(other, options = {}) {
			const points = this.array, indices = triangulation(points);
			if (!indices.length) throw new RangeError("Polygon needs a nondegenerate contour");
			let best;
			for (let i = 0; i < indices.length; i += 3) {
				const triangle = new Triangle(points[indices[i]], points[indices[i + 1]], points[indices[i + 2]]);
				const result = distance(triangle, other, options);
				const weights = result.closests[0].distanceTriangle(triangle).triangleParameters;
				result.parameters[0] = [i / 3, ...weights];
				if (!best || result.distance < best.distance) best = result;
			}
			return best;
		}
		kind = "Polygon";
		isPolygon = true;
		constructor(vs, normal = Vec3.UnitY) {
			super(vs, normal);
		}
		offset(distance, normal) {
			if (this.length < 3) return new Polygon();
			const rings = offsetPaths([this.array], distance, normal, 2, 4);
			if (rings.length > 1) throw new RangeError("Offset produced multiple contours; use offsetPaths to retrieve all contours");
			return new Polygon(rings[0] || []);
		}
		containPoint(point, tolerance = 1e-8) {
			if (this.length < 3) return false;
			const points = this.array, plane = recognitionPlane(points);
			if (Math.abs(plane.signedDistanceToPoint(point)) > tolerance) return false;
			const n = plane.normal, u = n.clone().cross(Math.abs(n.x) < .9 ? Vec3.UnitX : Vec3.UnitY).normalize(), v = n.clone().cross(u);
			const x = point.dot(u), y = point.dot(v);
			let inside = false;
			for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
				if (point.distanceSegment(new Segment(points[j], points[i])).distance <= tolerance) return true;
				const xi = points[i].dot(u), yi = points[i].dot(v), xj = points[j].dot(u), yj = points[j].dot(v);
				if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
			}
			return inside;
		}
		containsPoint(point, tolerance = 1e-8) {
			return this.containPoint(point, tolerance);
		}
		distancePoint(point) {
			if (this.length < 3) throw new RangeError("Polygon requires at least three non-collinear points");
			const plane = recognitionPlane(this.array), projection = point.clone().projectOnPlane(plane);
			if (this.containsPoint(projection)) {
				const result = point.distancePlane(plane);
				result.closests.reverse();
				result.parameters.reverse();
				return result;
			}
			const result = point.distancePolyline([...this.array, this.first]);
			result.closests.reverse();
			result.parameters.reverse();
			return result;
		}
	};
	// src/math/vecs.ts
	new Vec2();
	var _vec31 = new Vec3();
	var _vec41 = new Vec4();
	var ckeckVec = (vs, component) => {
		if (!Number.isInteger(component) || component < 1 || vs.length % component !== 0) throw new RangeError("Invalid vector component count");
	};
	/**
	* 矢量几何操作，数字数组/矢量数组，常用工具集合
	*/
	var vecs = class vecs {
		/**
		* 去除相邻的重复向量
		* @param vs 矢量集合
		* @param delta 误差
		* @returns
		*/
		static uniqueNeighborVecs(vs, delta = delta4) {
			for (let i = 0; i < vs.length - 1; i++) if (vs[i].distanceTo(vs[i + 1]) < delta) vs.splice(i--, 1);
			return vs;
		}
		/**
		* 找到最大值
		* @param array
		* @returns
		*/
		static max(array) {
			if (array.length === 0) return -1e400;
			var max = array[0];
			for (var i = 1, l = array.length; i < l; ++i) if (array[i] > max) max = array[i];
			return max;
		}
		/**
		* 找到最小值
		* @param array
		* @returns
		*/
		static min(array) {
			if (array.length === 0) return 1e400;
			var min = array[0];
			for (var i = 1, l = array.length; i < l; ++i) if (array[i] < min) min = array[i];
			return min;
		}
		/**
		* 去除相邻没有重复点
		*/
		static uniqueNeighbor(vs, component = 3, delta = delta4) {
			ckeckVec(vs, component);
			for (let i = 0; i < vs.length; i += component) for (let j = i + component; j < vs.length;) {
				let lensq = 0;
				for (let c = 0; c < component; c++) lensq += (vs[i + c] - vs[j + c]) * (vs[i + c] - vs[j + c]);
				if (Math.sqrt(lensq) < delta) vs.splice(j, component);
				else break;
			}
			return vs;
		}
		/**
		* 去除任意重复点
		* @param vs 向量数组
		* @param component 向量组件数量
		* @returns 无重复向量数组
		*/
		static unique(vs, component = 3) {
			ckeckVec(vs, component);
			for (let i = 0; i < vs.length; i += component) for (let j = i + component; j < vs.length;) {
				let lensq = 0;
				for (let c = 0; c < component; c++) lensq += (vs[i + c] - vs[j + c]) * (vs[i + c] - vs[j + c]);
				if (Math.sqrt(lensq) < 1e-5) vs.splice(j, component);
				else j += component;
			}
			return vs;
		}
		/**
		*  翻转向量数组
		* @param vecs 向量数组
		* @param component  组件数量
		* @returns
		*/
		static reverse(vecs, component = 3) {
			ckeckVec(vecs, component);
			const length = vecs.length;
			for (let i = 0; i < length; i += component) vecs.unshift(...vecs.splice(i, component));
			return vecs;
		}
		/**
		* 点积
		* @param vecs
		* @returns
		*/
		static dot(...vecs) {
			if (vecs.length % 2 !== 0) throw "两个向量组件数量不一样";
			const len = vecs.length / 2;
			let dot = 0;
			for (let i = 0; i < len; i++) dot += vecs[i] * vecs[len + i];
			return dot;
		}
		/**
		* 长度平方
		* @param vecs
		* @returns
		*/
		static distanceSq(...vecs) {
			if (vecs.length % 2 !== 0) throw "向量组件数量不一样";
			const len = vecs.length / 2;
			let lenSq = 0;
			for (let i = 0; i < len; i++) {
				var d = vecs[i] - vecs[len + i];
				lenSq += d * d;
			}
			return lenSq;
		}
		/**
		* 长度
		* @param vecs
		* @returns
		*/
		static distance(...vecs) {
			return Math.sqrt(this.distanceSq(...vecs));
		}
		/**
		* 相加
		* @param vecs
		* @returns
		*/
		static add(...vecs) {
			if (vecs.length % 2 !== 0) throw "两个向量组件数量不一样";
			if (Array.isArray(vecs[0]) && Array.isArray(vecs[1])) {
				for (let i = 0; i < vecs[0].length; i++) vecs[0][i] += vecs[1][i];
				return vecs[0];
			}
			if (vecs.length % 2 !== 0) console.error("VecArray:distanceSq  向量错误!!!");
			const len = vecs.length / 2;
			let res = [];
			for (let i = 0; i < len; i++) res[i] = vecs[len + i] + vecs[i];
			return res;
		}
		/**
		* 相减
		* @param vecs
		* @returns
		*/
		static sub(...vecs) {
			ckeckVec(vecs, 2);
			if (Array.isArray(vecs[0]) && Array.isArray(vecs[1])) {
				for (let i = 0; i < vecs[0].length; i++) vecs[0][i] -= vecs[1][i];
				return vecs[0];
			}
			if (vecs.length % 2 !== 0) console.error("VecArray:distanceSq  向量错误!!!");
			const len = vecs.length / 2;
			let res = [];
			for (let i = 0; i < len; i++) res[i] = vecs[i] - vecs[len + i];
			return res;
		}
		/**
		* 相乘
		* @param vecs
		* @returns
		*/
		static mul(...vecs) {
			ckeckVec(vecs, 2);
			if (Array.isArray(vecs[0]) && Array.isArray(vecs[1])) {
				for (let i = 0; i < vecs[0].length; i++) vecs[0][i] *= vecs[1][i];
				return vecs[0];
			}
			if (vecs.length % 2 !== 0) console.error("VecArray:distanceSq  向量错误!!!");
			const len = vecs.length / 2;
			let res = [];
			for (let i = 0; i < len; i++) res[i] = vecs[i] * vecs[len + i];
			return res;
		}
		/**
		* 获取矢量数组的i个矢量
		* @param vecs
		* @param i
		* @param component
		* @returns
		*/
		static getVecAt(vecs, i, component = 3) {
			ckeckVec(vecs, component);
			if (!Number.isInteger(i) || i < 0 || i >= vecs.length / component) throw new RangeError("Vector index out of range");
			return vecs.slice(component * i, component * (i + 1));
		}
		/**
		* 在第 i 个位置插入一个向量
		* @param vecs
		* @param i
		* @param vec
		*/
		static insertAt(vecs, i, ...vec) {
			ckeckVec(vecs, vec.length);
			if (!Number.isInteger(i) || i < 0 || i > vecs.length / vec.length) throw new RangeError("Vector index out of range");
			vecs.splice(i * vec.length, 0, ...vec);
		}
		/**
		* 是否逆时针
		* counterclockwise
		*/
		static isCCW(shape, component = 3) {
			let d = 0;
			if (shape instanceof Polyline || shape instanceof Polygon) for (let i = 0; i < shape.length; i++) {
				const pt = shape.get(i);
				const ptnext = shape.get((i + 1) % shape.length);
				d += -.5 * (ptnext.y + pt.y) * (ptnext.x - pt.x);
			}
			else if (Array.isArray(shape) && shape.length > 0) {
				if (shape[0] instanceof Vec3 || shape[0] instanceof Vec2) for (let i = 0; i < shape.length; i++) {
					const pt = shape[i];
					const ptnext = shape[(i + 1) % shape.length];
					d += -.5 * (ptnext.y + pt.y) * (ptnext.x - pt.x);
				}
				else if (!isNaN(shape[0])) for (let i = 0; i < shape.length; i += component) {
					const ptx = shape[i];
					const pty = shape[(i + 1) % shape.length];
					const ptnextx = shape[(i + component) % shape.length];
					const ptnexty = shape[(i + component + 1) % shape.length];
					d += -.5 * (ptnexty + pty) * (ptnextx - ptx);
				}
			}
			return d > 0;
		}
		/**
		* 将向量深度拆解为数字
		* @param {Array} Array<Vec4 | Vec3 | Vec2 | any> | any
		* @param {String} comSort  'x','y','z','w' 按顺序选取后自由组合
		* @returns {Array<Number>} 数字数组
		*/
		static verctorToNumbers(vectors, comSort) {
			if (!Array.isArray(vectors)) throw new TypeError("Expected an array of vectors");
			const output = [];
			const visit = (values) => {
				for (const p of values) {
					if (Array.isArray(p)) {
						visit(p);
						continue;
					}
					const axes = comSort ?? ("w" in p ? "xyzw" : "z" in p ? "xyz" : "xy");
					for (const axis of axes) {
						if (!"xyzw".includes(axis) || typeof p[axis] !== "number") throw new TypeError("Invalid vector component");
						output.push(p[axis]);
					}
				}
			};
			visit(vectors);
			return output;
		}
		static vec(component = 3) {
			if (component === 2) return new Vec2();
			if (component === 3) return new Vec3();
			if (component === 4) return new Vec4();
			throw "暂时不支持4维以上的矢量";
		}
		/**
		* 数字数组 转 适量数组
		* @param vss  数字数组
		* @param component 矢量维度，默认为3
		* @returns
		*/
		static numbersToVecs(vss, component = 3) {
			ckeckVec(vss, component);
			const result = [];
			for (let i = 0, length = vss.length; i < length; i += component) {
				const vec = vecs.vec(component);
				vec.fromArray(vss, i);
				result.push(vec);
			}
			return result;
		}
		static applyQuat(vss, quat, component = 3) {
			ckeckVec(vss, component);
			if (![
				2,
				3,
				4
			].includes(component)) throw new RangeError("Expected 2, 3 or 4 components");
			for (let i = 0; i < vss.length; i += component) {
				_vec31.set(vss[i], vss[i + 1], component === 2 ? 0 : vss[i + 2]).applyQuat(quat);
				vss[i] = _vec31.x;
				vss[i + 1] = _vec31.y;
				if (component > 2) vss[i + 2] = _vec31.z;
			}
		}
		static applyMat4(vss, mat, component = 3) {
			ckeckVec(vss, component);
			if (![
				2,
				3,
				4
			].includes(component)) throw new RangeError("Expected 2, 3 or 4 components");
			for (let i = 0; i < vss.length; i += component) if (component === 4) _vec41.fromArray(vss, i).applyMat4(mat).toArray(vss, i);
			else {
				_vec31.set(vss[i], vss[i + 1], component === 2 ? 0 : vss[i + 2]).applyMat4(mat);
				vss[i] = _vec31.x;
				vss[i + 1] = _vec31.y;
				if (component === 3) vss[i + 2] = _vec31.z;
			}
		}
		static translate(vss, distance, component = 3) {
			ckeckVec(vss, component);
			if (distance.length !== component) throw new RangeError("Translation component mismatch");
			for (let i = 0; i < vss.length; i += component) for (let j = 0; j < component; j++) vss[i + j] += distance[j];
		}
		static rotate(vss, axis, angle) {
			vecs.applyQuat(vss, new Quat().setFromAxisAngle(axis, angle));
		}
		static scale(vss, _scale, component = 3) {
			ckeckVec(vss, component);
			if (_scale.length !== component) throw new RangeError("Scale component mismatch");
			for (let i = 0; i < vss.length; i += component) for (let j = 0; j < component; j++) vss[i + j] *= _scale[j];
		}
	};
	// src/alg/delaunator.ts
	var EPSILON$1 = Math.pow(2, -52);
	var EDGE_STACK = /* @__PURE__ */ new Uint32Array(512);
	var Delaunator = class Delaunator {
		coords;
		_triangles;
		_halfedges;
		_hashSize;
		_hullPrev;
		_hullNext;
		_hullTri;
		_hullHash;
		_ids;
		_dists;
		hull;
		triangles;
		halfedges;
		_cx;
		_cy;
		_hullStart;
		trianglesLen;
		static from(points) {
			const n = points.length;
			const coords = new Float64Array(n);
			for (let i = 0; i < n; i++) {
				const p = points[i];
				coords[i] = p;
			}
			return new Delaunator(coords);
		}
		static fromVecs(points) {
			var ps = [];
			for (let i = 0; i < points.length; i++) ps.push(points[i].x, points[i].y);
			return Delaunator.from(ps);
		}
		constructor(coords) {
			const n = coords.length >> 1;
			if (n > 0 && typeof coords[0] !== "number") throw new Error("Expected coords to contain numbers.");
			if (coords.length % 2 || Array.from(coords).some((v) => !Number.isFinite(v))) throw new RangeError("Coordinates must be finite x/y pairs");
			this.coords = coords;
			const maxTriangles = Math.max(2 * n - 5, 0);
			this._triangles = new Uint32Array(maxTriangles * 3);
			this._halfedges = new Int32Array(maxTriangles * 3);
			this._hashSize = Math.ceil(Math.sqrt(n));
			this._hullPrev = new Uint32Array(n);
			this._hullNext = new Uint32Array(n);
			this._hullTri = new Uint32Array(n);
			this._hullHash = new Int32Array(this._hashSize).fill(-1);
			this._ids = new Uint32Array(n);
			this._dists = new Float64Array(n);
			this.update();
		}
		update() {
			const { coords, _hullPrev: hullPrev, _hullNext: hullNext, _hullTri: hullTri, _hullHash: hullHash } = this;
			const n = coords.length >> 1;
			let minX = 1e400;
			let minY = 1e400;
			let maxX = -1e400;
			let maxY = -1e400;
			for (let i = 0; i < n; i++) {
				const x = coords[2 * i];
				const y = coords[2 * i + 1];
				if (x < minX) minX = x;
				if (y < minY) minY = y;
				if (x > maxX) maxX = x;
				if (y > maxY) maxY = y;
				this._ids[i] = i;
			}
			const cx = (minX + maxX) / 2;
			const cy = (minY + maxY) / 2;
			let minDist = 1e400;
			let i0 = 0, i1 = 0, i2 = 0;
			for (let i = 0; i < n; i++) {
				const d = dist(cx, cy, coords[2 * i], coords[2 * i + 1]);
				if (d < minDist) {
					i0 = i;
					minDist = d;
				}
			}
			const i0x = coords[2 * i0];
			const i0y = coords[2 * i0 + 1];
			minDist = 1e400;
			for (let i = 0; i < n; i++) {
				if (i === i0) continue;
				const d = dist(i0x, i0y, coords[2 * i], coords[2 * i + 1]);
				if (d < minDist && d > 0) {
					i1 = i;
					minDist = d;
				}
			}
			let i1x = coords[2 * i1];
			let i1y = coords[2 * i1 + 1];
			let minRadius = 1e400;
			for (let i = 0; i < n; i++) {
				if (i === i0 || i === i1) continue;
				const r = circumradius(i0x, i0y, i1x, i1y, coords[2 * i], coords[2 * i + 1]);
				if (r < minRadius) {
					i2 = i;
					minRadius = r;
				}
			}
			let i2x = coords[2 * i2];
			let i2y = coords[2 * i2 + 1];
			if (minRadius === 1e400) {
				for (let i = 0; i < n; i++) this._dists[i] = coords[2 * i] - coords[0] || coords[2 * i + 1] - coords[1];
				quicksort(this._ids, this._dists, 0, n - 1);
				const hull = new Uint32Array(n);
				let j = 0;
				for (let i = 0, d0 = -1e400; i < n; i++) {
					const id = this._ids[i];
					if (this._dists[id] > d0) {
						hull[j++] = id;
						d0 = this._dists[id];
					}
				}
				this.hull = hull.subarray(0, j);
				this.triangles = /* @__PURE__ */ new Uint32Array(0);
				this.halfedges = /* @__PURE__ */ new Uint32Array(0);
				return;
			}
			if (orient(i0x, i0y, i1x, i1y, i2x, i2y)) {
				const i = i1;
				const x = i1x;
				const y = i1y;
				i1 = i2;
				i1x = i2x;
				i1y = i2y;
				i2 = i;
				i2x = x;
				i2y = y;
			}
			const center = circumcenter(i0x, i0y, i1x, i1y, i2x, i2y);
			this._cx = center.x;
			this._cy = center.y;
			for (let i = 0; i < n; i++) this._dists[i] = dist(coords[2 * i], coords[2 * i + 1], center.x, center.y);
			quicksort(this._ids, this._dists, 0, n - 1);
			this._hullStart = i0;
			let hullSize = 3;
			hullNext[i0] = hullPrev[i2] = i1;
			hullNext[i1] = hullPrev[i0] = i2;
			hullNext[i2] = hullPrev[i1] = i0;
			hullTri[i0] = 0;
			hullTri[i1] = 1;
			hullTri[i2] = 2;
			hullHash.fill(-1);
			hullHash[this._hashKey(i0x, i0y)] = i0;
			hullHash[this._hashKey(i1x, i1y)] = i1;
			hullHash[this._hashKey(i2x, i2y)] = i2;
			this.trianglesLen = 0;
			this._addTriangle(i0, i1, i2, -1, -1, -1);
			for (let k = 0, xp, yp; k < this._ids.length; k++) {
				const i = this._ids[k];
				const x = coords[2 * i];
				const y = coords[2 * i + 1];
				if (k > 0) if (xp !== void 0 && yp !== void 0) {
					if (Math.abs(x - xp) <= EPSILON$1 && Math.abs(y - yp) <= EPSILON$1) continue;
				} else continue;
				xp = x;
				yp = y;
				if (i === i0 || i === i1 || i === i2) continue;
				let start = 0;
				for (let j = 0, key = this._hashKey(x, y); j < this._hashSize; j++) {
					start = hullHash[(key + j) % this._hashSize];
					if (start !== -1 && start !== hullNext[start]) break;
				}
				start = hullPrev[start];
				let e = start, q;
				while (q = hullNext[e], !orient(x, y, coords[2 * e], coords[2 * e + 1], coords[2 * q], coords[2 * q + 1])) {
					e = q;
					if (e === start) {
						e = -1;
						break;
					}
				}
				if (e === -1) continue;
				let t = this._addTriangle(e, i, hullNext[e], -1, -1, hullTri[e]);
				hullTri[i] = this._legalize(t + 2);
				hullTri[e] = t;
				hullSize++;
				let n = hullNext[e];
				while (q = hullNext[n], orient(x, y, coords[2 * n], coords[2 * n + 1], coords[2 * q], coords[2 * q + 1])) {
					t = this._addTriangle(n, i, q, hullTri[i], -1, hullTri[n]);
					hullTri[i] = this._legalize(t + 2);
					hullNext[n] = n;
					hullSize--;
					n = q;
				}
				if (e === start) while (q = hullPrev[e], orient(x, y, coords[2 * q], coords[2 * q + 1], coords[2 * e], coords[2 * e + 1])) {
					t = this._addTriangle(q, i, e, -1, hullTri[e], hullTri[q]);
					this._legalize(t + 2);
					hullTri[q] = t;
					hullNext[e] = e;
					hullSize--;
					e = q;
				}
				this._hullStart = hullPrev[i] = e;
				hullNext[e] = hullPrev[n] = i;
				hullNext[i] = n;
				hullHash[this._hashKey(x, y)] = i;
				hullHash[this._hashKey(coords[2 * e], coords[2 * e + 1])] = e;
			}
			this.hull = new Uint32Array(hullSize);
			for (let i = 0, e = this._hullStart; i < hullSize; i++) {
				this.hull[i] = e;
				e = hullNext[e];
			}
			this.triangles = this._triangles.subarray(0, this.trianglesLen);
			this.halfedges = this._halfedges.subarray(0, this.trianglesLen);
		}
		_hashKey(x, y) {
			return Math.floor(pseudoAngle(x - this._cx, y - this._cy) * this._hashSize) % this._hashSize;
		}
		_legalize(a) {
			const { _triangles: triangles, _halfedges: halfedges, coords } = this;
			let i = 0;
			let ar = 0;
			while (true) {
				const b = halfedges[a];
				const a0 = a - a % 3;
				ar = a0 + (a + 2) % 3;
				if (b === -1) {
					if (i === 0) break;
					a = EDGE_STACK[--i];
					continue;
				}
				const b0 = b - b % 3;
				const al = a0 + (a + 1) % 3;
				const bl = b0 + (b + 2) % 3;
				const p0 = triangles[ar];
				const pr = triangles[a];
				const pl = triangles[al];
				const p1 = triangles[bl];
				if (inCircle(coords[2 * p0], coords[2 * p0 + 1], coords[2 * pr], coords[2 * pr + 1], coords[2 * pl], coords[2 * pl + 1], coords[2 * p1], coords[2 * p1 + 1])) {
					triangles[a] = p1;
					triangles[b] = p0;
					const hbl = halfedges[bl];
					if (hbl === -1) {
						let e = this._hullStart;
						do {
							if (this._hullTri[e] === bl) {
								this._hullTri[e] = a;
								break;
							}
							e = this._hullPrev[e];
						} while (e !== this._hullStart);
					}
					this._link(a, hbl);
					this._link(b, halfedges[ar]);
					this._link(ar, bl);
					const br = b0 + (b + 1) % 3;
					if (i < EDGE_STACK.length) EDGE_STACK[i++] = br;
				} else {
					if (i === 0) break;
					a = EDGE_STACK[--i];
				}
			}
			return ar;
		}
		_link(a, b) {
			this._halfedges[a] = b;
			if (b !== -1) this._halfedges[b] = a;
		}
		_addTriangle(i0, i1, i2, a, b, c) {
			const t = this.trianglesLen;
			this._triangles[t] = i0;
			this._triangles[t + 1] = i1;
			this._triangles[t + 2] = i2;
			this._link(t, a);
			this._link(t + 1, b);
			this._link(t + 2, c);
			this.trianglesLen += 3;
			return t;
		}
	};
	function pseudoAngle(dx, dy) {
		const p = dx / (Math.abs(dx) + Math.abs(dy));
		return (dy > 0 ? 3 - p : 1 + p) / 4;
	}
	function dist(ax, ay, bx, by) {
		const dx = ax - bx;
		const dy = ay - by;
		return dx * dx + dy * dy;
	}
	function orientIfSure(px, py, rx, ry, qx, qy) {
		const l = (ry - py) * (qx - px);
		const r = (rx - px) * (qy - py);
		return Math.abs(l - r) >= 33306690738754716e-32 * Math.abs(l + r) ? l - r : 0;
	}
	function orient(rx, ry, qx, qy, px, py) {
		return (orientIfSure(px, py, rx, ry, qx, qy) || orientIfSure(rx, ry, qx, qy, px, py) || orientIfSure(qx, qy, px, py, rx, ry)) < 0;
	}
	function inCircle(ax, ay, bx, by, cx, cy, px, py) {
		const dx = ax - px;
		const dy = ay - py;
		const ex = bx - px;
		const ey = by - py;
		const fx = cx - px;
		const fy = cy - py;
		const ap = dx * dx + dy * dy;
		const bp = ex * ex + ey * ey;
		const cp = fx * fx + fy * fy;
		return dx * (ey * cp - bp * fy) - dy * (ex * cp - bp * fx) + ap * (ex * fy - ey * fx) < 0;
	}
	function circumradius(ax, ay, bx, by, cx, cy) {
		const dx = bx - ax;
		const dy = by - ay;
		const ex = cx - ax;
		const ey = cy - ay;
		const bl = dx * dx + dy * dy;
		const cl = ex * ex + ey * ey;
		const d = .5 / (dx * ey - dy * ex);
		const x = (ey * bl - dy * cl) * d;
		const y = (dx * cl - ex * bl) * d;
		return x * x + y * y;
	}
	function circumcenter(ax, ay, bx, by, cx, cy) {
		const dx = bx - ax;
		const dy = by - ay;
		const ex = cx - ax;
		const ey = cy - ay;
		const bl = dx * dx + dy * dy;
		const cl = ex * ex + ey * ey;
		const d = .5 / (dx * ey - dy * ex);
		return {
			x: ax + (ey * bl - dy * cl) * d,
			y: ay + (dx * cl - ex * bl) * d
		};
	}
	function quicksort(ids, dists, left, right) {
		if (right - left <= 20) for (let i = left + 1; i <= right; i++) {
			const temp = ids[i];
			const tempDist = dists[temp];
			let j = i - 1;
			while (j >= left && dists[ids[j]] > tempDist) ids[j + 1] = ids[j--];
			ids[j + 1] = temp;
		}
		else {
			const median = left + right >> 1;
			let i = left + 1;
			let j = right;
			swap(ids, median, i);
			if (dists[ids[left]] > dists[ids[right]]) swap(ids, left, right);
			if (dists[ids[i]] > dists[ids[right]]) swap(ids, i, right);
			if (dists[ids[left]] > dists[ids[i]]) swap(ids, left, i);
			const temp = ids[i];
			const tempDist = dists[temp];
			while (true) {
				do
					i++;
				while (dists[ids[i]] < tempDist);
				do
					j--;
				while (dists[ids[j]] > tempDist);
				if (j < i) break;
				swap(ids, i, j);
			}
			ids[left + 1] = ids[j];
			ids[j] = temp;
			if (right - i + 1 >= j - left) {
				quicksort(ids, dists, i, right);
				quicksort(ids, dists, left, j - 1);
			} else {
				quicksort(ids, dists, left, j - 1);
				quicksort(ids, dists, i, right);
			}
		}
	}
	function swap(arr, i, j) {
		const tmp = arr[i];
		arr[i] = arr[j];
		arr[j] = tmp;
	}
	// src/alg/voronoi.ts
	var Voronoi = class {
		delaunay;
		_circumcenters;
		vectors;
		xmax;
		xmin;
		ymax;
		ymin;
		circumcenters;
		constructor(delaunay, [xmin, ymin, xmax, ymax] = [
			0,
			0,
			960,
			500
		]) {
			if (!((xmax = +xmax) >= (xmin = +xmin)) || !((ymax = +ymax) >= (ymin = +ymin))) throw new Error("invalid bounds");
			this.delaunay = delaunay;
			this._circumcenters = new Float64Array(delaunay.points.length);
			this.vectors = new Float64Array(delaunay.points.length * 2);
			this.xmax = xmax, this.xmin = xmin;
			this.ymax = ymax, this.ymin = ymin;
			this._init();
		}
		update() {
			this.delaunay.update();
			this._init();
			return this;
		}
		_init() {
			const { delaunay: { points, hull, triangles }, vectors } = this;
			const required = triangles.length / 3 * 2;
			if (this._circumcenters.length < required) this._circumcenters = new Float64Array(required);
			const circumcenters = this.circumcenters = this._circumcenters.subarray(0, triangles.length / 3 * 2);
			for (let i = 0, j = 0, n = triangles.length, x, y; i < n; i += 3, j += 2) {
				const t1 = triangles[i] * 2;
				const t2 = triangles[i + 1] * 2;
				const t3 = triangles[i + 2] * 2;
				const x1 = points[t1];
				const y1 = points[t1 + 1];
				const x2 = points[t2];
				const y2 = points[t2 + 1];
				const x3 = points[t3];
				const y3 = points[t3 + 1];
				const dx = x2 - x1;
				const dy = y2 - y1;
				const ex = x3 - x1;
				const ey = y3 - y1;
				const bl = dx * dx + dy * dy;
				const cl = ex * ex + ey * ey;
				const ab = (dx * ey - dy * ex) * 2;
				if (!ab) {
					x = (x1 + x3) / 2 - 1e8 * ey;
					y = (y1 + y3) / 2 + 1e8 * ex;
				} else if (Math.abs(ab) < 1e-8) {
					x = (x1 + x3) / 2;
					y = (y1 + y3) / 2;
				} else {
					const d = 1 / ab;
					x = x1 + (ey * bl - dy * cl) * d;
					y = y1 + (dx * cl - ex * bl) * d;
				}
				circumcenters[j] = x;
				circumcenters[j + 1] = y;
			}
			let h = hull[hull.length - 1];
			let p0, p1 = h * 4;
			let x0, x1 = points[2 * h];
			let y0, y1 = points[2 * h + 1];
			vectors.fill(0);
			for (let i = 0; i < hull.length; ++i) {
				h = hull[i];
				p0 = p1, x0 = x1, y0 = y1;
				p1 = h * 4, x1 = points[2 * h], y1 = points[2 * h + 1];
				vectors[p0 + 2] = vectors[p1] = y0 - y1;
				vectors[p0 + 3] = vectors[p1 + 1] = x1 - x0;
			}
		}
		*cellPolygons() {
			const { delaunay: { points } } = this;
			for (let i = 0, n = points.length / 2; i < n; ++i) {
				const cell = this.cellPolygon(i);
				if (cell) cell.index = i, yield cell;
			}
		}
		cellPolygon(i) {
			if (!Number.isInteger(i) || i < 0 || i >= this.delaunay.points.length / 2) return null;
			const points = this._clip(i);
			if (!points || !points.length) return null;
			const polygon = [];
			for (let j = 0; j < points.length; j += 2) polygon.push([points[j], points[j + 1]]);
			polygon.push(polygon[0].slice());
			return polygon;
		}
		_renderSegment(x0, y0, x1, y1, context) {
			let S;
			const c0 = this._regioncode(x0, y0);
			const c1 = this._regioncode(x1, y1);
			if (c0 === 0 && c1 === 0) {
				context.moveTo(x0, y0);
				context.lineTo(x1, y1);
			} else if (S = this._clipSegment(x0, y0, x1, y1, c0, c1)) {
				context.moveTo(S[0], S[1]);
				context.lineTo(S[2], S[3]);
			}
		}
		contains(i, x, y) {
			if ((x = +x, x !== x) || (y = +y, y !== y)) return false;
			return this.delaunay._step(i, x, y) === i;
		}
		*neighbors(i) {
			const ci = this._clip(i);
			if (ci) for (const j of this.delaunay.neighbors(i)) {
				const cj = this._clip(j);
				if (cj) {
					loop: for (let ai = 0, li = ci.length; ai < li; ai += 2) for (let aj = 0, lj = cj.length; aj < lj; aj += 2) if (ci[ai] == cj[aj] && ci[ai + 1] == cj[aj + 1] && ci[(ai + 2) % li] == cj[(aj + lj - 2) % lj] && ci[(ai + 3) % li] == cj[(aj + lj - 1) % lj]) {
						yield j;
						break loop;
					}
				}
			}
		}
		_cell(i) {
			const { circumcenters, delaunay: { inedges, halfedges, triangles } } = this;
			const e0 = inedges[i];
			if (e0 === -1) return null;
			const points = [];
			let e = e0;
			do {
				const t = Math.floor(e / 3);
				points.push(circumcenters[t * 2], circumcenters[t * 2 + 1]);
				e = e % 3 === 2 ? e - 2 : e + 1;
				if (triangles[e] !== i) break;
				e = halfedges[e];
			} while (e !== e0 && e !== -1);
			return points;
		}
		_clip(i) {
			if (i === this.delaunay.hull[0] && this.delaunay.hull.length === 1) return [
				this.xmax,
				this.ymin,
				this.xmax,
				this.ymax,
				this.xmin,
				this.ymax,
				this.xmin,
				this.ymin
			];
			const points = this._cell(i);
			if (points === null) return null;
			const { vectors: V } = this;
			const v = i * 4;
			return V[v] || V[v + 1] ? this._clipInfinite(i, points, V[v], V[v + 1], V[v + 2], V[v + 3]) : this._clipFinite(i, points);
		}
		_clipFinite(i, points) {
			const n = points.length;
			let P = null;
			let x0, y0, x1 = points[n - 2], y1 = points[n - 1];
			let c0, c1 = this._regioncode(x1, y1);
			let e0, e1;
			for (let j = 0; j < n; j += 2) {
				x0 = x1, y0 = y1, x1 = points[j], y1 = points[j + 1];
				c0 = c1, c1 = this._regioncode(x1, y1);
				if (c0 === 0 && c1 === 0) {
					e0 = e1, e1 = 0;
					if (P) P.push(x1, y1);
					else P = [x1, y1];
				} else {
					let S, sx0, sy0, sx1, sy1;
					if (c0 === 0) {
						if ((S = this._clipSegment(x0, y0, x1, y1, c0, c1)) === null) continue;
						[sx0, sy0, sx1, sy1] = S;
					} else {
						if ((S = this._clipSegment(x1, y1, x0, y0, c1, c0)) === null) continue;
						[sx1, sy1, sx0, sy0] = S;
						e0 = e1, e1 = this._edgecode(sx0, sy0);
						if (e0 && e1) this._edge(i, e0, e1, P, P.length);
						if (P) P.push(sx0, sy0);
						else P = [sx0, sy0];
					}
					e0 = e1, e1 = this._edgecode(sx1, sy1);
					if (e0 && e1) this._edge(i, e0, e1, P, P.length);
					if (P) P.push(sx1, sy1);
					else P = [sx1, sy1];
				}
			}
			if (P) {
				e0 = e1, e1 = this._edgecode(P[0], P[1]);
				if (e0 && e1) this._edge(i, e0, e1, P, P.length);
			} else if (this.contains(i, (this.xmin + this.xmax) / 2, (this.ymin + this.ymax) / 2)) return [
				this.xmax,
				this.ymin,
				this.xmax,
				this.ymax,
				this.xmin,
				this.ymax,
				this.xmin,
				this.ymin
			];
			return P;
		}
		_clipSegment(x0, y0, x1, y1, c0, c1) {
			while (true) {
				if (c0 === 0 && c1 === 0) return [
					x0,
					y0,
					x1,
					y1
				];
				if (c0 & c1) return null;
				let x, y, c = c0 || c1;
				if (c & 8) x = x0 + (x1 - x0) * (this.ymax - y0) / (y1 - y0), y = this.ymax;
				else if (c & 4) x = x0 + (x1 - x0) * (this.ymin - y0) / (y1 - y0), y = this.ymin;
				else if (c & 2) y = y0 + (y1 - y0) * (this.xmax - x0) / (x1 - x0), x = this.xmax;
				else y = y0 + (y1 - y0) * (this.xmin - x0) / (x1 - x0), x = this.xmin;
				if (c0) x0 = x, y0 = y, c0 = this._regioncode(x0, y0);
				else x1 = x, y1 = y, c1 = this._regioncode(x1, y1);
			}
		}
		_clipInfinite(i, points, vx0, vy0, vxn, vyn) {
			let P = Array.from(points), p;
			if (p = this._project(P[0], P[1], vx0, vy0)) P.unshift(p[0], p[1]);
			if (p = this._project(P[P.length - 2], P[P.length - 1], vxn, vyn)) P.push(p[0], p[1]);
			if (P = this._clipFinite(i, P)) for (let j = 0, n = P.length, c0, c1 = this._edgecode(P[n - 2], P[n - 1]); j < n; j += 2) {
				c0 = c1, c1 = this._edgecode(P[j], P[j + 1]);
				if (c0 && c1) j = this._edge(i, c0, c1, P, j), n = P.length;
			}
			else if (this.contains(i, (this.xmin + this.xmax) / 2, (this.ymin + this.ymax) / 2)) P = [
				this.xmin,
				this.ymin,
				this.xmax,
				this.ymin,
				this.xmax,
				this.ymax,
				this.xmin,
				this.ymax
			];
			return P;
		}
		_edge(i, e0, e1, P, j) {
			while (e0 !== e1) {
				let x, y;
				switch (e0) {
					case 5:
						e0 = 4;
						continue;
					case 4:
						e0 = 6, x = this.xmax, y = this.ymin;
						break;
					case 6:
						e0 = 2;
						continue;
					case 2:
						e0 = 10, x = this.xmax, y = this.ymax;
						break;
					case 10:
						e0 = 8;
						continue;
					case 8:
						e0 = 9, x = this.xmin, y = this.ymax;
						break;
					case 9:
						e0 = 1;
						continue;
					case 1: e0 = 5, x = this.xmin, y = this.ymin;
				}
				if ((P[j] !== x || P[j + 1] !== y) && this.contains(i, x, y)) P.splice(j, 0, x, y), j += 2;
			}
			if (P.length > 4) for (let i = 0; i < P.length; i += 2) {
				const j = (i + 2) % P.length, k = (i + 4) % P.length;
				if (P[i] === P[j] && P[j] === P[k] || P[i + 1] === P[j + 1] && P[j + 1] === P[k + 1]) P.splice(j, 2), i -= 2;
			}
			return j;
		}
		_project(x0, y0, vx, vy) {
			let t = 1e400, c, x, y;
			if (vy < 0) {
				if (y0 <= this.ymin) return null;
				if ((c = (this.ymin - y0) / vy) < t) y = this.ymin, x = x0 + (t = c) * vx;
			} else if (vy > 0) {
				if (y0 >= this.ymax) return null;
				if ((c = (this.ymax - y0) / vy) < t) y = this.ymax, x = x0 + (t = c) * vx;
			}
			if (vx > 0) {
				if (x0 >= this.xmax) return null;
				if ((c = (this.xmax - x0) / vx) < t) x = this.xmax, y = y0 + (t = c) * vy;
			} else if (vx < 0) {
				if (x0 <= this.xmin) return null;
				if ((c = (this.xmin - x0) / vx) < t) x = this.xmin, y = y0 + (t = c) * vy;
			}
			return [x, y];
		}
		_edgecode(x, y) {
			return (x === this.xmin ? 1 : x === this.xmax ? 2 : 0) | (y === this.ymin ? 4 : y === this.ymax ? 8 : 0);
		}
		_regioncode(x, y) {
			return (x < this.xmin ? 1 : x > this.xmax ? 2 : 0) | (y < this.ymin ? 4 : y > this.ymax ? 8 : 0);
		}
	};
	// src/alg/delaunay.ts
	var pow$1 = Math.pow;
	function collinear(d) {
		const { triangles, coords } = d;
		for (let i = 0; i < triangles.length; i += 3) {
			const a = 2 * triangles[i], b = 2 * triangles[i + 1], c = 2 * triangles[i + 2];
			if ((coords[c] - coords[a]) * (coords[b + 1] - coords[a + 1]) - (coords[b] - coords[a]) * (coords[c + 1] - coords[a + 1]) > 1e-10) return false;
		}
		return true;
	}
	function jitter(x, y, r) {
		return [x + Math.sin(x + y) * r, y + Math.cos(x - y) * r];
	}
	var Delaunay = class Delaunay {
		_delaunator;
		inedges;
		_hullIndex;
		points;
		collinear;
		halfedges;
		hull;
		triangles;
		static from(points) {
			return new Delaunay(new Float64Array(points));
		}
		constructor(points) {
			this._delaunator = new Delaunator(points);
			this.inedges = new Int32Array(points.length / 2);
			this._hullIndex = new Int32Array(points.length / 2);
			this.points = this._delaunator.coords;
			this._init();
		}
		update() {
			this._delaunator.update();
			this._init();
			return this;
		}
		_init() {
			const d = this._delaunator, points = this.points;
			if (d.hull && d.hull.length > 2 && collinear(d)) {
				this.collinear = Int32Array.from({ length: points.length / 2 }, (_, i) => i).sort((i, j) => points[2 * i] - points[2 * j] || points[2 * i + 1] - points[2 * j + 1]);
				const e = this.collinear[0], f = this.collinear[this.collinear.length - 1], bounds = [
					points[2 * e],
					points[2 * e + 1],
					points[2 * f],
					points[2 * f + 1]
				], r = 1e-8 * Math.hypot(bounds[3] - bounds[1], bounds[2] - bounds[0]);
				for (let i = 0, n = points.length / 2; i < n; ++i) {
					const p = jitter(points[2 * i], points[2 * i + 1], r);
					points[2 * i] = p[0];
					points[2 * i + 1] = p[1];
				}
				this._delaunator = new Delaunator(points);
			} else delete this.collinear;
			const halfedges = this.halfedges = this._delaunator.halfedges;
			const hull = this.hull = this._delaunator.hull;
			const triangles = this.triangles = this._delaunator.triangles;
			const inedges = this.inedges.fill(-1);
			const hullIndex = this._hullIndex.fill(-1);
			for (let e = 0, n = halfedges.length; e < n; ++e) {
				const p = triangles[e % 3 === 2 ? e - 2 : e + 1];
				if (halfedges[e] === -1 || inedges[p] === -1) inedges[p] = e;
			}
			for (let i = 0, n = hull.length; i < n; ++i) hullIndex[hull[i]] = i;
			if (hull.length <= 2 && hull.length > 0) {
				this.triangles = (/* @__PURE__ */ new Uint32Array(3)).fill(-1);
				this.halfedges = (/* @__PURE__ */ new Int32Array(3)).fill(-1);
				this.triangles[0] = hull[0];
				this.triangles[1] = hull[1];
				this.triangles[2] = hull[1];
				inedges[hull[0]] = 1;
				if (hull.length === 2) inedges[hull[1]] = 0;
			}
		}
		voronoi(bounds) {
			return new Voronoi(this, bounds);
		}
		*neighbors(i) {
			const { inedges, hull, _hullIndex, halfedges, triangles, collinear } = this;
			if (collinear) {
				const l = collinear.indexOf(i);
				if (l > 0) yield collinear[l - 1];
				if (l < collinear.length - 1) yield collinear[l + 1];
				return;
			}
			const e0 = inedges[i];
			if (e0 === -1) return;
			let e = e0, p0 = -1;
			do {
				yield p0 = triangles[e];
				e = e % 3 === 2 ? e - 2 : e + 1;
				if (triangles[e] !== i) return;
				e = halfedges[e];
				if (e === -1) {
					const p = hull[(_hullIndex[i] + 1) % hull.length];
					if (p !== p0) yield p;
					return;
				}
			} while (e !== e0);
		}
		find(x, y, i = 0) {
			if (!this.points.length || !Number.isFinite(x) || !Number.isFinite(y)) return -1;
			if (!Number.isInteger(i) || i < 0 || i >= this.points.length / 2) i = 0;
			const i0 = i;
			let c;
			while ((c = this._step(i, x, y)) >= 0 && c !== i && c !== i0) i = c;
			return c;
		}
		_step(i, x, y) {
			const { inedges, hull, _hullIndex, halfedges, triangles, points } = this;
			if (inedges[i] === -1 || !points.length) return (i + 1) % (points.length >> 1);
			let c = i;
			let dc = pow$1(x - points[i * 2], 2) + pow$1(y - points[i * 2 + 1], 2);
			const e0 = inedges[i];
			let e = e0;
			do {
				let t = triangles[e];
				const dt = pow$1(x - points[t * 2], 2) + pow$1(y - points[t * 2 + 1], 2);
				if (dt < dc) dc = dt, c = t;
				e = e % 3 === 2 ? e - 2 : e + 1;
				if (triangles[e] !== i) break;
				e = halfedges[e];
				if (e === -1) {
					e = hull[(_hullIndex[i] + 1) % hull.length];
					if (e !== t) {
						if (pow$1(x - points[e * 2], 2) + pow$1(y - points[e * 2 + 1], 2) < dc) return e;
					}
					break;
				}
			} while (e !== e0);
			return c;
		}
	};
	// src/struct/3d/Path.ts
	/** Polyline with mileage and frame caches. Call init after editing coordinates through array. */
	var Path = class Path extends ArrayList {
		_closed;
		_calcNoraml = false;
		constructor(vs = [], closed = false, calcNormal = false) {
			super(vs);
			this._closed = closed;
			this.init(calcNormal);
		}
		init(calcNormal = this._calcNoraml) {
			this._calcNoraml = calcNormal;
			let mileage = 0;
			for (let i = 0; i < this.length; i++) {
				const point = this.get(i), previous = this.get(Math.max(0, i - 1));
				point.len = i ? point.distanceTo(previous) : 0;
				mileage += point.len;
				point.tlen = mileage;
				point.direction = this.get(i + 1 < this.length ? i + 1 : this.closed ? 0 : i).clone().sub(point).normalize();
				if (!this.closed && i === this.length - 1 && i > 0) point.direction.copy(previous.direction);
			}
			if (calcNormal) for (let i = 0; i < this.length; i++) {
				const point = this.get(i), d = point.direction, previous = this.get(i ? i - 1 : this.closed ? this.length - 1 : 0).direction;
				const n = previous.clone().cross(d);
				if (n.lengthSq() < 1e-20 && d.lengthSq() > 0) n.copy(Math.abs(d.z) < .9 ? Vec3.UnitZ : Vec3.UnitY).projectOnPlaneNormal(d);
				point.normal = n.normalize();
				point.bdirection = previous.clone().add(d).normalize();
				if (point.bdirection.lengthSq() === 0) point.bdirection.copy(d);
				point.bnormal = point.bdirection.clone().cross(n).normalize();
			}
			return this;
		}
		set closed(value) {
			this._closed = value;
			this.init();
		}
		get closed() {
			return this._closed;
		}
		get tlen() {
			return this.length ? this.get(-1).tlen + (this.closed && this.length > 1 ? this.last.distanceTo(this.first) : 0) : 0;
		}
		applyMat4(matrix) {
			this._array.forEach((p) => p.applyMat4(matrix));
			return this.init();
		}
		scale(x, y, z) {
			if (![
				x,
				y,
				z
			].every(Number.isFinite)) throw new RangeError("Scale must be finite");
			this._array.forEach((p) => p.multiply(new Vec3(x, y, z)));
			return this.init();
		}
		getPointByDistance(distance, left = 0, right = this.length - 1) {
			if (!this.length || !Number.isFinite(distance) || distance < 0 || distance > this.tlen) return null;
			if (!Number.isInteger(left) || !Number.isInteger(right) || left < 0 || right >= this.length || left > right) throw new RangeError("Invalid path search range");
			if (this.length === 1) return {
				isNode: true,
				point: this.first.clone(),
				direction: new Vec3()
			};
			if (this.closed && distance > this.last.tlen) return {
				isNode: distance === this.tlen,
				point: this.last.clone().lerp(this.first, (distance - this.last.tlen) / (this.tlen - this.last.tlen)),
				direction: this.last.direction.clone()
			};
			while (left < right) {
				const mid = Math.floor((left + right + 1) / 2);
				if (this.get(mid).tlen <= distance) left = mid;
				else right = mid - 1;
			}
			const p = this.get(left);
			if (p.tlen === distance) return {
				isNode: true,
				point: p.clone(),
				direction: p.direction.clone()
			};
			const next = this.get(left + 1);
			if (!next || !next.len) return null;
			return {
				isNode: false,
				point: p.clone().lerp(next, (distance - p.tlen) / next.len),
				direction: p.direction.clone()
			};
		}
		getPointByDistancePure(distance, left = 0, right = this.length - 1) {
			return this.getPointByDistance(distance, left, right)?.point ?? null;
		}
		splitByFromToDistance(from = 0, to = 0) {
			if (!Number.isFinite(from) || !Number.isFinite(to) || from < 0 || to > this.tlen || to <= from) return null;
			const start = this.getPointByDistancePure(from), end = this.getPointByDistancePure(to);
			if (!start || !end) return null;
			const points = [
				start,
				...this._array.filter((p) => p.tlen > from && p.tlen < to).map((p) => p.clone()),
				end
			];
			return new Path(points, false, this._calcNoraml);
		}
		splitAverage(count) {
			if (!Number.isSafeInteger(count) || count < 1) throw new RangeError("Segment count must be a positive integer");
			if (!this.length) return new Path([], this.closed, this._calcNoraml);
			const n = this.closed ? count : count + 1;
			return new Path(Array.from({ length: n }, (_, i) => this.getPointByDistancePure(this.tlen * i / count)), this.closed, this._calcNoraml);
		}
		splitAverageLength(length, integer = true) {
			if (!Number.isFinite(length) || length <= 0) throw new RangeError("Segment length must be positive");
			return this.splitAverage(Math.max(1, integer ? Math.round(this.tlen / length) : Math.ceil(this.tlen / length)));
		}
		add(...points) {
			this._array.push(...points.map((p) => p.clone()));
			return this.init();
		}
		push(...points) {
			this.add(...points);
		}
		pop() {
			const value = this._array.pop();
			this.init();
			return value;
		}
		unshift(...points) {
			const length = this._array.unshift(...points.map((p) => p.clone()));
			this.init();
			return length;
		}
		insertAt(index, ...points) {
			this._array.splice(index, 0, ...points.map((p) => p.clone()));
			this.init();
		}
		splice(start, deleteCount, ...points) {
			this._array.splice(start, deleteCount, ...points.map((p) => p.clone()));
			this.init();
		}
		reverse() {
			this._array.reverse();
			return this.init();
		}
		clone() {
			return new Path(this._array, this.closed, this._calcNoraml);
		}
		static totalMileages(points) {
			let sum = 0;
			for (let i = 1; i < points.length; i++) sum += points[i].distanceTo(points[i - 1]);
			return sum;
		}
		static getPerMileages(points, normalize = false, totalMileage) {
			const result = [];
			let sum = 0;
			for (let i = 0; i < points.length; i++) {
				if (i) sum += points[i].distanceTo(points[i - 1]);
				result.push(sum);
			}
			const total = totalMileage ?? sum;
			if (normalize && (!Number.isFinite(total) || total < 0)) throw new RangeError("Invalid total mileage");
			return normalize ? result.map((value) => total ? value / total : 0) : result;
		}
	};
	// src/alg/extrude.ts
	var point = (p) => {
		const v = new Vec3(p.x, p.y, "z" in p ? p.z : 0);
		if (![
			v.x,
			v.y,
			v.z
		].every(Number.isFinite)) throw new RangeError("Sweep coordinates must be finite");
		return v;
	};
	var clean = (points, closed) => {
		const values = points.map(point).filter((p, i, array) => !i || p.distanceToSquared(array[i - 1]) > 1e-24);
		if (closed && values.length > 1 && values[0].distanceToSquared(values.at(-1)) < 1e-24) values.pop();
		return values;
	};
	var ringNormal = (ring, fallback) => {
		const normal = new Vec3();
		for (let i = 0; i < ring.length; i++) normal.add(ring[i].clone().cross(ring[(i + 1) % ring.length]));
		return normal.lengthSq() > 1e-24 ? normal.normalize() : fallback.clone().normalize();
	};
	function linkSide(options) {
		const { side0: a, side1: b } = options;
		if (a.length !== b.length) throw new RangeError("Profiles must have matching vertex counts");
		const result = [], count = options.shapeClosed === false ? a.length - 1 : a.length;
		const vertex = (value) => typeof value === "number" ? value : typeof value.index === "number" ? value.index : point(value);
		for (let i = 0; i < count && a.length > 1; i++) {
			const j = (i + 1) % a.length;
			result.push(...[
				a[i],
				a[j],
				b[j],
				a[i],
				b[j],
				b[i]
			].map(vertex));
		}
		if ((options.holes0?.length ?? 0) !== (options.holes1?.length ?? 0)) throw new RangeError("Hole counts must match");
		options.holes0?.forEach((ring, i) => result.push(...linkSide({
			...options,
			side0: [...ring].reverse(),
			side1: [...options.holes1[i]].reverse(),
			holes0: void 0,
			holes1: void 0
		})));
		return result;
	}
	function normals(mesh, smooth, angle) {
		if (!Number.isFinite(angle) || angle < 0 || angle > Math.PI) throw new RangeError("Smoothing angle must be in [0, PI]");
		const count = mesh.position.length / 3, faceNormals = [], adjacency = /* @__PURE__ */ new Map(), key = (i) => mesh.position.slice(i * 3, i * 3 + 3).join(",");
		for (let i = 0; i < count; i += 3) {
			const [a, b, c] = [
				i,
				i + 1,
				i + 2
			].map((j) => new Vec3().fromArray(mesh.position, j * 3)), n = b.sub(a).cross(c.sub(a));
			faceNormals.push(n);
			for (let j = 0; j < 3; j++) {
				const k = key(i + j), bucket = adjacency.get(k);
				if (bucket) bucket.push(i / 3);
				else adjacency.set(k, [i / 3]);
			}
		}
		mesh.normal = [];
		const threshold = Math.cos(angle);
		for (let i = 0; i < count; i++) {
			const face = faceNormals[Math.floor(i / 3)], n = face.clone();
			if (smooth) {
				n.set(0, 0, 0);
				for (const j of adjacency.get(key(i))) {
					const other = faceNormals[j];
					if (face.clone().normalize().dot(other.clone().normalize()) >= threshold - 1e-12) n.add(other);
				}
			}
			n.normalize();
			mesh.normal.push(n.x, n.y, n.z);
		}
	}
	function indexed(mesh, autoIndex, index) {
		if (!autoIndex) {
			if (index) index.index += mesh.position.length / 3;
			return mesh;
		}
		const out = {
			position: [],
			normal: [],
			uv: mesh.uv ? [] : void 0,
			index: []
		}, lookup = /* @__PURE__ */ new Map();
		for (let i = 0; i < mesh.position.length / 3; i++) {
			const p = mesh.position.slice(i * 3, i * 3 + 3), n = mesh.normal.slice(i * 3, i * 3 + 3), uv = mesh.uv?.slice(i * 2, i * 2 + 2), key = [
				...p,
				...n,
				...uv ?? []
			].join(",");
			let id = lookup.get(key);
			if (id === void 0) {
				id = out.position.length / 3;
				lookup.set(key, id);
				out.position.push(...p);
				out.normal.push(...n);
				out.uv?.push(...uv);
			}
			out.index.push(id);
		}
		if (index) index.index += out.position.length / 3;
		return out;
	}
	/** Stitch profiles and holes, adding oriented caps and complete vertex attributes. */
	function linkSides(options) {
		const closed = options.shapeClosed ?? true, pathClosed = options.pathClosed ?? false, shapes = options.shapes.map((ring, i) => {
			const points = ring.map(point);
			return points.length > 0 && points.every((p) => p.distanceTo(points[0]) < 1e-12) && !pathClosed && (i === 0 || i === options.shapes.length - 1) ? points : clean(ring, closed);
		});
		if (shapes.length < 2 || shapes.some((r) => r.length < (closed ? 3 : 2) || r.length !== shapes[0].length)) throw new RangeError("At least two matching profiles are required");
		const holes = (options.holes ?? shapes.map(() => [])).map((rings) => rings.map((r) => clean(r, true)));
		if (holes.length !== shapes.length || holes.some((rings) => rings.length !== holes[0].length || rings.some((r, j) => r.length < 3 || r.length !== holes[0][j].length))) throw new RangeError("Hole profiles must match at every station");
		const forward = shapes[1][0].clone().sub(shapes[0][0]), n = ringNormal(shapes[0], forward);
		if (n.dot(forward) < 0) {
			shapes.forEach((r) => r.reverse());
			n.negate();
		}
		for (let j = 0; j < holes[0].length; j++) {
			let area = 0;
			const ring = holes[0][j];
			for (let i = 0; i < ring.length; i++) area += ring[i].clone().cross(ring[(i + 1) % ring.length]).dot(n);
			if (area > 0) holes.forEach((rings) => rings[j].reverse());
		}
		const mesh = {
			position: [],
			uv: options.generateUV === false ? void 0 : []
		};
		const emit = (a, b, c, uv) => {
			if (b.clone().sub(a).cross(c.clone().sub(a)).lengthSq() < 1e-30) return;
			for (const [i, p] of [
				a,
				b,
				c
			].entries()) {
				mesh.position.push(p.x, p.y, p.z);
				mesh.uv?.push(...uv[i]);
			}
		};
		const rings = shapes.map((ring, i) => [ring, ...holes[i]]), stations = pathClosed ? shapes.length : shapes.length - 1;
		for (let ring = 0; ring < rings[0].length; ring++) {
			let mileage = 0;
			const profile = rings[0][ring], perimeter = Path.getPerMileages([...profile, profile[0]]), edges = ring > 0 || closed ? profile.length : profile.length - 1;
			for (let i = 0; i < stations; i++) {
				const next = (i + 1) % rings.length, a = rings[i][ring], b = rings[next][ring], length = a[0].distanceTo(b[0]);
				for (let j = 0; j < edges; j++) {
					const k = (j + 1) % a.length, u0 = perimeter[j], u1 = perimeter[j + 1];
					emit(a[j], a[k], b[k], [
						[u0, mileage],
						[u1, mileage],
						[u1, mileage + length]
					]);
					emit(a[j], b[k], b[j], [
						[u0, mileage],
						[u1, mileage + length],
						[u0, mileage + length]
					]);
				}
				mileage += length;
			}
		}
		const cap = (station, sign) => {
			const ring = rings[station], vertices = ring.flat(), normal = ringNormal(ring[0], n), ids = triangulation(ring[0], ring.slice(1), { normal }), u = ring[0][1].clone().sub(ring[0][0]).normalize(), v = normal.clone().cross(u);
			for (let i = 0; i < ids.length; i += 3) {
				const face = ids.slice(i, i + 3), [a, b, c] = face.map((j) => vertices[j]);
				if (b.clone().sub(a).cross(c.clone().sub(a)).dot(normal) * sign < 0) [face[1], face[2]] = [face[2], face[1]];
				const points = face.map((j) => vertices[j]);
				emit(points[0], points[1], points[2], points.map((p) => [p.dot(u), p.dot(v)]));
			}
		};
		if (closed && !pathClosed) {
			if (options.sealStart) cap(0, -1);
			if (options.sealEnd) cap(rings.length - 1, 1);
		}
		normals(mesh, options.enableSmooth ?? false, options.smoothAngle ?? Math.PI / 6);
		return indexed(mesh, options.autoIndex ?? true, options.index);
	}
	function sweep(options) {
		const closed = options.pathClosed ?? options.etType === EndType.etClosedLine, shapeClosed = options.shapeClosed ?? true;
		let path = clean(options.path, closed), profile = clean(options.shape, shapeClosed), holes = (options.holes ?? []).map((r) => clean(r, true));
		if (path.length < (closed ? 3 : 2) || profile.length < (shapeClosed ? 3 : 2)) throw new RangeError("Sweep needs a valid path and profile");
		if (options.shapeCenter) path = path.map((p) => p.add(options.shapeCenter));
		const feature = options.axisPlane ?? "xy", normal = options.normal?.clone().normalize() ?? (feature === "xyz" ? recognitionPlane(profile).normal : feature === "xz" ? new Vec3(0, -1, 0) : feature === "yz" ? Vec3.UnitX : Vec3.UnitZ), localU = feature === "yz" ? Vec3.UnitY : Vec3.UnitX;
		if (!normal.lengthSq()) throw new RangeError("Profile normal must be nonzero");
		localU.projectOnPlaneNormal(normal);
		if (!localU.lengthSq()) localU.copy(Vec3.UnitY).projectOnPlaneNormal(normal);
		localU.normalize();
		const localV = normal.clone().cross(localU);
		profile = profile.map((p) => new Vec3(p.dot(localU), p.dot(localV), p.dot(normal)));
		holes = holes.map((r) => r.map((p) => new Vec3(p.dot(localU), p.dot(localV), p.dot(normal))));
		const join = options.jtType ?? JoinType.Miter, segments = options.roundSegments ?? 8, miterLimit = options.miterLimit ?? 10, radius = options.bevelSize ?? Math.max(...profile.map((p) => Math.hypot(p.x, p.y)));
		if (![
			JoinType.Square,
			JoinType.Round,
			JoinType.Miter
		].includes(join) || !Number.isSafeInteger(segments) || segments < 1 || !Number.isFinite(miterLimit) || miterLimit < 1 || !Number.isFinite(radius) || radius < 0) throw new RangeError("Invalid sweep join options");
		if (join === JoinType.Round) {
			const rounded = [];
			for (let i = 0; i < path.length; i++) {
				if (!closed && (i === 0 || i === path.length - 1)) {
					rounded.push(path[i]);
					continue;
				}
				const p = path[i], previous = path[(i - 1 + path.length) % path.length], next = path[(i + 1) % path.length], amount = Math.min(radius, p.distanceTo(previous) * .49, p.distanceTo(next) * .49), a = p.clone().lerp(previous, amount / p.distanceTo(previous)), b = p.clone().lerp(next, amount / p.distanceTo(next));
				for (let j = 0; j <= segments; j++) {
					const t = j / segments;
					rounded.push(a.clone().multiplyScalar((1 - t) ** 2).add(p.clone().multiplyScalar(2 * t * (1 - t))).add(b.clone().multiplyScalar(t * t)));
				}
			}
			path = rounded;
		}
		const end = options.etType ?? EndType.Butt;
		if (!closed && [EndType.Square, EndType.etOpenSquare].includes(end)) {
			path[0].add(path[0].clone().sub(path[1]).normalize().multiplyScalar(radius));
			path.at(-1).add(path.at(-1).clone().sub(path.at(-2)).normalize().multiplyScalar(radius));
		}
		const stations = [];
		for (let i = 0; i < path.length; i++) {
			const incoming = i ? path[i].clone().sub(path[i - 1]).normalize() : closed ? path[0].clone().sub(path.at(-1)).normalize() : path[1].clone().sub(path[0]).normalize(), outgoing = i + 1 < path.length ? path[i + 1].clone().sub(path[i]).normalize() : closed ? path[0].clone().sub(path[i]).normalize() : incoming.clone(), t = incoming.clone().add(outgoing).normalize(), cos = t.dot(outgoing), corner = closed || i > 0 && i < path.length - 1;
			if (corner && (join === JoinType.Square || cos <= 1 / miterLimit)) stations.push({
				p: path[i],
				t: incoming,
				factor: 1,
				source: i
			}, {
				p: path[i],
				t: outgoing,
				factor: 1,
				source: i
			});
			else {
				const bend = incoming.clone().cross(outgoing).normalize().cross(t).normalize();
				stations.push({
					p: path[i],
					t: corner ? t : outgoing,
					stretch: join === JoinType.Miter && corner ? bend : void 0,
					factor: cos > 0 ? 1 / cos : 1,
					source: i
				});
			}
		}
		const frames = [];
		for (let i = 0; i < stations.length; i++) {
			const station = stations[i], right = Array.isArray(options.right) ? options.right[Math.min(station.source, options.right.length - 1)] : options.right, up = options.ups?.[Math.min(station.source, options.ups.length - 1)] ?? (Array.isArray(options.up) ? options.up[Math.min(station.source, options.up.length - 1)] : options.up);
			let u;
			if (right) u = point(right).projectOnPlaneNormal(station.t);
			else if (up) u = point(up).cross(station.t);
			else if (i) u = frames[i - 1].u.clone().applyQuat(new Quat().setFromUnitVecs(stations[i - 1].t, station.t));
			else u = (Math.abs(station.t.y) < .9 ? Vec3.UnitY : Vec3.UnitX).cross(station.t);
			if (u.lengthSq() < 1e-20) u = (Math.abs(station.t.y) < .9 ? Vec3.UnitY : Vec3.UnitX).cross(station.t);
			u.normalize();
			frames.push({
				u,
				v: station.t.clone().cross(u).normalize()
			});
		}
		if (closed && !options.up && !options.ups && !options.right) {
			const first = stations[0], last = stations.at(-1), endU = frames.at(-1).u.clone().applyQuat(new Quat().setFromUnitVecs(last.t, first.t)), angle = Math.atan2(first.t.dot(endU.clone().cross(frames[0].u)), endU.dot(frames[0].u));
			frames.forEach((frame, i) => {
				frame.u.applyAxisAngle(stations[i].t, angle * i / stations.length);
				frame.v.copy(stations[i].t).cross(frame.u).normalize();
			});
		}
		const transform = (ring, i) => ring.map((p) => {
			const station = stations[i], frame = frames[i], offset = frame.u.clone().multiplyScalar(p.x).add(frame.v.clone().multiplyScalar(p.y));
			if (station.stretch) offset.add(station.stretch.clone().multiplyScalar(offset.dot(station.stretch) * (station.factor - 1)));
			return station.p.clone().add(offset).add(station.t.clone().multiplyScalar(p.z));
		});
		let shapes = stations.map((_, i) => transform(profile, i)), allHoles = stations.map((_, i) => holes.map((r) => transform(r, i)));
		if (!closed && end === EndType.Round) {
			if (holes.length) throw new RangeError("Round end caps require a profile without holes");
			const dome = (i, sign) => Array.from({ length: segments }, (_, j) => {
				const angle = (j + 1) / segments * Math.PI / 2, scale = j + 1 === segments ? 0 : Math.cos(angle);
				return shapes[i].map((p) => p.clone().sub(stations[i].p).multiplyScalar(scale).add(stations[i].p).add(stations[i].t.clone().multiplyScalar(sign * radius * Math.sin(angle))));
			});
			const start = dome(0, -1).reverse(), finish = dome(shapes.length - 1, 1);
			shapes = [
				...start,
				...shapes,
				...finish
			];
			allHoles = shapes.map(() => []);
		}
		return linkSides({
			shapes,
			holes: allHoles,
			shapeClosed,
			pathClosed: closed,
			sealStart: options.sealStart ?? end !== EndType.Round,
			sealEnd: options.sealEnd ?? end !== EndType.Round,
			generateUV: options.generateUV ?? options.textureEnable ?? true,
			autoIndex: options.autoIndex,
			index: options.index,
			enableSmooth: options.enableSmooth,
			smoothAngle: options.smoothAngle
		});
	}
	function extrude(options) {
		return sweep(options);
	}
	function extrudeNext(options) {
		return sweep(options);
	}
	/** @deprecated Use extrude with explicit options. */
	function extrude_obsolete(shape, path, options = {}) {
		const mesh = extrude({
			shape: shape.array,
			path: path instanceof Path ? path.array : path,
			shapeClosed: options.shapeClosed,
			pathClosed: options.isClosed2,
			sealStart: options.sealStart ?? false,
			sealEnd: options.sealEnd ?? false,
			generateUV: options.textureEnable ?? true,
			smoothAngle: options.smoothAngle,
			normal: options.normal,
			up: options.fixedY ? Vec3.UnitY : void 0
		});
		if (mesh.uv && options.textureScale) mesh.uv = mesh.uv.map((v, i) => v * (i % 2 ? options.textureScale.y : options.textureScale.x));
		return mesh;
	}
	// src/alg/pointcloud.ts
	/** Monotone-chain convex hull of coplanar points, without a repeated end point. */
	function convexHull(points, normal) {
		if (points.length < 2) return points.map((p) => p.clone());
		let n = normal?.clone().normalize();
		if (!n) try {
			n = recognitionPlane(points).normal;
		} catch {
			const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y || a.z - b.z);
			return sorted[0].equals(sorted[sorted.length - 1]) ? [sorted[0].clone()] : [sorted[0].clone(), sorted[sorted.length - 1].clone()];
		}
		if (!n.lengthSq()) throw new RangeError("Hull normal must be non-zero");
		const plane = Plane.setFromPointNormal(points[0], n);
		if (points.some((p) => Math.abs(plane.signedDistanceToPoint(p)) > 1e-8)) throw new RangeError("Convex hull points must be coplanar");
		const u = n.clone().cross(Math.abs(n.x) < .9 ? Vec3.UnitX : Vec3.UnitY).normalize(), v = n.clone().cross(u);
		const sorted = points.map((p) => ({
			p,
			x: p.dot(u),
			y: p.dot(v)
		})).sort((a, b) => a.x - b.x || a.y - b.y);
		const unique = sorted.filter((p, i) => !i || p.x !== sorted[i - 1].x || p.y !== sorted[i - 1].y);
		if (unique.length < 2) return unique.map((p) => p.p.clone());
		const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
		const lower = [], upper = [];
		for (const p of unique) {
			while (lower.length > 1 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
			lower.push(p);
		}
		for (const p of [...unique].reverse()) {
			while (upper.length > 1 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
			upper.push(p);
		}
		lower.pop();
		upper.pop();
		return [...lower, ...upper].map((p) => p.p.clone());
	}
	/** Compatibility wrapper for the class historically shown in the README. */
	var ConvexHull = class {
		hull;
		constructor(points, options = {}) {
			this.hull = convexHull(points, options.planeNormal);
		}
	};
	/** 3D closest pair, divide-and-conquer with a packed YZ strip grid: O(n log n). */
	function closestPair(points) {
		if (points.length < 2) throw new RangeError("Closest pair requires at least two points");
		if (points.some((p) => ![
			p.x,
			p.y,
			p.z
		].every(Number.isFinite))) throw new RangeError("Coordinates must be finite");
		const sorted = points.map((p, index) => ({
			p,
			index
		})).sort((a, b) => a.p.x - b.p.x || a.p.y - b.p.y || a.p.z - b.p.z);
		const pair = (a, b) => ({
			a,
			b,
			distance: a.p.distanceTo(b.p)
		});
		const solve = (values) => {
			if (values.length <= 16) {
				let best = pair(values[0], values[1]);
				for (let i = 0; i < values.length; i++) for (let j = 0; j < i; j++) {
					const candidate = pair(values[i], values[j]);
					if (candidate.distance < best.distance) best = candidate;
				}
				return best;
			}
			const mid = Math.floor(values.length / 2), x = values[mid].p.x, left = solve(values.slice(0, mid)), right = solve(values.slice(mid));
			let best = left.distance <= right.distance ? left : right;
			if (!best.distance) return best;
			const cell = best.distance, grid = /* @__PURE__ */ new Map();
			for (const value of values) {
				if (Math.abs(value.p.x - x) > cell) continue;
				const y = Math.floor(value.p.y / cell), z = Math.floor(value.p.z / cell);
				for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (const other of grid.get(`${y + dy},${z + dz}`) ?? []) {
					const candidate = pair(value, other);
					if (candidate.distance < best.distance) best = candidate;
				}
				if (!best.distance) return best;
				const key = `${y},${z}`, bucket = grid.get(key);
				if (bucket) bucket.push(value);
				else grid.set(key, [value]);
			}
			return best;
		};
		const best = solve(sorted);
		return distanceResult(best.a.p.clone(), best.b.p.clone(), [best.a.index, best.b.index]);
	}
	/** Incremental outward oriented 3D hull. Degenerate inputs report their affine dimension. */
	function convexHull3D(points, tolerance = 1e-10) {
		if (!Number.isFinite(tolerance) || tolerance < 0 || points.some((p) => ![
			p.x,
			p.y,
			p.z
		].every(Number.isFinite))) throw new RangeError("Invalid hull input");
		const unique = [...new Map(points.map((p) => [`${p.x},${p.y},${p.z}`, p.clone()])).values()];
		if (unique.length < 2) return {
			dimension: 0,
			vertices: unique,
			faces: []
		};
		const min = unique.reduce((a, b) => new Vec3(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.min(a.z, b.z))), eps = tolerance * unique.reduce((a, b) => new Vec3(Math.max(a.x, b.x), Math.max(a.y, b.y), Math.max(a.z, b.z))).distanceTo(min);
		const a = 0;
		let b = 1;
		for (let i = 2; i < unique.length; i++) if (unique[a].distanceToSquared(unique[i]) > unique[a].distanceToSquared(unique[b])) b = i;
		const axis = unique[b].clone().sub(unique[a]).normalize();
		let c = -1, far = eps;
		for (let i = 0; i < unique.length; i++) {
			const d = unique[i].clone().sub(unique[a]).cross(axis).length();
			if (d > far) {
				far = d;
				c = i;
			}
		}
		if (c < 0) {
			const ordered = [...unique].sort((p, q) => p.dot(axis) - q.dot(axis));
			return {
				dimension: 1,
				vertices: [ordered[0], ordered.at(-1)],
				faces: []
			};
		}
		const normal = unique[b].clone().sub(unique[a]).cross(unique[c].clone().sub(unique[a])).normalize();
		let d = -1;
		far = eps;
		for (let i = 0; i < unique.length; i++) {
			const distance = Math.abs(unique[i].clone().sub(unique[a]).dot(normal));
			if (distance > far) {
				far = distance;
				d = i;
			}
		}
		if (d < 0) {
			const vertices = convexHull(unique, normal);
			return {
				dimension: 2,
				vertices,
				faces: Array.from({ length: Math.max(0, vertices.length - 2) }, (_, i) => [
					0,
					i + 1,
					i + 2
				])
			};
		}
		const inside = unique[a].clone().add(unique[b]).add(unique[c]).add(unique[d]).multiplyScalar(.25);
		const orient = (face) => {
			const [p, q, r] = face.map((i) => unique[i]);
			if (q.clone().sub(p).cross(r.clone().sub(p)).dot(inside.clone().sub(p)) > 0) [face[1], face[2]] = [face[2], face[1]];
			return face;
		};
		let faces = [
			[
				a,
				b,
				c
			],
			[
				a,
				d,
				b
			],
			[
				a,
				c,
				d
			],
			[
				b,
				d,
				c
			]
		].map(orient);
		for (let i = 0; i < unique.length; i++) {
			if ([
				a,
				b,
				c,
				d
			].includes(i)) continue;
			const visible = new Set(faces.filter((face) => {
				const [p, q, r] = face.map((j) => unique[j]);
				return q.clone().sub(p).cross(r.clone().sub(p)).normalize().dot(unique[i].clone().sub(p)) > eps;
			}));
			if (!visible.size) continue;
			const edges = /* @__PURE__ */ new Map();
			for (const face of visible) for (let j = 0; j < 3; j++) {
				const x = face[j], y = face[(j + 1) % 3], key = x < y ? `${x},${y}` : `${y},${x}`;
				if (edges.has(key)) edges.delete(key);
				else edges.set(key, [x, y]);
			}
			faces = faces.filter((face) => !visible.has(face));
			for (const [x, y] of edges.values()) faces.push(orient([
				x,
				y,
				i
			]));
		}
		const used = [...new Set(faces.flat())], lookup = new Map(used.map((value, index) => [value, index]));
		return {
			dimension: 3,
			vertices: used.map((i) => unique[i]),
			faces: faces.map((face) => face.map((i) => lookup.get(i)))
		};
	}
	// src/alg/vol.ts
	/**
	* 计算体积
	* @param faces 一个几何体的所有三角面
	*/
	function calculateVolume(faces) {
		var volumes = 0;
		for (var i = 0; i < faces.length; i++) {
			var P = faces[i][0];
			var Q = faces[i][1];
			var R = faces[i][2];
			volumes += P.dot(Q.clone().cross(R)) / 6;
		}
		return Math.abs(volumes);
	}
	// src/basic/distance.ts
	new Vec3();
	var Distance = class {
		static Point2Point_Number(x0, y0, z0, x1, y1, z1) {
			return vecs.distance(x0, y0, z0, x1, y1, z1);
		}
		static Point2Line_Number(x, y, z, ox, oy, oz, dx, dy, dz) {
			const lengthSq = dx * dx + dy * dy + dz * dz, t = lengthSq ? ((x - ox) * dx + (y - oy) * dy + (z - oz) * dz) / lengthSq : 0;
			return Math.hypot(x - ox - t * dx, y - oy - t * dy, z - oz - t * dz);
		}
		/**
		*
		* @param point
		* @param origin
		* @param dir 默认已经正交化
		*/
		static Point2Line_Vec3(point, origin, dir, result = new Vec3()) {
			const t = dir.lengthSq() ? point.clone().sub(origin).dot(dir) / dir.lengthSq() : 0;
			return result.copy(dir).multiplyScalar(t).add(origin);
		}
	};
	// src/struct/3d/Box.ts
	var _vector$2 = new Vec3();
	var Box = class Box {
		queryDistance(other, options = {}) {
			return distance(this, other, options);
		}
		min;
		max;
		_center = v3();
		constructor(min = v3(1e400, 1e400, 1e400), max = v3(-1e400, -1e400, -1e400)) {
			this.min = min.clone();
			this.max = max.clone();
		}
		get center() {
			return this.getCenter(this._center);
		}
		/**
		*
		* @param {Array<Vec3>} points
		*/
		setFromPoints(points) {
			this.min.set(1e400, 1e400, 1e400);
			this.max.set(-1e400, -1e400, -1e400);
			this.expand(...points);
			return this;
		}
		expand(...points) {
			for (let i = 0; i < points.length; i++) {
				const point = points[i];
				this.min.min(point);
				this.max.max(point);
			}
			return this;
		}
		makeEmpty() {
			this.min.x = this.min.y = this.min.z = 1e400;
			this.max.x = this.max.y = this.max.z = -1e400;
			return this;
		}
		clone() {
			return new Box().copy(this);
		}
		copy(box) {
			this.min.copy(box.min);
			this.max.copy(box.max);
			return this;
		}
		setFromCenterAndSize(center, size) {
			const halfSize = _vector$2.copy(size).multiplyScalar(.5);
			this.min.copy(center).sub(halfSize);
			this.max.copy(center).add(halfSize);
			return this;
		}
		setFromBufferAttribute(attribute) {
			let minX = 1e400;
			let minY = 1e400;
			let minZ = 1e400;
			let maxX = -1e400;
			let maxY = -1e400;
			let maxZ = -1e400;
			for (let i = 0, l = attribute.count; i < l; i++) {
				const x = attribute.getX(i);
				const y = attribute.getY(i);
				const z = attribute.getZ(i);
				if (x < minX) minX = x;
				if (y < minY) minY = y;
				if (z < minZ) minZ = z;
				if (x > maxX) maxX = x;
				if (y > maxY) maxY = y;
				if (z > maxZ) maxZ = z;
			}
			this.min.set(minX, minY, minZ);
			this.max.set(maxX, maxY, maxZ);
			return this;
		}
		expandByPoint(point) {
			this.min.min(point);
			this.max.max(point);
			return this;
		}
		isEmpty() {
			return this.max.x < this.min.x || this.max.y < this.min.y || this.max.z < this.min.z;
		}
		getCenter(target) {
			if (target === void 0) {
				console.warn("THREE.Box3: .getCenter() target is now required");
				target = new Vec3();
			}
			return this.isEmpty() ? target.set(0, 0, 0) : target.addVecs(this.min, this.max).multiplyScalar(.5);
		}
		set(min, max) {
			this.min.copy(min);
			this.max.copy(max);
			return this;
		}
		containsPoint(point) {
			return !this.isEmpty() && point.x >= this.min.x && point.x <= this.max.x && point.y >= this.min.y && point.y <= this.max.y && point.z >= this.min.z && point.z <= this.max.z;
		}
		distancePoint(point) {
			if (this.isEmpty()) throw new RangeError("Cannot query an empty box");
			return distanceResult(point.clone().clamp(this.min, this.max), point.clone(), [0, 0]);
		}
		distanceBox(box) {
			if (this.isEmpty() || box.isEmpty()) throw new RangeError("Cannot query an empty box");
			const a = v3(), b = v3();
			for (const axis of [
				"x",
				"y",
				"z"
			]) {
				a[axis] = Math.max(this.min[axis], Math.min(this.max[axis], box.min[axis]));
				b[axis] = Math.max(box.min[axis], Math.min(box.max[axis], a[axis]));
			}
			return distanceResult(a, b, [0, 0]);
		}
		kind = "Box";
		distanceLine(line) {
			return reverseDistance(line.distanceBox(this));
		}
		distanceRay(ray) {
			return reverseDistance(ray.distanceBox(this));
		}
		distanceSegment(segment) {
			return reverseDistance(segment.distanceBox(this));
		}
		distanceSphere(sphere) {
			return roundedDistance(this.distancePoint(sphere.center), 0, sphere.radius);
		}
		distanceCapsule(capsule) {
			return roundedDistance(reverseDistance(new Segment(capsule.p0, capsule.p1).distanceBox(this)), 0, capsule.radius);
		}
		distancePlane(plane) {
			if (this.isEmpty()) throw new RangeError("Cannot query an empty box");
			const lo = this.min.clone(), hi = this.max.clone();
			for (const axis of [
				"x",
				"y",
				"z"
			]) if (plane.normal[axis] < 0) {
				lo[axis] = this.max[axis];
				hi[axis] = this.min[axis];
			}
			return new Segment(lo, hi).distancePlane(plane);
		}
		distanceTriangle(triangle) {
			if (this.isEmpty()) throw new RangeError("Cannot query an empty box");
			for (const point of [
				triangle[0],
				triangle[1],
				triangle[2]
			]) if (this.containsPoint(point)) return distanceResult(point.clone(), point.clone());
			const corners = [];
			for (let i = 0; i < 8; i++) corners.push(v3(i & 1 ? this.max.x : this.min.x, i & 2 ? this.max.y : this.min.y, i & 4 ? this.max.z : this.min.z));
			let best;
			for (const [a, b, c] of [
				[
					0,
					1,
					3
				],
				[
					0,
					3,
					2
				],
				[
					4,
					6,
					7
				],
				[
					4,
					7,
					5
				],
				[
					0,
					4,
					5
				],
				[
					0,
					5,
					1
				],
				[
					2,
					3,
					7
				],
				[
					2,
					7,
					6
				],
				[
					0,
					2,
					6
				],
				[
					0,
					6,
					4
				],
				[
					1,
					5,
					7
				],
				[
					1,
					7,
					3
				]
			]) {
				const result = new Triangle(corners[a], corners[b], corners[c]).distanceTriangle(triangle);
				if (!best || result.distanceSqr < best.distanceSqr) best = result;
			}
			return best;
		}
		distanceRectangle(rectangle) {
			const a = this.distanceTriangle(new Triangle(rectangle[0], rectangle[1], rectangle[2])), b = this.distanceTriangle(new Triangle(rectangle[0], rectangle[2], rectangle[3]));
			return a.distanceSqr <= b.distanceSqr ? a : b;
		}
		toJSON() {
			return this.isEmpty() ? {
				kind: this.kind,
				vertices: [],
				empty: true
			} : {
				kind: this.kind,
				vertices: [this.min.toArray(), this.max.toArray()]
			};
		}
	};
	// src/struct/3d/Sphere.ts
	var Sphere = class Sphere {
		queryDistance(other, options = {}) {
			return distance(this, other, options);
		}
		applyMat4(mat) {
			const e = mat.elements;
			if (e[3] !== 0 || e[7] !== 0 || e[11] !== 0 || e[15] !== 1) throw new RangeError("Sphere requires an affine transform");
			const x = v3(e[0], e[1], e[2]), y = v3(e[4], e[5], e[6]), z = v3(e[8], e[9], e[10]);
			const sum = x.lengthSq() + y.lengthSq() + z.lengthSq();
			const orthogonal = Math.max(Math.abs(x.dot(y)), Math.abs(y.dot(z)), Math.abs(z.dot(x))) <= 1e-14 * sum;
			this.center.applyMat4(mat);
			this.radius *= orthogonal ? mat.getMaxScaleOnAxis() : Math.sqrt(sum);
			return this;
		}
		center;
		radius;
		constructor(center = v3(), radius = 0) {
			this.center = center.clone();
			this.radius = radius;
			this.set(center, radius);
		}
		setComponents(cx, cy, cz, radius) {
			return this.set(v3(cx, cy, cz), radius);
		}
		copy(sphere) {
			return this.set(sphere.center, sphere.radius);
		}
		clone() {
			return new Sphere().copy(this);
		}
		set(center, radius) {
			if (radius < 0 || !Number.isFinite(radius)) throw new RangeError("Radius must be finite and non-negative");
			this.center.copy(center);
			this.radius = radius;
			return this;
		}
		distancePoint(point) {
			return reverseDistance(point.distanceSphere(this));
		}
		distanceLine(line) {
			return reverseDistance(line.distanceSphere(this));
		}
		distanceRay(ray) {
			return reverseDistance(ray.distanceSphere(this));
		}
		distanceSegment(segment) {
			return reverseDistance(segment.distanceSphere(this));
		}
		distancePlane(plane) {
			return roundedDistance(this.center.distancePlane(plane), this.radius, 0);
		}
		distanceTriangle(triangle) {
			return roundedDistance(this.center.distanceTriangle(triangle), this.radius, 0);
		}
		distanceSphere(sphere) {
			return roundedDistance(distanceResult(this.center.clone(), sphere.center.clone()), this.radius, sphere.radius);
		}
		distanceCapsule(capsule) {
			return roundedDistance(this.center.distanceSegment(capsule), this.radius, capsule.radius);
		}
		containsPoint(point) {
			return this.center.distanceToSquared(point) <= this.radius * this.radius;
		}
		kind = "Sphere";
		distanceBox(box) {
			return reverseDistance(box.distanceSphere(this));
		}
		distanceRectangle(rectangle) {
			return roundedDistance(this.center.distanceRectangle(rectangle), this.radius, 0);
		}
		toJSON() {
			return {
				kind: this.kind,
				vertices: [this.center.toArray()],
				radius: this.radius
			};
		}
	};
	// src/render/bufferAttribute.ts
	var _vector$1 = new Vec3();
	/**
	* 几何体buffer属性
	* 记录每个几何数据属性的细节
	*/
	var BufferAttribute = class BufferAttribute {
		name;
		itemSize;
		array;
		version;
		normalized;
		count;
		updateRange;
		isBufferAttribute = true;
		/**
		*
		* @param array {BufferArray} Buffer数据
		* @param itemSize 单元长度，vec3是3，vec4是4
		* @param normalized
		*/
		constructor(array, itemSize, normalized) {
			this.name = "";
			this.array = array;
			this.itemSize = itemSize;
			this.count = array !== void 0 ? array.length / itemSize : 0;
			this.normalized = normalized === true;
			this.updateRange = {
				offset: 0,
				count: -1
			};
			this.version = 0;
		}
		set needsUpdate(value) {
			if (value === true) this.version++;
		}
		onUploadCallback;
		onUpload(callback) {
			this.onUploadCallback = callback;
			return this;
		}
		setUsage(usage) {
			return this;
		}
		copy(source) {
			this.name = source.name;
			this.array = new source.array.constructor(source.array);
			this.itemSize = source.itemSize;
			this.count = source.count;
			this.normalized = source.normalized;
			return this;
		}
		copyAt(index1, attribute, index2) {
			index1 *= this.itemSize;
			index2 *= attribute.itemSize;
			for (var i = 0, l = this.itemSize; i < l; i++) this.array[index1 + i] = attribute.array[index2 + i];
			return this;
		}
		copyArray(array) {
			this.array.set(array);
			return this;
		}
		copyColorsArray(colors) {
			this.array;
			for (var i = 0, l = colors.length; i < l; i++) colors[i];
			return this;
		}
		copyVec2sArray(vectors) {
			var array = this.array, offset = 0;
			for (var i = 0, l = vectors.length; i < l; i++) {
				var vector = vectors[i];
				if (vector === void 0) {
					console.warn("THREE.BufferAttribute.copyVec2sArray(): vector is undefined", i);
					vector = new Vec2();
				}
				array[offset++] = vector.x;
				array[offset++] = vector.y;
			}
			return this;
		}
		copyVec3sArray(vectors) {
			var array = this.array, offset = 0;
			for (var i = 0, l = vectors.length; i < l; i++) {
				var vector = vectors[i];
				if (vector === void 0) {
					console.warn("THREE.BufferAttribute.copyVec3sArray(): vector is undefined", i);
					vector = new Vec3();
				}
				array[offset++] = vector.x;
				array[offset++] = vector.y;
				array[offset++] = vector.z;
			}
			return this;
		}
		copyVec4sArray(vectors) {
			var array = this.array, offset = 0;
			for (var i = 0, l = vectors.length; i < l; i++) {
				var vector = vectors[i];
				if (vector === void 0) {
					console.warn("THREE.BufferAttribute.copyVec4sArray(): vector is undefined", i);
					vector = new Vec4();
				}
				array[offset++] = vector.x;
				array[offset++] = vector.y;
				array[offset++] = vector.z;
				array[offset++] = vector.w;
			}
			return this;
		}
		applyMat3(m) {
			for (var i = 0, l = this.count; i < l; i++) {
				_vector$1.x = this.getX(i);
				_vector$1.y = this.getY(i);
				_vector$1.z = this.getZ(i);
				_vector$1.applyMat3(m);
				this.setXYZ(i, _vector$1.x, _vector$1.y, _vector$1.z);
			}
			return this;
		}
		applyMat4(m) {
			for (var i = 0, l = this.count; i < l; i++) {
				_vector$1.x = this.getX(i);
				_vector$1.y = this.getY(i);
				_vector$1.z = this.getZ(i);
				_vector$1.applyMat4(m);
				this.setXYZ(i, _vector$1.x, _vector$1.y, _vector$1.z);
			}
			return this;
		}
		applyNormalMat(m) {
			for (var i = 0, l = this.count; i < l; i++) {
				_vector$1.x = this.getX(i);
				_vector$1.y = this.getY(i);
				_vector$1.z = this.getZ(i);
				_vector$1.applyNormalMat(m);
				this.setXYZ(i, _vector$1.x, _vector$1.y, _vector$1.z);
			}
			return this;
		}
		transformDirection(m) {
			for (var i = 0, l = this.count; i < l; i++) {
				_vector$1.x = this.getX(i);
				_vector$1.y = this.getY(i);
				_vector$1.z = this.getZ(i);
				_vector$1.transformDirection(m);
				this.setXYZ(i, _vector$1.x, _vector$1.y, _vector$1.z);
			}
			return this;
		}
		set(value, offset) {
			if (offset === void 0) offset = 0;
			this.array.set(value, offset);
			return this;
		}
		getX(index) {
			return this.array[index * this.itemSize];
		}
		setX(index, x) {
			this.array[index * this.itemSize] = x;
			return this;
		}
		getY(index) {
			return this.array[index * this.itemSize + 1];
		}
		setY(index, y) {
			this.array[index * this.itemSize + 1] = y;
			return this;
		}
		getZ(index) {
			return this.array[index * this.itemSize + 2];
		}
		setZ(index, z) {
			this.array[index * this.itemSize + 2] = z;
			return this;
		}
		getW(index) {
			return this.array[index * this.itemSize + 3];
		}
		setW(index, w) {
			this.array[index * this.itemSize + 3] = w;
			return this;
		}
		setXY(index, x, y) {
			index *= this.itemSize;
			this.array[index + 0] = x;
			this.array[index + 1] = y;
			return this;
		}
		setXYZ(index, x, y, z) {
			index *= this.itemSize;
			this.array[index + 0] = x;
			this.array[index + 1] = y;
			this.array[index + 2] = z;
			return this;
		}
		setXYZW(index, x, y, z, w) {
			index *= this.itemSize;
			this.array[index + 0] = x;
			this.array[index + 1] = y;
			this.array[index + 2] = z;
			this.array[index + 3] = w;
			return this;
		}
		clone() {
			return new BufferAttribute(this.array, this.itemSize).copy(this);
		}
		toJSON() {
			return {
				itemSize: this.itemSize,
				type: this.array.constructor.name,
				array: Array.prototype.slice.call(this.array),
				normalized: this.normalized
			};
		}
	};
	var Int8BufferAttribute = class extends BufferAttribute {
		constructor(array, itemSize, normalized = false) {
			if (Array.isArray(array)) array = new Int8Array(array);
			super(new Int8Array(array), itemSize, normalized);
		}
	};
	var Uint8BufferAttribute = class extends BufferAttribute {
		constructor(array, itemSize, normalized = false) {
			if (Array.isArray(array)) array = new Uint8Array(array);
			super(array, itemSize, normalized);
		}
	};
	var Uint8ClampedBufferAttribute = class extends BufferAttribute {
		constructor(array, itemSize, normalized = false) {
			if (Array.isArray(array)) array = new Uint8ClampedArray(array);
			super(array, itemSize, normalized);
		}
	};
	var Int16BufferAttribute = class extends BufferAttribute {
		constructor(array, itemSize, normalized = false) {
			if (Array.isArray(array)) array = new Int16Array(array);
			super(array, itemSize, normalized);
		}
	};
	var Uint16BufferAttribute = class extends BufferAttribute {
		constructor(array, itemSize, normalized = false) {
			if (Array.isArray(array)) array = new Uint16Array(array);
			super(array, itemSize);
		}
	};
	var Int32BufferAttribute = class extends BufferAttribute {
		constructor(array, itemSize, normalized = false) {
			if (Array.isArray(array)) array = new Int32Array(array);
			super(array, itemSize, normalized);
		}
	};
	var Uint32BufferAttribute = class extends BufferAttribute {
		constructor(array, itemSize, normalized = false) {
			if (Array.isArray(array)) array = new Uint32Array(array);
			super(array, itemSize, normalized);
		}
	};
	var Float32BufferAttribute = class extends BufferAttribute {
		constructor(array, itemSize, normalized = false) {
			if (Array.isArray(array)) array = new Float32Array(array);
			super(array, itemSize, normalized);
		}
	};
	var Float64BufferAttribute = class extends BufferAttribute {
		constructor(array, itemSize, normalized = false) {
			if (Array.isArray(array)) array = new Float64Array(array);
			super(array, itemSize, normalized);
		}
	};
	// src/render/types.ts
	var isBufferArray = (obj) => {
		return [
			"Int8Array",
			"Uint8Array",
			"Uint8ClampedArray",
			"Int16Array",
			"Uint16Array",
			"Int32Array",
			"Uint32Array",
			"Float32Array",
			"Float64Array"
		].indexOf(obj.constructor.name) > -1;
	};
	// src/render/geometry.ts
	var _bufferGeometryId = 1;
	var _m1 = new Mat4();
	var _offset = new Vec3();
	var _box = new Box();
	var _boxMorphTargets = new Box();
	var _vector = new Vec3();
	/**
	* BufferType 几何体，用于独立计算几何体
	*/
	var BufferGeometry = class BufferGeometry {
		userData = {};
		name;
		boundingBox;
		boundingSphere;
		morphAttributes;
		morphTargetsRelative;
		index;
		attributes;
		groups;
		drawRange;
		parameters;
		isBufferGeometry = true;
		constructor() {
			Object.defineProperty(this, "id", { value: _bufferGeometryId += 1 });
			this.name = "";
			this.attributes = {};
			this.morphAttributes = {};
			this.morphTargetsRelative = false;
			this.groups = [];
			this.drawRange = {
				start: 0,
				count: 1e400
			};
		}
		/**
		* 转化成BufferArray来计算
		* @param geo
		*/
		setFromGeometry(geo) {
			this.setAttribute("position", new Float32BufferAttribute(geo.position, 3));
			for (const [channel, dim] of [
				["normal", 3],
				["uv", 2],
				["uv2", 2],
				["tangent", 4]
			]) if (geo[channel]) this.setAttribute(channel, new Float32BufferAttribute(geo[channel], dim));
			if (geo.index) this.setIndex(geo.index);
			return this;
		}
		getIndex() {
			return this.index;
		}
		setIndex(index) {
			if (Array.isArray(index)) this.index = new (vecs.max(index) > 65535 ? Uint32BufferAttribute : Uint16BufferAttribute)(index, 1);
			else if (index instanceof BufferAttribute) this.index = index;
			else this.index = new (vecs.max(index) > 65535 ? Uint32BufferAttribute : Uint16BufferAttribute)(index, 1);
		}
		getAttribute(name) {
			return this.attributes[name];
		}
		setAttribute(name, attribute) {
			this.attributes[name] = attribute;
			return this;
		}
		addAttribute(name, attribute, itemSize = 1) {
			if (Array.isArray(attribute)) {
				if (attribute[0] instanceof Vec2) {
					var nums = vecs.verctorToNumbers(attribute);
					this.setAttribute(name, new Float32BufferAttribute(nums, 2));
				} else if (attribute[0] instanceof Vec3) {
					var nums = vecs.verctorToNumbers(attribute);
					this.setAttribute(name, new Float32BufferAttribute(nums, 3));
				} else if (attribute[0] instanceof Vec4) {
					var nums = vecs.verctorToNumbers(attribute);
					this.setAttribute(name, new Float32BufferAttribute(nums, 4));
				} else if (!isNaN(attribute[0])) this.setAttribute(name, new Float32BufferAttribute(attribute, itemSize));
				else console.error("类型不存在");
			} else if (attribute instanceof BufferAttribute) this.attributes[name] = attribute;
			else if (isBufferArray(attribute)) this.setAttribute(name, new BufferAttribute(attribute, itemSize));
			return this;
		}
		deleteAttribute(name) {
			delete this.attributes[name];
			return this;
		}
		addGroup(start, count, materialIndex) {
			this.groups.push({
				start,
				count,
				materialIndex: materialIndex !== void 0 ? materialIndex : 0
			});
		}
		clearGroups() {
			this.groups = [];
		}
		setDrawRange(start, count) {
			this.drawRange.start = start;
			this.drawRange.count = count;
		}
		applyMat4(matrix) {
			var position = this.attributes.position;
			if (position !== void 0) {
				position.applyMat4(matrix);
				position.needsUpdate = true;
			}
			var normal = this.attributes.normal;
			if (normal !== void 0) {
				var normalMatrix = new Mat3().getNormalMat(matrix);
				normal.applyNormalMat(normalMatrix);
				normal.needsUpdate = true;
			}
			var tangent = this.attributes.tangent;
			if (tangent !== void 0) {
				tangent.transformDirection(matrix);
				tangent.needsUpdate = true;
			}
			if (!this.boundingBox) this.computeBoundingBox();
			if (!this.boundingSphere) this.computeBoundingSphere();
			return this;
		}
		rotateX(angle) {
			_m1.makeRotationX(angle);
			this.applyMat4(_m1);
			return this;
		}
		rotateY(angle) {
			_m1.makeRotationY(angle);
			this.applyMat4(_m1);
			return this;
		}
		rotateZ(angle) {
			_m1.makeRotationZ(angle);
			this.applyMat4(_m1);
			return this;
		}
		translate(x, y, z) {
			_m1.makeTranslation(x, y, z);
			this.applyMat4(_m1);
			return this;
		}
		scale(x, y, z) {
			_m1.makeScale(x, y, z);
			this.applyMat4(_m1);
			return this;
		}
		lookAt(vector) {
			_m1.lookAt(v3(), vector, Vec3.UnitY);
			this.applyMat4(_m1);
			return this;
		}
		center() {
			this.computeBoundingBox();
			this.boundingBox.getCenter(_offset).negate();
			this.translate(_offset.x, _offset.y, _offset.z);
			return this;
		}
		setFromObject(object) {
			var geometry = object.geometry;
			if (object.isPoints || object.isLine) {
				var positions = new Float32BufferAttribute(geometry.vertices.length * 3, 3);
				var colors = new Float32BufferAttribute(geometry.colors.length * 3, 3);
				this.setAttribute("position", positions.copyVec3sArray(geometry.vertices));
				this.setAttribute("color", colors.copyColorsArray(geometry.colors));
				if (geometry.lineDistances && geometry.lineDistances.length === geometry.vertices.length) {
					var lineDistances = new Float32BufferAttribute(geometry.lineDistances.length, 1);
					this.setAttribute("lineDistance", lineDistances.copyArray(geometry.lineDistances));
				}
				if (geometry.boundingSphere !== null) this.boundingSphere = geometry.boundingSphere.clone();
				if (geometry.boundingBox !== null) this.boundingBox = geometry.boundingBox.clone();
			} else if (object.isMesh) {}
			return this;
		}
		setFromPoints(points) {
			var position = [];
			for (var i = 0, l = points.length; i < l; i++) {
				var point = points[i];
				position.push(point.x, point.y, point.z || 0);
			}
			this.setAttribute("position", new Float32BufferAttribute(position, 3));
			return this;
		}
		updateFromObject(object) {
			var geometry = object.geometry;
			if (object.isMesh) {
				var direct = geometry.__directGeometry;
				if (geometry.elementsNeedUpdate === true) {
					direct = void 0;
					geometry.elementsNeedUpdate = false;
				}
				direct.verticesNeedUpdate = geometry.verticesNeedUpdate;
				direct.normalsNeedUpdate = geometry.normalsNeedUpdate;
				direct.colorsNeedUpdate = geometry.colorsNeedUpdate;
				direct.uvsNeedUpdate = geometry.uvsNeedUpdate;
				direct.groupsNeedUpdate = geometry.groupsNeedUpdate;
				geometry.verticesNeedUpdate = false;
				geometry.normalsNeedUpdate = false;
				geometry.colorsNeedUpdate = false;
				geometry.uvsNeedUpdate = false;
				geometry.groupsNeedUpdate = false;
				geometry = direct;
			}
			var attribute;
			if (geometry.verticesNeedUpdate === true) {
				attribute = this.attributes.position;
				if (attribute !== void 0) {
					attribute.copyVec3sArray(geometry.vertices);
					attribute.needsUpdate = true;
				}
				geometry.verticesNeedUpdate = false;
			}
			if (geometry.normalsNeedUpdate === true) {
				attribute = this.attributes.normal;
				if (attribute !== void 0) {
					attribute.copyVec3sArray(geometry.normals);
					attribute.needsUpdate = true;
				}
				geometry.normalsNeedUpdate = false;
			}
			if (geometry.colorsNeedUpdate === true) {
				attribute = this.attributes.color;
				if (attribute !== void 0) {
					attribute.copyColorsArray(geometry.colors);
					attribute.needsUpdate = true;
				}
				geometry.colorsNeedUpdate = false;
			}
			if (geometry.uvsNeedUpdate) {
				attribute = this.attributes.uv;
				if (attribute !== void 0) {
					attribute.copyVec2sArray(geometry.uvs);
					attribute.needsUpdate = true;
				}
				geometry.uvsNeedUpdate = false;
			}
			if (geometry.lineDistancesNeedUpdate) {
				attribute = this.attributes.lineDistance;
				if (attribute !== void 0) {
					attribute.copyArray(geometry.lineDistances);
					attribute.needsUpdate = true;
				}
				geometry.lineDistancesNeedUpdate = false;
			}
			if (geometry.groupsNeedUpdate) {
				geometry.computeGroups(object.geometry);
				this.groups = geometry.groups;
				geometry.groupsNeedUpdate = false;
			}
			return this;
		}
		computeBoundingBox() {
			if (!this.boundingBox) this.boundingBox = new Box();
			var position = this.attributes.position;
			var morphAttributesPosition = this.morphAttributes.position;
			if (position) {
				this.boundingBox.setFromBufferAttribute(position);
				if (morphAttributesPosition) for (var i = 0, il = morphAttributesPosition.length; i < il; i++) {
					var morphAttribute = morphAttributesPosition[i];
					_box.setFromBufferAttribute(morphAttribute);
					if (this.morphTargetsRelative) {
						_vector.addVecs(this.boundingBox.min, _box.min);
						this.boundingBox.expandByPoint(_vector);
						_vector.addVecs(this.boundingBox.max, _box.max);
						this.boundingBox.expandByPoint(_vector);
					} else {
						this.boundingBox.expandByPoint(_box.min);
						this.boundingBox.expandByPoint(_box.max);
					}
				}
			} else this.boundingBox.makeEmpty();
			if (isNaN(this.boundingBox.min.x) || isNaN(this.boundingBox.min.y) || isNaN(this.boundingBox.min.z)) console.error("THREE.BufferGeometry.computeBoundingBox: Computed min/max have NaN values. The \"position\" attribute is likely to have NaN values.", this);
		}
		computeBoundingSphere() {
			if (!this.boundingSphere) this.boundingSphere = new Sphere();
			var position = this.attributes.position;
			var morphAttributesPosition = this.morphAttributes.position;
			if (position) {
				var center = this.boundingSphere.center;
				_box.setFromBufferAttribute(position);
				if (morphAttributesPosition) for (var i = 0, il = morphAttributesPosition.length; i < il; i++) {
					var morphAttribute = morphAttributesPosition[i];
					_boxMorphTargets.setFromBufferAttribute(morphAttribute);
					if (this.morphTargetsRelative) {
						_vector.addVecs(_box.min, _boxMorphTargets.min);
						_box.expandByPoint(_vector);
						_vector.addVecs(_box.max, _boxMorphTargets.max);
						_box.expandByPoint(_vector);
					} else {
						_box.expandByPoint(_boxMorphTargets.min);
						_box.expandByPoint(_boxMorphTargets.max);
					}
				}
				_box.getCenter(center);
				var maxRadiusSq = 0;
				for (var i = 0, il = position.count; i < il; i++) {
					_vector.fromBufferAttribute(position, i);
					maxRadiusSq = Math.max(maxRadiusSq, center.distanceToSquared(_vector));
				}
				if (morphAttributesPosition) for (var i = 0, il = morphAttributesPosition.length; i < il; i++) {
					var morphAttribute = morphAttributesPosition[i];
					var morphTargetsRelative = this.morphTargetsRelative;
					for (var j = 0, jl = morphAttribute.count; j < jl; j++) {
						_vector.fromBufferAttribute(morphAttribute, j);
						if (morphTargetsRelative) {
							_offset.fromBufferAttribute(position, j);
							_vector.add(_offset);
						}
						maxRadiusSq = Math.max(maxRadiusSq, center.distanceToSquared(_vector));
					}
				}
				this.boundingSphere.radius = Math.sqrt(maxRadiusSq);
				if (isNaN(this.boundingSphere.radius)) console.error("THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The \"position\" attribute is likely to have NaN values.", this);
			}
		}
		computeFaceNormals() {
			this.computeVertexNormals();
			return this;
		}
		computeVertexNormals() {
			var index = this.index;
			var attributes = this.attributes;
			if (attributes.position) {
				var positions = attributes.position.array;
				if (attributes.normal === void 0) this.setAttribute("normal", new BufferAttribute(new Float32Array(positions.length), 3));
				else {
					var array = attributes.normal.array;
					for (var i = 0, il = array.length; i < il; i++) array[i] = 0;
				}
				var normals = attributes.normal.array;
				var vA, vB, vC;
				var pA = new Vec3(), pB = new Vec3(), pC = new Vec3();
				var cb = new Vec3(), ab = new Vec3();
				if (index) {
					var indices = index.array;
					for (var i = 0, il = index.count; i < il; i += 3) {
						vA = indices[i + 0] * 3;
						vB = indices[i + 1] * 3;
						vC = indices[i + 2] * 3;
						pA.fromArray(positions, vA);
						pB.fromArray(positions, vB);
						pC.fromArray(positions, vC);
						cb.subVecs(pC, pB);
						ab.subVecs(pA, pB);
						cb.cross(ab);
						normals[vA] += cb.x;
						normals[vA + 1] += cb.y;
						normals[vA + 2] += cb.z;
						normals[vB] += cb.x;
						normals[vB + 1] += cb.y;
						normals[vB + 2] += cb.z;
						normals[vC] += cb.x;
						normals[vC + 1] += cb.y;
						normals[vC + 2] += cb.z;
					}
				} else for (var i = 0, il = positions.length; i < il; i += 9) {
					pA.fromArray(positions, i);
					pB.fromArray(positions, i + 3);
					pC.fromArray(positions, i + 6);
					cb.subVecs(pC, pB);
					ab.subVecs(pA, pB);
					cb.cross(ab);
					normals[i] = cb.x;
					normals[i + 1] = cb.y;
					normals[i + 2] = cb.z;
					normals[i + 3] = cb.x;
					normals[i + 4] = cb.y;
					normals[i + 5] = cb.z;
					normals[i + 6] = cb.x;
					normals[i + 7] = cb.y;
					normals[i + 8] = cb.z;
				}
				this.normalizeNormals();
				attributes.normal.needsUpdate = true;
			}
		}
		merge(geometry, offset) {
			if (!(geometry && geometry.isBufferGeometry)) {
				console.error("THREE.BufferGeometry.merge(): geometry not an instance of THREE.BufferGeometry.", geometry);
				return;
			}
			if (offset === void 0) {
				offset = 0;
				console.warn("THREE.BufferGeometry.merge(): Overwriting original geometry, starting at offset=0. Use BufferGeometryUtils.mergeBufferGeometries() for lossless merge.");
			}
			var attributes = this.attributes;
			for (var key in attributes) {
				if (geometry.attributes[key] === void 0) continue;
				var attributeArray1 = attributes[key].array;
				var attribute2 = geometry.attributes[key];
				var attributeArray2 = attribute2.array;
				var attributeOffset = attribute2.itemSize * offset;
				var length = Math.min(attributeArray2.length, attributeArray1.length - attributeOffset);
				for (var i = 0, j = attributeOffset; i < length; i++, j++) attributeArray1[j] = attributeArray2[i];
			}
			return this;
		}
		normalizeNormals() {
			var normals = this.attributes.normal;
			for (var i = 0, il = normals.count; i < il; i++) {
				_vector.x = normals.getX(i);
				_vector.y = normals.getY(i);
				_vector.z = normals.getZ(i);
				_vector.normalize();
				normals.setXYZ(i, _vector.x, _vector.y, _vector.z);
			}
		}
		toFlat() {
			var indices = this.index.array;
			var attributes = this.attributes;
			var geometry2 = new BufferGeometry();
			function convertBufferAttribute(attribute, indices) {
				var array = attribute.array;
				var itemSize = attribute.itemSize;
				var array2 = new array.constructor(indices.length * itemSize);
				var index = 0, index2 = 0;
				for (var i = 0, l = indices.length; i < l; i++) {
					index = indices[i] * itemSize;
					for (var j = 0; j < itemSize; j++) array2[index2++] = array[index++];
				}
				return new BufferAttribute(array2, itemSize);
			}
			for (var name in attributes) {
				var newAttribute = convertBufferAttribute(attributes[name], indices);
				geometry2.setAttribute(name, newAttribute);
			}
			const indices2 = indices.map((v, i) => i);
			geometry2.setIndex(indices2);
			return geometry2;
		}
		toNonIndexed() {
			function convertBufferAttribute(attribute, indices) {
				var array = attribute.array;
				var itemSize = attribute.itemSize;
				var array2 = new array.constructor(indices.length * itemSize);
				var index = 0, index2 = 0;
				for (var i = 0, l = indices.length; i < l; i++) {
					index = indices[i] * itemSize;
					for (var j = 0; j < itemSize; j++) array2[index2++] = array[index++];
				}
				return new BufferAttribute(array2, itemSize);
			}
			if (this.index === void 0) {
				console.warn("THREE.BufferGeometry.toNonIndexed(): Geometry is already non-indexed.");
				return this;
			}
			var geometry2 = new BufferGeometry();
			var indices = this.index.array;
			var attributes = this.attributes;
			for (var name in attributes) {
				var attribute = attributes[name];
				var newAttribute = convertBufferAttribute(attribute, indices);
				geometry2.setAttribute(name, newAttribute);
			}
			var morphAttributes = this.morphAttributes;
			for (name in morphAttributes) {
				var morphArray = [];
				var morphAttribute = morphAttributes[name];
				for (var i = 0, il = morphAttribute.length; i < il; i++) {
					var attribute = morphAttribute[i];
					var newAttribute = convertBufferAttribute(attribute, indices);
					morphArray.push(newAttribute);
				}
				geometry2.morphAttributes[name] = morphArray;
			}
			geometry2.morphTargetsRelative = this.morphTargetsRelative;
			var groups = this.groups;
			for (var i = 0, l = groups.length; i < l; i++) {
				var group = groups[i];
				geometry2.addGroup(group.start, group.count, group.materialIndex);
			}
			return geometry2;
		}
		toJSON() {
			var data = { metadata: {
				version: 4.5,
				type: "BufferGeometry",
				generator: "BufferGeometry.toJSON"
			} };
			if (this.name !== "") data.name = this.name;
			if (Object.keys(this.userData).length > 0) data.userData = this.userData;
			if (this.parameters !== void 0) {
				var parameters = this.parameters;
				for (var key in parameters) if (parameters[key] !== void 0) data[key] = parameters[key];
				return data;
			}
			data.data = { attributes: {} };
			var index = this.index;
			if (index) data.data.index = {
				type: index.array.constructor.name,
				array: Array.prototype.slice.call(index.array)
			};
			var attributes = this.attributes;
			for (var key in attributes) {
				var attribute = attributes[key];
				var attributeData = attribute.toJSON();
				if (attribute.name !== "") attributeData.name = attribute.name;
				data.data.attributes[key] = attributeData;
			}
			var morphAttributes = {};
			var hasMorphAttributes = false;
			for (var key in this.morphAttributes) {
				var attributeArray = this.morphAttributes[key];
				var array = [];
				for (var i = 0, il = attributeArray.length; i < il; i++) {
					var attribute = attributeArray[i];
					var attributeData = attribute.toJSON();
					if (attribute.name !== "") attributeData.name = attribute.name;
					array.push(attributeData);
				}
				if (array.length > 0) {
					morphAttributes[key] = array;
					hasMorphAttributes = true;
				}
			}
			if (hasMorphAttributes) {
				data.data.morphAttributes = morphAttributes;
				data.data.morphTargetsRelative = this.morphTargetsRelative;
			}
			var groups = this.groups;
			if (groups.length > 0) data.data.groups = JSON.parse(JSON.stringify(groups));
			var boundingSphere = this.boundingSphere;
			if (boundingSphere) data.data.boundingSphere = {
				center: boundingSphere.center.toArray(),
				radius: boundingSphere.radius
			};
			return data;
		}
		clone() {
			return new BufferGeometry().copy(this);
		}
		copy(source) {
			var name, i, l;
			this.attributes = {};
			this.morphAttributes = {};
			this.groups = [];
			this.name = source.name;
			var index = source.index;
			if (index) this.setIndex(index.clone());
			var attributes = source.attributes;
			for (name in attributes) {
				var attribute = attributes[name];
				this.setAttribute(name, attribute.clone());
			}
			var morphAttributes = source.morphAttributes;
			for (name in morphAttributes) {
				var array = [];
				var morphAttribute = morphAttributes[name];
				for (i = 0, l = morphAttribute.length; i < l; i++) array.push(morphAttribute[i].clone());
				this.morphAttributes[name] = array;
			}
			this.morphTargetsRelative = source.morphTargetsRelative;
			var groups = source.groups;
			for (i = 0, l = groups.length; i < l; i++) {
				var group = groups[i];
				this.addGroup(group.start, group.count, group.materialIndex);
			}
			var boundingBox = source.boundingBox;
			if (boundingBox) this.boundingBox = boundingBox.clone();
			var boundingSphere = source.boundingSphere;
			if (boundingSphere) this.boundingSphere = boundingSphere.clone();
			this.drawRange.start = source.drawRange.start;
			this.drawRange.count = source.drawRange.count;
			this.userData = structuredClone(source.userData);
			return this;
		}
	};
	// src/render/mesh.ts
	/**
	* 网格工具
	*/
	var MeshTool = class MeshTool {
		static indexable(obj, refIndexInfo = { index: 0 }, force = false) {
			if (obj instanceof Array) for (var i = 0; i < obj.length; i++) MeshTool.indexable(obj[i], refIndexInfo);
			else if (obj instanceof Object) {
				if (obj.index === void 0) obj.index = refIndexInfo.index++;
				else if (force) obj.index = refIndexInfo.index++;
			}
		}
		static triangListToBuffer(vertices, triangleList) {
			MeshTool.indexable(triangleList);
			const indices = [];
			forall(triangleList, (v) => {
				indices.push(v.index);
			});
			return MeshTool.toGeoBuffer(vertices, indices);
		}
		/**
		* 顶点纹理坐标所以转化为buffer数据
		* @param {Array<Verctor3|Number>} vertices
		* @param {Array<Number>} indices
		* @param {Array<Verctor2|Number>} uvs
		*/
		static toGeoBuffer(vertices, indices, uvs) {
			const geometry = new BufferGeometry();
			geometry.addAttribute("position", vertices, 3);
			geometry.addAttribute("uv", uvs || new Float32Array(geometry.getAttribute("position").array.length / 3 * 2), 2);
			geometry.setIndex(indices);
			return geometry;
		}
		/**
		* 三角剖分后转成几何体
		* 只考虑XY平面
		* @param {*} boundary
		* @param {*} hole
		* @param {*} options
		*/
		static trianglutionToGeometryBuffer(boundary, holes = [], options = { normal: Vec3.UnitZ }) {
			var triangles = triangulation(boundary, holes, options);
			var vertices = [...boundary, ...flat(holes)];
			var uvs = [];
			vertices.forEach((v) => {
				uvs.push(v.x, v.z);
			});
			return MeshTool.toGeoBuffer(vertices, triangles, uvs);
		}
	};
	// src/struct/3d/Capsule.ts
	var Capsule = class Capsule extends Segment {
		radius;
		/**
		* 胶囊体
		* @param {Point|Vec3} p0 点0
		* @param {Point|Vec3} p1 点1
		* @param {Number} radius  半径
		*/
		constructor(p0, p1, radius = 0) {
			super(p0, p1);
			this.radius = radius;
			this.set(p0, p1, radius);
		}
		copy(source) {
			super.copy(source);
			this.radius = source.radius;
			return this;
		}
		clone() {
			return new Capsule(this.p0, this.p1, this.radius);
		}
		set(p0, p1, radius = this.radius) {
			if (radius < 0 || !Number.isFinite(radius)) throw new RangeError("Radius must be finite and non-negative");
			super.set(p0, p1);
			this.radius = radius;
			return this;
		}
		distancePoint(point) {
			return reverseDistance(point.distanceCapsule(this));
		}
		distanceSphere(sphere) {
			return reverseDistance(sphere.distanceCapsule(this));
		}
		distanceCapsule(capsule) {
			return roundedDistance(super.distanceSegment(capsule), this.radius, capsule.radius);
		}
		distanceSegment(segment) {
			return roundedDistance(super.distanceSegment(segment), this.radius, 0);
		}
		distanceLine(line) {
			return reverseDistance(line.distanceCapsule(this));
		}
		distanceRay(ray) {
			return reverseDistance(ray.distanceCapsule(this));
		}
		distancePlane(plane) {
			return roundedDistance(super.distancePlane(plane), this.radius, 0);
		}
		distanceTriangle(triangle) {
			return roundedDistance(super.distanceTriangle(triangle), this.radius, 0);
		}
		containsPoint(point) {
			return point.distanceSegment(this).distance <= this.radius;
		}
		kind = "Capsule";
		distanceBox(box) {
			return reverseDistance(box.distanceCapsule(this));
		}
		distanceRectangle(rectangle) {
			return reverseDistance(roundedDistance(rectangle.distanceSegment(new Segment(this.p0, this.p1)), 0, this.radius));
		}
		toJSON() {
			return {
				kind: this.kind,
				vertices: this.toArray().map((p) => p.toArray()),
				radius: this.radius
			};
		}
	};
	// src/struct/3d/Disk.ts
	var Disk = class Disk {
		queryCurved(other, options = {}) {
			return diskDistance(this, other, options);
		}
		queryDistance(other, options = {}) {
			return distance(this, other, options);
		}
		center;
		normal;
		radius;
		w;
		constructor(center, radius, normal = Vec3.UnitY) {
			this.center = center.clone();
			this.normal = normal.clone().normalize();
			this.radius = radius || 0;
			this.w = -this.normal.dot(center);
			this.set(center, radius, normal);
		}
		area() {
			return Math.PI * this.radius * this.radius;
		}
		set(center, radius, normal = this.normal) {
			if (radius < 0 || !Number.isFinite(radius) || !Number.isFinite(normal.lengthSq()) || !normal.lengthSq() || ![
				center.x,
				center.y,
				center.z
			].every(Number.isFinite)) throw new RangeError("Disk requires non-negative radius and non-zero normal");
			this.center.copy(center);
			this.normal.copy(normal).normalize();
			this.radius = radius;
			this.w = -this.normal.dot(center);
			return this;
		}
		copy(source) {
			return this.set(source.center, source.radius, source.normal);
		}
		clone() {
			return new Disk(this.center, this.radius, this.normal);
		}
		distancePoint(point) {
			return reverseDistance(point.distanceDisk(this));
		}
		kind = "Disk";
		toJSON() {
			return {
				kind: this.kind,
				vertices: [this.center.toArray()],
				normal: this.normal.toArray(),
				radius: this.radius
			};
		}
	};
	function disk(center, radius, normal) {
		return new Disk(center, radius, normal);
	}
	// src/struct/3d/Frustum.ts
	var _sphere = new Sphere();
	/**
	* 视锥体
	*/
	var Frustum = class Frustum {
		planes = [
			new Plane(),
			new Plane(),
			new Plane(),
			new Plane(),
			new Plane(),
			new Plane()
		];
		constructor() {}
		get front() {
			return this.planes[0];
		}
		get back() {
			return this.planes[1];
		}
		get top() {
			return this.planes[2];
		}
		get bottom() {
			return this.planes[3];
		}
		get left() {
			return this.planes[4];
		}
		get right() {
			return this.planes[5];
		}
		/**
		* 从投影矩阵计算视锥体
		* @param m
		* @returns
		*/
		setFromProjectionMatrix(m) {
			const planes = this.planes;
			const me = m.elements;
			const me0 = me[0], me1 = me[1], me2 = me[2], me3 = me[3];
			const me4 = me[4], me5 = me[5], me6 = me[6], me7 = me[7];
			const me8 = me[8], me9 = me[9], me10 = me[10], me11 = me[11];
			const me12 = me[12], me13 = me[13], me14 = me[14], me15 = me[15];
			planes[0].setComponents(me3 + me2, me7 + me6, me11 + me10, me15 + me14).normalize();
			planes[1].setComponents(me3 - me2, me7 - me6, me11 - me10, me15 - me14).normalize();
			planes[2].setComponents(me3 - me1, me7 - me5, me11 - me9, me15 - me13).normalize();
			planes[3].setComponents(me3 + me1, me7 + me5, me11 + me9, me15 + me13).normalize();
			planes[4].setComponents(me3 + me0, me7 + me4, me11 + me8, me15 + me12).normalize();
			planes[5].setComponents(me3 - me0, me7 - me4, me11 - me8, me15 - me12).normalize();
			return this;
		}
		static fromProjectionMatrix(m) {
			return new Frustum().setFromProjectionMatrix(m);
		}
		/** fov is the vertical field of view in radians. OpenGL depth range [-1, 1]. */
		setFromPerspective(position, target, up, fov, aspect, near, far) {
			const direction = target.clone().sub(position);
			if (![
				...position.toArray(),
				...target.toArray(),
				...up.toArray(),
				fov,
				aspect,
				near,
				far
			].every(Number.isFinite) || fov <= 0 || fov >= Math.PI || aspect <= 0 || near <= 0 || far <= near || direction.lengthSq() === 0 || up.clone().cross(direction).lengthSq() === 0) throw new RangeError("Invalid perspective camera");
			const top = near * Math.tan(fov / 2);
			const world = new Mat4().lookAt(position, target, up).setPosition(position);
			const projection = new Mat4().makePerspective(-top * aspect, top * aspect, top, -top, near, far);
			return this.setFromProjectionMatrix(projection.multiply(world.invert()));
		}
		intersectsObject(geometry, mat) {
			if (!geometry.boundingSphere) geometry.computeBoundingSphere();
			_sphere.copy(geometry.boundingSphere).applyMat4(mat);
			return this.intersectsSphere(_sphere);
		}
		intersectsSphere(sphere) {
			const planes = this.planes;
			const center = sphere.center;
			const negRadius = -sphere.radius;
			for (let i = 0; i < 6; i++) if (planes[i].signedDistanceToPoint(center) < negRadius) return false;
			return true;
		}
		intersectsSphereComponents(cx, cy, cz, radius) {
			_sphere.setComponents(cx, cy, cz, radius);
			return this.intersectsSphere(_sphere);
		}
		containsPoint(point) {
			const planes = this.planes;
			for (let i = 0; i < 6; i++) if (planes[i].signedDistanceToPoint(point) < 0) return false;
			return true;
		}
		/** Clip a segment against all six half spaces. Returns independent endpoints, or null. */
		intersectSegment(segment) {
			if (segment.length !== 2) throw new RangeError("Expected two segment endpoints");
			const a = segment[0], b = segment[1];
			let enter = 0, exit = 1;
			for (const plane of this.planes) {
				const da = plane.signedDistanceToPoint(a), db = plane.signedDistanceToPoint(b);
				if (da < 0 && db < 0) return null;
				if (da < 0 !== db < 0) {
					const t = da / (da - db);
					if (da < 0) enter = Math.max(enter, t);
					else exit = Math.min(exit, t);
					if (enter > exit) return null;
				}
			}
			return [a.clone().lerp(b, enter), a.clone().lerp(b, exit)];
		}
		simpleIntersectVS(vs) {
			const res = [];
			if (vs.length === 1 && this.containsPoint(vs[0])) return [vs[0].clone()];
			for (let i = 1; i < vs.length; i++) {
				const clipped = this.intersectSegment([vs[i - 1], vs[i]]);
				if (!clipped) continue;
				for (const p of clipped) if (!res.length || p.distanceToSquared(res.at(-1)) > 1e-24) res.push(p);
			}
			return res;
		}
		copy(frustum) {
			this.planes.forEach((plane, i) => plane.copy(frustum.planes[i]));
			return this;
		}
		clone() {
			return new this.constructor().copy(this);
		}
	};
	// src/struct/3d/Line.ts
	var Line = class Line {
		origin;
		end;
		queryDistance(other, options = {}) {
			return distance(this, other, options);
		}
		direction;
		constructor(origin = v3(), end = v3()) {
			this.origin = origin;
			this.end = end;
			this.origin = origin.clone();
			this.end = end.clone();
			this.direction = this.end.clone().sub(this.origin).normalize();
		}
		set(origin, end) {
			origin = origin.clone();
			end = end.clone();
			this.origin.copy(origin);
			this.end.copy(end);
			this.direction.subVecs(end, origin).normalize();
			return this;
		}
		distancePoint(point) {
			return reverseDistance(point.distanceLine(this));
		}
		distanceSegment(segment) {
			return linearDistance(this.origin, this.direction, -1e400, 1e400, segment.p0, segment.p1.clone().sub(segment.p0), 0, 1);
		}
		/**
		* 直线到直线的距离
		* 参数与最近点顺序一致
		* @param  {Line} line
		*/
		distanceLine(line) {
			return linearDistance(this.origin, this.direction, -1e400, 1e400, line.origin, line.direction, -1e400, 1e400);
		}
		/**
		* 直线与射线的距离
		* @param {Ray} ray
		*/
		distanceRay(ray) {
			return linearDistance(this.origin, this.direction, -1e400, 1e400, ray.origin, ray.direction, 0, 1e400);
		}
		/**
		*
		* @param triangle
		*/
		distanceTriangle(triangle) {
			const result = linearTriangle(this.origin, this.direction, -1e400, 1e400, triangle);
			result.lineParameter = result.parameters[0];
			return result;
		}
		distancePolyline(polyline) {
			return polylineDistance(Array.isArray(polyline) ? polyline : polyline.array, (a, b) => this.distanceSegment(new Segment(a, b)));
		}
		/**
		* 线与平面相交
		* @param plane
		* @param result
		*/
		intersectPlane(plane, result = new Vec3()) {
			const denominator = plane.normal.dot(this.direction);
			if (denominator === 0) return Math.abs(plane.signedDistanceToPoint(this.origin)) < 1e-10 ? result.copy(this.origin) : void 0;
			return result.copy(this.direction).multiplyScalar(-(plane.normal.dot(this.origin) + plane.w) / denominator).add(this.origin);
		}
		distancePlane(plane) {
			return linearPlane(this.origin, this.direction, -1e400, 1e400, plane);
		}
		distanceSphere(sphere) {
			return roundedDistance(reverseDistance(sphere.center.distanceLine(this)), 0, sphere.radius);
		}
		distanceCapsule(capsule) {
			return roundedDistance(this.distanceSegment(capsule), 0, capsule.radius);
		}
		copy(source) {
			this.set(source.origin, source.end);
			return this;
		}
		clone() {
			return new Line(this.origin, this.end);
		}
		kind = "Line";
		distanceBox(box) {
			return linearBox(this.origin, this.direction, -1e400, 1e400, box);
		}
		distanceRectangle(rectangle) {
			return reverseDistance(rectangle.distanceLine(this));
		}
		toJSON() {
			return {
				kind: this.kind,
				vertices: [this.origin.toArray(), this.end.toArray()]
			};
		}
	};
	function line(start, end) {
		return new Line(start, end);
	}
	// src/struct/3d/Point.ts
	var Point = class Point extends Vec3 {
		constructor(_x = 0, _y = 0, _z = 0) {
			super(_x, _y, _z);
		}
		clone() {
			return new Point(this.x, this.y, this.z);
		}
	};
	// src/struct/3d/Ray.ts
	var Ray = class Ray {
		queryDistance(other, options = {}) {
			return distance(this, other, options);
		}
		origin;
		direction;
		constructor(origin, direction) {
			this.origin = origin.clone();
			this.direction = direction.clone().normalize();
		}
		/**
		* 射线到射线的距离
		* @param  {Ray} ray
		*/
		distanceRay(ray) {
			return linearDistance(this.origin, this.direction, 0, 1e400, ray.origin, ray.direction, 0, 1e400);
		}
		/**
		* 射线到线段的距离
		* @param segment
		*/
		distanceSegment(segment) {
			return linearDistance(this.origin, this.direction, 0, 1e400, segment.p0, segment.p1.clone().sub(segment.p0), 0, 1);
		}
		distanceTriangle(triangle) {
			const result = linearTriangle(this.origin, this.direction, 0, 1e400, triangle);
			result.rayParameter = result.parameters[0];
			return result;
		}
		/** @deprecated Use distancePolyline. */
		distancePloyline(polyline) {
			return this.distancePolyline(polyline);
		}
		distancePolyline(polyline) {
			return polylineDistance(Array.isArray(polyline) ? polyline : polyline.array, (a, b) => this.distanceSegment(new Segment(a, b)));
		}
		distancePoint(point) {
			return reverseDistance(point.distanceRay(this));
		}
		intersectPlane(plane, result = new Vec3()) {
			const denominator = plane.normal.dot(this.direction);
			if (denominator === 0) return Math.abs(plane.signedDistanceToPoint(this.origin)) < 1e-10 ? result.copy(this.origin) : void 0;
			const t = -(plane.normal.dot(this.origin) + plane.w) / denominator;
			return t >= 0 ? result.copy(this.direction).multiplyScalar(t).add(this.origin) : void 0;
		}
		distancePlane(plane) {
			return linearPlane(this.origin, this.direction, 0, 1e400, plane);
		}
		distanceSphere(sphere) {
			return roundedDistance(reverseDistance(sphere.center.distanceRay(this)), 0, sphere.radius);
		}
		distanceCapsule(capsule) {
			return roundedDistance(this.distanceSegment(capsule), 0, capsule.radius);
		}
		set(origin, direction) {
			this.origin.copy(origin);
			this.direction.copy(direction).normalize();
			return this;
		}
		copy(source) {
			return this.set(source.origin, source.direction);
		}
		clone() {
			return new Ray(this.origin, this.direction);
		}
		distanceLine(line) {
			return reverseDistance(line.distanceRay(this));
		}
		kind = "Ray";
		distanceBox(box) {
			return linearBox(this.origin, this.direction, 0, 1e400, box);
		}
		distanceRectangle(rectangle) {
			return reverseDistance(rectangle.distanceRay(this));
		}
		toJSON() {
			return {
				kind: this.kind,
				vertices: [this.origin.toArray(), this.direction.toArray()]
			};
		}
	};
	// src/struct/3d/Rectangle.ts
	var Rectangle = class Rectangle extends FixedVertices {
		constructor(a, b, c, d = a.clone().add(c).sub(b)) {
			super([
				a,
				b,
				c,
				d
			]);
		}
		set(a, b, c, d = a.clone().add(c).sub(b)) {
			[
				a,
				b,
				c,
				d
			].map((point) => point.clone()).forEach((point, i) => this[i].copy(point));
			return this;
		}
		get center() {
			return this[0].clone().add(this[2]).multiplyScalar(.5);
		}
		get axis() {
			return [this[1].clone().sub(this[0]).normalize(), this[3].clone().sub(this[0]).normalize()];
		}
		get extent() {
			return [this[0].distanceTo(this[1]) / 2, this[0].distanceTo(this[3]) / 2];
		}
		copy(source) {
			return this.set(source[0], source[1], source[2], source[3]);
		}
		clone() {
			return new Rectangle(this[0], this[1], this[2], this[3]);
		}
		distancePoint(point) {
			return reverseDistance(point.distanceRectangle(this));
		}
		query(query) {
			const a = query(new Triangle(this[0], this[1], this[2])), b = query(new Triangle(this[0], this[2], this[3]));
			const result = a.distanceSqr <= b.distanceSqr ? a : b;
			const local = result.closests[0].clone().sub(this.center);
			result.parameters[0] = [local.dot(this.axis[0]), local.dot(this.axis[1])];
			return result;
		}
		distanceLine(line) {
			return this.query((t) => reverseDistance(line.distanceTriangle(t)));
		}
		distanceRay(ray) {
			return this.query((t) => reverseDistance(ray.distanceTriangle(t)));
		}
		distanceSegment(segment) {
			return this.query((t) => reverseDistance(segment.distanceTriangle(t)));
		}
		distanceTriangle(triangle) {
			return this.query((t) => t.distanceTriangle(triangle));
		}
		distancePlane(plane) {
			return this.query((t) => t.distancePlane(plane));
		}
		distanceRectangle(rectangle) {
			return this.query((t) => reverseDistance(rectangle.distanceTriangle(t)));
		}
		kind = "Rectangle";
		toJSON() {
			return {
				kind: this.kind,
				vertices: this.toArray().map((p) => p.toArray())
			};
		}
	};
	// src/extends/geometryaid.ts
	function toGeometryBuffer(geo) {
		return new BufferGeometry().setFromGeometry(geo);
	}
	/**
	* shape 挤压后转几何体
	* @param {*} shape
	* @param {*} arg_path
	* @param {*} options
	*/
	function extrudeToGeometryBuffer(shape, arg_path, options) {
		return toGeometryBuffer(extrude_obsolete(shape, arg_path, options));
	}
	/**
	* 两个轮廓缝合
	* @param {*} shape
	* @param {*} arg_path
	* @param {*} options
	* @param {*} material
	*/
	function linkToGeometry(shape, shape1, axisPlane = "xy", shapeClose = false) {
		return toGeometryBuffer(linkSides({
			shapes: [shape, shape1],
			shapeClosed: shapeClose,
			orgShape: shape,
			axisPlane
		}));
	}
	/**
	* 多个轮廓缝合
	* @param shapes
	* @param isClose
	* @param material
	*/
	function linksToGeometry(shapes, pathClosed = true, shapeClosed = true) {
		return toGeometryBuffer(linkSides({
			shapes,
			shapeClosed,
			pathClosed,
			orgShape: shapes[0]
		}));
	}
	// src/struct/bsp.ts
	/**
	*
	*/
	var BSP = class BSP extends Tree {
		plane;
		constructor() {
			super(2);
		}
		/** Classify whole objects; straddling objects stay at the dividing node. */
		partition(plane, classify) {
			this.plane = plane.clone();
			const positive = new BSP(), negative = new BSP(), common = [];
			for (const value of this.items) {
				const side = classify(value, this.plane);
				if (!Number.isFinite(side)) throw new RangeError("Classification must be finite");
				if (side > 0) positive.add(value);
				else if (side < 0) negative.add(value);
				else common.push(value);
			}
			this.items.splice(0, this.items.length, ...common);
			this.children = [positive, negative];
			return this;
		}
		static fromPoints(points, leafSize = 16) {
			if (!Number.isSafeInteger(leafSize) || leafSize < 1 || points.some((p) => ![
				p.x,
				p.y,
				p.z
			].every(Number.isFinite))) throw new RangeError("Invalid BSP input");
			const build = (values, depth) => {
				const node = new BSP();
				values.forEach((p) => node.add(p));
				if (values.length <= leafSize) return node;
				const axis = [
					"x",
					"y",
					"z"
				][depth % 3], sorted = [...values].sort((a, b) => a[axis] - b[axis]), position = sorted[Math.floor(sorted.length / 2)], normal = axis === "x" ? Vec3.UnitX : axis === "y" ? Vec3.UnitY : Vec3.UnitZ;
				node.partition(Plane.setFromPointNormal(position, normal), (point, plane) => plane.signedDistanceToPoint(point));
				node.children = [build(node.pos.objects, depth + 1), build(node.neg.objects, depth + 1)];
				return node;
			};
			return build(points.map((p) => p.clone()), 0);
		}
		/** Visit the containing leaf plus every ancestor's straddling objects. */
		queryPoint(point) {
			if (!this.plane) return [...this.items];
			const side = this.plane.signedDistanceToPoint(point), child = this.children[side >= 0 ? 0 : 1];
			return [...this.items, ...child?.queryPoint(point) ?? []];
		}
		get pos() {
			return this.children[0];
		}
		get neg() {
			return this.children[1];
		}
		add(obj) {
			return super.add(obj);
		}
		remove(obj) {
			return super.remove(obj);
		}
		find(condition) {
			return super.find(condition);
		}
	};
	// src/struct/btree.ts
	/** Balanced binary search tree, rebuilt after edits. Equal keys retain duplicates. */
	var BTree = class extends Tree {
		compare;
		root;
		dirty = true;
		constructor(compare = (a, b) => a < b ? -1 : a > b ? 1 : 0) {
			super(2);
			this.compare = compare;
		}
		add(value) {
			super.add(value);
			this.dirty = true;
			return this;
		}
		remove(value) {
			const removed = super.remove(value);
			this.dirty ||= removed;
			return removed;
		}
		find(condition) {
			if (typeof condition === "function") return super.find(condition);
			if (this.dirty) {
				const sorted = [...this.objects].sort(this.compare);
				const create = (lo, hi) => {
					if (lo >= hi) return void 0;
					const mid = lo + hi >> 1;
					return {
						value: sorted[mid],
						left: create(lo, mid),
						right: create(mid + 1, hi)
					};
				};
				this.root = create(0, sorted.length);
				this.dirty = false;
			}
			const output = [];
			const visit = (node) => {
				if (!node) return;
				const order = this.compare(condition, node.value);
				if (order === 0) output.push(node.value);
				if (order <= 0) visit(node.left);
				if (order >= 0) visit(node.right);
			};
			visit(this.root);
			for (const child of this.children) if (child) output.push(...child.find(condition));
			return output;
		}
	};
	// src/struct/kdtree.ts
	/** Lazily rebuilt balanced 3D k-d tree. Coordinates are copied on insertion. */
	var KdTree = class extends Tree {
		root;
		dirty = true;
		constructor(points = []) {
			super(2);
			points.forEach((point) => this.add(point));
		}
		get size() {
			return this.items.length;
		}
		get objects() {
			return this.items.map((point) => point.clone());
		}
		add(point) {
			if (![
				point.x,
				point.y,
				point.z
			].every(Number.isFinite)) throw new RangeError("Coordinates must be finite");
			this.items.push(point.clone());
			this.dirty = true;
			return this;
		}
		remove(point) {
			const index = this.items.findIndex((value) => value.equals(point));
			if (index < 0) return false;
			this.items.splice(index, 1);
			this.dirty = true;
			return true;
		}
		find(condition) {
			const predicate = typeof condition === "function" ? condition : (point) => point.equals(condition);
			return super.find(predicate).map((point) => point.clone());
		}
		rebuild() {
			if (!this.dirty) return;
			const create = (points, depth) => {
				if (!points.length) return void 0;
				const axis = [
					"x",
					"y",
					"z"
				][depth % 3];
				points.sort((a, b) => a[axis] - b[axis]);
				const middle = points.length >> 1;
				return {
					point: points[middle],
					axis,
					left: create(points.slice(0, middle), depth + 1),
					right: create(points.slice(middle + 1), depth + 1)
				};
			};
			this.root = create([...this.items], 0);
			this.dirty = false;
		}
		nearest(point, count = 1) {
			if (!Number.isInteger(count) || count < 1) throw new RangeError("Count must be a positive integer");
			this.rebuild();
			const best = [];
			const visit = (node) => {
				if (!node) return;
				const squared = node.point.distanceToSquared(point);
				best.push({
					point: node.point,
					squared
				});
				best.sort((a, b) => a.squared - b.squared);
				if (best.length > count) best.pop();
				const delta = point[node.axis] - node.point[node.axis];
				visit(delta <= 0 ? node.left : node.right);
				if (best.length < count || delta * delta <= best[best.length - 1].squared) visit(delta <= 0 ? node.right : node.left);
			};
			visit(this.root);
			return best.map((entry) => entry.point.clone());
		}
		range(min, max) {
			this.rebuild();
			const output = [];
			const visit = (node) => {
				if (!node) return;
				if (node.point.x >= min.x && node.point.x <= max.x && node.point.y >= min.y && node.point.y <= max.y && node.point.z >= min.z && node.point.z <= max.z) output.push(node.point.clone());
				if (min[node.axis] <= node.point[node.axis]) visit(node.left);
				if (max[node.axis] >= node.point[node.axis]) visit(node.right);
			};
			visit(this.root);
			return output;
		}
	};
	// src/struct/quatTree.ts
	/** Balanced-by-subdivision XY quadtree, with lazy rebuilds after edits. */
	var QuadTree = class extends Tree {
		capacity;
		root;
		dirty = true;
		constructor(points = [], capacity = 16) {
			super(4);
			this.capacity = capacity;
			if (!Number.isInteger(capacity) || capacity < 1) throw new RangeError("Capacity must be positive");
			points.forEach((point) => this.add(point));
		}
		get size() {
			return this.items.length;
		}
		get objects() {
			return this.items.map((point) => point.clone());
		}
		add(point) {
			if (![
				point.x,
				point.y,
				point.z
			].every(Number.isFinite)) throw new RangeError("Coordinates must be finite");
			this.items.push(point.clone());
			this.dirty = true;
			return this;
		}
		remove(point) {
			const index = this.items.findIndex((p) => p.equals(point));
			if (index < 0) return false;
			this.items.splice(index, 1);
			this.dirty = true;
			return true;
		}
		find(condition) {
			const predicate = typeof condition === "function" ? condition : (point) => point.equals(condition);
			return super.find(predicate).map((point) => point.clone());
		}
		rebuild() {
			if (!this.dirty) return;
			const create = (points, depth) => {
				let minX = 1e400, minY = 1e400, maxX = -1e400, maxY = -1e400;
				for (const p of points) {
					minX = Math.min(minX, p.x);
					minY = Math.min(minY, p.y);
					maxX = Math.max(maxX, p.x);
					maxY = Math.max(maxY, p.y);
				}
				const cell = {
					minX,
					minY,
					maxX,
					maxY,
					points,
					children: []
				};
				if (points.length <= this.capacity || depth >= this.maxDepth || minX === maxX && minY === maxY) return cell;
				const x = (minX + maxX) / 2, y = (minY + maxY) / 2;
				const groups = [
					[],
					[],
					[],
					[]
				];
				for (const p of points) groups[(p.x > x ? 1 : 0) + (p.y > y ? 2 : 0)].push(p);
				cell.children = groups.filter((group) => group.length).map((group) => create(group, depth + 1));
				cell.points = [];
				return cell;
			};
			this.root = this.items.length ? create([...this.items], 0) : void 0;
			this.dirty = false;
		}
		range(min, max) {
			this.rebuild();
			const output = [];
			const visit = (cell) => {
				if (!cell || cell.maxX < min.x || cell.minX > max.x || cell.maxY < min.y || cell.minY > max.y) return;
				output.push(...cell.points.filter((p) => p.x >= min.x && p.x <= max.x && p.y >= min.y && p.y <= max.y).map((p) => p.clone()));
				cell.children.forEach(visit);
			};
			visit(this.root);
			return output;
		}
		nearest(point, count = 1) {
			if (!Number.isInteger(count) || count < 1) throw new RangeError("Count must be positive");
			this.rebuild();
			const best = [];
			const bound = (cell) => Math.max(cell.minX - point.x, 0, point.x - cell.maxX) ** 2 + Math.max(cell.minY - point.y, 0, point.y - cell.maxY) ** 2;
			const visit = (cell) => {
				if (!cell || best.length === count && bound(cell) > best[best.length - 1].squared) return;
				for (const p of cell.points) {
					best.push({
						point: p,
						squared: (p.x - point.x) ** 2 + (p.y - point.y) ** 2
					});
					best.sort((a, b) => a.squared - b.squared);
					if (best.length > count) best.pop();
				}
				[...cell.children].sort((a, b) => bound(a) - bound(b)).forEach(visit);
			};
			visit(this.root);
			return best.map((entry) => entry.point.clone());
		}
	};
	// src/struct/3d/Shape.ts
	var Shape = class Shape extends Polygon {
		kind = "Shape";
		holes;
		constructor(points = [], holes = [], normal = Vec3.UnitY) {
			super(points, normal);
			this.holes = holes.map((ring) => ring.map((p) => p.clone()));
		}
		triangulate() {
			return triangulation(this.array, this.holes);
		}
		toGeometry() {
			return {
				position: [this.array, ...this.holes].flat().flatMap((p) => [
					p.x,
					p.y,
					p.z
				]),
				index: this.triangulate()
			};
		}
		toBufferGeometry() {
			return new BufferGeometry().setFromGeometry(this.toGeometry());
		}
		clone() {
			return new Shape(this.array, this.holes, this.normal);
		}
		copy(source) {
			super.copy(source);
			this.holes = source.holes.map((ring) => ring.map((p) => p.clone()));
			return this;
		}
		containPoint(point, tolerance = 1e-8) {
			if (!super.containPoint(point, tolerance)) return false;
			for (const hole of this.holes) {
				if (hole.some((p, i) => point.distanceSegment(new Segment(p, hole[(i + 1) % hole.length])).distance <= tolerance)) return true;
				if (new Polygon(hole).containsPoint(point, tolerance)) return false;
			}
			return true;
		}
		queryCompound(other, options = {}) {
			return this.queryTriangles(other, options);
		}
		queryTriangles(other, options) {
			const mesh = this.toGeometry(), points = [this.array, ...this.holes].flat();
			let best;
			for (let i = 0; i < mesh.index.length; i += 3) {
				const r = new Triangle(points[mesh.index[i]], points[mesh.index[i + 1]], points[mesh.index[i + 2]]).queryDistance(other, options);
				if (!best || r.distance < best.distance) best = r;
			}
			if (!best) throw new RangeError("Shape requires a nondegenerate contour");
			return best;
		}
		distancePoint(point) {
			return this.queryTriangles(point, {});
		}
		toJSON() {
			return {
				...super.toJSON(),
				holes: this.holes.map((ring) => ring.map((p) => p.toArray()))
			};
		}
	};
	// src/alg/serialization.ts
	/** Restore owned geometry from plain data. Never trusts a serialized prototype. */
	function geometryFromJSON(data) {
		if (!data || !Array.isArray(data.vertices)) throw new RangeError("Geometry vertices are required");
		const vector = (value) => {
			if (!Array.isArray(value) || value.length !== 3 || !value.every(Number.isFinite)) throw new RangeError("Coordinates must be three finite numbers");
			return new Vec3(value[0], value[1], value[2]);
		};
		const points = data.vertices.map(vector);
		const count = (expected) => {
			if (points.length !== expected) throw new RangeError(`Expected ${expected} vertices`);
		};
		const number = (value) => {
			if (typeof value !== "number" || !Number.isFinite(value)) throw new RangeError("Expected a finite number");
			return value;
		};
		switch (data.kind) {
			case "Point":
				count(1);
				return new Point().copy(points[0]);
			case "Line":
				count(2);
				return new Line(points[0], points[1]);
			case "Ray":
				count(2);
				return new Ray(points[0], points[1]);
			case "Segment":
				count(2);
				return new Segment(points[0], points[1]);
			case "Triangle":
				count(3);
				return new Triangle(points[0], points[1], points[2]);
			case "Rectangle":
				count(4);
				return new Rectangle(points[0], points[1], points[2], points[3]);
			case "Plane":
				count(0);
				return new Plane(vector(data.normal), number(data.w));
			case "Circle":
				count(1);
				return new Circle(points[0], number(data.radius), number(data.startAngle), number(data.lengthAngle), vector(data.normal));
			case "Disk":
				count(1);
				return new Disk(points[0], number(data.radius), vector(data.normal));
			case "Sphere":
				count(1);
				return new Sphere(points[0], number(data.radius));
			case "Capsule":
				count(2);
				return new Capsule(points[0], points[1], number(data.radius));
			case "Box":
				if (data.empty) {
					count(0);
					return new Box();
				}
				count(2);
				return new Box(points[0], points[1]);
			case "Polyline": return new Polyline(points, vector(data.normal));
			case "Polygon": return new Polygon(points, vector(data.normal));
			case "Shape":
				if (!Array.isArray(data.holes)) throw new RangeError("Shape holes are required");
				return new Shape(points, data.holes.map((ring) => {
					if (!Array.isArray(ring)) throw new RangeError("Invalid hole contour");
					return ring.map(vector);
				}), vector(data.normal));
			default: throw new RangeError("Unknown geometry kind");
		}
	}
	// node_modules/decimal.js/decimal.mjs
	/*!
	*  decimal.js v10.6.0
	*  An arbitrary-precision Decimal type for JavaScript.
	*  https://github.com/MikeMcl/decimal.js
	*  Copyright (c) 2025 Michael Mclaughlin <M8ch88l@gmail.com>
	*  MIT Licence
	*/
	var EXP_LIMIT = 9e15;
	var MAX_DIGITS = 1e9;
	var NUMERALS = "0123456789abcdef";
	var LN10 = "2.3025850929940456840179914546843642076011014886287729760333279009675726096773524802359972050895982983419677840422862486334095254650828067566662873690987816894829072083255546808437998948262331985283935053089653777326288461633662222876982198867465436674744042432743651550489343149393914796194044002221051017141748003688084012647080685567743216228355220114804663715659121373450747856947683463616792101806445070648000277502684916746550586856935673420670581136429224554405758925724208241314695689016758940256776311356919292033376587141660230105703089634572075440370847469940168269282808481184289314848524948644871927809676271275775397027668605952496716674183485704422507197965004714951050492214776567636938662976979522110718264549734772662425709429322582798502585509785265383207606726317164309505995087807523710333101197857547331541421808427543863591778117054309827482385045648019095610299291824318237525357709750539565187697510374970888692180205189339507238539205144634197265287286965110862571492198849978748873771345686209167058";
	var PI$1 = "3.1415926535897932384626433832795028841971693993751058209749445923078164062862089986280348253421170679821480865132823066470938446095505822317253594081284811174502841027019385211055596446229489549303819644288109756659334461284756482337867831652712019091456485669234603486104543266482133936072602491412737245870066063155881748815209209628292540917153643678925903600113305305488204665213841469519415116094330572703657595919530921861173819326117931051185480744623799627495673518857527248912279381830119491298336733624406566430860213949463952247371907021798609437027705392171762931767523846748184676694051320005681271452635608277857713427577896091736371787214684409012249534301465495853710507922796892589235420199561121290219608640344181598136297747713099605187072113499999983729780499510597317328160963185950244594553469083026425223082533446850352619311881710100031378387528865875332083814206171776691473035982534904287554687311595628638823537875937519577818577805321712268066130019278766111959092164201989380952572010654858632789";
	var DEFAULTS = {
		precision: 20,
		rounding: 4,
		modulo: 1,
		toExpNeg: -7,
		toExpPos: 21,
		minE: -EXP_LIMIT,
		maxE: EXP_LIMIT,
		crypto: false
	};
	var inexact;
	var quadrant;
	var external = true;
	var decimalError = "[DecimalError] ";
	var invalidArgument = decimalError + "Invalid argument: ";
	var precisionLimitExceeded = decimalError + "Precision limit exceeded";
	var cryptoUnavailable = decimalError + "crypto unavailable";
	var tag = "[object Decimal]";
	var mathfloor = Math.floor;
	var mathpow = Math.pow;
	var isBinary = /^0b([01]+(\.[01]*)?|\.[01]+)(p[+-]?\d+)?$/i;
	var isHex = /^0x([0-9a-f]+(\.[0-9a-f]*)?|\.[0-9a-f]+)(p[+-]?\d+)?$/i;
	var isOctal = /^0o([0-7]+(\.[0-7]*)?|\.[0-7]+)(p[+-]?\d+)?$/i;
	var isDecimal = /^(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i;
	var BASE = 1e7;
	var LOG_BASE = 7;
	var MAX_SAFE_INTEGER = 0x1fffffffffffff;
	var LN10_PRECISION = LN10.length - 1;
	var PI_PRECISION = PI$1.length - 1;
	var P = { toStringTag: tag };
	P.absoluteValue = P.abs = function() {
		var x = new this.constructor(this);
		if (x.s < 0) x.s = 1;
		return finalise(x);
	};
	P.ceil = function() {
		return finalise(new this.constructor(this), this.e + 1, 2);
	};
	P.clampedTo = P.clamp = function(min, max) {
		var k, x = this, Ctor = x.constructor;
		min = new Ctor(min);
		max = new Ctor(max);
		if (!min.s || !max.s) return new Ctor(NaN);
		if (min.gt(max)) throw Error(invalidArgument + max);
		k = x.cmp(min);
		return k < 0 ? min : x.cmp(max) > 0 ? max : new Ctor(x);
	};
	P.comparedTo = P.cmp = function(y) {
		var i, j, xdL, ydL, x = this, xd = x.d, yd = (y = new x.constructor(y)).d, xs = x.s, ys = y.s;
		if (!xd || !yd) return !xs || !ys ? NaN : xs !== ys ? xs : xd === yd ? 0 : !xd ^ xs < 0 ? 1 : -1;
		if (!xd[0] || !yd[0]) return xd[0] ? xs : yd[0] ? -ys : 0;
		if (xs !== ys) return xs;
		if (x.e !== y.e) return x.e > y.e ^ xs < 0 ? 1 : -1;
		xdL = xd.length;
		ydL = yd.length;
		for (i = 0, j = xdL < ydL ? xdL : ydL; i < j; ++i) if (xd[i] !== yd[i]) return xd[i] > yd[i] ^ xs < 0 ? 1 : -1;
		return xdL === ydL ? 0 : xdL > ydL ^ xs < 0 ? 1 : -1;
	};
	P.cosine = P.cos = function() {
		var pr, rm, x = this, Ctor = x.constructor;
		if (!x.d) return new Ctor(NaN);
		if (!x.d[0]) return new Ctor(1);
		pr = Ctor.precision;
		rm = Ctor.rounding;
		Ctor.precision = pr + Math.max(x.e, x.sd()) + LOG_BASE;
		Ctor.rounding = 1;
		x = cosine(Ctor, toLessThanHalfPi(Ctor, x));
		Ctor.precision = pr;
		Ctor.rounding = rm;
		return finalise(quadrant == 2 || quadrant == 3 ? x.neg() : x, pr, rm, true);
	};
	P.cubeRoot = P.cbrt = function() {
		var e, m, n, r, rep, s, sd, t, t3, t3plusx, x = this, Ctor = x.constructor;
		if (!x.isFinite() || x.isZero()) return new Ctor(x);
		external = false;
		s = x.s * mathpow(x.s * x, 1 / 3);
		if (!s || Math.abs(s) == 1 / 0) {
			n = digitsToString(x.d);
			e = x.e;
			if (s = (e - n.length + 1) % 3) n += s == 1 || s == -2 ? "0" : "00";
			s = mathpow(n, 1 / 3);
			e = mathfloor((e + 1) / 3) - (e % 3 == (e < 0 ? -1 : 2));
			if (s == 1 / 0) n = "5e" + e;
			else {
				n = s.toExponential();
				n = n.slice(0, n.indexOf("e") + 1) + e;
			}
			r = new Ctor(n);
			r.s = x.s;
		} else r = new Ctor(s.toString());
		sd = (e = Ctor.precision) + 3;
		for (;;) {
			t = r;
			t3 = t.times(t).times(t);
			t3plusx = t3.plus(x);
			r = divide(t3plusx.plus(x).times(t), t3plusx.plus(t3), sd + 2, 1);
			if (digitsToString(t.d).slice(0, sd) === (n = digitsToString(r.d)).slice(0, sd)) {
				n = n.slice(sd - 3, sd + 1);
				if (n == "9999" || !rep && n == "4999") {
					if (!rep) {
						finalise(t, e + 1, 0);
						if (t.times(t).times(t).eq(x)) {
							r = t;
							break;
						}
					}
					sd += 4;
					rep = 1;
				} else {
					if (!+n || !+n.slice(1) && n.charAt(0) == "5") {
						finalise(r, e + 1, 1);
						m = !r.times(r).times(r).eq(x);
					}
					break;
				}
			}
		}
		external = true;
		return finalise(r, e, Ctor.rounding, m);
	};
	P.decimalPlaces = P.dp = function() {
		var w, d = this.d, n = NaN;
		if (d) {
			w = d.length - 1;
			n = (w - mathfloor(this.e / LOG_BASE)) * LOG_BASE;
			w = d[w];
			if (w) for (; w % 10 == 0; w /= 10) n--;
			if (n < 0) n = 0;
		}
		return n;
	};
	P.dividedBy = P.div = function(y) {
		return divide(this, new this.constructor(y));
	};
	P.dividedToIntegerBy = P.divToInt = function(y) {
		var x = this, Ctor = x.constructor;
		return finalise(divide(x, new Ctor(y), 0, 1, 1), Ctor.precision, Ctor.rounding);
	};
	P.equals = P.eq = function(y) {
		return this.cmp(y) === 0;
	};
	P.floor = function() {
		return finalise(new this.constructor(this), this.e + 1, 3);
	};
	P.greaterThan = P.gt = function(y) {
		return this.cmp(y) > 0;
	};
	P.greaterThanOrEqualTo = P.gte = function(y) {
		var k = this.cmp(y);
		return k == 1 || k === 0;
	};
	P.hyperbolicCosine = P.cosh = function() {
		var k, n, pr, rm, len, x = this, Ctor = x.constructor, one = new Ctor(1);
		if (!x.isFinite()) return new Ctor(x.s ? 1 / 0 : NaN);
		if (x.isZero()) return one;
		pr = Ctor.precision;
		rm = Ctor.rounding;
		Ctor.precision = pr + Math.max(x.e, x.sd()) + 4;
		Ctor.rounding = 1;
		len = x.d.length;
		if (len < 32) {
			k = Math.ceil(len / 3);
			n = (1 / tinyPow(4, k)).toString();
		} else {
			k = 16;
			n = "2.3283064365386962890625e-10";
		}
		x = taylorSeries(Ctor, 1, x.times(n), new Ctor(1), true);
		var cosh2_x, i = k, d8 = new Ctor(8);
		for (; i--;) {
			cosh2_x = x.times(x);
			x = one.minus(cosh2_x.times(d8.minus(cosh2_x.times(d8))));
		}
		return finalise(x, Ctor.precision = pr, Ctor.rounding = rm, true);
	};
	P.hyperbolicSine = P.sinh = function() {
		var k, pr, rm, len, x = this, Ctor = x.constructor;
		if (!x.isFinite() || x.isZero()) return new Ctor(x);
		pr = Ctor.precision;
		rm = Ctor.rounding;
		Ctor.precision = pr + Math.max(x.e, x.sd()) + 4;
		Ctor.rounding = 1;
		len = x.d.length;
		if (len < 3) x = taylorSeries(Ctor, 2, x, x, true);
		else {
			k = 1.4 * Math.sqrt(len);
			k = k > 16 ? 16 : k | 0;
			x = x.times(1 / tinyPow(5, k));
			x = taylorSeries(Ctor, 2, x, x, true);
			var sinh2_x, d5 = new Ctor(5), d16 = new Ctor(16), d20 = new Ctor(20);
			for (; k--;) {
				sinh2_x = x.times(x);
				x = x.times(d5.plus(sinh2_x.times(d16.times(sinh2_x).plus(d20))));
			}
		}
		Ctor.precision = pr;
		Ctor.rounding = rm;
		return finalise(x, pr, rm, true);
	};
	P.hyperbolicTangent = P.tanh = function() {
		var pr, rm, x = this, Ctor = x.constructor;
		if (!x.isFinite()) return new Ctor(x.s);
		if (x.isZero()) return new Ctor(x);
		pr = Ctor.precision;
		rm = Ctor.rounding;
		Ctor.precision = pr + 7;
		Ctor.rounding = 1;
		return divide(x.sinh(), x.cosh(), Ctor.precision = pr, Ctor.rounding = rm);
	};
	P.inverseCosine = P.acos = function() {
		var x = this, Ctor = x.constructor, k = x.abs().cmp(1), pr = Ctor.precision, rm = Ctor.rounding;
		if (k !== -1) return k === 0 ? x.isNeg() ? getPi(Ctor, pr, rm) : new Ctor(0) : new Ctor(NaN);
		if (x.isZero()) return getPi(Ctor, pr + 4, rm).times(.5);
		Ctor.precision = pr + 6;
		Ctor.rounding = 1;
		x = new Ctor(1).minus(x).div(x.plus(1)).sqrt().atan();
		Ctor.precision = pr;
		Ctor.rounding = rm;
		return x.times(2);
	};
	P.inverseHyperbolicCosine = P.acosh = function() {
		var pr, rm, x = this, Ctor = x.constructor;
		if (x.lte(1)) return new Ctor(x.eq(1) ? 0 : NaN);
		if (!x.isFinite()) return new Ctor(x);
		pr = Ctor.precision;
		rm = Ctor.rounding;
		Ctor.precision = pr + Math.max(Math.abs(x.e), x.sd()) + 4;
		Ctor.rounding = 1;
		external = false;
		x = x.times(x).minus(1).sqrt().plus(x);
		external = true;
		Ctor.precision = pr;
		Ctor.rounding = rm;
		return x.ln();
	};
	P.inverseHyperbolicSine = P.asinh = function() {
		var pr, rm, x = this, Ctor = x.constructor;
		if (!x.isFinite() || x.isZero()) return new Ctor(x);
		pr = Ctor.precision;
		rm = Ctor.rounding;
		Ctor.precision = pr + 2 * Math.max(Math.abs(x.e), x.sd()) + 6;
		Ctor.rounding = 1;
		external = false;
		x = x.times(x).plus(1).sqrt().plus(x);
		external = true;
		Ctor.precision = pr;
		Ctor.rounding = rm;
		return x.ln();
	};
	P.inverseHyperbolicTangent = P.atanh = function() {
		var pr, rm, wpr, xsd, x = this, Ctor = x.constructor;
		if (!x.isFinite()) return new Ctor(NaN);
		if (x.e >= 0) return new Ctor(x.abs().eq(1) ? x.s / 0 : x.isZero() ? x : NaN);
		pr = Ctor.precision;
		rm = Ctor.rounding;
		xsd = x.sd();
		if (Math.max(xsd, pr) < 2 * -x.e - 1) return finalise(new Ctor(x), pr, rm, true);
		Ctor.precision = wpr = xsd - x.e;
		x = divide(x.plus(1), new Ctor(1).minus(x), wpr + pr, 1);
		Ctor.precision = pr + 4;
		Ctor.rounding = 1;
		x = x.ln();
		Ctor.precision = pr;
		Ctor.rounding = rm;
		return x.times(.5);
	};
	P.inverseSine = P.asin = function() {
		var halfPi, k, pr, rm, x = this, Ctor = x.constructor;
		if (x.isZero()) return new Ctor(x);
		k = x.abs().cmp(1);
		pr = Ctor.precision;
		rm = Ctor.rounding;
		if (k !== -1) {
			if (k === 0) {
				halfPi = getPi(Ctor, pr + 4, rm).times(.5);
				halfPi.s = x.s;
				return halfPi;
			}
			return new Ctor(NaN);
		}
		Ctor.precision = pr + 6;
		Ctor.rounding = 1;
		x = x.div(new Ctor(1).minus(x.times(x)).sqrt().plus(1)).atan();
		Ctor.precision = pr;
		Ctor.rounding = rm;
		return x.times(2);
	};
	P.inverseTangent = P.atan = function() {
		var i, j, k, n, px, t, r, wpr, x2, x = this, Ctor = x.constructor, pr = Ctor.precision, rm = Ctor.rounding;
		if (!x.isFinite()) {
			if (!x.s) return new Ctor(NaN);
			if (pr + 4 <= PI_PRECISION) {
				r = getPi(Ctor, pr + 4, rm).times(.5);
				r.s = x.s;
				return r;
			}
		} else if (x.isZero()) return new Ctor(x);
		else if (x.abs().eq(1) && pr + 4 <= PI_PRECISION) {
			r = getPi(Ctor, pr + 4, rm).times(.25);
			r.s = x.s;
			return r;
		}
		Ctor.precision = wpr = pr + 10;
		Ctor.rounding = 1;
		k = Math.min(28, wpr / LOG_BASE + 2 | 0);
		for (i = k; i; --i) x = x.div(x.times(x).plus(1).sqrt().plus(1));
		external = false;
		j = Math.ceil(wpr / LOG_BASE);
		n = 1;
		x2 = x.times(x);
		r = new Ctor(x);
		px = x;
		for (; i !== -1;) {
			px = px.times(x2);
			t = r.minus(px.div(n += 2));
			px = px.times(x2);
			r = t.plus(px.div(n += 2));
			if (r.d[j] !== void 0) for (i = j; r.d[i] === t.d[i] && i--;);
		}
		if (k) r = r.times(2 << k - 1);
		external = true;
		return finalise(r, Ctor.precision = pr, Ctor.rounding = rm, true);
	};
	P.isFinite = function() {
		return !!this.d;
	};
	P.isInteger = P.isInt = function() {
		return !!this.d && mathfloor(this.e / LOG_BASE) > this.d.length - 2;
	};
	P.isNaN = function() {
		return !this.s;
	};
	P.isNegative = P.isNeg = function() {
		return this.s < 0;
	};
	P.isPositive = P.isPos = function() {
		return this.s > 0;
	};
	P.isZero = function() {
		return !!this.d && this.d[0] === 0;
	};
	P.lessThan = P.lt = function(y) {
		return this.cmp(y) < 0;
	};
	P.lessThanOrEqualTo = P.lte = function(y) {
		return this.cmp(y) < 1;
	};
	P.logarithm = P.log = function(base) {
		var isBase10, d, denominator, k, inf, num, sd, r, arg = this, Ctor = arg.constructor, pr = Ctor.precision, rm = Ctor.rounding, guard = 5;
		if (base == null) {
			base = new Ctor(10);
			isBase10 = true;
		} else {
			base = new Ctor(base);
			d = base.d;
			if (base.s < 0 || !d || !d[0] || base.eq(1)) return new Ctor(NaN);
			isBase10 = base.eq(10);
		}
		d = arg.d;
		if (arg.s < 0 || !d || !d[0] || arg.eq(1)) return new Ctor(d && !d[0] ? -1 / 0 : arg.s != 1 ? NaN : d ? 0 : 1 / 0);
		if (isBase10) {
			if (d.length > 1) inf = true;
			else {
				for (k = d[0]; k % 10 === 0;) k /= 10;
				inf = k !== 1;
			}
		}
		external = false;
		sd = pr + guard;
		num = naturalLogarithm(arg, sd);
		denominator = isBase10 ? getLn10(Ctor, sd + 10) : naturalLogarithm(base, sd);
		r = divide(num, denominator, sd, 1);
		if (checkRoundingDigits(r.d, k = pr, rm)) do {
			sd += 10;
			num = naturalLogarithm(arg, sd);
			denominator = isBase10 ? getLn10(Ctor, sd + 10) : naturalLogarithm(base, sd);
			r = divide(num, denominator, sd, 1);
			if (!inf) {
				if (+digitsToString(r.d).slice(k + 1, k + 15) + 1 == 1e14) r = finalise(r, pr + 1, 0);
				break;
			}
		} while (checkRoundingDigits(r.d, k += 10, rm));
		external = true;
		return finalise(r, pr, rm);
	};
	P.minus = P.sub = function(y) {
		var d, e, i, j, k, len, pr, rm, xd, xe, xLTy, yd, x = this, Ctor = x.constructor;
		y = new Ctor(y);
		if (!x.d || !y.d) {
			if (!x.s || !y.s) y = new Ctor(NaN);
			else if (x.d) y.s = -y.s;
			else y = new Ctor(y.d || x.s !== y.s ? x : NaN);
			return y;
		}
		if (x.s != y.s) {
			y.s = -y.s;
			return x.plus(y);
		}
		xd = x.d;
		yd = y.d;
		pr = Ctor.precision;
		rm = Ctor.rounding;
		if (!xd[0] || !yd[0]) {
			if (yd[0]) y.s = -y.s;
			else if (xd[0]) y = new Ctor(x);
			else return new Ctor(rm === 3 ? -0 : 0);
			return external ? finalise(y, pr, rm) : y;
		}
		e = mathfloor(y.e / LOG_BASE);
		xe = mathfloor(x.e / LOG_BASE);
		xd = xd.slice();
		k = xe - e;
		if (k) {
			xLTy = k < 0;
			if (xLTy) {
				d = xd;
				k = -k;
				len = yd.length;
			} else {
				d = yd;
				e = xe;
				len = xd.length;
			}
			i = Math.max(Math.ceil(pr / LOG_BASE), len) + 2;
			if (k > i) {
				k = i;
				d.length = 1;
			}
			d.reverse();
			for (i = k; i--;) d.push(0);
			d.reverse();
		} else {
			i = xd.length;
			len = yd.length;
			xLTy = i < len;
			if (xLTy) len = i;
			for (i = 0; i < len; i++) if (xd[i] != yd[i]) {
				xLTy = xd[i] < yd[i];
				break;
			}
			k = 0;
		}
		if (xLTy) {
			d = xd;
			xd = yd;
			yd = d;
			y.s = -y.s;
		}
		len = xd.length;
		for (i = yd.length - len; i > 0; --i) xd[len++] = 0;
		for (i = yd.length; i > k;) {
			if (xd[--i] < yd[i]) {
				for (j = i; j && xd[--j] === 0;) xd[j] = BASE - 1;
				--xd[j];
				xd[i] += BASE;
			}
			xd[i] -= yd[i];
		}
		for (; xd[--len] === 0;) xd.pop();
		for (; xd[0] === 0; xd.shift()) --e;
		if (!xd[0]) return new Ctor(rm === 3 ? -0 : 0);
		y.d = xd;
		y.e = getBase10Exponent(xd, e);
		return external ? finalise(y, pr, rm) : y;
	};
	P.modulo = P.mod = function(y) {
		var q, x = this, Ctor = x.constructor;
		y = new Ctor(y);
		if (!x.d || !y.s || y.d && !y.d[0]) return new Ctor(NaN);
		if (!y.d || x.d && !x.d[0]) return finalise(new Ctor(x), Ctor.precision, Ctor.rounding);
		external = false;
		if (Ctor.modulo == 9) {
			q = divide(x, y.abs(), 0, 3, 1);
			q.s *= y.s;
		} else q = divide(x, y, 0, Ctor.modulo, 1);
		q = q.times(y);
		external = true;
		return x.minus(q);
	};
	P.naturalExponential = P.exp = function() {
		return naturalExponential(this);
	};
	P.naturalLogarithm = P.ln = function() {
		return naturalLogarithm(this);
	};
	P.negated = P.neg = function() {
		var x = new this.constructor(this);
		x.s = -x.s;
		return finalise(x);
	};
	P.plus = P.add = function(y) {
		var carry, d, e, i, k, len, pr, rm, xd, yd, x = this, Ctor = x.constructor;
		y = new Ctor(y);
		if (!x.d || !y.d) {
			if (!x.s || !y.s) y = new Ctor(NaN);
			else if (!x.d) y = new Ctor(y.d || x.s === y.s ? x : NaN);
			return y;
		}
		if (x.s != y.s) {
			y.s = -y.s;
			return x.minus(y);
		}
		xd = x.d;
		yd = y.d;
		pr = Ctor.precision;
		rm = Ctor.rounding;
		if (!xd[0] || !yd[0]) {
			if (!yd[0]) y = new Ctor(x);
			return external ? finalise(y, pr, rm) : y;
		}
		k = mathfloor(x.e / LOG_BASE);
		e = mathfloor(y.e / LOG_BASE);
		xd = xd.slice();
		i = k - e;
		if (i) {
			if (i < 0) {
				d = xd;
				i = -i;
				len = yd.length;
			} else {
				d = yd;
				e = k;
				len = xd.length;
			}
			k = Math.ceil(pr / LOG_BASE);
			len = k > len ? k + 1 : len + 1;
			if (i > len) {
				i = len;
				d.length = 1;
			}
			d.reverse();
			for (; i--;) d.push(0);
			d.reverse();
		}
		len = xd.length;
		i = yd.length;
		if (len - i < 0) {
			i = len;
			d = yd;
			yd = xd;
			xd = d;
		}
		for (carry = 0; i;) {
			carry = (xd[--i] = xd[i] + yd[i] + carry) / BASE | 0;
			xd[i] %= BASE;
		}
		if (carry) {
			xd.unshift(carry);
			++e;
		}
		for (len = xd.length; xd[--len] == 0;) xd.pop();
		y.d = xd;
		y.e = getBase10Exponent(xd, e);
		return external ? finalise(y, pr, rm) : y;
	};
	P.precision = P.sd = function(z) {
		var k, x = this;
		if (z !== void 0 && z !== !!z && z !== 1 && z !== 0) throw Error(invalidArgument + z);
		if (x.d) {
			k = getPrecision(x.d);
			if (z && x.e + 1 > k) k = x.e + 1;
		} else k = NaN;
		return k;
	};
	P.round = function() {
		var x = this, Ctor = x.constructor;
		return finalise(new Ctor(x), x.e + 1, Ctor.rounding);
	};
	P.sine = P.sin = function() {
		var pr, rm, x = this, Ctor = x.constructor;
		if (!x.isFinite()) return new Ctor(NaN);
		if (x.isZero()) return new Ctor(x);
		pr = Ctor.precision;
		rm = Ctor.rounding;
		Ctor.precision = pr + Math.max(x.e, x.sd()) + LOG_BASE;
		Ctor.rounding = 1;
		x = sine(Ctor, toLessThanHalfPi(Ctor, x));
		Ctor.precision = pr;
		Ctor.rounding = rm;
		return finalise(quadrant > 2 ? x.neg() : x, pr, rm, true);
	};
	P.squareRoot = P.sqrt = function() {
		var m, n, sd, r, rep, t, x = this, d = x.d, e = x.e, s = x.s, Ctor = x.constructor;
		if (s !== 1 || !d || !d[0]) return new Ctor(!s || s < 0 && (!d || d[0]) ? NaN : d ? x : 1 / 0);
		external = false;
		s = Math.sqrt(+x);
		if (s == 0 || s == 1 / 0) {
			n = digitsToString(d);
			if ((n.length + e) % 2 == 0) n += "0";
			s = Math.sqrt(n);
			e = mathfloor((e + 1) / 2) - (e < 0 || e % 2);
			if (s == 1 / 0) n = "5e" + e;
			else {
				n = s.toExponential();
				n = n.slice(0, n.indexOf("e") + 1) + e;
			}
			r = new Ctor(n);
		} else r = new Ctor(s.toString());
		sd = (e = Ctor.precision) + 3;
		for (;;) {
			t = r;
			r = t.plus(divide(x, t, sd + 2, 1)).times(.5);
			if (digitsToString(t.d).slice(0, sd) === (n = digitsToString(r.d)).slice(0, sd)) {
				n = n.slice(sd - 3, sd + 1);
				if (n == "9999" || !rep && n == "4999") {
					if (!rep) {
						finalise(t, e + 1, 0);
						if (t.times(t).eq(x)) {
							r = t;
							break;
						}
					}
					sd += 4;
					rep = 1;
				} else {
					if (!+n || !+n.slice(1) && n.charAt(0) == "5") {
						finalise(r, e + 1, 1);
						m = !r.times(r).eq(x);
					}
					break;
				}
			}
		}
		external = true;
		return finalise(r, e, Ctor.rounding, m);
	};
	P.tangent = P.tan = function() {
		var pr, rm, x = this, Ctor = x.constructor;
		if (!x.isFinite()) return new Ctor(NaN);
		if (x.isZero()) return new Ctor(x);
		pr = Ctor.precision;
		rm = Ctor.rounding;
		Ctor.precision = pr + 10;
		Ctor.rounding = 1;
		x = x.sin();
		x.s = 1;
		x = divide(x, new Ctor(1).minus(x.times(x)).sqrt(), pr + 10, 0);
		Ctor.precision = pr;
		Ctor.rounding = rm;
		return finalise(quadrant == 2 || quadrant == 4 ? x.neg() : x, pr, rm, true);
	};
	P.times = P.mul = function(y) {
		var carry, e, i, k, r, rL, t, xdL, ydL, x = this, Ctor = x.constructor, xd = x.d, yd = (y = new Ctor(y)).d;
		y.s *= x.s;
		if (!xd || !xd[0] || !yd || !yd[0]) return new Ctor(!y.s || xd && !xd[0] && !yd || yd && !yd[0] && !xd ? NaN : !xd || !yd ? y.s / 0 : y.s * 0);
		e = mathfloor(x.e / LOG_BASE) + mathfloor(y.e / LOG_BASE);
		xdL = xd.length;
		ydL = yd.length;
		if (xdL < ydL) {
			r = xd;
			xd = yd;
			yd = r;
			rL = xdL;
			xdL = ydL;
			ydL = rL;
		}
		r = [];
		rL = xdL + ydL;
		for (i = rL; i--;) r.push(0);
		for (i = ydL; --i >= 0;) {
			carry = 0;
			for (k = xdL + i; k > i;) {
				t = r[k] + yd[i] * xd[k - i - 1] + carry;
				r[k--] = t % BASE | 0;
				carry = t / BASE | 0;
			}
			r[k] = (r[k] + carry) % BASE | 0;
		}
		for (; !r[--rL];) r.pop();
		if (carry) ++e;
		else r.shift();
		y.d = r;
		y.e = getBase10Exponent(r, e);
		return external ? finalise(y, Ctor.precision, Ctor.rounding) : y;
	};
	P.toBinary = function(sd, rm) {
		return toStringBinary(this, 2, sd, rm);
	};
	P.toDecimalPlaces = P.toDP = function(dp, rm) {
		var x = this, Ctor = x.constructor;
		x = new Ctor(x);
		if (dp === void 0) return x;
		checkInt32(dp, 0, MAX_DIGITS);
		if (rm === void 0) rm = Ctor.rounding;
		else checkInt32(rm, 0, 8);
		return finalise(x, dp + x.e + 1, rm);
	};
	P.toExponential = function(dp, rm) {
		var str, x = this, Ctor = x.constructor;
		if (dp === void 0) str = finiteToString(x, true);
		else {
			checkInt32(dp, 0, MAX_DIGITS);
			if (rm === void 0) rm = Ctor.rounding;
			else checkInt32(rm, 0, 8);
			x = finalise(new Ctor(x), dp + 1, rm);
			str = finiteToString(x, true, dp + 1);
		}
		return x.isNeg() && !x.isZero() ? "-" + str : str;
	};
	P.toFixed = function(dp, rm) {
		var str, y, x = this, Ctor = x.constructor;
		if (dp === void 0) str = finiteToString(x);
		else {
			checkInt32(dp, 0, MAX_DIGITS);
			if (rm === void 0) rm = Ctor.rounding;
			else checkInt32(rm, 0, 8);
			y = finalise(new Ctor(x), dp + x.e + 1, rm);
			str = finiteToString(y, false, dp + y.e + 1);
		}
		return x.isNeg() && !x.isZero() ? "-" + str : str;
	};
	P.toFraction = function(maxD) {
		var d, d0, d1, d2, e, k, n, n0, n1, pr, q, r, x = this, xd = x.d, Ctor = x.constructor;
		if (!xd) return new Ctor(x);
		n1 = d0 = new Ctor(1);
		d1 = n0 = new Ctor(0);
		d = new Ctor(d1);
		e = d.e = getPrecision(xd) - x.e - 1;
		k = e % LOG_BASE;
		d.d[0] = mathpow(10, k < 0 ? LOG_BASE + k : k);
		if (maxD == null) maxD = e > 0 ? d : n1;
		else {
			n = new Ctor(maxD);
			if (!n.isInt() || n.lt(n1)) throw Error(invalidArgument + n);
			maxD = n.gt(d) ? e > 0 ? d : n1 : n;
		}
		external = false;
		n = new Ctor(digitsToString(xd));
		pr = Ctor.precision;
		Ctor.precision = e = xd.length * LOG_BASE * 2;
		for (;;) {
			q = divide(n, d, 0, 1, 1);
			d2 = d0.plus(q.times(d1));
			if (d2.cmp(maxD) == 1) break;
			d0 = d1;
			d1 = d2;
			d2 = n1;
			n1 = n0.plus(q.times(d2));
			n0 = d2;
			d2 = d;
			d = n.minus(q.times(d2));
			n = d2;
		}
		d2 = divide(maxD.minus(d0), d1, 0, 1, 1);
		n0 = n0.plus(d2.times(n1));
		d0 = d0.plus(d2.times(d1));
		n0.s = n1.s = x.s;
		r = divide(n1, d1, e, 1).minus(x).abs().cmp(divide(n0, d0, e, 1).minus(x).abs()) < 1 ? [n1, d1] : [n0, d0];
		Ctor.precision = pr;
		external = true;
		return r;
	};
	P.toHexadecimal = P.toHex = function(sd, rm) {
		return toStringBinary(this, 16, sd, rm);
	};
	P.toNearest = function(y, rm) {
		var x = this, Ctor = x.constructor;
		x = new Ctor(x);
		if (y == null) {
			if (!x.d) return x;
			y = new Ctor(1);
			rm = Ctor.rounding;
		} else {
			y = new Ctor(y);
			if (rm === void 0) rm = Ctor.rounding;
			else checkInt32(rm, 0, 8);
			if (!x.d) return y.s ? x : y;
			if (!y.d) {
				if (y.s) y.s = x.s;
				return y;
			}
		}
		if (y.d[0]) {
			external = false;
			x = divide(x, y, 0, rm, 1).times(y);
			external = true;
			finalise(x);
		} else {
			y.s = x.s;
			x = y;
		}
		return x;
	};
	P.toNumber = function() {
		return +this;
	};
	P.toOctal = function(sd, rm) {
		return toStringBinary(this, 8, sd, rm);
	};
	P.toPower = P.pow = function(y) {
		var e, k, pr, r, rm, s, x = this, Ctor = x.constructor, yn = +(y = new Ctor(y));
		if (!x.d || !y.d || !x.d[0] || !y.d[0]) return new Ctor(mathpow(+x, yn));
		x = new Ctor(x);
		if (x.eq(1)) return x;
		pr = Ctor.precision;
		rm = Ctor.rounding;
		if (y.eq(1)) return finalise(x, pr, rm);
		e = mathfloor(y.e / LOG_BASE);
		if (e >= y.d.length - 1 && (k = yn < 0 ? -yn : yn) <= MAX_SAFE_INTEGER) {
			r = intPow(Ctor, x, k, pr);
			return y.s < 0 ? new Ctor(1).div(r) : finalise(r, pr, rm);
		}
		s = x.s;
		if (s < 0) {
			if (e < y.d.length - 1) return new Ctor(NaN);
			if ((y.d[e] & 1) == 0) s = 1;
			if (x.e == 0 && x.d[0] == 1 && x.d.length == 1) {
				x.s = s;
				return x;
			}
		}
		k = mathpow(+x, yn);
		e = k == 0 || !isFinite(k) ? mathfloor(yn * (Math.log("0." + digitsToString(x.d)) / Math.LN10 + x.e + 1)) : new Ctor(k + "").e;
		if (e > Ctor.maxE + 1 || e < Ctor.minE - 1) return new Ctor(e > 0 ? s / 0 : 0);
		external = false;
		Ctor.rounding = x.s = 1;
		k = Math.min(12, (e + "").length);
		r = naturalExponential(y.times(naturalLogarithm(x, pr + k)), pr);
		if (r.d) {
			r = finalise(r, pr + 5, 1);
			if (checkRoundingDigits(r.d, pr, rm)) {
				e = pr + 10;
				r = finalise(naturalExponential(y.times(naturalLogarithm(x, e + k)), e), e + 5, 1);
				if (+digitsToString(r.d).slice(pr + 1, pr + 15) + 1 == 1e14) r = finalise(r, pr + 1, 0);
			}
		}
		r.s = s;
		external = true;
		Ctor.rounding = rm;
		return finalise(r, pr, rm);
	};
	P.toPrecision = function(sd, rm) {
		var str, x = this, Ctor = x.constructor;
		if (sd === void 0) str = finiteToString(x, x.e <= Ctor.toExpNeg || x.e >= Ctor.toExpPos);
		else {
			checkInt32(sd, 1, MAX_DIGITS);
			if (rm === void 0) rm = Ctor.rounding;
			else checkInt32(rm, 0, 8);
			x = finalise(new Ctor(x), sd, rm);
			str = finiteToString(x, sd <= x.e || x.e <= Ctor.toExpNeg, sd);
		}
		return x.isNeg() && !x.isZero() ? "-" + str : str;
	};
	P.toSignificantDigits = P.toSD = function(sd, rm) {
		var x = this, Ctor = x.constructor;
		if (sd === void 0) {
			sd = Ctor.precision;
			rm = Ctor.rounding;
		} else {
			checkInt32(sd, 1, MAX_DIGITS);
			if (rm === void 0) rm = Ctor.rounding;
			else checkInt32(rm, 0, 8);
		}
		return finalise(new Ctor(x), sd, rm);
	};
	P.toString = function() {
		var x = this, Ctor = x.constructor, str = finiteToString(x, x.e <= Ctor.toExpNeg || x.e >= Ctor.toExpPos);
		return x.isNeg() && !x.isZero() ? "-" + str : str;
	};
	P.truncated = P.trunc = function() {
		return finalise(new this.constructor(this), this.e + 1, 1);
	};
	P.valueOf = P.toJSON = function() {
		var x = this, Ctor = x.constructor, str = finiteToString(x, x.e <= Ctor.toExpNeg || x.e >= Ctor.toExpPos);
		return x.isNeg() ? "-" + str : str;
	};
	function digitsToString(d) {
		var i, k, ws, indexOfLastWord = d.length - 1, str = "", w = d[0];
		if (indexOfLastWord > 0) {
			str += w;
			for (i = 1; i < indexOfLastWord; i++) {
				ws = d[i] + "";
				k = LOG_BASE - ws.length;
				if (k) str += getZeroString(k);
				str += ws;
			}
			w = d[i];
			ws = w + "";
			k = LOG_BASE - ws.length;
			if (k) str += getZeroString(k);
		} else if (w === 0) return "0";
		for (; w % 10 === 0;) w /= 10;
		return str + w;
	}
	function checkInt32(i, min, max) {
		if (i !== ~~i || i < min || i > max) throw Error(invalidArgument + i);
	}
	function checkRoundingDigits(d, i, rm, repeating) {
		var di, k = d[0], r, rd;
		for (; k >= 10; k /= 10) --i;
		if (--i < 0) {
			i += LOG_BASE;
			di = 0;
		} else {
			di = Math.ceil((i + 1) / LOG_BASE);
			i %= LOG_BASE;
		}
		k = mathpow(10, LOG_BASE - i);
		rd = d[di] % k | 0;
		if (repeating == null) {
			if (i < 3) {
				if (i == 0) rd = rd / 100 | 0;
				else if (i == 1) rd = rd / 10 | 0;
				r = rm < 4 && rd == 99999 || rm > 3 && rd == 49999 || rd == 5e4 || rd == 0;
			} else r = (rm < 4 && rd + 1 == k || rm > 3 && rd + 1 == k / 2) && (d[di + 1] / k / 100 | 0) == mathpow(10, i - 2) - 1 || (rd == k / 2 || rd == 0) && (d[di + 1] / k / 100 | 0) == 0;
		} else if (i < 4) {
			if (i == 0) rd = rd / 1e3 | 0;
			else if (i == 1) rd = rd / 100 | 0;
			else if (i == 2) rd = rd / 10 | 0;
			r = (repeating || rm < 4) && rd == 9999 || !repeating && rm > 3 && rd == 4999;
		} else r = ((repeating || rm < 4) && rd + 1 == k || !repeating && rm > 3 && rd + 1 == k / 2) && (d[di + 1] / k / 1e3 | 0) == mathpow(10, i - 3) - 1;
		return r;
	}
	function convertBase(str, baseIn, baseOut) {
		var j, arr = [0], arrL, i = 0, strL = str.length;
		for (; i < strL;) {
			for (arrL = arr.length; arrL--;) arr[arrL] *= baseIn;
			arr[0] += NUMERALS.indexOf(str.charAt(i++));
			for (j = 0; j < arr.length; j++) if (arr[j] > baseOut - 1) {
				if (arr[j + 1] === void 0) arr[j + 1] = 0;
				arr[j + 1] += arr[j] / baseOut | 0;
				arr[j] %= baseOut;
			}
		}
		return arr.reverse();
	}
	function cosine(Ctor, x) {
		var k, len, y;
		if (x.isZero()) return x;
		len = x.d.length;
		if (len < 32) {
			k = Math.ceil(len / 3);
			y = (1 / tinyPow(4, k)).toString();
		} else {
			k = 16;
			y = "2.3283064365386962890625e-10";
		}
		Ctor.precision += k;
		x = taylorSeries(Ctor, 1, x.times(y), new Ctor(1));
		for (var i = k; i--;) {
			var cos2x = x.times(x);
			x = cos2x.times(cos2x).minus(cos2x).times(8).plus(1);
		}
		Ctor.precision -= k;
		return x;
	}
	var divide = (function() {
		function multiplyInteger(x, k, base) {
			var temp, carry = 0, i = x.length;
			for (x = x.slice(); i--;) {
				temp = x[i] * k + carry;
				x[i] = temp % base | 0;
				carry = temp / base | 0;
			}
			if (carry) x.unshift(carry);
			return x;
		}
		function compare(a, b, aL, bL) {
			var i, r;
			if (aL != bL) r = aL > bL ? 1 : -1;
			else for (i = r = 0; i < aL; i++) if (a[i] != b[i]) {
				r = a[i] > b[i] ? 1 : -1;
				break;
			}
			return r;
		}
		function subtract(a, b, aL, base) {
			var i = 0;
			for (; aL--;) {
				a[aL] -= i;
				i = a[aL] < b[aL] ? 1 : 0;
				a[aL] = i * base + a[aL] - b[aL];
			}
			for (; !a[0] && a.length > 1;) a.shift();
		}
		return function(x, y, pr, rm, dp, base) {
			var cmp, e, i, k, logBase, more, prod, prodL, q, qd, rem, remL, rem0, sd, t, xi, xL, yd0, yL, yz, Ctor = x.constructor, sign = x.s == y.s ? 1 : -1, xd = x.d, yd = y.d;
			if (!xd || !xd[0] || !yd || !yd[0]) return new Ctor(!x.s || !y.s || (xd ? yd && xd[0] == yd[0] : !yd) ? NaN : xd && xd[0] == 0 || !yd ? sign * 0 : sign / 0);
			if (base) {
				logBase = 1;
				e = x.e - y.e;
			} else {
				base = BASE;
				logBase = LOG_BASE;
				e = mathfloor(x.e / logBase) - mathfloor(y.e / logBase);
			}
			yL = yd.length;
			xL = xd.length;
			q = new Ctor(sign);
			qd = q.d = [];
			for (i = 0; yd[i] == (xd[i] || 0); i++);
			if (yd[i] > (xd[i] || 0)) e--;
			if (pr == null) {
				sd = pr = Ctor.precision;
				rm = Ctor.rounding;
			} else if (dp) sd = pr + (x.e - y.e) + 1;
			else sd = pr;
			if (sd < 0) {
				qd.push(1);
				more = true;
			} else {
				sd = sd / logBase + 2 | 0;
				i = 0;
				if (yL == 1) {
					k = 0;
					yd = yd[0];
					sd++;
					for (; (i < xL || k) && sd--; i++) {
						t = k * base + (xd[i] || 0);
						qd[i] = t / yd | 0;
						k = t % yd | 0;
					}
					more = k || i < xL;
				} else {
					k = base / (yd[0] + 1) | 0;
					if (k > 1) {
						yd = multiplyInteger(yd, k, base);
						xd = multiplyInteger(xd, k, base);
						yL = yd.length;
						xL = xd.length;
					}
					xi = yL;
					rem = xd.slice(0, yL);
					remL = rem.length;
					for (; remL < yL;) rem[remL++] = 0;
					yz = yd.slice();
					yz.unshift(0);
					yd0 = yd[0];
					if (yd[1] >= base / 2) ++yd0;
					do {
						k = 0;
						cmp = compare(yd, rem, yL, remL);
						if (cmp < 0) {
							rem0 = rem[0];
							if (yL != remL) rem0 = rem0 * base + (rem[1] || 0);
							k = rem0 / yd0 | 0;
							if (k > 1) {
								if (k >= base) k = base - 1;
								prod = multiplyInteger(yd, k, base);
								prodL = prod.length;
								remL = rem.length;
								cmp = compare(prod, rem, prodL, remL);
								if (cmp == 1) {
									k--;
									subtract(prod, yL < prodL ? yz : yd, prodL, base);
								}
							} else {
								if (k == 0) cmp = k = 1;
								prod = yd.slice();
							}
							prodL = prod.length;
							if (prodL < remL) prod.unshift(0);
							subtract(rem, prod, remL, base);
							if (cmp == -1) {
								remL = rem.length;
								cmp = compare(yd, rem, yL, remL);
								if (cmp < 1) {
									k++;
									subtract(rem, yL < remL ? yz : yd, remL, base);
								}
							}
							remL = rem.length;
						} else if (cmp === 0) {
							k++;
							rem = [0];
						}
						qd[i++] = k;
						if (cmp && rem[0]) rem[remL++] = xd[xi] || 0;
						else {
							rem = [xd[xi]];
							remL = 1;
						}
					} while ((xi++ < xL || rem[0] !== void 0) && sd--);
					more = rem[0] !== void 0;
				}
				if (!qd[0]) qd.shift();
			}
			if (logBase == 1) {
				q.e = e;
				inexact = more;
			} else {
				for (i = 1, k = qd[0]; k >= 10; k /= 10) i++;
				q.e = i + e * logBase - 1;
				finalise(q, dp ? pr + q.e + 1 : pr, rm, more);
			}
			return q;
		};
	})();
	function finalise(x, sd, rm, isTruncated) {
		var digits, i, j, k, rd, roundUp, w, xd, xdi, Ctor = x.constructor;
		out: if (sd != null) {
			xd = x.d;
			if (!xd) return x;
			for (digits = 1, k = xd[0]; k >= 10; k /= 10) digits++;
			i = sd - digits;
			if (i < 0) {
				i += LOG_BASE;
				j = sd;
				w = xd[xdi = 0];
				rd = w / mathpow(10, digits - j - 1) % 10 | 0;
			} else {
				xdi = Math.ceil((i + 1) / LOG_BASE);
				k = xd.length;
				if (xdi >= k) {
					if (isTruncated) {
						for (; k++ <= xdi;) xd.push(0);
						w = rd = 0;
						digits = 1;
						i %= LOG_BASE;
						j = i - LOG_BASE + 1;
					} else break out;
				} else {
					w = k = xd[xdi];
					for (digits = 1; k >= 10; k /= 10) digits++;
					i %= LOG_BASE;
					j = i - LOG_BASE + digits;
					rd = j < 0 ? 0 : w / mathpow(10, digits - j - 1) % 10 | 0;
				}
			}
			isTruncated = isTruncated || sd < 0 || xd[xdi + 1] !== void 0 || (j < 0 ? w : w % mathpow(10, digits - j - 1));
			roundUp = rm < 4 ? (rd || isTruncated) && (rm == 0 || rm == (x.s < 0 ? 3 : 2)) : rd > 5 || rd == 5 && (rm == 4 || isTruncated || rm == 6 && (i > 0 ? j > 0 ? w / mathpow(10, digits - j) : 0 : xd[xdi - 1]) % 10 & 1 || rm == (x.s < 0 ? 8 : 7));
			if (sd < 1 || !xd[0]) {
				xd.length = 0;
				if (roundUp) {
					sd -= x.e + 1;
					xd[0] = mathpow(10, (LOG_BASE - sd % LOG_BASE) % LOG_BASE);
					x.e = -sd || 0;
				} else xd[0] = x.e = 0;
				return x;
			}
			if (i == 0) {
				xd.length = xdi;
				k = 1;
				xdi--;
			} else {
				xd.length = xdi + 1;
				k = mathpow(10, LOG_BASE - i);
				xd[xdi] = j > 0 ? (w / mathpow(10, digits - j) % mathpow(10, j) | 0) * k : 0;
			}
			if (roundUp) for (;;) if (xdi == 0) {
				for (i = 1, j = xd[0]; j >= 10; j /= 10) i++;
				j = xd[0] += k;
				for (k = 1; j >= 10; j /= 10) k++;
				if (i != k) {
					x.e++;
					if (xd[0] == BASE) xd[0] = 1;
				}
				break;
			} else {
				xd[xdi] += k;
				if (xd[xdi] != BASE) break;
				xd[xdi--] = 0;
				k = 1;
			}
			for (i = xd.length; xd[--i] === 0;) xd.pop();
		}
		if (external) {
			if (x.e > Ctor.maxE) {
				x.d = null;
				x.e = NaN;
			} else if (x.e < Ctor.minE) {
				x.e = 0;
				x.d = [0];
			}
		}
		return x;
	}
	function finiteToString(x, isExp, sd) {
		if (!x.isFinite()) return nonFiniteToString(x);
		var k, e = x.e, str = digitsToString(x.d), len = str.length;
		if (isExp) {
			if (sd && (k = sd - len) > 0) str = str.charAt(0) + "." + str.slice(1) + getZeroString(k);
			else if (len > 1) str = str.charAt(0) + "." + str.slice(1);
			str = str + (x.e < 0 ? "e" : "e+") + x.e;
		} else if (e < 0) {
			str = "0." + getZeroString(-e - 1) + str;
			if (sd && (k = sd - len) > 0) str += getZeroString(k);
		} else if (e >= len) {
			str += getZeroString(e + 1 - len);
			if (sd && (k = sd - e - 1) > 0) str = str + "." + getZeroString(k);
		} else {
			if ((k = e + 1) < len) str = str.slice(0, k) + "." + str.slice(k);
			if (sd && (k = sd - len) > 0) {
				if (e + 1 === len) str += ".";
				str += getZeroString(k);
			}
		}
		return str;
	}
	function getBase10Exponent(digits, e) {
		var w = digits[0];
		for (e *= LOG_BASE; w >= 10; w /= 10) e++;
		return e;
	}
	function getLn10(Ctor, sd, pr) {
		if (sd > LN10_PRECISION) {
			external = true;
			if (pr) Ctor.precision = pr;
			throw Error(precisionLimitExceeded);
		}
		return finalise(new Ctor(LN10), sd, 1, true);
	}
	function getPi(Ctor, sd, rm) {
		if (sd > PI_PRECISION) throw Error(precisionLimitExceeded);
		return finalise(new Ctor(PI$1), sd, rm, true);
	}
	function getPrecision(digits) {
		var w = digits.length - 1, len = w * LOG_BASE + 1;
		w = digits[w];
		if (w) {
			for (; w % 10 == 0; w /= 10) len--;
			for (w = digits[0]; w >= 10; w /= 10) len++;
		}
		return len;
	}
	function getZeroString(k) {
		var zs = "";
		for (; k--;) zs += "0";
		return zs;
	}
	function intPow(Ctor, x, n, pr) {
		var isTruncated, r = new Ctor(1), k = Math.ceil(pr / LOG_BASE + 4);
		external = false;
		for (;;) {
			if (n % 2) {
				r = r.times(x);
				if (truncate(r.d, k)) isTruncated = true;
			}
			n = mathfloor(n / 2);
			if (n === 0) {
				n = r.d.length - 1;
				if (isTruncated && r.d[n] === 0) ++r.d[n];
				break;
			}
			x = x.times(x);
			truncate(x.d, k);
		}
		external = true;
		return r;
	}
	function isOdd(n) {
		return n.d[n.d.length - 1] & 1;
	}
	function maxOrMin(Ctor, args, n) {
		var k, y, x = new Ctor(args[0]), i = 0;
		for (; ++i < args.length;) {
			y = new Ctor(args[i]);
			if (!y.s) {
				x = y;
				break;
			}
			k = x.cmp(y);
			if (k === n || k === 0 && x.s === n) x = y;
		}
		return x;
	}
	function naturalExponential(x, sd) {
		var denominator, guard, j, pow, sum, t, wpr, rep = 0, i = 0, k = 0, Ctor = x.constructor, rm = Ctor.rounding, pr = Ctor.precision;
		if (!x.d || !x.d[0] || x.e > 17) return new Ctor(x.d ? !x.d[0] ? 1 : x.s < 0 ? 0 : 1 / 0 : x.s ? x.s < 0 ? 0 : x : NaN);
		if (sd == null) {
			external = false;
			wpr = pr;
		} else wpr = sd;
		t = new Ctor(.03125);
		while (x.e > -2) {
			x = x.times(t);
			k += 5;
		}
		guard = Math.log(mathpow(2, k)) / Math.LN10 * 2 + 5 | 0;
		wpr += guard;
		denominator = pow = sum = new Ctor(1);
		Ctor.precision = wpr;
		for (;;) {
			pow = finalise(pow.times(x), wpr, 1);
			denominator = denominator.times(++i);
			t = sum.plus(divide(pow, denominator, wpr, 1));
			if (digitsToString(t.d).slice(0, wpr) === digitsToString(sum.d).slice(0, wpr)) {
				j = k;
				while (j--) sum = finalise(sum.times(sum), wpr, 1);
				if (sd == null) {
					if (rep < 3 && checkRoundingDigits(sum.d, wpr - guard, rm, rep)) {
						Ctor.precision = wpr += 10;
						denominator = pow = t = new Ctor(1);
						i = 0;
						rep++;
					} else return finalise(sum, Ctor.precision = pr, rm, external = true);
				} else {
					Ctor.precision = pr;
					return sum;
				}
			}
			sum = t;
		}
	}
	function naturalLogarithm(y, sd) {
		var c, c0, denominator, e, numerator, rep, sum, t, wpr, x1, x2, n = 1, guard = 10, x = y, xd = x.d, Ctor = x.constructor, rm = Ctor.rounding, pr = Ctor.precision;
		if (x.s < 0 || !xd || !xd[0] || !x.e && xd[0] == 1 && xd.length == 1) return new Ctor(xd && !xd[0] ? -1 / 0 : x.s != 1 ? NaN : xd ? 0 : x);
		if (sd == null) {
			external = false;
			wpr = pr;
		} else wpr = sd;
		Ctor.precision = wpr += guard;
		c = digitsToString(xd);
		c0 = c.charAt(0);
		if (Math.abs(e = x.e) < 15e14) {
			while (c0 < 7 && c0 != 1 || c0 == 1 && c.charAt(1) > 3) {
				x = x.times(y);
				c = digitsToString(x.d);
				c0 = c.charAt(0);
				n++;
			}
			e = x.e;
			if (c0 > 1) {
				x = new Ctor("0." + c);
				e++;
			} else x = new Ctor(c0 + "." + c.slice(1));
		} else {
			t = getLn10(Ctor, wpr + 2, pr).times(e + "");
			x = naturalLogarithm(new Ctor(c0 + "." + c.slice(1)), wpr - guard).plus(t);
			Ctor.precision = pr;
			return sd == null ? finalise(x, pr, rm, external = true) : x;
		}
		x1 = x;
		sum = numerator = x = divide(x.minus(1), x.plus(1), wpr, 1);
		x2 = finalise(x.times(x), wpr, 1);
		denominator = 3;
		for (;;) {
			numerator = finalise(numerator.times(x2), wpr, 1);
			t = sum.plus(divide(numerator, new Ctor(denominator), wpr, 1));
			if (digitsToString(t.d).slice(0, wpr) === digitsToString(sum.d).slice(0, wpr)) {
				sum = sum.times(2);
				if (e !== 0) sum = sum.plus(getLn10(Ctor, wpr + 2, pr).times(e + ""));
				sum = divide(sum, new Ctor(n), wpr, 1);
				if (sd == null) {
					if (checkRoundingDigits(sum.d, wpr - guard, rm, rep)) {
						Ctor.precision = wpr += guard;
						t = numerator = x = divide(x1.minus(1), x1.plus(1), wpr, 1);
						x2 = finalise(x.times(x), wpr, 1);
						denominator = rep = 1;
					} else return finalise(sum, Ctor.precision = pr, rm, external = true);
				} else {
					Ctor.precision = pr;
					return sum;
				}
			}
			sum = t;
			denominator += 2;
		}
	}
	function nonFiniteToString(x) {
		return String(x.s * x.s / 0);
	}
	function parseDecimal(x, str) {
		var e, i, len;
		if ((e = str.indexOf(".")) > -1) str = str.replace(".", "");
		if ((i = str.search(/e/i)) > 0) {
			if (e < 0) e = i;
			e += +str.slice(i + 1);
			str = str.substring(0, i);
		} else if (e < 0) e = str.length;
		for (i = 0; str.charCodeAt(i) === 48; i++);
		for (len = str.length; str.charCodeAt(len - 1) === 48; --len);
		str = str.slice(i, len);
		if (str) {
			len -= i;
			x.e = e = e - i - 1;
			x.d = [];
			i = (e + 1) % LOG_BASE;
			if (e < 0) i += LOG_BASE;
			if (i < len) {
				if (i) x.d.push(+str.slice(0, i));
				for (len -= LOG_BASE; i < len;) x.d.push(+str.slice(i, i += LOG_BASE));
				str = str.slice(i);
				i = LOG_BASE - str.length;
			} else i -= len;
			for (; i--;) str += "0";
			x.d.push(+str);
			if (external) {
				if (x.e > x.constructor.maxE) {
					x.d = null;
					x.e = NaN;
				} else if (x.e < x.constructor.minE) {
					x.e = 0;
					x.d = [0];
				}
			}
		} else {
			x.e = 0;
			x.d = [0];
		}
		return x;
	}
	function parseOther(x, str) {
		var base, Ctor, divisor, i, isFloat, len, p, xd, xe;
		if (str.indexOf("_") > -1) {
			str = str.replace(/(\d)_(?=\d)/g, "$1");
			if (isDecimal.test(str)) return parseDecimal(x, str);
		} else if (str === "Infinity" || str === "NaN") {
			if (!+str) x.s = NaN;
			x.e = NaN;
			x.d = null;
			return x;
		}
		if (isHex.test(str)) {
			base = 16;
			str = str.toLowerCase();
		} else if (isBinary.test(str)) base = 2;
		else if (isOctal.test(str)) base = 8;
		else throw Error(invalidArgument + str);
		i = str.search(/p/i);
		if (i > 0) {
			p = +str.slice(i + 1);
			str = str.substring(2, i);
		} else str = str.slice(2);
		i = str.indexOf(".");
		isFloat = i >= 0;
		Ctor = x.constructor;
		if (isFloat) {
			str = str.replace(".", "");
			len = str.length;
			i = len - i;
			divisor = intPow(Ctor, new Ctor(base), i, i * 2);
		}
		xd = convertBase(str, base, BASE);
		xe = xd.length - 1;
		for (i = xe; xd[i] === 0; --i) xd.pop();
		if (i < 0) return new Ctor(x.s * 0);
		x.e = getBase10Exponent(xd, xe);
		x.d = xd;
		external = false;
		if (isFloat) x = divide(x, divisor, len * 4);
		if (p) x = x.times(Math.abs(p) < 54 ? mathpow(2, p) : Decimal.pow(2, p));
		external = true;
		return x;
	}
	function sine(Ctor, x) {
		var k, len = x.d.length;
		if (len < 3) return x.isZero() ? x : taylorSeries(Ctor, 2, x, x);
		k = 1.4 * Math.sqrt(len);
		k = k > 16 ? 16 : k | 0;
		x = x.times(1 / tinyPow(5, k));
		x = taylorSeries(Ctor, 2, x, x);
		var sin2_x, d5 = new Ctor(5), d16 = new Ctor(16), d20 = new Ctor(20);
		for (; k--;) {
			sin2_x = x.times(x);
			x = x.times(d5.plus(sin2_x.times(d16.times(sin2_x).minus(d20))));
		}
		return x;
	}
	function taylorSeries(Ctor, n, x, y, isHyperbolic) {
		var j, t, u, x2, i = 1, pr = Ctor.precision, k = Math.ceil(pr / LOG_BASE);
		external = false;
		x2 = x.times(x);
		u = new Ctor(y);
		for (;;) {
			t = divide(u.times(x2), new Ctor(n++ * n++), pr, 1);
			u = isHyperbolic ? y.plus(t) : y.minus(t);
			y = divide(t.times(x2), new Ctor(n++ * n++), pr, 1);
			t = u.plus(y);
			if (t.d[k] !== void 0) {
				for (j = k; t.d[j] === u.d[j] && j--;);
				if (j == -1) break;
			}
			j = u;
			u = y;
			y = t;
			t = j;
			i++;
		}
		external = true;
		t.d.length = k + 1;
		return t;
	}
	function tinyPow(b, e) {
		var n = b;
		while (--e) n *= b;
		return n;
	}
	function toLessThanHalfPi(Ctor, x) {
		var t, isNeg = x.s < 0, pi = getPi(Ctor, Ctor.precision, 1), halfPi = pi.times(.5);
		x = x.abs();
		if (x.lte(halfPi)) {
			quadrant = isNeg ? 4 : 1;
			return x;
		}
		t = x.divToInt(pi);
		if (t.isZero()) quadrant = isNeg ? 3 : 2;
		else {
			x = x.minus(t.times(pi));
			if (x.lte(halfPi)) {
				quadrant = isOdd(t) ? isNeg ? 2 : 3 : isNeg ? 4 : 1;
				return x;
			}
			quadrant = isOdd(t) ? isNeg ? 1 : 4 : isNeg ? 3 : 2;
		}
		return x.minus(pi).abs();
	}
	function toStringBinary(x, baseOut, sd, rm) {
		var base, e, i, k, len, roundUp, str, xd, y, Ctor = x.constructor, isExp = sd !== void 0;
		if (isExp) {
			checkInt32(sd, 1, MAX_DIGITS);
			if (rm === void 0) rm = Ctor.rounding;
			else checkInt32(rm, 0, 8);
		} else {
			sd = Ctor.precision;
			rm = Ctor.rounding;
		}
		if (!x.isFinite()) str = nonFiniteToString(x);
		else {
			str = finiteToString(x);
			i = str.indexOf(".");
			if (isExp) {
				base = 2;
				if (baseOut == 16) sd = sd * 4 - 3;
				else if (baseOut == 8) sd = sd * 3 - 2;
			} else base = baseOut;
			if (i >= 0) {
				str = str.replace(".", "");
				y = new Ctor(1);
				y.e = str.length - i;
				y.d = convertBase(finiteToString(y), 10, base);
				y.e = y.d.length;
			}
			xd = convertBase(str, 10, base);
			e = len = xd.length;
			for (; xd[--len] == 0;) xd.pop();
			if (!xd[0]) str = isExp ? "0p+0" : "0";
			else {
				if (i < 0) e--;
				else {
					x = new Ctor(x);
					x.d = xd;
					x.e = e;
					x = divide(x, y, sd, rm, 0, base);
					xd = x.d;
					e = x.e;
					roundUp = inexact;
				}
				i = xd[sd];
				k = base / 2;
				roundUp = roundUp || xd[sd + 1] !== void 0;
				roundUp = rm < 4 ? (i !== void 0 || roundUp) && (rm === 0 || rm === (x.s < 0 ? 3 : 2)) : i > k || i === k && (rm === 4 || roundUp || rm === 6 && xd[sd - 1] & 1 || rm === (x.s < 0 ? 8 : 7));
				xd.length = sd;
				if (roundUp) for (; ++xd[--sd] > base - 1;) {
					xd[sd] = 0;
					if (!sd) {
						++e;
						xd.unshift(1);
					}
				}
				for (len = xd.length; !xd[len - 1]; --len);
				for (i = 0, str = ""; i < len; i++) str += NUMERALS.charAt(xd[i]);
				if (isExp) {
					if (len > 1) {
						if (baseOut == 16 || baseOut == 8) {
							i = baseOut == 16 ? 4 : 3;
							for (--len; len % i; len++) str += "0";
							xd = convertBase(str, base, baseOut);
							for (len = xd.length; !xd[len - 1]; --len);
							for (i = 1, str = "1."; i < len; i++) str += NUMERALS.charAt(xd[i]);
						} else str = str.charAt(0) + "." + str.slice(1);
					}
					str = str + (e < 0 ? "p" : "p+") + e;
				} else if (e < 0) {
					for (; ++e;) str = "0" + str;
					str = "0." + str;
				} else if (++e > len) for (e -= len; e--;) str += "0";
				else if (e < len) str = str.slice(0, e) + "." + str.slice(e);
			}
			str = (baseOut == 16 ? "0x" : baseOut == 2 ? "0b" : baseOut == 8 ? "0o" : "") + str;
		}
		return x.s < 0 ? "-" + str : str;
	}
	function truncate(arr, len) {
		if (arr.length > len) {
			arr.length = len;
			return true;
		}
	}
	function abs(x) {
		return new this(x).abs();
	}
	function acos(x) {
		return new this(x).acos();
	}
	function acosh(x) {
		return new this(x).acosh();
	}
	function add(x, y) {
		return new this(x).plus(y);
	}
	function asin(x) {
		return new this(x).asin();
	}
	function asinh(x) {
		return new this(x).asinh();
	}
	function atan(x) {
		return new this(x).atan();
	}
	function atanh(x) {
		return new this(x).atanh();
	}
	function atan2(y, x) {
		y = new this(y);
		x = new this(x);
		var r, pr = this.precision, rm = this.rounding, wpr = pr + 4;
		if (!y.s || !x.s) r = new this(NaN);
		else if (!y.d && !x.d) {
			r = getPi(this, wpr, 1).times(x.s > 0 ? .25 : .75);
			r.s = y.s;
		} else if (!x.d || y.isZero()) {
			r = x.s < 0 ? getPi(this, pr, rm) : new this(0);
			r.s = y.s;
		} else if (!y.d || x.isZero()) {
			r = getPi(this, wpr, 1).times(.5);
			r.s = y.s;
		} else if (x.s < 0) {
			this.precision = wpr;
			this.rounding = 1;
			r = this.atan(divide(y, x, wpr, 1));
			x = getPi(this, wpr, 1);
			this.precision = pr;
			this.rounding = rm;
			r = y.s < 0 ? r.minus(x) : r.plus(x);
		} else r = this.atan(divide(y, x, wpr, 1));
		return r;
	}
	function cbrt(x) {
		return new this(x).cbrt();
	}
	function ceil(x) {
		return finalise(x = new this(x), x.e + 1, 2);
	}
	function clamp$1(x, min, max) {
		return new this(x).clamp(min, max);
	}
	function config(obj) {
		if (!obj || typeof obj !== "object") throw Error(decimalError + "Object expected");
		var i, p, v, useDefaults = obj.defaults === true, ps = [
			"precision",
			1,
			MAX_DIGITS,
			"rounding",
			0,
			8,
			"toExpNeg",
			-EXP_LIMIT,
			0,
			"toExpPos",
			0,
			EXP_LIMIT,
			"maxE",
			0,
			EXP_LIMIT,
			"minE",
			-EXP_LIMIT,
			0,
			"modulo",
			0,
			9
		];
		for (i = 0; i < ps.length; i += 3) {
			if (p = ps[i], useDefaults) this[p] = DEFAULTS[p];
			if ((v = obj[p]) !== void 0) {
				if (mathfloor(v) === v && v >= ps[i + 1] && v <= ps[i + 2]) this[p] = v;
				else throw Error(invalidArgument + p + ": " + v);
			}
		}
		if (p = "crypto", useDefaults) this[p] = DEFAULTS[p];
		if ((v = obj[p]) !== void 0) {
			if (v === true || v === false || v === 0 || v === 1) {
				if (v) {
					if (typeof crypto != "undefined" && crypto && (crypto.getRandomValues || crypto.randomBytes)) this[p] = true;
					else throw Error(cryptoUnavailable);
				} else this[p] = false;
			} else throw Error(invalidArgument + p + ": " + v);
		}
		return this;
	}
	function cos(x) {
		return new this(x).cos();
	}
	function cosh(x) {
		return new this(x).cosh();
	}
	function clone$1(obj) {
		var i, p, ps;
		function Decimal(v) {
			var e, i, t, x = this;
			if (!(x instanceof Decimal)) return new Decimal(v);
			x.constructor = Decimal;
			if (isDecimalInstance(v)) {
				x.s = v.s;
				if (external) {
					if (!v.d || v.e > Decimal.maxE) {
						x.e = NaN;
						x.d = null;
					} else if (v.e < Decimal.minE) {
						x.e = 0;
						x.d = [0];
					} else {
						x.e = v.e;
						x.d = v.d.slice();
					}
				} else {
					x.e = v.e;
					x.d = v.d ? v.d.slice() : v.d;
				}
				return;
			}
			t = typeof v;
			if (t === "number") {
				if (v === 0) {
					x.s = 1 / v < 0 ? -1 : 1;
					x.e = 0;
					x.d = [0];
					return;
				}
				if (v < 0) {
					v = -v;
					x.s = -1;
				} else x.s = 1;
				if (v === ~~v && v < 1e7) {
					for (e = 0, i = v; i >= 10; i /= 10) e++;
					if (external) {
						if (e > Decimal.maxE) {
							x.e = NaN;
							x.d = null;
						} else if (e < Decimal.minE) {
							x.e = 0;
							x.d = [0];
						} else {
							x.e = e;
							x.d = [v];
						}
					} else {
						x.e = e;
						x.d = [v];
					}
					return;
				}
				if (v * 0 !== 0) {
					if (!v) x.s = NaN;
					x.e = NaN;
					x.d = null;
					return;
				}
				return parseDecimal(x, v.toString());
			}
			if (t === "string") {
				if ((i = v.charCodeAt(0)) === 45) {
					v = v.slice(1);
					x.s = -1;
				} else {
					if (i === 43) v = v.slice(1);
					x.s = 1;
				}
				return isDecimal.test(v) ? parseDecimal(x, v) : parseOther(x, v);
			}
			if (t === "bigint") {
				if (v < 0) {
					v = -v;
					x.s = -1;
				} else x.s = 1;
				return parseDecimal(x, v.toString());
			}
			throw Error(invalidArgument + v);
		}
		Decimal.prototype = P;
		Decimal.ROUND_UP = 0;
		Decimal.ROUND_DOWN = 1;
		Decimal.ROUND_CEIL = 2;
		Decimal.ROUND_FLOOR = 3;
		Decimal.ROUND_HALF_UP = 4;
		Decimal.ROUND_HALF_DOWN = 5;
		Decimal.ROUND_HALF_EVEN = 6;
		Decimal.ROUND_HALF_CEIL = 7;
		Decimal.ROUND_HALF_FLOOR = 8;
		Decimal.EUCLID = 9;
		Decimal.config = Decimal.set = config;
		Decimal.clone = clone$1;
		Decimal.isDecimal = isDecimalInstance;
		Decimal.abs = abs;
		Decimal.acos = acos;
		Decimal.acosh = acosh;
		Decimal.add = add;
		Decimal.asin = asin;
		Decimal.asinh = asinh;
		Decimal.atan = atan;
		Decimal.atanh = atanh;
		Decimal.atan2 = atan2;
		Decimal.cbrt = cbrt;
		Decimal.ceil = ceil;
		Decimal.clamp = clamp$1;
		Decimal.cos = cos;
		Decimal.cosh = cosh;
		Decimal.div = div;
		Decimal.exp = exp;
		Decimal.floor = floor;
		Decimal.hypot = hypot;
		Decimal.ln = ln;
		Decimal.log = log;
		Decimal.log10 = log10;
		Decimal.log2 = log2;
		Decimal.max = max;
		Decimal.min = min;
		Decimal.mod = mod;
		Decimal.mul = mul;
		Decimal.pow = pow;
		Decimal.random = random;
		Decimal.round = round;
		Decimal.sign = sign$1;
		Decimal.sin = sin;
		Decimal.sinh = sinh;
		Decimal.sqrt = sqrt;
		Decimal.sub = sub;
		Decimal.sum = sum;
		Decimal.tan = tan;
		Decimal.tanh = tanh;
		Decimal.trunc = trunc;
		if (obj === void 0) obj = {};
		if (obj) {
			if (obj.defaults !== true) {
				ps = [
					"precision",
					"rounding",
					"toExpNeg",
					"toExpPos",
					"maxE",
					"minE",
					"modulo",
					"crypto"
				];
				for (i = 0; i < ps.length;) if (!obj.hasOwnProperty(p = ps[i++])) obj[p] = this[p];
			}
		}
		Decimal.config(obj);
		return Decimal;
	}
	function div(x, y) {
		return new this(x).div(y);
	}
	function exp(x) {
		return new this(x).exp();
	}
	function floor(x) {
		return finalise(x = new this(x), x.e + 1, 3);
	}
	function hypot() {
		var i, n, t = new this(0);
		external = false;
		for (i = 0; i < arguments.length;) {
			n = new this(arguments[i++]);
			if (!n.d) {
				if (n.s) {
					external = true;
					return new this(1 / 0);
				}
				t = n;
			} else if (t.d) t = t.plus(n.times(n));
		}
		external = true;
		return t.sqrt();
	}
	function isDecimalInstance(obj) {
		return obj instanceof Decimal || obj && obj.toStringTag === tag || false;
	}
	function ln(x) {
		return new this(x).ln();
	}
	function log(x, y) {
		return new this(x).log(y);
	}
	function log2(x) {
		return new this(x).log(2);
	}
	function log10(x) {
		return new this(x).log(10);
	}
	function max() {
		return maxOrMin(this, arguments, -1);
	}
	function min() {
		return maxOrMin(this, arguments, 1);
	}
	function mod(x, y) {
		return new this(x).mod(y);
	}
	function mul(x, y) {
		return new this(x).mul(y);
	}
	function pow(x, y) {
		return new this(x).pow(y);
	}
	function random(sd) {
		var d, e, k, n, i = 0, r = new this(1), rd = [];
		if (sd === void 0) sd = this.precision;
		else checkInt32(sd, 1, MAX_DIGITS);
		k = Math.ceil(sd / LOG_BASE);
		if (!this.crypto) for (; i < k;) rd[i++] = Math.random() * 1e7 | 0;
		else if (crypto.getRandomValues) {
			d = crypto.getRandomValues(new Uint32Array(k));
			for (; i < k;) {
				n = d[i];
				if (n >= 429e7) d[i] = crypto.getRandomValues(/* @__PURE__ */ new Uint32Array(1))[0];
				else rd[i++] = n % 1e7;
			}
		} else if (crypto.randomBytes) {
			d = crypto.randomBytes(k *= 4);
			for (; i < k;) {
				n = d[i] + (d[i + 1] << 8) + (d[i + 2] << 16) + ((d[i + 3] & 127) << 24);
				if (n >= 214e7) crypto.randomBytes(4).copy(d, i);
				else {
					rd.push(n % 1e7);
					i += 4;
				}
			}
			i = k / 4;
		} else throw Error(cryptoUnavailable);
		k = rd[--i];
		sd %= LOG_BASE;
		if (k && sd) {
			n = mathpow(10, LOG_BASE - sd);
			rd[i] = (k / n | 0) * n;
		}
		for (; rd[i] === 0; i--) rd.pop();
		if (i < 0) {
			e = 0;
			rd = [0];
		} else {
			e = -1;
			for (; rd[0] === 0; e -= LOG_BASE) rd.shift();
			for (k = 1, n = rd[0]; n >= 10; n /= 10) k++;
			if (k < LOG_BASE) e -= LOG_BASE - k;
		}
		r.e = e;
		r.d = rd;
		return r;
	}
	function round(x) {
		return finalise(x = new this(x), x.e + 1, this.rounding);
	}
	function sign$1(x) {
		x = new this(x);
		return x.d ? x.d[0] ? x.s : 0 * x.s : x.s || NaN;
	}
	function sin(x) {
		return new this(x).sin();
	}
	function sinh(x) {
		return new this(x).sinh();
	}
	function sqrt(x) {
		return new this(x).sqrt();
	}
	function sub(x, y) {
		return new this(x).sub(y);
	}
	function sum() {
		var i = 0, args = arguments, x = new this(args[i]);
		external = false;
		for (; x.s && ++i < args.length;) x = x.plus(args[i]);
		external = true;
		return finalise(x, this.precision, this.rounding);
	}
	function tan(x) {
		return new this(x).tan();
	}
	function tanh(x) {
		return new this(x).tanh();
	}
	function trunc(x) {
		return finalise(x = new this(x), x.e + 1, 1);
	}
	P[Symbol.for("nodejs.util.inspect.custom")] = P.toString;
	P[Symbol.toStringTag] = "Decimal";
	var Decimal = P.constructor = clone$1(DEFAULTS);
	LN10 = new Decimal(LN10);
	PI$1 = new Decimal(PI$1);
	// src/math/HVec3.ts
	/** Mutable decimal vector. Pass strings to preserve more precision than a JS number. */
	var HVec3 = class HVec3 {
		x;
		y;
		z;
		constructor(x = 0, y = 0, z = 0) {
			this.x = new Decimal(x);
			this.y = new Decimal(y);
			this.z = new Decimal(z);
			if (![
				this.x,
				this.y,
				this.z
			].every((v) => v.isFinite())) throw new RangeError("Vector components must be finite");
		}
		static isVec3(v) {
			return typeof v === "object" && v !== null && [
				"x",
				"y",
				"z"
			].every((key) => Decimal.isDecimal(v[key]));
		}
		get isVec3() {
			return true;
		}
		static get Up() {
			return new HVec3(0, 1, 0);
		}
		static get Down() {
			return new HVec3(0, -1, 0);
		}
		static get UnitX() {
			return new HVec3(1, 0, 0);
		}
		static get UnitY() {
			return new HVec3(0, 1, 0);
		}
		static get UnitZ() {
			return new HVec3(0, 0, 1);
		}
		set(x, y, z) {
			const v = new HVec3(x, y, z);
			this.x = v.x;
			this.y = v.y;
			this.z = v.z;
			return this;
		}
		setScalar(s) {
			return this.set(s, s, s);
		}
		setComponent(index, value) {
			if (!Number.isInteger(index) || index < 0 || index > 2) throw new RangeError("Component index must be 0, 1 or 2");
			const component = new Decimal(value);
			if (!component.isFinite()) throw new RangeError("Component must be finite");
			this[[
				"x",
				"y",
				"z"
			][index]] = component;
			return this;
		}
		getComponent(index) {
			if (!Number.isInteger(index) || index < 0 || index > 2) throw new RangeError("Component index must be 0, 1 or 2");
			return this[[
				"x",
				"y",
				"z"
			][index]];
		}
		copy(v) {
			return this.set(v.x, v.y, v.z);
		}
		clone() {
			return new HVec3(this.x, this.y, this.z);
		}
		add(v, w) {
			return w ? this.addVecs(v, w) : this.addVecs(this, v);
		}
		addVecs(a, b) {
			return this.set(a.x.add(b.x), a.y.add(b.y), a.z.add(b.z));
		}
		sub(v, w) {
			return w ? this.subVecs(v, w) : this.subVecs(this, v);
		}
		subVecs(a, b) {
			return this.set(a.x.sub(b.x), a.y.sub(b.y), a.z.sub(b.z));
		}
		multiplyScalar(s) {
			return this.set(this.x.mul(s), this.y.mul(s), this.z.mul(s));
		}
		divideScalar(s) {
			if (new Decimal(s).isZero()) throw new RangeError("Division by zero");
			return this.set(this.x.div(s), this.y.div(s), this.z.div(s));
		}
		cross(v, w) {
			return w ? this.crossVecs(v, w) : this.crossVecs(this, v);
		}
		crossVecs(a, b) {
			return this.set(a.y.mul(b.z).sub(a.z.mul(b.y)), a.z.mul(b.x).sub(a.x.mul(b.z)), a.x.mul(b.y).sub(a.y.mul(b.x)));
		}
		dot(v) {
			return this.x.mul(v.x).add(this.y.mul(v.y)).add(this.z.mul(v.z));
		}
		lengthSq() {
			return this.dot(this);
		}
		length() {
			return this.lengthSq().sqrt();
		}
		normalize() {
			const length = this.length();
			return length.isZero() ? this : this.divideScalar(length);
		}
		lerp(v, alpha) {
			return this.set(this.x.add(v.x.sub(this.x).mul(alpha)), this.y.add(v.y.sub(this.y).mul(alpha)), this.z.add(v.z.sub(this.z).mul(alpha)));
		}
		distanceTo(v) {
			return this.clone().sub(v).length();
		}
		equals(v) {
			return this.x.eq(v.x) && this.y.eq(v.y) && this.z.eq(v.z);
		}
		toArray() {
			return [
				this.x,
				this.y,
				this.z
			];
		}
		toJSON() {
			return this.toArray().map((v) => v.toString());
		}
	};
	// src/robust/vec.ts
	var Vec = class Vec {
		_data;
		constructor(...values) {
			this._data = values.map((v) => new Decimal(v));
			if (this._data.some((v) => !v.isFinite())) throw new RangeError("Components must be finite");
		}
		get dim() {
			return this._data.length;
		}
		check(v) {
			return this.dim === v.dim;
		}
		requireDimension(v) {
			if (!this.check(v)) throw new RangeError("Vector dimensions must match");
		}
		copy(v) {
			this._data = v._data.map((x) => new Decimal(x));
			return this;
		}
		clone() {
			return new Vec(...this._data);
		}
		add(v) {
			this.requireDimension(v);
			this._data = this._data.map((x, i) => x.add(v._data[i]));
			return this;
		}
		sub(v) {
			this.requireDimension(v);
			this._data = this._data.map((x, i) => x.sub(v._data[i]));
			return this;
		}
		multiplyScalar(s) {
			this._data = this._data.map((x) => x.mul(s));
			return this;
		}
		cross(v) {
			if (this.dim !== 3 || v.dim !== 3) throw new RangeError("Cross product requires 3D vectors");
			const [x, y, z] = this._data, [a, b, c] = v._data;
			this._data = [
				y.mul(c).sub(z.mul(b)),
				z.mul(a).sub(x.mul(c)),
				x.mul(b).sub(y.mul(a))
			];
			return this;
		}
		get extentSq() {
			return this.dot(this);
		}
		get extent() {
			return this.extentSq.sqrt();
		}
		normalize() {
			const length = this.extent;
			if (!length.isZero()) this._data = this._data.map((x) => x.div(length));
			return this;
		}
		dot(v) {
			this.requireDimension(v);
			return this._data.reduce((sum, x, i) => sum.add(x.mul(v._data[i])), new Decimal(0));
		}
		toJSON() {
			return this._data.map((v) => v.toString());
		}
	};
	// src/robust/plane.ts
	/** n·p + w = 0; normals are normalized on construction. */
	var Plane$1 = class Plane$1 {
		normal;
		w;
		constructor(point, normal) {
			if (!point.check(normal) || normal.extentSq.isZero()) throw new RangeError("Plane requires matching dimensions and a nonzero normal");
			this.normal = normal.clone().normalize();
			this.w = point.dot(this.normal).negated();
		}
		signedDistanceTo(point) {
			return this.normal.dot(point).add(this.w);
		}
		projectPoint(point) {
			return point.clone().sub(this.normal.clone().multiplyScalar(this.signedDistanceTo(point)));
		}
		clone() {
			return new Plane$1(this.normal.clone().multiplyScalar(this.w.negated()), this.normal);
		}
		flip() {
			this.normal.multiplyScalar(-1);
			this.w = this.w.negated();
			return this;
		}
	};
	// src/robust/index.ts
	var robust_exports = /* @__PURE__ */ __exportAll({
		HVec3: () => HVec3,
		Plane: () => Plane$1,
		Vec: () => Vec
	});
	// src/csg/node.ts
	var Node = class Node {
		front;
		back;
		divider;
		polygons = [];
		constructor(polygons = []) {
			this.build(polygons);
		}
		clone() {
			const node = new Node();
			node.divider = this.divider?.clone();
			node.polygons = this.polygons.map((p) => p.clone());
			node.front = this.front?.clone();
			node.back = this.back?.clone();
			return node;
		}
		invert() {
			this.polygons.forEach((p) => p.flip());
			this.divider?.flip();
			this.front?.invert();
			this.back?.invert();
			[this.front, this.back] = [this.back, this.front];
			return this;
		}
		clipPolygons(polygons) {
			if (!this.divider) return polygons.map((p) => p.clone());
			let front = [], back = [];
			for (const p of polygons) this.divider.splitPolygon(p, front, back, front, back);
			if (this.front) front = this.front.clipPolygons(front);
			back = this.back ? this.back.clipPolygons(back) : [];
			return front.concat(back);
		}
		clipTo(node) {
			this.polygons = node.clipPolygons(this.polygons);
			this.front?.clipTo(node);
			this.back?.clipTo(node);
			return this;
		}
		allPolygons() {
			return [
				...this.polygons.map((p) => p.clone()),
				...this.front?.allPolygons() ?? [],
				...this.back?.allPolygons() ?? []
			];
		}
		build(polygons) {
			if (!polygons.length) return this;
			this.divider ??= polygons[0].clone();
			const front = [], back = [];
			for (const p of polygons) this.divider.splitPolygon(p, this.polygons, this.polygons, front, back);
			if (front.length) (this.front ??= new Node()).build(front);
			if (back.length) (this.back ??= new Node()).build(back);
			return this;
		}
	};
	// src/csg/bsp.ts
	/** BSP solid booleans on closed, consistently outward oriented convex polygon faces. */
	var BSP$1 = class BSP$1 {
		tree;
		constructor(faces = []) {
			this.tree = new Node(faces);
		}
		toPolygons() {
			return this.tree.allPolygons();
		}
		clone() {
			return new BSP$1(this.toPolygons());
		}
		inverse() {
			const result = this.clone();
			result.tree.invert();
			return result;
		}
		sub(other) {
			if (!this.toPolygons().length || !other.toPolygons().length) return this.clone();
			const a = this.tree.clone(), b = other.tree.clone();
			a.invert();
			a.clipTo(b);
			b.clipTo(a);
			b.invert();
			b.clipTo(a);
			b.invert();
			a.build(b.allPolygons());
			a.invert();
			return new BSP$1(a.allPolygons());
		}
		subtract(other) {
			return this.sub(other);
		}
		union(other) {
			if (!this.toPolygons().length) return other.clone();
			if (!other.toPolygons().length) return this.clone();
			const a = this.tree.clone(), b = other.tree.clone();
			a.clipTo(b);
			b.clipTo(a);
			b.invert();
			b.clipTo(a);
			b.invert();
			a.build(b.allPolygons());
			return new BSP$1(a.allPolygons());
		}
		intersect(other) {
			if (!this.toPolygons().length || !other.toPolygons().length) return new BSP$1();
			const a = this.tree.clone(), b = other.tree.clone();
			a.invert();
			b.clipTo(a);
			b.invert();
			a.clipTo(b);
			b.clipTo(a);
			a.build(b.allPolygons());
			a.invert();
			return new BSP$1(a.allPolygons());
		}
	};
	// src/csg/polygon.ts
	var Side = /* @__PURE__ */ function(Side) {
		Side[Side["COPLANAR"] = 0] = "COPLANAR";
		Side[Side["FRONT"] = 1] = "FRONT";
		Side[Side["BACK"] = 2] = "BACK";
		Side[Side["SPANNING"] = 3] = "SPANNING";
		return Side;
	}({});
	var Polygon$1 = class Polygon$1 {
		w = new Decimal(0);
		normal = new HVec3();
		vertices;
		epsilon;
		constructor(vertices = [], epsilon = "1e-15") {
			this.epsilon = new Decimal(epsilon);
			if (!this.epsilon.isFinite() || this.epsilon.isNegative()) throw new RangeError("Invalid CSG tolerance");
			this.vertices = vertices.map((v) => v.clone());
			if (vertices.length) {
				this.calcPlane();
				if (this.vertices.some((v) => this.normal.dot(v).sub(this.w).abs().gt(this.epsilon))) throw new RangeError("CSG polygon must be planar");
				for (let i = 0; i < this.vertices.length; i++) {
					const a = this.vertices[i], b = this.vertices[(i + 1) % this.vertices.length], c = this.vertices[(i + 2) % this.vertices.length];
					if (b.clone().sub(a).cross(c.clone().sub(b)).dot(this.normal).lt(this.epsilon.negated())) throw new RangeError("CSG polygon must be convex and consistently wound");
				}
			}
		}
		calcPlane() {
			if (this.vertices.length < 3) throw new RangeError("A polygon needs at least three vertices");
			const a = this.vertices[0];
			for (let i = 1; i + 1 < this.vertices.length; i++) {
				const n = this.vertices[i].clone().sub(a).cross(this.vertices[i + 1].clone().sub(a));
				if (!n.lengthSq().isZero()) {
					this.normal = n.normalize();
					this.w = this.normal.dot(a);
					return this;
				}
			}
			throw new RangeError("Degenerate polygon");
		}
		flip() {
			this.normal.multiplyScalar(-1);
			this.w = this.w.negated();
			this.vertices.reverse();
			return this;
		}
		classifyVertex(v) {
			const d = this.normal.dot(v).sub(this.w);
			return d.lt(this.epsilon.negated()) ? 2 : d.gt(this.epsilon) ? 1 : 0;
		}
		classifySide(p) {
			return p.vertices.reduce((side, v) => side | this.classifyVertex(v), 0);
		}
		splitPolygon(p, coplanarFront = [], coplanarBack = [], front = [], back = []) {
			const side = this.classifySide(p);
			if (side === 0) (this.normal.dot(p.normal).gt(0) ? coplanarFront : coplanarBack).push(p.clone());
			else if (side === 1) front.push(p.clone());
			else if (side === 2) back.push(p.clone());
			else {
				const f = [], b = [];
				for (let i = 0; i < p.vertices.length; i++) {
					const vi = p.vertices[i], vj = p.vertices[(i + 1) % p.vertices.length];
					const ti = this.classifyVertex(vi), tj = this.classifyVertex(vj);
					if (ti !== 2) f.push(vi.clone());
					if (ti !== 1) b.push(vi.clone());
					if ((ti | tj) === 3) {
						const t = this.w.sub(this.normal.dot(vi)).div(this.normal.dot(vj.clone().sub(vi)));
						const v = vi.clone().lerp(vj, t);
						f.push(v);
						b.push(v.clone());
					}
				}
				if (f.length >= 3) front.push(new Polygon$1(f, p.epsilon));
				if (b.length >= 3) back.push(new Polygon$1(b, p.epsilon));
			}
		}
		clone() {
			return new Polygon$1(this.vertices, this.epsilon);
		}
	};
	// src/csg/index.ts
	var csg_exports = /* @__PURE__ */ __exportAll({
		BSP: () => BSP$1,
		CSG: () => BSP$1,
		CSGPolygon: () => Polygon$1,
		Node: () => Node,
		Polygon: () => Polygon$1,
		Side: () => Side
	});
	// src/IKanimation/Joint.ts
	var Joint = class {
		position;
		rotation = new Quat();
		constructor(position = new Vec3()) {
			this.position = position.clone();
		}
	};
	// src/IKanimation/Bone.ts
	var Bone = class {
		constraints = [];
		matrix = new Mat4();
		rotation = new Quat();
		start;
		end;
		restDirection;
		constructor(start = new Vec3(), end = new Vec3(0, 1, 0)) {
			this.start = start instanceof Joint ? start : new Joint(start);
			this.end = end instanceof Joint ? end : new Joint(end);
			this.restDirection = this.end.position.clone().sub(this.start.position).normalize();
			this.updateMatrix();
		}
		/** @deprecated Typo retained for source compatibility. */
		get contraints() {
			return this.constraints;
		}
		set contraints(value) {
			this.constraints = value;
		}
		get length() {
			return this.start.position.distanceTo(this.end.position);
		}
		updateMatrix() {
			this.matrix.compose(this.start.position, this.rotation, new Vec3(1, 1, 1));
			return this;
		}
	};
	// src/IKanimation/skeleton.ts
	/** One connected chain; distinct branches use distinct Skeleton instances. */
	var Skeleton = class Skeleton {
		bones;
		constructor(chain = []) {
			this.bones = [Array.from(chain)];
			for (let i = 1; i < chain.length; i++) {
				if (chain[i - 1].end.position.distanceTo(chain[i].start.position) > 1e-10) throw new RangeError("Bones must form a connected chain");
				chain[i].start = chain[i - 1].end;
			}
		}
		static fromPoints(points) {
			const joints = points.map((p) => new Joint(p));
			return new Skeleton(joints.slice(1).map((end, i) => new Bone(joints[i], end)));
		}
		get chain() {
			return this.bones.flat();
		}
		get rootBone() {
			return this.chain[0];
		}
		get boneNum() {
			return this.chain.length;
		}
		get effector() {
			return this.chain.at(-1)?.end.position;
		}
	};
	// src/IKanimation/constaint/constraint.ts
	var ISpace = /* @__PURE__ */ function(ISpace) {
		ISpace[ISpace["Globe"] = 0] = "Globe";
		ISpace[ISpace["Local"] = 1] = "Local";
		return ISpace;
	}({});
	var TypedConstraint = class {
		space = 1;
		matrix = new Mat4();
		worldAxis(bone) {
			if (!Number.isFinite(this.axis.lengthSq()) || this.axis.lengthSq() === 0) throw new RangeError("Constraint axis must be finite and nonzero");
			const axis = this.axis.clone().normalize();
			return this.space === 1 ? axis.applyQuat(bone.rotation).transformDirection(this.matrix) : axis;
		}
	};
	// src/IKanimation/constaint/hinge.ts
	var HingeConstraint = class extends TypedConstraint {
		axis;
		minAngle;
		maxAngle;
		kind = "hinge";
		angle = 0;
		constructor(axis = new Vec3(1, 0, 0), minAngle = -1e400, maxAngle = 1e400) {
			super();
			this.axis = axis;
			this.minAngle = minAngle;
			this.maxAngle = maxAngle;
		}
		clampDelta(delta) {
			if (Number.isNaN(this.minAngle) || Number.isNaN(this.maxAngle) || this.minAngle > this.maxAngle) throw new RangeError("Invalid hinge limits");
			const angle = Math.max(this.minAngle, Math.min(this.maxAngle, this.angle + delta));
			const result = angle - this.angle;
			this.angle = angle;
			return result;
		}
	};
	// src/IKanimation/constaint/slider.ts
	var SliderConstraint = class extends TypedConstraint {
		axis;
		min;
		max;
		kind = "slider";
		position = 0;
		constructor(axis = new Vec3(1, 0, 0), min = 0, max = 10) {
			super();
			this.axis = axis;
			this.min = min;
			this.max = max;
		}
		clampDelta(delta) {
			if (![this.min, this.max].every(Number.isFinite) || this.min > this.max) throw new RangeError("Invalid slider limits");
			const position = Math.max(this.min, Math.min(this.max, this.position + delta));
			const result = position - this.position;
			this.position = position;
			return result;
		}
	};
	// src/IKanimation/CCDSolver.ts
	var CCDSolver = class {
		target = new Vec3();
		constructor(target = new Vec3()) {
			this.updateTarget(target);
		}
		updateTarget(target) {
			if (![
				target.x,
				target.y,
				target.z
			].every(Number.isFinite)) throw new RangeError("Target must be finite");
			this.target.copy(target);
			return this;
		}
		projectPlane(v, normal) {
			return v.clone().projectOnPlaneNormal(normal);
		}
		calcAngle(a, b, axis) {
			const x = a.clone().normalize(), y = b.clone().normalize();
			return Math.atan2(x.clone().cross(y).dot(axis), Math.max(-1, Math.min(1, x.dot(y))));
		}
		solveTranslate(target, zeroPos, effector) {
			return zeroPos.clone().add(target).sub(effector);
		}
		solveRotation(target, origin, effector, constraints = [], bone = new Bone()) {
			const a = effector.clone().sub(origin), b = target.clone().sub(origin);
			if (a.lengthSq() === 0 || b.lengthSq() === 0) return new Quat();
			const hinge = constraints.find((c) => c instanceof HingeConstraint);
			if (hinge) {
				const axis = hinge.worldAxis(bone);
				a.projectOnPlaneNormal(axis);
				b.projectOnPlaneNormal(axis);
				if (a.lengthSq() < 1e-24 || b.lengthSq() < 1e-24) return new Quat();
				return new Quat().setFromAxisAngle(axis, hinge.clampDelta(this.calcAngle(a, b, axis)));
			}
			return new Quat().setFromUnitVecs(a.normalize(), b.normalize());
		}
		solveIK(skeleton, target = this.target, options = {}) {
			this.updateTarget(target);
			const max = options.iterations ?? 100, tolerance = options.tolerance ?? 1e-5;
			if (!Number.isSafeInteger(max) || max < 0 || !Number.isFinite(tolerance) || tolerance < 0) throw new RangeError("Invalid solver options");
			const bones = skeleton.chain;
			if (!bones.length) throw new RangeError("An IK chain needs at least one bone");
			const points = [bones[0].start.position, ...bones.map((b) => b.end.position)];
			if (points.some((p) => ![
				p.x,
				p.y,
				p.z
			].every(Number.isFinite))) throw new RangeError("Joints must be finite");
			if (bones.some((b) => b.constraints.length > 1)) throw new RangeError("Use one hinge or slider per joint; model combined degrees of freedom as separate joints");
			let iterations = 0;
			const end = points[points.length - 1];
			for (; iterations < max && end.distanceTo(this.target) > tolerance; iterations++) {
				const previousDistance = end.distanceTo(this.target);
				for (let i = bones.length - 1; i >= 0; i--) {
					const bone = bones[i], origin = points[i];
					const slider = bone.constraints.find((c) => c instanceof SliderConstraint);
					if (slider) {
						const axis = slider.worldAxis(bone), delta = axis.multiplyScalar(slider.clampDelta(this.target.clone().sub(end).dot(axis)));
						for (let j = i + 1; j < points.length; j++) points[j].add(delta);
					} else {
						const q = this.solveRotation(this.target, origin, end, bone.constraints, bone);
						for (let j = i + 1; j < points.length; j++) points[j].sub(origin).applyQuat(q).add(origin);
						for (let j = i; j < bones.length; j++) bones[j].rotation.premultiply(q).normalize();
					}
					if (end.distanceTo(this.target) <= tolerance) break;
				}
				if (iterations + 1 < max && previousDistance - end.distanceTo(this.target) < 1e-12 * Math.max(1, previousDistance) && end.distanceTo(this.target) > tolerance && points[0].distanceTo(this.target) < bones.reduce((sum, b) => sum + b.length, 0) - tolerance) for (let i = bones.length - 1; i > 0; i--) {
					const bone = bones[i];
					if (bone.constraints[0] instanceof SliderConstraint) continue;
					const hinge = bone.constraints[0], direction = end.clone().sub(points[i]);
					if (!direction.lengthSq()) continue;
					const axis = hinge ? hinge.worldAxis(bone) : direction.clone().normalize().cross(Math.abs(direction.z / direction.length()) < .9 ? Vec3.UnitZ : Vec3.UnitY).normalize();
					let angle = hinge ? hinge.clampDelta(.15) : .15;
					if (!angle && hinge) angle = hinge.clampDelta(-.15);
					if (!angle) continue;
					const q = new Quat().setFromAxisAngle(axis, angle);
					for (let j = i + 1; j < points.length; j++) points[j].sub(points[i]).applyQuat(q).add(points[i]);
					for (let j = i; j < bones.length; j++) bones[j].rotation.premultiply(q).normalize();
					break;
				}
			}
			bones.forEach((b) => {
				b.start.rotation.copy(b.rotation);
				b.updateMatrix();
			});
			const distance = end.distanceTo(this.target);
			return {
				converged: distance <= tolerance,
				iterations,
				distance
			};
		}
		solve(bones, target = this.target, options = {}) {
			return this.solveIK(bones instanceof Skeleton ? bones : new Skeleton(bones), target, options);
		}
	};
	// src/IKanimation/index.ts
	var IKanimation_exports = /* @__PURE__ */ __exportAll({
		Bone: () => Bone,
		CCDSolver: () => CCDSolver,
		HingeConstraint: () => HingeConstraint,
		HingeContraint: () => HingeConstraint,
		ISpace: () => ISpace,
		Joint: () => Joint,
		Skeleton: () => Skeleton,
		SliderConstraint: () => SliderConstraint,
		TypedConstraint: () => TypedConstraint
	});
	// src-gis/math/ellipsoid.ts
	/** Earth centered, Earth fixed frame: X at 0°E, Y at 90°E, Z north. */
	var Ellipsoid = class Ellipsoid {
		x;
		y;
		z;
		static WGS84 = Object.freeze(new Ellipsoid(6378137, 6378137, 6356752.314245179));
		static UNIT_SPHERE = Object.freeze(new Ellipsoid(1, 1, 1));
		constructor(x, y, z) {
			this.x = x;
			this.y = y;
			this.z = z;
			if (![
				x,
				y,
				z
			].every((v) => Number.isFinite(v) && v > 0)) throw new RangeError("Radii must be positive and finite");
		}
		get radii() {
			return new Vec3(this.x, this.y, this.z);
		}
		get radiiSquared() {
			return new Vec3(this.x ** 2, this.y ** 2, this.z ** 2);
		}
		get maximumRadius() {
			return Math.max(this.x, this.y, this.z);
		}
		get minimumRadius() {
			return Math.min(this.x, this.y, this.z);
		}
		geodeticSurfaceNormal(p, result = new Vec3()) {
			return result.set(p.x / this.x ** 2, p.y / this.y ** 2, p.z / this.z ** 2).normalize();
		}
		cartographicToCartesian(c, result = new Vec3()) {
			c.validate();
			const cos = Math.cos(c.latitude), n = new Vec3(cos * Math.cos(c.longitude), cos * Math.sin(c.longitude), Math.sin(c.latitude));
			const k = n.clone().multiply(this.radiiSquared), gamma = Math.sqrt(n.dot(k));
			return result.copy(k).divideScalar(gamma).add(n.multiplyScalar(c.height));
		}
		scaleToGeodeticSurface(p, result = new Vec3()) {
			if (![
				p.x,
				p.y,
				p.z
			].every(Number.isFinite)) throw new RangeError("Coordinates must be finite");
			if (p.lengthSq() === 0) return void 0;
			const r = [
				this.x ** 2,
				this.y ** 2,
				this.z ** 2
			], v = [
				p.x,
				p.y,
				p.z
			];
			const f = (lambda) => v.reduce((sum, x, i) => sum + r[i] * x * x / (r[i] + lambda) ** 2, 0) - 1;
			let lo = 0, hi = 0;
			if (f(0) > 0) {
				hi = this.maximumRadius * p.length();
				while (f(hi) > 0) hi *= 2;
			} else lo = -Math.min(...r.filter((_, i) => v[i] !== 0)) * (1 - Number.EPSILON);
			for (let i = 0; i < 150; i++) {
				const mid = lo + (hi - lo) / 2;
				if (f(mid) > 0) lo = mid;
				else hi = mid;
				if (hi - lo <= Math.max(1, Math.abs(mid)) * 1e-15) break;
			}
			const lambda = lo + (hi - lo) / 2;
			return result.set(p.x * r[0] / (r[0] + lambda), p.y * r[1] / (r[1] + lambda), p.z * r[2] / (r[2] + lambda));
		}
		cartesianToCartographic(p, result = new Cartographic()) {
			const surface = this.scaleToGeodeticSurface(p);
			if (!surface) return void 0;
			const n = this.geodeticSurfaceNormal(surface), h = p.clone().sub(surface);
			return Cartographic.fromRadians(Math.atan2(n.y, n.x), Math.atan2(n.z, Math.hypot(n.x, n.y)), Math.sign(h.dot(p)) * h.length(), result);
		}
	};
	// src-gis/gis.ts
	var wgs84Radii = new Vec3(6378137, 6378137, 6356752.314245179);
	var wgs84RadiiSquared = wgs84Radii.clone().multiply(wgs84Radii);
	var wgs84OneOverRadii = new Vec3(1 / wgs84Radii.x, 1 / wgs84Radii.y, 1 / wgs84Radii.z);
	var wgs84OneOverRadiiSquared = new Vec3(1 / wgs84RadiiSquared.x, 1 / wgs84RadiiSquared.y, 1 / wgs84RadiiSquared.z);
	// src-gis/core/Cartographic.ts
	/** Longitude / geodetic latitude in radians; height in meters for WGS84. */
	var Cartographic = class Cartographic {
		longitude;
		latitude;
		height;
		constructor(longitude = 0, latitude = 0, height = 0) {
			this.longitude = longitude;
			this.latitude = latitude;
			this.height = height;
			this.validate();
		}
		validate() {
			if (![
				this.longitude,
				this.latitude,
				this.height
			].every(Number.isFinite) || Math.abs(this.latitude) > Math.PI / 2) throw new RangeError("Invalid cartographic coordinates");
			return this;
		}
		static fromRadians(longitude = 0, latitude = 0, height = 0, result = new Cartographic()) {
			const value = new Cartographic(longitude, latitude, height);
			return Object.assign(result, value);
		}
		static fromDegrees(longitude = 0, latitude = 0, height = 0, result) {
			return this.fromRadians(longitude * Math.PI / 180, latitude * Math.PI / 180, height, result);
		}
		static fromGVec3(vec, ellipsoid = Ellipsoid.WGS84) {
			return ellipsoid.cartesianToCartographic(vec);
		}
		clone() {
			return new Cartographic(this.longitude, this.latitude, this.height);
		}
	};
	// src-gis/core/Rectangle.ts
	/**
	* A two dimensional region specified as longitude and latitude coordinates.
	*
	* @alias Rectangle
	* @constructor
	*
	* @param {Number} [west=0.0] The westernmost longitude, in radians, in the range [-Pi, Pi].
	* @param {Number} [south=0.0] The southernmost latitude, in radians, in the range [-Pi/2, Pi/2].
	* @param {Number} [east=0.0] The easternmost longitude, in radians, in the range [-Pi, Pi].
	* @param {Number} [north=0.0] The northernmost latitude, in radians, in the range [-Pi/2, Pi/2].
	*
	* @see Packable
	*/
	var Rectangle$1 = class Rectangle$1 {
		west;
		south;
		east;
		north;
		validate() {
			if (![
				this.west,
				this.south,
				this.east,
				this.north
			].every(Number.isFinite) || Math.abs(this.west) > Math.PI || Math.abs(this.east) > Math.PI || this.south < -Math.PI / 2 || this.north > Math.PI / 2 || this.south > this.north) throw new RangeError("Invalid geographic rectangle");
			return this;
		}
		clone() {
			return new Rectangle$1(this.west, this.south, this.east, this.north);
		}
		contains(position) {
			let lon = ((position.longitude + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
			if (lon === -Math.PI && this.east === Math.PI && this.west >= 0) lon = Math.PI;
			return position.latitude >= this.south && position.latitude <= this.north && (this.east >= this.west ? lon >= this.west && lon <= this.east : lon >= this.west || lon <= this.east);
		}
		constructor(west = 0, south = 0, east = 0, north = 0) {
			this.west = west;
			this.south = south;
			this.east = east;
			this.north = north;
		}
		/**
		* 计算宽度 单位弧度
		*/
		static computeWidth = function(rectangle) {
			var east = rectangle.east;
			var west = rectangle.west;
			if (east < west) east += PI_TWO;
			return east - west;
		};
		/**
		* 计算高度弧度
		*/
		static computeHeight = function(rectangle) {
			return rectangle.north - rectangle.south;
		};
		static fromDegrees(west = 0, south = 0, east = 0, north = 0, result) {
			west = toRadians(west);
			south = toRadians(south);
			east = toRadians(east);
			north = toRadians(north);
			if (!result) return new Rectangle$1(west, south, east, north);
			result.west = west;
			result.south = south;
			result.east = east;
			result.north = north;
			return result;
		}
		static fromRadians(west = 0, south = 0, east = 0, north = 0, result) {
			if (!result) return new Rectangle$1(west, south, east, north);
			result.west = west;
			result.south = south;
			result.east = east;
			result.north = north;
			return result;
		}
		get width() {
			return Rectangle$1.computeWidth(this);
		}
		get height() {
			return Rectangle$1.computeHeight(this);
		}
		/**
		* Computes the northeast corner of a rectangle.
		*
		* @param {Rectangle} rectangle The rectangle for which to find the corner
		* @param {Cartographic} [result] The object onto which to store the result.
		* @returns {Cartographic} The modified result parameter or a new Cartographic instance if none was provided.
		*/
		northeast(result) {
			if (!result) return new Cartographic(this.east, this.north);
			result.longitude = this.east;
			result.latitude = this.north;
			result.height = 0;
			return result;
		}
		/**
		* Computes the southeast corner of a rectangle.
		*/
		southeast(result) {
			if (!result) return new Cartographic(this.east, this.south);
			result.longitude = this.east;
			result.latitude = this.south;
			result.height = 0;
			return result;
		}
	};
	// src-gis/core/EllipsoidGeodesic.ts
	var import_geographiclib_geodesic_min = /* @__PURE__ */ __toESM((/* @__PURE__ */ __commonJSMin(((exports, module) => {
		var define;
		(function(cb) {
			var geodesic = {};
			geodesic.Constants = {};
			geodesic.Math = {};
			geodesic.Accumulator = {};
			(function(c) {
				"use strict";
				c.WGS84 = {
					a: 6378137,
					f: 1 / 298.257223563
				};
				c.version = {
					major: 2,
					minor: 2,
					patch: 0
				};
				c.version_string = "2.2.0";
			})(geodesic.Constants);
			(function(m) {
				"use strict";
				m.digits = 53;
				m.epsilon = Math.pow(.5, m.digits - 1);
				m.degree = Math.PI / 180;
				m.sq = function(x) {
					return x * x;
				};
				m.hypot = function(x, y) {
					return Math.sqrt(x * x + y * y);
				};
				m.cbrt = Math.cbrt || function(x) {
					var y = Math.pow(Math.abs(x), 1 / 3);
					return x > 0 ? y : x < 0 ? -y : x;
				};
				m.log1p = Math.log1p || function(x) {
					var y = 1 + x, z = y - 1;
					return z === 0 ? x : x * Math.log(y) / z;
				};
				m.atanh = Math.atanh || function(x) {
					var y = Math.abs(x);
					y = m.log1p(2 * y / (1 - y)) / 2;
					return x > 0 ? y : x < 0 ? -y : x;
				};
				m.copysign = function(x, y) {
					return Math.abs(x) * (y < 0 || y === 0 && 1 / y < 0 ? -1 : 1);
				};
				m.sum = function(u, v) {
					var s = u + v, up = s - v, vpp = s - up, t;
					up -= u;
					vpp -= v;
					t = s ? 0 - (up + vpp) : s;
					return {
						s,
						t
					};
				};
				m.polyval = function(N, p, s, x) {
					var y = N < 0 ? 0 : p[s++];
					while (--N >= 0) y = y * x + p[s++];
					return y;
				};
				m.AngRound = function(x) {
					var z = 1 / 16, y = Math.abs(x);
					y = y < z ? z - (z - y) : y;
					return m.copysign(y, x);
				};
				m.remainder = function(x, y) {
					x %= y;
					return x < -y / 2 ? x + y : x < y / 2 ? x : x - y;
				};
				m.AngNormalize = function(x) {
					var y = m.remainder(x, 360);
					return Math.abs(y) === 180 ? m.copysign(180, x) : y;
				};
				m.LatFix = function(x) {
					return Math.abs(x) > 90 ? NaN : x;
				};
				m.AngDiff = function(x, y) {
					var r = m.sum(m.remainder(-x, 360), m.remainder(y, 360)), d, e;
					r = m.sum(m.remainder(r.s, 360), r.t);
					d = r.s;
					e = r.t;
					if (d === 0 || Math.abs(d) === 180) d = m.copysign(d, e === 0 ? y - x : -e);
					return {
						d,
						e
					};
				};
				m.sincosd = function(x) {
					var d = x % 360, r, q = Math.round(d / 90), s, c, sinx, cosx;
					d -= 90 * q;
					r = d * this.degree;
					s = Math.sin(r);
					c = Math.cos(r);
					if (Math.abs(d) === 45) {
						c = Math.sqrt(.5);
						s = m.copysign(c, r);
					} else if (Math.abs(d) === 30) {
						c = Math.sqrt(.75);
						s = m.copysign(.5, r);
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
					}
					cosx += 0;
					if (sinx === 0) sinx = m.copysign(sinx, x);
					return {
						s: sinx,
						c: cosx
					};
				};
				m.sincosde = function(x, t) {
					var d = x % 360, r, q = Math.round(d / 90), s, c, sinx, cosx;
					d = m.AngRound(d - 90 * q + t);
					r = d * this.degree;
					s = Math.sin(r);
					c = Math.cos(r);
					if (Math.abs(d) === 45) {
						c = Math.sqrt(.5);
						s = m.copysign(c, r);
					} else if (Math.abs(d) === 30) {
						c = Math.sqrt(.75);
						s = m.copysign(.5, r);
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
					}
					cosx += 0;
					if (sinx === 0) sinx = m.copysign(sinx, x + t);
					return {
						s: sinx,
						c: cosx
					};
				};
				m.atan2d = function(y, x) {
					var q = 0, ang;
					if (Math.abs(y) > Math.abs(x)) {
						[y, x] = [x, y];
						q = 2;
					}
					if (m.copysign(1, x) < 0) {
						x = -x;
						++q;
					}
					ang = Math.atan2(y, x) / this.degree;
					switch (q) {
						case 1:
							ang = m.copysign(180, y) - ang;
							break;
						case 2:
							ang = 90 - ang;
							break;
						case 3: ang = -90 + ang;
					}
					return ang;
				};
			})(geodesic.Math);
			(function(a, m) {
				"use strict";
				a.Accumulator = function(y) {
					this.Set(y);
				};
				a.Accumulator.prototype.Set = function(y) {
					if (!y) y = 0;
					if (y.constructor === a.Accumulator) {
						this._s = y._s;
						this._t = y._t;
					} else {
						this._s = y;
						this._t = 0;
					}
				};
				a.Accumulator.prototype.Add = function(y) {
					var u = m.sum(y, this._t), v = m.sum(u.s, this._s);
					u = u.t;
					this._s = v.s;
					this._t = v.t;
					if (this._s === 0) this._s = u;
					else this._t += u;
				};
				a.Accumulator.prototype.Sum = function(y) {
					var b;
					if (!y) return this._s;
					else {
						b = new a.Accumulator(this);
						b.Add(y);
						return b._s;
					}
				};
				a.Accumulator.prototype.Negate = function() {
					this._s *= -1;
					this._t *= -1;
				};
				a.Accumulator.prototype.Remainder = function(y) {
					this._s = m.remainder(this._s, y);
					this.Add(0);
				};
			})(geodesic.Accumulator, geodesic.Math);
			geodesic.Geodesic = {};
			geodesic.GeodesicLine = {};
			geodesic.PolygonArea = {};
			(function(g, l, p, m, c) {
				"use strict";
				var GEOGRAPHICLIB_GEODESIC_ORDER = 6, nA1_ = GEOGRAPHICLIB_GEODESIC_ORDER, nA2_ = GEOGRAPHICLIB_GEODESIC_ORDER, nA3_ = GEOGRAPHICLIB_GEODESIC_ORDER, nA3x_ = nA3_, nC3x_, nC4x_, maxit1_ = 20, maxit2_ = maxit1_ + m.digits + 10, tol0_ = m.epsilon, tol1_ = 200 * tol0_, tol2_ = Math.sqrt(tol0_), tolb_ = tol0_, xthresh_ = 1e3 * tol2_, CAP_NONE = 0, CAP_ALL = 31, OUT_ALL = 32640, astroid, A1m1f_coeff, C1f_coeff, C1pf_coeff, A2m1f_coeff, C2f_coeff, A3_coeff, C3_coeff, C4_coeff;
				g.tiny_ = Math.sqrt(Number.MIN_VALUE / Number.EPSILON);
				g.nC1_ = GEOGRAPHICLIB_GEODESIC_ORDER;
				g.nC1p_ = GEOGRAPHICLIB_GEODESIC_ORDER;
				g.nC2_ = GEOGRAPHICLIB_GEODESIC_ORDER;
				g.nC3_ = GEOGRAPHICLIB_GEODESIC_ORDER;
				g.nC4_ = GEOGRAPHICLIB_GEODESIC_ORDER;
				nC3x_ = g.nC3_ * (g.nC3_ - 1) / 2;
				nC4x_ = g.nC4_ * (g.nC4_ + 1) / 2;
				g.CAP_C1 = 1;
				g.CAP_C1p = 2;
				g.CAP_C2 = 4;
				g.CAP_C3 = 8;
				g.CAP_C4 = 16;
				g.NONE = 0;
				g.ARC = 64;
				g.LATITUDE = 128 | CAP_NONE;
				g.LONGITUDE = 256 | g.CAP_C3;
				g.AZIMUTH = 512 | CAP_NONE;
				g.DISTANCE = 1024 | g.CAP_C1;
				g.STANDARD = g.LATITUDE | g.LONGITUDE | g.AZIMUTH | g.DISTANCE;
				g.DISTANCE_IN = 2048 | g.CAP_C1 | g.CAP_C1p;
				g.REDUCEDLENGTH = 4096 | g.CAP_C1 | g.CAP_C2;
				g.GEODESICSCALE = 8192 | g.CAP_C1 | g.CAP_C2;
				g.AREA = 16384 | g.CAP_C4;
				g.ALL = OUT_ALL | CAP_ALL;
				g.LONG_UNROLL = 32768;
				g.OUT_MASK = OUT_ALL | g.LONG_UNROLL;
				g.SinCosSeries = function(sinp, sinx, cosx, c) {
					var k = c.length, n = k - (sinp ? 1 : 0), ar = 2 * (cosx - sinx) * (cosx + sinx), y0 = n & 1 ? c[--k] : 0, y1 = 0;
					n = Math.floor(n / 2);
					while (n--) {
						y1 = ar * y0 - y1 + c[--k];
						y0 = ar * y1 - y0 + c[--k];
					}
					return sinp ? 2 * sinx * cosx * y0 : cosx * (y0 - y1);
				};
				astroid = function(x, y) {
					var k, p = m.sq(x), q = m.sq(y), r = (p + q - 1) / 6, S, r2, r3, disc, u, T3, T, ang, v, uv, w;
					if (!(q === 0 && r <= 0)) {
						S = p * q / 4;
						r2 = m.sq(r);
						r3 = r * r2;
						disc = S * (S + 2 * r3);
						u = r;
						if (disc >= 0) {
							T3 = S + r3;
							T3 += T3 < 0 ? -Math.sqrt(disc) : Math.sqrt(disc);
							T = m.cbrt(T3);
							u += T + (T !== 0 ? r2 / T : 0);
						} else {
							ang = Math.atan2(Math.sqrt(-disc), -(S + r3));
							u += 2 * r * Math.cos(ang / 3);
						}
						v = Math.sqrt(m.sq(u) + q);
						uv = u < 0 ? q / (v - u) : u + v;
						w = (uv - q) / (2 * v);
						k = uv / (Math.sqrt(uv + m.sq(w)) + w);
					} else k = 0;
					return k;
				};
				A1m1f_coeff = [
					1,
					4,
					64,
					0,
					256
				];
				g.A1m1f = function(eps) {
					var p = Math.floor(nA1_ / 2);
					return (m.polyval(p, A1m1f_coeff, 0, m.sq(eps)) / A1m1f_coeff[p + 1] + eps) / (1 - eps);
				};
				C1f_coeff = [
					-1,
					6,
					-16,
					32,
					-9,
					64,
					-128,
					2048,
					9,
					-16,
					768,
					3,
					-5,
					512,
					-7,
					1280,
					-7,
					2048
				];
				g.C1f = function(eps, c) {
					var eps2 = m.sq(eps), d = eps, o = 0, l = 1, p;
					for (; l <= g.nC1_; ++l) {
						p = Math.floor((g.nC1_ - l) / 2);
						c[l] = d * m.polyval(p, C1f_coeff, o, eps2) / C1f_coeff[o + p + 1];
						o += p + 2;
						d *= eps;
					}
				};
				C1pf_coeff = [
					205,
					-432,
					768,
					1536,
					4005,
					-4736,
					3840,
					12288,
					-225,
					116,
					384,
					-7173,
					2695,
					7680,
					3467,
					7680,
					38081,
					61440
				];
				g.C1pf = function(eps, c) {
					var eps2 = m.sq(eps), d = eps, o = 0, l = 1, p;
					for (; l <= g.nC1p_; ++l) {
						p = Math.floor((g.nC1p_ - l) / 2);
						c[l] = d * m.polyval(p, C1pf_coeff, o, eps2) / C1pf_coeff[o + p + 1];
						o += p + 2;
						d *= eps;
					}
				};
				A2m1f_coeff = [
					-11,
					-28,
					-192,
					0,
					256
				];
				g.A2m1f = function(eps) {
					var p = Math.floor(nA2_ / 2);
					return (m.polyval(p, A2m1f_coeff, 0, m.sq(eps)) / A2m1f_coeff[p + 1] - eps) / (1 + eps);
				};
				C2f_coeff = [
					1,
					2,
					16,
					32,
					35,
					64,
					384,
					2048,
					15,
					80,
					768,
					7,
					35,
					512,
					63,
					1280,
					77,
					2048
				];
				g.C2f = function(eps, c) {
					var eps2 = m.sq(eps), d = eps, o = 0, l = 1, p;
					for (; l <= g.nC2_; ++l) {
						p = Math.floor((g.nC2_ - l) / 2);
						c[l] = d * m.polyval(p, C2f_coeff, o, eps2) / C2f_coeff[o + p + 1];
						o += p + 2;
						d *= eps;
					}
				};
				g.Geodesic = function(a, f) {
					this.a = a;
					this.f = f;
					this._f1 = 1 - this.f;
					this._e2 = this.f * (2 - this.f);
					this._ep2 = this._e2 / m.sq(this._f1);
					this._n = this.f / (2 - this.f);
					this._b = this.a * this._f1;
					this._c2 = (m.sq(this.a) + m.sq(this._b) * (this._e2 === 0 ? 1 : (this._e2 > 0 ? m.atanh(Math.sqrt(this._e2)) : Math.atan(Math.sqrt(-this._e2))) / Math.sqrt(Math.abs(this._e2)))) / 2;
					this._etol2 = .1 * tol2_ / Math.sqrt(Math.max(.001, Math.abs(this.f)) * Math.min(1, 1 - this.f / 2) / 2);
					if (!(isFinite(this.a) && this.a > 0)) throw new Error("Equatorial radius is not positive");
					if (!(isFinite(this._b) && this._b > 0)) throw new Error("Polar semi-axis is not positive");
					this._A3x = new Array(nA3x_);
					this._C3x = new Array(nC3x_);
					this._C4x = new Array(nC4x_);
					this.A3coeff();
					this.C3coeff();
					this.C4coeff();
				};
				A3_coeff = [
					-3,
					128,
					-2,
					-3,
					64,
					-1,
					-3,
					-1,
					16,
					3,
					-1,
					-2,
					8,
					1,
					-1,
					2,
					1,
					1
				];
				g.Geodesic.prototype.A3coeff = function() {
					var o = 0, k = 0, j = nA3_ - 1, p;
					for (; j >= 0; --j) {
						p = Math.min(nA3_ - j - 1, j);
						this._A3x[k++] = m.polyval(p, A3_coeff, o, this._n) / A3_coeff[o + p + 1];
						o += p + 2;
					}
				};
				C3_coeff = [
					3,
					128,
					2,
					5,
					128,
					-1,
					3,
					3,
					64,
					-1,
					0,
					1,
					8,
					-1,
					1,
					4,
					5,
					256,
					1,
					3,
					128,
					-3,
					-2,
					3,
					64,
					1,
					-3,
					2,
					32,
					7,
					512,
					-10,
					9,
					384,
					5,
					-9,
					5,
					192,
					7,
					512,
					-14,
					7,
					512,
					21,
					2560
				];
				g.Geodesic.prototype.C3coeff = function() {
					var o = 0, k = 0, l = 1, j, p;
					for (; l < g.nC3_; ++l) for (j = g.nC3_ - 1; j >= l; --j) {
						p = Math.min(g.nC3_ - j - 1, j);
						this._C3x[k++] = m.polyval(p, C3_coeff, o, this._n) / C3_coeff[o + p + 1];
						o += p + 2;
					}
				};
				C4_coeff = [
					97,
					15015,
					1088,
					156,
					45045,
					-224,
					-4784,
					1573,
					45045,
					-10656,
					14144,
					-4576,
					-858,
					45045,
					64,
					624,
					-4576,
					6864,
					-3003,
					15015,
					100,
					208,
					572,
					3432,
					-12012,
					30030,
					45045,
					1,
					9009,
					-2944,
					468,
					135135,
					5792,
					1040,
					-1287,
					135135,
					5952,
					-11648,
					9152,
					-2574,
					135135,
					-64,
					-624,
					4576,
					-6864,
					3003,
					135135,
					8,
					10725,
					1856,
					-936,
					225225,
					-8448,
					4992,
					-1144,
					225225,
					-1440,
					4160,
					-4576,
					1716,
					225225,
					-136,
					63063,
					1024,
					-208,
					105105,
					3584,
					-3328,
					1144,
					315315,
					-128,
					135135,
					-2560,
					832,
					405405,
					128,
					99099
				];
				g.Geodesic.prototype.C4coeff = function() {
					var o = 0, k = 0, l = 0, j, p;
					for (; l < g.nC4_; ++l) for (j = g.nC4_ - 1; j >= l; --j) {
						p = g.nC4_ - j - 1;
						this._C4x[k++] = m.polyval(p, C4_coeff, o, this._n) / C4_coeff[o + p + 1];
						o += p + 2;
					}
				};
				g.Geodesic.prototype.A3f = function(eps) {
					return m.polyval(nA3x_ - 1, this._A3x, 0, eps);
				};
				g.Geodesic.prototype.C3f = function(eps, c) {
					var mult = 1, o = 0, l = 1, p;
					for (; l < g.nC3_; ++l) {
						p = g.nC3_ - l - 1;
						mult *= eps;
						c[l] = mult * m.polyval(p, this._C3x, o, eps);
						o += p + 1;
					}
				};
				g.Geodesic.prototype.C4f = function(eps, c) {
					var mult = 1, o = 0, l = 0, p;
					for (; l < g.nC4_; ++l) {
						p = g.nC4_ - l - 1;
						c[l] = mult * m.polyval(p, this._C4x, o, eps);
						o += p + 1;
						mult *= eps;
					}
				};
				g.Geodesic.prototype.Lengths = function(eps, sig12, ssig1, csig1, dn1, ssig2, csig2, dn2, cbet1, cbet2, outmask, C1a, C2a) {
					outmask &= g.OUT_MASK;
					var vals = {}, m0x = 0, J12 = 0, A1 = 0, A2 = 0, B1, B2, l, csig12, t;
					if (outmask & (g.DISTANCE | g.REDUCEDLENGTH | g.GEODESICSCALE)) {
						A1 = g.A1m1f(eps);
						g.C1f(eps, C1a);
						if (outmask & (g.REDUCEDLENGTH | g.GEODESICSCALE)) {
							A2 = g.A2m1f(eps);
							g.C2f(eps, C2a);
							m0x = A1 - A2;
							A2 = 1 + A2;
						}
						A1 = 1 + A1;
					}
					if (outmask & g.DISTANCE) {
						B1 = g.SinCosSeries(true, ssig2, csig2, C1a) - g.SinCosSeries(true, ssig1, csig1, C1a);
						vals.s12b = A1 * (sig12 + B1);
						if (outmask & (g.REDUCEDLENGTH | g.GEODESICSCALE)) {
							B2 = g.SinCosSeries(true, ssig2, csig2, C2a) - g.SinCosSeries(true, ssig1, csig1, C2a);
							J12 = m0x * sig12 + (A1 * B1 - A2 * B2);
						}
					} else if (outmask & (g.REDUCEDLENGTH | g.GEODESICSCALE)) {
						for (l = 1; l <= g.nC2_; ++l) C2a[l] = A1 * C1a[l] - A2 * C2a[l];
						J12 = m0x * sig12 + (g.SinCosSeries(true, ssig2, csig2, C2a) - g.SinCosSeries(true, ssig1, csig1, C2a));
					}
					if (outmask & g.REDUCEDLENGTH) {
						vals.m0 = m0x;
						vals.m12b = dn2 * (csig1 * ssig2) - dn1 * (ssig1 * csig2) - csig1 * csig2 * J12;
					} else vals.m12b = NaN;
					if (outmask & g.GEODESICSCALE) {
						csig12 = csig1 * csig2 + ssig1 * ssig2;
						t = this._ep2 * (cbet1 - cbet2) * (cbet1 + cbet2) / (dn1 + dn2);
						vals.M12 = csig12 + (t * ssig2 - csig2 * J12) * ssig1 / dn1;
						vals.M21 = csig12 - (t * ssig1 - csig1 * J12) * ssig2 / dn2;
					}
					return vals;
				};
				g.Geodesic.prototype.InverseStart = function(sbet1, cbet1, dn1, sbet2, cbet2, dn2, lam12, slam12, clam12, C1a, C2a) {
					var vals = {}, sbet12 = sbet2 * cbet1 - cbet2 * sbet1, cbet12 = cbet2 * cbet1 + sbet2 * sbet1, sbet12a, shortline, omg12, sbetm2, somg12, comg12, t, ssig12, csig12, x, y, lamscale, betscale, k2, eps, cbet12a, bet12a, m12b, m0, nvals, k, omg12a, lam12x;
					vals.sig12 = -1;
					sbet12a = sbet2 * cbet1;
					sbet12a += cbet2 * sbet1;
					shortline = cbet12 >= 0 && sbet12 < .5 && cbet2 * lam12 < .5;
					if (shortline) {
						sbetm2 = m.sq(sbet1 + sbet2);
						sbetm2 /= sbetm2 + m.sq(cbet1 + cbet2);
						vals.dnm = Math.sqrt(1 + this._ep2 * sbetm2);
						omg12 = lam12 / (this._f1 * vals.dnm);
						somg12 = Math.sin(omg12);
						comg12 = Math.cos(omg12);
					} else {
						somg12 = slam12;
						comg12 = clam12;
					}
					vals.salp1 = cbet2 * somg12;
					vals.calp1 = comg12 >= 0 ? sbet12 + cbet2 * sbet1 * m.sq(somg12) / (1 + comg12) : sbet12a - cbet2 * sbet1 * m.sq(somg12) / (1 - comg12);
					ssig12 = m.hypot(vals.salp1, vals.calp1);
					csig12 = sbet1 * sbet2 + cbet1 * cbet2 * comg12;
					if (shortline && ssig12 < this._etol2) {
						vals.salp2 = cbet1 * somg12;
						vals.calp2 = sbet12 - cbet1 * sbet2 * (comg12 >= 0 ? m.sq(somg12) / (1 + comg12) : 1 - comg12);
						t = m.hypot(vals.salp2, vals.calp2);
						vals.salp2 /= t;
						vals.calp2 /= t;
						vals.sig12 = Math.atan2(ssig12, csig12);
					} else if (Math.abs(this._n) > .1 || csig12 >= 0 || ssig12 >= 6 * Math.abs(this._n) * Math.PI * m.sq(cbet1)) {} else {
						lam12x = Math.atan2(-slam12, -clam12);
						if (this.f >= 0) {
							k2 = m.sq(sbet1) * this._ep2;
							eps = k2 / (2 * (1 + Math.sqrt(1 + k2)) + k2);
							lamscale = this.f * cbet1 * this.A3f(eps) * Math.PI;
							betscale = lamscale * cbet1;
							x = lam12x / lamscale;
							y = sbet12a / betscale;
						} else {
							cbet12a = cbet2 * cbet1 - sbet2 * sbet1;
							bet12a = Math.atan2(sbet12a, cbet12a);
							nvals = this.Lengths(this._n, Math.PI + bet12a, sbet1, -cbet1, dn1, sbet2, cbet2, dn2, cbet1, cbet2, g.REDUCEDLENGTH, C1a, C2a);
							m12b = nvals.m12b;
							m0 = nvals.m0;
							x = -1 + m12b / (cbet1 * cbet2 * m0 * Math.PI);
							betscale = x < -.01 ? sbet12a / x : -this.f * m.sq(cbet1) * Math.PI;
							lamscale = betscale / cbet1;
							y = lam12 / lamscale;
						}
						if (y > -tol1_ && x > -1 - xthresh_) {
							if (this.f >= 0) {
								vals.salp1 = Math.min(1, -x);
								vals.calp1 = -Math.sqrt(1 - m.sq(vals.salp1));
							} else {
								vals.calp1 = Math.max(x > -tol1_ ? 0 : -1, x);
								vals.salp1 = Math.sqrt(1 - m.sq(vals.calp1));
							}
						} else {
							k = astroid(x, y);
							omg12a = lamscale * (this.f >= 0 ? -x * k / (1 + k) : -y * (1 + k) / k);
							somg12 = Math.sin(omg12a);
							comg12 = -Math.cos(omg12a);
							vals.salp1 = cbet2 * somg12;
							vals.calp1 = sbet12a - cbet2 * sbet1 * m.sq(somg12) / (1 - comg12);
						}
					}
					if (!(vals.salp1 <= 0)) {
						t = m.hypot(vals.salp1, vals.calp1);
						vals.salp1 /= t;
						vals.calp1 /= t;
					} else {
						vals.salp1 = 1;
						vals.calp1 = 0;
					}
					return vals;
				};
				g.Geodesic.prototype.Lambda12 = function(sbet1, cbet1, dn1, sbet2, cbet2, dn2, salp1, calp1, slam120, clam120, diffp, C1a, C2a, C3a) {
					var vals = {}, t, salp0, calp0, somg1, comg1, somg2, comg2, somg12, comg12, B312, eta, k2, nvals;
					if (sbet1 === 0 && calp1 === 0) calp1 = -g.tiny_;
					salp0 = salp1 * cbet1;
					calp0 = m.hypot(calp1, salp1 * sbet1);
					vals.ssig1 = sbet1;
					somg1 = salp0 * sbet1;
					vals.csig1 = comg1 = calp1 * cbet1;
					t = m.hypot(vals.ssig1, vals.csig1);
					vals.ssig1 /= t;
					vals.csig1 /= t;
					vals.salp2 = cbet2 !== cbet1 ? salp0 / cbet2 : salp1;
					vals.calp2 = cbet2 !== cbet1 || Math.abs(sbet2) !== -sbet1 ? Math.sqrt(m.sq(calp1 * cbet1) + (cbet1 < -sbet1 ? (cbet2 - cbet1) * (cbet1 + cbet2) : (sbet1 - sbet2) * (sbet1 + sbet2))) / cbet2 : Math.abs(calp1);
					vals.ssig2 = sbet2;
					somg2 = salp0 * sbet2;
					vals.csig2 = comg2 = vals.calp2 * cbet2;
					t = m.hypot(vals.ssig2, vals.csig2);
					vals.ssig2 /= t;
					vals.csig2 /= t;
					vals.sig12 = Math.atan2(Math.max(0, vals.csig1 * vals.ssig2 - vals.ssig1 * vals.csig2), vals.csig1 * vals.csig2 + vals.ssig1 * vals.ssig2);
					somg12 = Math.max(0, comg1 * somg2 - somg1 * comg2);
					comg12 = comg1 * comg2 + somg1 * somg2;
					eta = Math.atan2(somg12 * clam120 - comg12 * slam120, comg12 * clam120 + somg12 * slam120);
					k2 = m.sq(calp0) * this._ep2;
					vals.eps = k2 / (2 * (1 + Math.sqrt(1 + k2)) + k2);
					this.C3f(vals.eps, C3a);
					B312 = g.SinCosSeries(true, vals.ssig2, vals.csig2, C3a) - g.SinCosSeries(true, vals.ssig1, vals.csig1, C3a);
					vals.domg12 = -this.f * this.A3f(vals.eps) * salp0 * (vals.sig12 + B312);
					vals.lam12 = eta + vals.domg12;
					if (diffp) {
						if (vals.calp2 === 0) vals.dlam12 = -2 * this._f1 * dn1 / sbet1;
						else {
							nvals = this.Lengths(vals.eps, vals.sig12, vals.ssig1, vals.csig1, dn1, vals.ssig2, vals.csig2, dn2, cbet1, cbet2, g.REDUCEDLENGTH, C1a, C2a);
							vals.dlam12 = nvals.m12b;
							vals.dlam12 *= this._f1 / (vals.calp2 * cbet2);
						}
					}
					return vals;
				};
				g.Geodesic.prototype.Inverse = function(lat1, lon1, lat2, lon2, outmask) {
					var r, vals;
					if (!outmask) outmask = g.STANDARD;
					if (outmask === g.LONG_UNROLL) outmask |= g.STANDARD;
					outmask &= g.OUT_MASK;
					r = this.InverseInt(lat1, lon1, lat2, lon2, outmask);
					vals = r.vals;
					if (outmask & g.AZIMUTH) {
						vals.azi1 = m.atan2d(r.salp1, r.calp1);
						vals.azi2 = m.atan2d(r.salp2, r.calp2);
					}
					return vals;
				};
				g.Geodesic.prototype.InverseInt = function(lat1, lon1, lat2, lon2, outmask) {
					var vals = {}, lon12, lon12s, lonsign, t, swapp, latsign, sbet1, cbet1, sbet2, cbet2, s12x, m12x, dn1, dn2, lam12, slam12, clam12, sig12, calp1, salp1, calp2, salp2, C1a, C2a, C3a, meridian, nvals, ssig1, csig1, ssig2, csig2, eps, omg12, dnm, numit, salp1a, calp1a, salp1b, calp1b, tripn, tripb, v, dv, dalp1, sdalp1, cdalp1, nsalp1, lengthmask, salp0, calp0, alp12, k2, A4, C4a, B41, B42, somg12, comg12, domg12, dbet1, dbet2, salp12, calp12, sdomg12, cdomg12;
					vals.lat1 = lat1 = m.LatFix(lat1);
					vals.lat2 = lat2 = m.LatFix(lat2);
					lat1 = m.AngRound(lat1);
					lat2 = m.AngRound(lat2);
					lon12 = m.AngDiff(lon1, lon2);
					lon12s = lon12.e;
					lon12 = lon12.d;
					if (outmask & g.LONG_UNROLL) {
						vals.lon1 = lon1;
						vals.lon2 = lon1 + lon12 + lon12s;
					} else {
						vals.lon1 = m.AngNormalize(lon1);
						vals.lon2 = m.AngNormalize(lon2);
					}
					lonsign = m.copysign(1, lon12);
					lon12 *= lonsign;
					lon12s *= lonsign;
					lam12 = lon12 * m.degree;
					t = m.sincosde(lon12, lon12s);
					slam12 = t.s;
					clam12 = t.c;
					lon12s = 180 - lon12 - lon12s;
					swapp = Math.abs(lat1) < Math.abs(lat2) || isNaN(lat2) ? -1 : 1;
					if (swapp < 0) {
						lonsign *= -1;
						[lat2, lat1] = [lat1, lat2];
					}
					latsign = m.copysign(1, -lat1);
					lat1 *= latsign;
					lat2 *= latsign;
					t = m.sincosd(lat1);
					sbet1 = this._f1 * t.s;
					cbet1 = t.c;
					t = m.hypot(sbet1, cbet1);
					sbet1 /= t;
					cbet1 /= t;
					cbet1 = Math.max(g.tiny_, cbet1);
					t = m.sincosd(lat2);
					sbet2 = this._f1 * t.s;
					cbet2 = t.c;
					t = m.hypot(sbet2, cbet2);
					sbet2 /= t;
					cbet2 /= t;
					cbet2 = Math.max(g.tiny_, cbet2);
					if (cbet1 < -sbet1) {
						if (cbet2 === cbet1) sbet2 = m.copysign(sbet1, sbet2);
					} else if (Math.abs(sbet2) === -sbet1) cbet2 = cbet1;
					dn1 = Math.sqrt(1 + this._ep2 * m.sq(sbet1));
					dn2 = Math.sqrt(1 + this._ep2 * m.sq(sbet2));
					C1a = new Array(g.nC1_ + 1);
					C2a = new Array(g.nC2_ + 1);
					C3a = new Array(g.nC3_);
					meridian = lat1 === -90 || slam12 === 0;
					if (meridian) {
						calp1 = clam12;
						salp1 = slam12;
						calp2 = 1;
						salp2 = 0;
						ssig1 = sbet1;
						csig1 = calp1 * cbet1;
						ssig2 = sbet2;
						csig2 = calp2 * cbet2;
						sig12 = Math.atan2(Math.max(0, csig1 * ssig2 - ssig1 * csig2), csig1 * csig2 + ssig1 * ssig2);
						nvals = this.Lengths(this._n, sig12, ssig1, csig1, dn1, ssig2, csig2, dn2, cbet1, cbet2, outmask | g.DISTANCE | g.REDUCEDLENGTH, C1a, C2a);
						s12x = nvals.s12b;
						m12x = nvals.m12b;
						if (outmask & g.GEODESICSCALE) {
							vals.M12 = nvals.M12;
							vals.M21 = nvals.M21;
						}
						if (sig12 < tol2_ || m12x >= 0) {
							if (sig12 < 3 * g.tiny_ || sig12 < tol0_ && (s12x < 0 || m12x < 0)) sig12 = m12x = s12x = 0;
							m12x *= this._b;
							s12x *= this._b;
							vals.a12 = sig12 / m.degree;
						} else meridian = false;
					}
					somg12 = 2;
					if (!meridian && sbet1 === 0 && (this.f <= 0 || lon12s >= this.f * 180)) {
						calp1 = calp2 = 0;
						salp1 = salp2 = 1;
						s12x = this.a * lam12;
						sig12 = omg12 = lam12 / this._f1;
						m12x = this._b * Math.sin(sig12);
						if (outmask & g.GEODESICSCALE) vals.M12 = vals.M21 = Math.cos(sig12);
						vals.a12 = lon12 / this._f1;
					} else if (!meridian) {
						nvals = this.InverseStart(sbet1, cbet1, dn1, sbet2, cbet2, dn2, lam12, slam12, clam12, C1a, C2a);
						sig12 = nvals.sig12;
						salp1 = nvals.salp1;
						calp1 = nvals.calp1;
						if (sig12 >= 0) {
							salp2 = nvals.salp2;
							calp2 = nvals.calp2;
							dnm = nvals.dnm;
							s12x = sig12 * this._b * dnm;
							m12x = m.sq(dnm) * this._b * Math.sin(sig12 / dnm);
							if (outmask & g.GEODESICSCALE) vals.M12 = vals.M21 = Math.cos(sig12 / dnm);
							vals.a12 = sig12 / m.degree;
							omg12 = lam12 / (this._f1 * dnm);
						} else {
							numit = 0;
							salp1a = g.tiny_;
							calp1a = 1;
							salp1b = g.tiny_;
							calp1b = -1;
							for (tripn = false, tripb = false;; ++numit) {
								nvals = this.Lambda12(sbet1, cbet1, dn1, sbet2, cbet2, dn2, salp1, calp1, slam12, clam12, numit < maxit1_, C1a, C2a, C3a);
								v = nvals.lam12;
								salp2 = nvals.salp2;
								calp2 = nvals.calp2;
								sig12 = nvals.sig12;
								ssig1 = nvals.ssig1;
								csig1 = nvals.csig1;
								ssig2 = nvals.ssig2;
								csig2 = nvals.csig2;
								eps = nvals.eps;
								domg12 = nvals.domg12;
								dv = nvals.dlam12;
								if (tripb || !(Math.abs(v) >= (tripn ? 8 : 1) * tol0_) || numit == maxit2_) break;
								if (v > 0 && (numit < maxit1_ || calp1 / salp1 > calp1b / salp1b)) {
									salp1b = salp1;
									calp1b = calp1;
								} else if (v < 0 && (numit < maxit1_ || calp1 / salp1 < calp1a / salp1a)) {
									salp1a = salp1;
									calp1a = calp1;
								}
								if (numit < maxit1_ && dv > 0) {
									dalp1 = -v / dv;
									if (Math.abs(dalp1) < Math.PI) {
										sdalp1 = Math.sin(dalp1);
										cdalp1 = Math.cos(dalp1);
										nsalp1 = salp1 * cdalp1 + calp1 * sdalp1;
										if (nsalp1 > 0) {
											calp1 = calp1 * cdalp1 - salp1 * sdalp1;
											salp1 = nsalp1;
											t = m.hypot(salp1, calp1);
											salp1 /= t;
											calp1 /= t;
											tripn = Math.abs(v) <= 16 * tol0_;
											continue;
										}
									}
								}
								salp1 = (salp1a + salp1b) / 2;
								calp1 = (calp1a + calp1b) / 2;
								t = m.hypot(salp1, calp1);
								salp1 /= t;
								calp1 /= t;
								tripn = false;
								tripb = Math.abs(salp1a - salp1) + (calp1a - calp1) < tolb_ || Math.abs(salp1 - salp1b) + (calp1 - calp1b) < tolb_;
							}
							lengthmask = outmask | (outmask & (g.REDUCEDLENGTH | g.GEODESICSCALE) ? g.DISTANCE : g.NONE);
							nvals = this.Lengths(eps, sig12, ssig1, csig1, dn1, ssig2, csig2, dn2, cbet1, cbet2, lengthmask, C1a, C2a);
							s12x = nvals.s12b;
							m12x = nvals.m12b;
							if (outmask & g.GEODESICSCALE) {
								vals.M12 = nvals.M12;
								vals.M21 = nvals.M21;
							}
							m12x *= this._b;
							s12x *= this._b;
							vals.a12 = sig12 / m.degree;
							if (outmask & g.AREA) {
								sdomg12 = Math.sin(domg12);
								cdomg12 = Math.cos(domg12);
								somg12 = slam12 * cdomg12 - clam12 * sdomg12;
								comg12 = clam12 * cdomg12 + slam12 * sdomg12;
							}
						}
					}
					if (outmask & g.DISTANCE) vals.s12 = 0 + s12x;
					if (outmask & g.REDUCEDLENGTH) vals.m12 = 0 + m12x;
					if (outmask & g.AREA) {
						salp0 = salp1 * cbet1;
						calp0 = m.hypot(calp1, salp1 * sbet1);
						if (calp0 !== 0 && salp0 !== 0) {
							ssig1 = sbet1;
							csig1 = calp1 * cbet1;
							ssig2 = sbet2;
							csig2 = calp2 * cbet2;
							k2 = m.sq(calp0) * this._ep2;
							eps = k2 / (2 * (1 + Math.sqrt(1 + k2)) + k2);
							A4 = m.sq(this.a) * calp0 * salp0 * this._e2;
							t = m.hypot(ssig1, csig1);
							ssig1 /= t;
							csig1 /= t;
							t = m.hypot(ssig2, csig2);
							ssig2 /= t;
							csig2 /= t;
							C4a = new Array(g.nC4_);
							this.C4f(eps, C4a);
							B41 = g.SinCosSeries(false, ssig1, csig1, C4a);
							B42 = g.SinCosSeries(false, ssig2, csig2, C4a);
							vals.S12 = A4 * (B42 - B41);
						} else vals.S12 = 0;
						if (!meridian && somg12 == 2) {
							somg12 = Math.sin(omg12);
							comg12 = Math.cos(omg12);
						}
						if (!meridian && comg12 > -.7071 && sbet2 - sbet1 < 1.75) {
							domg12 = 1 + comg12;
							dbet1 = 1 + cbet1;
							dbet2 = 1 + cbet2;
							alp12 = 2 * Math.atan2(somg12 * (sbet1 * dbet2 + sbet2 * dbet1), domg12 * (sbet1 * sbet2 + dbet1 * dbet2));
						} else {
							salp12 = salp2 * calp1 - calp2 * salp1;
							calp12 = calp2 * calp1 + salp2 * salp1;
							if (salp12 === 0 && calp12 < 0) {
								salp12 = g.tiny_ * calp1;
								calp12 = -1;
							}
							alp12 = Math.atan2(salp12, calp12);
						}
						vals.S12 += this._c2 * alp12;
						vals.S12 *= swapp * lonsign * latsign;
						vals.S12 += 0;
					}
					if (swapp < 0) {
						[salp2, salp1] = [salp1, salp2];
						[calp2, calp1] = [calp1, calp2];
						if (outmask & g.GEODESICSCALE) [vals.M21, vals.M12] = [vals.M12, vals.M21];
					}
					salp1 *= swapp * lonsign;
					calp1 *= swapp * latsign;
					salp2 *= swapp * lonsign;
					calp2 *= swapp * latsign;
					return {
						vals,
						salp1,
						calp1,
						salp2,
						calp2
					};
				};
				g.Geodesic.prototype.GenDirect = function(lat1, lon1, azi1, arcmode, s12_a12, outmask) {
					var line;
					if (!outmask) outmask = g.STANDARD;
					else if (outmask === g.LONG_UNROLL) outmask |= g.STANDARD;
					if (!arcmode) outmask |= g.DISTANCE_IN;
					line = new l.GeodesicLine(this, lat1, lon1, azi1, outmask);
					return line.GenPosition(arcmode, s12_a12, outmask);
				};
				g.Geodesic.prototype.Direct = function(lat1, lon1, azi1, s12, outmask) {
					return this.GenDirect(lat1, lon1, azi1, false, s12, outmask);
				};
				g.Geodesic.prototype.ArcDirect = function(lat1, lon1, azi1, a12, outmask) {
					return this.GenDirect(lat1, lon1, azi1, true, a12, outmask);
				};
				g.Geodesic.prototype.Line = function(lat1, lon1, azi1, caps) {
					return new l.GeodesicLine(this, lat1, lon1, azi1, caps);
				};
				g.Geodesic.prototype.DirectLine = function(lat1, lon1, azi1, s12, caps) {
					return this.GenDirectLine(lat1, lon1, azi1, false, s12, caps);
				};
				g.Geodesic.prototype.ArcDirectLine = function(lat1, lon1, azi1, a12, caps) {
					return this.GenDirectLine(lat1, lon1, azi1, true, a12, caps);
				};
				g.Geodesic.prototype.GenDirectLine = function(lat1, lon1, azi1, arcmode, s12_a12, caps) {
					var t;
					if (!caps) caps = g.STANDARD | g.DISTANCE_IN;
					if (!arcmode) caps |= g.DISTANCE_IN;
					t = new l.GeodesicLine(this, lat1, lon1, azi1, caps);
					t.GenSetDistance(arcmode, s12_a12);
					return t;
				};
				g.Geodesic.prototype.InverseLine = function(lat1, lon1, lat2, lon2, caps) {
					var r, t, azi1;
					if (!caps) caps = g.STANDARD | g.DISTANCE_IN;
					r = this.InverseInt(lat1, lon1, lat2, lon2, g.ARC);
					azi1 = m.atan2d(r.salp1, r.calp1);
					if (caps & (g.OUT_MASK & g.DISTANCE_IN)) caps |= g.DISTANCE;
					t = new l.GeodesicLine(this, lat1, lon1, azi1, caps, r.salp1, r.calp1);
					t.SetArc(r.vals.a12);
					return t;
				};
				g.Geodesic.prototype.Polygon = function(polyline) {
					return new p.PolygonArea(this, polyline);
				};
				g.WGS84 = new g.Geodesic(c.WGS84.a, c.WGS84.f);
			})(geodesic.Geodesic, geodesic.GeodesicLine, geodesic.PolygonArea, geodesic.Math, geodesic.Constants);
			(function(g, l, m) {
				"use strict";
				l.GeodesicLine = function(geod, lat1, lon1, azi1, caps, salp1, calp1) {
					var t, cbet1, sbet1, eps, s, c;
					if (!caps) caps = g.STANDARD | g.DISTANCE_IN;
					this.a = geod.a;
					this.f = geod.f;
					this._b = geod._b;
					this._c2 = geod._c2;
					this._f1 = geod._f1;
					this.caps = caps | g.LATITUDE | g.AZIMUTH | g.LONG_UNROLL;
					this.lat1 = m.LatFix(lat1);
					this.lon1 = lon1;
					if (typeof salp1 === "undefined" || typeof calp1 === "undefined") {
						this.azi1 = m.AngNormalize(azi1);
						t = m.sincosd(m.AngRound(this.azi1));
						this.salp1 = t.s;
						this.calp1 = t.c;
					} else {
						this.azi1 = azi1;
						this.salp1 = salp1;
						this.calp1 = calp1;
					}
					t = m.sincosd(m.AngRound(this.lat1));
					sbet1 = this._f1 * t.s;
					cbet1 = t.c;
					t = m.hypot(sbet1, cbet1);
					sbet1 /= t;
					cbet1 /= t;
					cbet1 = Math.max(g.tiny_, cbet1);
					this._dn1 = Math.sqrt(1 + geod._ep2 * m.sq(sbet1));
					this._salp0 = this.salp1 * cbet1;
					this._calp0 = m.hypot(this.calp1, this.salp1 * sbet1);
					this._ssig1 = sbet1;
					this._somg1 = this._salp0 * sbet1;
					this._csig1 = this._comg1 = sbet1 !== 0 || this.calp1 !== 0 ? cbet1 * this.calp1 : 1;
					t = m.hypot(this._ssig1, this._csig1);
					this._ssig1 /= t;
					this._csig1 /= t;
					this._k2 = m.sq(this._calp0) * geod._ep2;
					eps = this._k2 / (2 * (1 + Math.sqrt(1 + this._k2)) + this._k2);
					if (this.caps & g.CAP_C1) {
						this._A1m1 = g.A1m1f(eps);
						this._C1a = new Array(g.nC1_ + 1);
						g.C1f(eps, this._C1a);
						this._B11 = g.SinCosSeries(true, this._ssig1, this._csig1, this._C1a);
						s = Math.sin(this._B11);
						c = Math.cos(this._B11);
						this._stau1 = this._ssig1 * c + this._csig1 * s;
						this._ctau1 = this._csig1 * c - this._ssig1 * s;
					}
					if (this.caps & g.CAP_C1p) {
						this._C1pa = new Array(g.nC1p_ + 1);
						g.C1pf(eps, this._C1pa);
					}
					if (this.caps & g.CAP_C2) {
						this._A2m1 = g.A2m1f(eps);
						this._C2a = new Array(g.nC2_ + 1);
						g.C2f(eps, this._C2a);
						this._B21 = g.SinCosSeries(true, this._ssig1, this._csig1, this._C2a);
					}
					if (this.caps & g.CAP_C3) {
						this._C3a = new Array(g.nC3_);
						geod.C3f(eps, this._C3a);
						this._A3c = -this.f * this._salp0 * geod.A3f(eps);
						this._B31 = g.SinCosSeries(true, this._ssig1, this._csig1, this._C3a);
					}
					if (this.caps & g.CAP_C4) {
						this._C4a = new Array(g.nC4_);
						geod.C4f(eps, this._C4a);
						this._A4 = m.sq(this.a) * this._calp0 * this._salp0 * geod._e2;
						this._B41 = g.SinCosSeries(false, this._ssig1, this._csig1, this._C4a);
					}
					this.a13 = this.s13 = NaN;
				};
				l.GeodesicLine.prototype.GenPosition = function(arcmode, s12_a12, outmask) {
					var vals = {}, sig12, ssig12, csig12, B12, AB1, ssig2, csig2, tau12, s, c, serr, omg12, lam12, lon12, E, sbet2, cbet2, somg2, comg2, salp2, calp2, dn2, B22, AB2, J12, t, B42, salp12, calp12;
					if (!outmask) outmask = g.STANDARD;
					else if (outmask === g.LONG_UNROLL) outmask |= g.STANDARD;
					outmask &= this.caps & g.OUT_MASK;
					vals.lat1 = this.lat1;
					vals.azi1 = this.azi1;
					vals.lon1 = outmask & g.LONG_UNROLL ? this.lon1 : m.AngNormalize(this.lon1);
					if (arcmode) vals.a12 = s12_a12;
					else vals.s12 = s12_a12;
					if (!(arcmode || this.caps & g.DISTANCE_IN & g.OUT_MASK)) {
						vals.a12 = NaN;
						return vals;
					}
					B12 = 0;
					AB1 = 0;
					if (arcmode) {
						sig12 = s12_a12 * m.degree;
						t = m.sincosd(s12_a12);
						ssig12 = t.s;
						csig12 = t.c;
					} else {
						tau12 = s12_a12 / (this._b * (1 + this._A1m1));
						s = Math.sin(tau12);
						c = Math.cos(tau12);
						B12 = -g.SinCosSeries(true, this._stau1 * c + this._ctau1 * s, this._ctau1 * c - this._stau1 * s, this._C1pa);
						sig12 = tau12 - (B12 - this._B11);
						ssig12 = Math.sin(sig12);
						csig12 = Math.cos(sig12);
						if (Math.abs(this.f) > .01) {
							ssig2 = this._ssig1 * csig12 + this._csig1 * ssig12;
							csig2 = this._csig1 * csig12 - this._ssig1 * ssig12;
							B12 = g.SinCosSeries(true, ssig2, csig2, this._C1a);
							serr = (1 + this._A1m1) * (sig12 + (B12 - this._B11)) - s12_a12 / this._b;
							sig12 = sig12 - serr / Math.sqrt(1 + this._k2 * m.sq(ssig2));
							ssig12 = Math.sin(sig12);
							csig12 = Math.cos(sig12);
						}
					}
					ssig2 = this._ssig1 * csig12 + this._csig1 * ssig12;
					csig2 = this._csig1 * csig12 - this._ssig1 * ssig12;
					dn2 = Math.sqrt(1 + this._k2 * m.sq(ssig2));
					if (outmask & (g.DISTANCE | g.REDUCEDLENGTH | g.GEODESICSCALE)) {
						if (arcmode || Math.abs(this.f) > .01) B12 = g.SinCosSeries(true, ssig2, csig2, this._C1a);
						AB1 = (1 + this._A1m1) * (B12 - this._B11);
					}
					sbet2 = this._calp0 * ssig2;
					cbet2 = m.hypot(this._salp0, this._calp0 * csig2);
					if (cbet2 === 0) cbet2 = csig2 = g.tiny_;
					salp2 = this._salp0;
					calp2 = this._calp0 * csig2;
					if (arcmode && outmask & g.DISTANCE) vals.s12 = this._b * ((1 + this._A1m1) * sig12 + AB1);
					if (outmask & g.LONGITUDE) {
						somg2 = this._salp0 * ssig2;
						comg2 = csig2;
						E = m.copysign(1, this._salp0);
						omg12 = outmask & g.LONG_UNROLL ? E * (sig12 - (Math.atan2(ssig2, csig2) - Math.atan2(this._ssig1, this._csig1)) + (Math.atan2(E * somg2, comg2) - Math.atan2(E * this._somg1, this._comg1))) : Math.atan2(somg2 * this._comg1 - comg2 * this._somg1, comg2 * this._comg1 + somg2 * this._somg1);
						lam12 = omg12 + this._A3c * (sig12 + (g.SinCosSeries(true, ssig2, csig2, this._C3a) - this._B31));
						lon12 = lam12 / m.degree;
						vals.lon2 = outmask & g.LONG_UNROLL ? this.lon1 + lon12 : m.AngNormalize(m.AngNormalize(this.lon1) + m.AngNormalize(lon12));
					}
					if (outmask & g.LATITUDE) vals.lat2 = m.atan2d(sbet2, this._f1 * cbet2);
					if (outmask & g.AZIMUTH) vals.azi2 = m.atan2d(salp2, calp2);
					if (outmask & (g.REDUCEDLENGTH | g.GEODESICSCALE)) {
						B22 = g.SinCosSeries(true, ssig2, csig2, this._C2a);
						AB2 = (1 + this._A2m1) * (B22 - this._B21);
						J12 = (this._A1m1 - this._A2m1) * sig12 + (AB1 - AB2);
						if (outmask & g.REDUCEDLENGTH) vals.m12 = this._b * (dn2 * (this._csig1 * ssig2) - this._dn1 * (this._ssig1 * csig2) - this._csig1 * csig2 * J12);
						if (outmask & g.GEODESICSCALE) {
							t = this._k2 * (ssig2 - this._ssig1) * (ssig2 + this._ssig1) / (this._dn1 + dn2);
							vals.M12 = csig12 + (t * ssig2 - csig2 * J12) * this._ssig1 / this._dn1;
							vals.M21 = csig12 - (t * this._ssig1 - this._csig1 * J12) * ssig2 / dn2;
						}
					}
					if (outmask & g.AREA) {
						B42 = g.SinCosSeries(false, ssig2, csig2, this._C4a);
						if (this._calp0 === 0 || this._salp0 === 0) {
							salp12 = salp2 * this.calp1 - calp2 * this.salp1;
							calp12 = calp2 * this.calp1 + salp2 * this.salp1;
						} else {
							salp12 = this._calp0 * this._salp0 * (csig12 <= 0 ? this._csig1 * (1 - csig12) + ssig12 * this._ssig1 : ssig12 * (this._csig1 * ssig12 / (1 + csig12) + this._ssig1));
							calp12 = m.sq(this._salp0) + m.sq(this._calp0) * this._csig1 * csig2;
						}
						vals.S12 = this._c2 * Math.atan2(salp12, calp12) + this._A4 * (B42 - this._B41);
					}
					if (!arcmode) vals.a12 = sig12 / m.degree;
					return vals;
				};
				l.GeodesicLine.prototype.Position = function(s12, outmask) {
					return this.GenPosition(false, s12, outmask);
				};
				l.GeodesicLine.prototype.ArcPosition = function(a12, outmask) {
					return this.GenPosition(true, a12, outmask);
				};
				l.GeodesicLine.prototype.GenSetDistance = function(arcmode, s13_a13) {
					if (arcmode) this.SetArc(s13_a13);
					else this.SetDistance(s13_a13);
				};
				l.GeodesicLine.prototype.SetDistance = function(s13) {
					var r;
					this.s13 = s13;
					r = this.GenPosition(false, this.s13, g.ARC);
					this.a13 = 0 + r.a12;
				};
				l.GeodesicLine.prototype.SetArc = function(a13) {
					var r;
					this.a13 = a13;
					r = this.GenPosition(true, this.a13, g.DISTANCE);
					this.s13 = 0 + r.s12;
				};
			})(geodesic.Geodesic, geodesic.GeodesicLine, geodesic.Math);
			(function(p, g, m, a) {
				"use strict";
				var transit = function(lon1, lon2) {
					var lon12 = m.AngDiff(lon1, lon2).d;
					lon1 = m.AngNormalize(lon1);
					lon2 = m.AngNormalize(lon2);
					return lon12 > 0 && (lon1 < 0 && lon2 >= 0 || lon1 > 0 && lon2 === 0) ? 1 : lon12 < 0 && lon1 >= 0 && lon2 < 0 ? -1 : 0;
				}, transitdirect = function(lon1, lon2) {
					lon1 = lon1 % 720;
					lon2 = lon2 % 720;
					return (0 <= lon2 && lon2 < 360 || lon2 < -360 ? 0 : 1) - (0 <= lon1 && lon1 < 360 || lon1 < -360 ? 0 : 1);
				}, AreaReduceA = function(area, area0, crossings, reverse, sign) {
					area.Remainder(area0);
					if (crossings & 1) area.Add((area.Sum() < 0 ? 1 : -1) * area0 / 2);
					if (!reverse) area.Negate();
					if (sign) {
						if (area.Sum() > area0 / 2) area.Add(-area0);
						else if (area.Sum() <= -area0 / 2) area.Add(+area0);
					} else if (area.Sum() >= area0) area.Add(-area0);
					else if (area.Sum() < 0) area.Add(+area0);
					return 0 + area.Sum();
				}, AreaReduceB = function(area, area0, crossings, reverse, sign) {
					area = m.remainder(area, area0);
					if (crossings & 1) area += (area < 0 ? 1 : -1) * area0 / 2;
					if (!reverse) area *= -1;
					if (sign) {
						if (area > area0 / 2) area -= area0;
						else if (area <= -area0 / 2) area += area0;
					} else if (area >= area0) area -= area0;
					else if (area < 0) area += area0;
					return 0 + area;
				};
				p.PolygonArea = function(geod, polyline) {
					this._geod = geod;
					this.a = this._geod.a;
					this.f = this._geod.f;
					this._area0 = 4 * Math.PI * geod._c2;
					this.polyline = !polyline ? false : polyline;
					this._mask = g.LATITUDE | g.LONGITUDE | g.DISTANCE | (this.polyline ? g.NONE : g.AREA | g.LONG_UNROLL);
					if (!this.polyline) this._areasum = new a.Accumulator(0);
					this._perimetersum = new a.Accumulator(0);
					this.Clear();
				};
				p.PolygonArea.prototype.Clear = function() {
					this.num = 0;
					this._crossings = 0;
					if (!this.polyline) this._areasum.Set(0);
					this._perimetersum.Set(0);
					this._lat0 = this._lon0 = this.lat = this.lon = NaN;
				};
				p.PolygonArea.prototype.AddPoint = function(lat, lon) {
					var t;
					if (this.num === 0) {
						this._lat0 = this.lat = lat;
						this._lon0 = this.lon = lon;
					} else {
						t = this._geod.Inverse(this.lat, this.lon, lat, lon, this._mask);
						this._perimetersum.Add(t.s12);
						if (!this.polyline) {
							this._areasum.Add(t.S12);
							this._crossings += transit(this.lon, lon);
						}
						this.lat = lat;
						this.lon = lon;
					}
					++this.num;
				};
				p.PolygonArea.prototype.AddEdge = function(azi, s) {
					var t;
					if (this.num) {
						t = this._geod.Direct(this.lat, this.lon, azi, s, this._mask);
						this._perimetersum.Add(s);
						if (!this.polyline) {
							this._areasum.Add(t.S12);
							this._crossings += transitdirect(this.lon, t.lon2);
						}
						this.lat = t.lat2;
						this.lon = t.lon2;
					}
					++this.num;
				};
				p.PolygonArea.prototype.Compute = function(reverse, sign) {
					var vals = { number: this.num }, t, tempsum;
					if (this.num < 2) {
						vals.perimeter = 0;
						if (!this.polyline) vals.area = 0;
						return vals;
					}
					if (this.polyline) {
						vals.perimeter = this._perimetersum.Sum();
						return vals;
					}
					t = this._geod.Inverse(this.lat, this.lon, this._lat0, this._lon0, this._mask);
					vals.perimeter = this._perimetersum.Sum(t.s12);
					tempsum = new a.Accumulator(this._areasum);
					tempsum.Add(t.S12);
					vals.area = AreaReduceA(tempsum, this._area0, this._crossings + transit(this.lon, this._lon0), reverse, sign);
					return vals;
				};
				p.PolygonArea.prototype.TestPoint = function(lat, lon, reverse, sign) {
					var vals = { number: this.num + 1 }, t, tempsum, crossings, i;
					if (this.num === 0) {
						vals.perimeter = 0;
						if (!this.polyline) vals.area = 0;
						return vals;
					}
					vals.perimeter = this._perimetersum.Sum();
					tempsum = this.polyline ? 0 : this._areasum.Sum();
					crossings = this._crossings;
					for (i = 0; i < (this.polyline ? 1 : 2); ++i) {
						t = this._geod.Inverse(i === 0 ? this.lat : lat, i === 0 ? this.lon : lon, i !== 0 ? this._lat0 : lat, i !== 0 ? this._lon0 : lon, this._mask);
						vals.perimeter += t.s12;
						if (!this.polyline) {
							tempsum += t.S12;
							crossings += transit(i === 0 ? this.lon : lon, i !== 0 ? this._lon0 : lon);
						}
					}
					if (this.polyline) return vals;
					vals.area = AreaReduceB(tempsum, this._area0, crossings, reverse, sign);
					return vals;
				};
				p.PolygonArea.prototype.TestEdge = function(azi, s, reverse, sign) {
					var vals = { number: this.num ? this.num + 1 : 0 }, t, tempsum, crossings;
					if (this.num === 0) return vals;
					vals.perimeter = this._perimetersum.Sum() + s;
					if (this.polyline) return vals;
					tempsum = this._areasum.Sum();
					crossings = this._crossings;
					t = this._geod.Direct(this.lat, this.lon, azi, s, this._mask);
					tempsum += t.S12;
					crossings += transitdirect(this.lon, t.lon2);
					crossings += transit(t.lon2, this._lon0);
					t = this._geod.Inverse(t.lat2, t.lon2, this._lat0, this._lon0, this._mask);
					vals.perimeter += t.s12;
					tempsum += t.S12;
					vals.area = AreaReduceB(tempsum, this._area0, crossings, reverse, sign);
					return vals;
				};
			})(geodesic.PolygonArea, geodesic.Geodesic, geodesic.Math, geodesic.Accumulator);
			cb(geodesic);
		})(function(geo) {
			if (typeof module === "object" && module.exports) module.exports = geo;
			else if (typeof define === "function" && define.amd) define("geographiclib-geodesic", [], function() {
				return geo;
			});
			else window.geodesic = geo;
		});
	})))(), 1);
	/** Karney geodesics via GeographicLib; antipodal inputs are supported. */
	var EllipsoidGeodesic = class {
		ellipsoid;
		start = new Cartographic();
		end = new Cartographic();
		surfaceDistance = 0;
		startHeading = 0;
		endHeading = 0;
		geodesic;
		constructor(ellipsoid = Ellipsoid.WGS84, start, end) {
			this.ellipsoid = ellipsoid;
			this.geodesic = this.createGeodesic(ellipsoid);
			if (start && end) this.setEndPoints(start, end);
		}
		createGeodesic(e) {
			if (e.x !== e.y) throw new RangeError("Geodesics require an ellipsoid of revolution about Z");
			return new import_geographiclib_geodesic_min.default.Geodesic.Geodesic(e.x, (e.x - e.z) / e.x);
		}
		setEndPoints(start, end) {
			this.start = start.clone().validate();
			this.end = end.clone().validate();
			return this.computeProperties();
		}
		computeProperties(ellipsoid = this.ellipsoid) {
			this.ellipsoid = ellipsoid;
			this.geodesic = this.createGeodesic(ellipsoid);
			const d = 180 / Math.PI, r = this.geodesic.Inverse(this.start.latitude * d, this.start.longitude * d, this.end.latitude * d, this.end.longitude * d);
			this.surfaceDistance = r.s12;
			this.startHeading = r.azi1 * Math.PI / 180;
			this.endHeading = r.azi2 * Math.PI / 180;
			return this;
		}
		interpolateUsingSurfaceDistance(distance, result) {
			if (!Number.isFinite(distance)) throw new RangeError("Distance must be finite");
			const d = 180 / Math.PI, r = this.geodesic.Direct(this.start.latitude * d, this.start.longitude * d, this.startHeading * d, distance);
			return Cartographic.fromDegrees(r.lon2, r.lat2, 0, result);
		}
		interpolateUsingFraction(fraction, result) {
			return this.interpolateUsingSurfaceDistance(fraction * this.surfaceDistance, result);
		}
	};
	// src-gis/math/GVec3.ts
	var GVec3 = class GVec3 extends Vec3 {
		static fromDegrees(longitude, latitude, height = 0, ellipsoid = wgs84RadiiSquared) {
			return this.fromRadians(longitude * Math.PI / 180, latitude * Math.PI / 180, height, ellipsoid);
		}
		static fromRadians(longitude, latitude, height = 0, ellipsoid = wgs84RadiiSquared) {
			return (ellipsoid instanceof Ellipsoid ? ellipsoid : new Ellipsoid(Math.sqrt(ellipsoid.x), Math.sqrt(ellipsoid.y), Math.sqrt(ellipsoid.z))).cartographicToCartesian(new Cartographic(longitude, latitude, height), new GVec3());
		}
		static toCartographic(point, ellipsoid = Ellipsoid.WGS84) {
			return ellipsoid.cartesianToCartographic(point);
		}
		toCartographic(ellipsoid = Ellipsoid.WGS84) {
			return GVec3.toCartographic(this, ellipsoid);
		}
	};
	// src-gis/scene/GeographicTilingScheme.ts
	var GeographicTilingScheme = class {
		static MAX_VALUE = Object.freeze(new Rectangle$1(-Math.PI, -Math.PI / 2, Math.PI, Math.PI / 2));
		ellipsoid;
		rectangle;
		nx;
		ny;
		constructor(options = {}) {
			this.nx = options.numberOfLevelZeroTilesX ?? 2;
			this.ny = options.numberOfLevelZeroTilesY ?? 1;
			if (![this.nx, this.ny].every((v) => Number.isSafeInteger(v) && v > 0)) throw new RangeError("Tile counts must be positive integers");
			this.ellipsoid = options.ellipsoid ?? Ellipsoid.WGS84;
			this.rectangle = options.rectangle?.clone() ?? new Rectangle$1(-Math.PI, -Math.PI / 2, Math.PI, Math.PI / 2);
			this.rectangle.validate();
			if (this.rectangle.width <= 0 || this.rectangle.height <= 0) throw new RangeError("Tiling rectangle must have positive area");
		}
		count(n, level) {
			const count = n * 2 ** level;
			if (!Number.isInteger(level) || level < 0 || !Number.isSafeInteger(count)) throw new RangeError("Invalid tile level");
			return count;
		}
		getNumberOfXTilesAtLevel(level) {
			return this.count(this.nx, level);
		}
		getNumberOfYTilesAtLevel(level) {
			return this.count(this.ny, level);
		}
		tileXYToRectangle(x, y, level, result = new Rectangle$1()) {
			const nx = this.getNumberOfXTilesAtLevel(level), ny = this.getNumberOfYTilesAtLevel(level), r = this.rectangle;
			if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= nx || y < 0 || y >= ny) throw new RangeError("Tile outside scheme");
			const wrap = (lon) => lon > Math.PI ? lon - 2 * Math.PI : lon;
			return Rectangle$1.fromRadians(wrap(r.west + x * r.width / nx), r.north - (y + 1) * r.height / ny, wrap(r.west + (x + 1) * r.width / nx), r.north - y * r.height / ny, result);
		}
		positionToTileXY(position, level) {
			position.validate();
			if (!this.rectangle.contains(position)) return void 0;
			const nx = this.getNumberOfXTilesAtLevel(level), ny = this.getNumberOfYTilesAtLevel(level);
			let dx = position.longitude - this.rectangle.west;
			if (dx < 0) dx += 2 * Math.PI;
			return {
				x: Math.min(nx - 1, Math.floor(dx / this.rectangle.width * nx)),
				y: Math.min(ny - 1, Math.floor((this.rectangle.north - position.latitude) / this.rectangle.height * ny))
			};
		}
	};
	// src-gis/core/TaskProcessor.ts
	var TaskProcessor = class {
		executor;
		maximumActiveTasks;
		workerFactory;
		nextID = 0;
		worker;
		destroyed = false;
		pending = /* @__PURE__ */ new Map();
		constructor(executor, maximumActiveTasks = 5, workerFactory = (url) => new Worker(url, { type: "module" })) {
			this.executor = executor;
			this.maximumActiveTasks = maximumActiveTasks;
			this.workerFactory = workerFactory;
			if (!Number.isSafeInteger(maximumActiveTasks) || maximumActiveTasks < 1) throw new RangeError("Maximum tasks must be a positive integer");
		}
		get activeTasks() {
			return this.pending.size;
		}
		complete = (event) => {
			const data = event.data, task = this.pending.get(data.id);
			if (!task) return;
			this.pending.delete(data.id);
			if (data.error !== void 0) {
				const error = new Error(typeof data.error === "string" ? data.error : data.error.message ?? "Worker task failed");
				if (typeof data.error === "object") {
					error.name = data.error.name ?? "Error";
					if (data.error.stack) error.stack = data.error.stack;
				}
				task.reject(error);
			} else task.resolve(data.result);
		};
		fail = (event) => {
			const error = new Error(event.message ?? "Worker failed");
			for (const task of this.pending.values()) task.reject(error);
			this.pending.clear();
			this.detachWorker();
		};
		detachWorker() {
			if (this.worker) {
				this.worker.removeEventListener("message", this.complete);
				this.worker.removeEventListener("error", this.fail);
				this.worker.terminate();
				this.worker = void 0;
			}
		}
		scheduleTask(parameters, transferableObjects = []) {
			if (this.destroyed) return Promise.reject(/* @__PURE__ */ new Error("TaskProcessor has been destroyed"));
			if (this.pending.size >= this.maximumActiveTasks) return void 0;
			const id = this.nextID++;
			return new Promise((resolve, reject) => {
				this.pending.set(id, {
					resolve,
					reject
				});
				if (typeof this.executor === "function") Promise.resolve().then(() => {
					if (this.destroyed) throw new Error("TaskProcessor has been destroyed");
					return this.executor(parameters);
				}).then((result) => this.complete({ data: {
					id,
					result
				} }), (error) => {
					const task = this.pending.get(id);
					this.pending.delete(id);
					task?.reject(error);
				});
				else try {
					if (!this.worker) {
						this.worker = typeof this.executor === "string" || this.executor instanceof URL ? this.workerFactory(this.executor) : this.executor;
						this.worker.addEventListener("message", this.complete);
						this.worker.addEventListener("error", this.fail);
					}
					this.worker.postMessage({
						id,
						parameters
					}, transferableObjects);
				} catch (error) {
					this.pending.delete(id);
					reject(error);
				}
			});
		}
		isDestroyed() {
			return this.destroyed;
		}
		destroy() {
			if (this.destroyed) return;
			this.destroyed = true;
			for (const task of this.pending.values()) task.reject(/* @__PURE__ */ new Error("TaskProcessor has been destroyed"));
			this.pending.clear();
			this.detachWorker();
		}
	};
	// src-gis/core/HeightmapTerrainData.ts
	/** Samples run west to east, rows north to south. Heights are meters on WGS84. */
	var HeightmapTerrainData = class {
		buffer;
		width;
		height;
		constructor(options) {
			const { width, height, buffer } = options;
			if (![width, height].every((v) => Number.isSafeInteger(v) && v >= 2) || buffer.length !== width * height) throw new RangeError("Invalid heightmap dimensions");
			this.width = width;
			this.height = height;
			const scale = options.heightScale ?? 1, offset = options.heightOffset ?? 0;
			this.buffer = Float64Array.from(buffer, (v) => v * scale + offset);
			if (!this.buffer.every(Number.isFinite)) throw new RangeError("Heights must be finite");
		}
		interpolateHeight(rectangle, longitude, latitude) {
			if (!rectangle.contains(new Cartographic(longitude, latitude))) return void 0;
			if (rectangle.width <= 0 || rectangle.height <= 0) throw new RangeError("Heightmap requires a nonempty rectangle");
			let dx = longitude - rectangle.west;
			if (dx < 0) dx += Math.PI * 2;
			const x = Math.max(0, Math.min(this.width - 1, dx / rectangle.width * (this.width - 1))), y = Math.max(0, Math.min(this.height - 1, (rectangle.north - latitude) / rectangle.height * (this.height - 1)));
			const ix = Math.min(this.width - 2, Math.floor(x)), iy = Math.min(this.height - 2, Math.floor(y)), u = x - ix, v = y - iy, k = iy * this.width + ix;
			return (1 - v) * ((1 - u) * this.buffer[k] + u * this.buffer[k + 1]) + v * ((1 - u) * this.buffer[k + this.width] + u * this.buffer[k + this.width + 1]);
		}
		createMesh(rectangle, ellipsoid = Ellipsoid.WGS84) {
			const position = [], normal = [], uv = [], index = [];
			for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) {
				const u = x / (this.width - 1), v = y / (this.height - 1), longitude = rectangle.west + u * rectangle.width, latitude = rectangle.north - v * rectangle.height;
				const p = ellipsoid.cartographicToCartesian(new Cartographic(longitude, latitude, this.buffer[y * this.width + x]));
				position.push(p.x, p.y, p.z);
				const n = ellipsoid.geodeticSurfaceNormal(p);
				normal.push(n.x, n.y, n.z);
				uv.push(u, 1 - v);
				if (x + 1 < this.width && y + 1 < this.height) {
					const k = y * this.width + x;
					index.push(k, k + this.width, k + 1, k + 1, k + this.width, k + this.width + 1);
				}
			}
			return {
				position,
				normal,
				uv,
				index
			};
		}
	};
	// src-gis/provider/TerrainProvider.ts
	var TerrainProvider = class {
		getTileDataAvailable(x, y, level) {
			try {
				this.tilingScheme.tileXYToRectangle(x, y, level);
				return true;
			} catch {
				return false;
			}
		}
	};
	// src-gis/core/EllipsoidTerrainProvider.ts
	var EllipsoidTerrainProvider = class extends TerrainProvider {
		ready = true;
		tilingScheme;
		constructor(options = {}) {
			super();
			this.tilingScheme = new GeographicTilingScheme({ ellipsoid: options.ellipsoid });
		}
		async requestTileGeometry(x, y, level, request) {
			request?.signal?.throwIfAborted();
			this.tilingScheme.tileXYToRectangle(x, y, level);
			return new HeightmapTerrainData({
				buffer: /* @__PURE__ */ new Float32Array(256),
				width: 16,
				height: 16
			});
		}
	};
	// src-gis/provider/DcTerrainProvider.ts
	/** URL template returning JSON { width, height, buffer: number[], heightScale?, heightOffset? }. */
	var DcTerrainProvider = class extends TerrainProvider {
		options;
		ready = true;
		tilingScheme;
		fetcher;
		constructor(options) {
			super();
			this.options = options;
			if (!options.url) throw new TypeError("Terrain URL is required");
			this.fetcher = options.fetch ?? globalThis.fetch;
			this.tilingScheme = new GeographicTilingScheme({ ellipsoid: options.ellipsoid ?? Ellipsoid.WGS84 });
		}
		getTileDataAvailable(x, y, level) {
			return super.getTileDataAvailable(x, y, level) && level >= (this.options.minimumLevel ?? 0) && level <= (this.options.maximumLevel ?? 30);
		}
		async requestTileGeometry(x, y, level, request) {
			if (!this.getTileDataAvailable(x, y, level)) throw new RangeError("Terrain tile unavailable");
			const url = this.options.url.replace(/\{([xyz])\}/g, (_, key) => String(key === "x" ? x : key === "y" ? y : level));
			const response = await this.fetcher(url, { signal: request?.signal });
			if (!response.ok) throw new Error(`Terrain request failed (${response.status}): ${url}`);
			return new HeightmapTerrainData(await response.json());
		}
	};
	// src-gis/scene/ImageryProvider.ts
	var ImageryProvider = class {
		static async loadImage(options, url, request) {
			const response = await (options.fetch ?? globalThis.fetch)(url, { signal: request?.signal });
			if (!response.ok) throw new Error(`Image request failed (${response.status}): ${url}`);
			const blob = await response.blob();
			request?.signal?.throwIfAborted();
			if (options.decodeImage) return options.decodeImage(blob, url);
			if (/\.(?:ktx2?|crn)(?:[?#]|$)/i.test(url)) throw new TypeError("Compressed imagery requires a decodeImage adapter");
			if (typeof createImageBitmap === "function") return createImageBitmap(blob);
			if (typeof Image !== "undefined") return new Promise((resolve, reject) => {
				const image = new Image(), objectURL = URL.createObjectURL(blob);
				const clean = () => {
					URL.revokeObjectURL(objectURL);
					request?.signal?.removeEventListener("abort", abort);
				};
				const abort = () => {
					image.src = "";
					clean();
					reject(request?.signal?.reason ?? /* @__PURE__ */ new Error("Image request aborted"));
				};
				image.onload = () => {
					clean();
					resolve(image);
				};
				image.onerror = () => {
					clean();
					reject(/* @__PURE__ */ new Error("Image decoding failed"));
				};
				request?.signal?.addEventListener("abort", abort, { once: true });
				image.src = objectURL;
			});
			return blob;
		}
	};
	// src-gis/scene/UrlTemplateImageryProvider.ts
	var UrlTemplateImageryProvider = class extends ImageryProvider {
		options;
		ready = true;
		tilingScheme;
		tileWidth;
		tileHeight;
		constructor(options) {
			super();
			this.options = options;
			if (!options?.url) throw new TypeError("Imagery URL is required");
			this.tilingScheme = options.tilingScheme ?? new GeographicTilingScheme();
			this.tileWidth = options.tileWidth ?? 256;
			this.tileHeight = options.tileHeight ?? 256;
			if (![this.tileWidth, this.tileHeight].every((v) => Number.isSafeInteger(v) && v > 0)) throw new RangeError("Invalid image size");
		}
		get rectangle() {
			return this.tilingScheme.rectangle;
		}
		buildImageUrl(x, y, level) {
			this.tilingScheme.tileXYToRectangle(x, y, level);
			if (level < (this.options.minimumLevel ?? 0) || level > (this.options.maximumLevel ?? 30)) throw new RangeError("Imagery level unavailable");
			const domains = this.options.subdomains ?? [
				"a",
				"b",
				"c"
			];
			const tags = {
				x,
				y,
				z: level,
				reverseY: this.tilingScheme.getNumberOfYTilesAtLevel(level) - y - 1,
				s: domains[(x + y + level) % domains.length] ?? "",
				width: this.tileWidth,
				height: this.tileHeight
			};
			return this.options.url.replace(/\{([^}]+)\}/g, (_, key) => {
				if (!(key in tags)) throw new TypeError(`Unknown imagery template tag: ${key}`);
				return String(tags[key]);
			});
		}
		requestImage(x, y, level, request) {
			return ImageryProvider.loadImage(this.options, this.buildImageUrl(x, y, level), request);
		}
	};
	// src-gis/scene/DcImageryProvider.ts
	var DcImageryProvider = class extends ImageryProvider {
		provider;
		constructor(options) {
			super();
			this.provider = options instanceof ImageryProvider ? options : new UrlTemplateImageryProvider(options);
		}
		get ready() {
			return this.provider.ready;
		}
		get tilingScheme() {
			return this.provider.tilingScheme;
		}
		requestImage(x, y, level, request) {
			return this.provider.requestImage(x, y, level, request);
		}
	};
	// src/render/eventhandler.ts
	var EventHandler = class {
		listeners = /* @__PURE__ */ new Map();
		on(type, listener) {
			let set = this.listeners.get(type);
			if (!set) this.listeners.set(type, set = /* @__PURE__ */ new Set());
			set.add(listener);
			return () => this.off(type, listener);
		}
		off(type, listener) {
			const set = this.listeners.get(type);
			set?.delete(listener);
			if (!set?.size) this.listeners.delete(type);
			return this;
		}
		once(type, listener) {
			const off = this.on(type, (data) => {
				off();
				listener(data);
			});
			return off;
		}
		fire(type, data) {
			for (const listener of [...this.listeners.get(type) ?? []]) listener(data);
			return this;
		}
		removeAllListeners() {
			this.listeners.clear();
		}
	};
	// src-gis/scene/ImageryLayerCollection.ts
	var ImageryLayer = class {
		imageryProvider;
		show = true;
		alpha = 1;
		layerIndex = -1;
		constructor(imageryProvider) {
			this.imageryProvider = imageryProvider;
		}
		destroy() {
			this.layerIndex = -1;
		}
	};
	var ImageryLayerCollection = class extends EventHandler {
		static EventType = {
			layerAdded: "layerAdded",
			layerRemoved: "layerRemoved",
			layerMoved: "layerMoved",
			layerShownOrHidden: "layerShownOrHidden"
		};
		layers = [];
		revision = 0;
		get length() {
			return this.layers.length;
		}
		get(index) {
			return this.layers[index];
		}
		[Symbol.iterator]() {
			return this.layers[Symbol.iterator]();
		}
		add(layer, index = this.length) {
			if (this.contains(layer)) throw new RangeError("Layer already belongs to collection");
			if (!Number.isInteger(index) || index < 0 || index > this.length) throw new RangeError("Invalid layer index");
			this.layers.splice(index, 0, layer);
			this._update();
			this.fire("layerAdded", {
				layer,
				index
			});
			return layer;
		}
		addImageryProvider(provider, index) {
			return this.add(new ImageryLayer(provider), index);
		}
		remove(layer, destroy = true) {
			const index = this.indexOf(layer);
			if (index < 0) return false;
			this.layers.splice(index, 1);
			layer.layerIndex = -1;
			this._update();
			this.fire("layerRemoved", {
				layer,
				index
			});
			if (destroy) layer.destroy();
			return true;
		}
		removeAll(destroy = true) {
			for (const layer of [...this.layers]) this.remove(layer, destroy);
		}
		contains(layer) {
			return this.indexOf(layer) >= 0;
		}
		indexOf(layer) {
			return this.layers.indexOf(layer);
		}
		move(layer, index) {
			const previousIndex = this.indexOf(layer);
			if (previousIndex < 0 || !Number.isInteger(index) || index < 0 || index >= this.length) throw new RangeError("Invalid layer move");
			this.layers.splice(previousIndex, 1);
			this.layers.splice(index, 0, layer);
			this._update();
			this.fire("layerMoved", {
				layer,
				index,
				previousIndex
			});
		}
		raise(layer) {
			this.move(layer, Math.min(this.length - 1, this.indexOf(layer) + 1));
		}
		lower(layer) {
			this.move(layer, Math.max(0, this.indexOf(layer) - 1));
		}
		show(layer, value) {
			const index = this.indexOf(layer);
			if (index < 0) throw new RangeError("Layer is not in collection");
			if (layer.show !== value) {
				layer.show = value;
				this.revision++;
				this.fire("layerShownOrHidden", {
					layer,
					index
				});
			}
		}
		_update() {
			this.layers.forEach((layer, index) => layer.layerIndex = index);
			this.revision++;
		}
	};
	// src-gis/scene/QuadtreeTile.ts
	var QuadtreeTileLoadState = /* @__PURE__ */ function(QuadtreeTileLoadState) {
		/**
		* The tile is new and loading has not yet begun.
		*/
		QuadtreeTileLoadState[QuadtreeTileLoadState["START"] = 0] = "START";
		/**
		* Loading is in progress.
		*/
		QuadtreeTileLoadState[QuadtreeTileLoadState["LOADING"] = 1] = "LOADING";
		/**
		* Loading is complete.
		*/
		QuadtreeTileLoadState[QuadtreeTileLoadState["DONE"] = 2] = "DONE";
		/**
		* The tile has failed to load.
		*/
		QuadtreeTileLoadState[QuadtreeTileLoadState["FAILED"] = 3] = "FAILED";
		return QuadtreeTileLoadState;
	}({});
	var QuadtreeTile = class QuadtreeTile {
		get x() {
			return this._x;
		}
		get y() {
			return this._y;
		}
		get level() {
			return this._level;
		}
		get parent() {
			return this._parent;
		}
		get rectangle() {
			return this._rectangle;
		}
		get tilingScheme() {
			return this._tilingScheme;
		}
		get key() {
			return `${this.level}/${this.x}/${this.y}`;
		}
		_tilingScheme;
		_x;
		_y;
		_level;
		_parent;
		_rectangle;
		_southwestChild;
		_southeastChild;
		_northwestChild;
		_northeastChild;
		replacementPrevious;
		replacementNext;
		state = 0;
		constructor(options) {
			this._tilingScheme = options.tilingScheme;
			this._x = options.x;
			this._y = options.y;
			this._level = options.level;
			this._parent = options.parent;
			this._rectangle = this._tilingScheme.tileXYToRectangle(this._x, this._y, this._level);
			this._southwestChild = void 0;
			this._southeastChild = void 0;
			this._northwestChild = void 0;
			this._northeastChild = void 0;
			this.replacementPrevious = void 0;
			this.replacementNext = void 0;
		}
		get northwestChild() {
			if (!this._northwestChild) this._northwestChild = new QuadtreeTile({
				tilingScheme: this._tilingScheme,
				x: this._x * 2,
				y: this._y * 2,
				level: this._level + 1,
				parent: this
			});
			return this._northwestChild;
		}
		get southwestChild() {
			if (!this._southwestChild) this._southwestChild = new QuadtreeTile({
				tilingScheme: this._tilingScheme,
				x: this._x * 2,
				y: this._y * 2 + 1,
				level: this._level + 1,
				parent: this
			});
			return this._southwestChild;
		}
		get southeastChild() {
			if (!this._southeastChild) this._southeastChild = new QuadtreeTile({
				tilingScheme: this._tilingScheme,
				x: this._x * 2 + 1,
				y: this._y * 2 + 1,
				level: this._level + 1,
				parent: this
			});
			return this._southeastChild;
		}
		get northeastChild() {
			if (!this._northeastChild) this._northeastChild = new QuadtreeTile({
				tilingScheme: this._tilingScheme,
				x: this._x * 2 + 1,
				y: this._y * 2,
				level: this._level + 1,
				parent: this
			});
			return this._northeastChild;
		}
		get children() {
			return [
				this.northwestChild,
				this.northeastChild,
				this.southwestChild,
				this.southeastChild
			];
		}
		static createLevelZeroTiles(tilingScheme) {
			const numberOfLevelZeroTilesX = tilingScheme.getNumberOfXTilesAtLevel(0);
			const numberOfLevelZeroTilesY = tilingScheme.getNumberOfYTilesAtLevel(0);
			const result = new Array(numberOfLevelZeroTilesX * numberOfLevelZeroTilesY);
			let i = 0;
			for (let x = 0; x < numberOfLevelZeroTilesX; x++) for (let y = 0; y < numberOfLevelZeroTilesY; y++) result[i++] = new QuadtreeTile({
				tilingScheme,
				x,
				y,
				level: 0
			});
			return result;
		}
	};
	// src-gis/scene/quadtree_primitive.ts
	var QuadtreePrimitive = class {
		roots = [];
		selected = [];
		tileCacheSize = 100;
		activeUpdates = 0;
		get tilesLoaded() {
			return this.activeUpdates === 0 && this.tileProvider.tilesLoaded;
		}
		tileProvider;
		constructor(options) {
			this.tileProvider = options.tileProvider;
			if (!this.tileProvider || this.tileProvider.quadtree) throw new TypeError("Tile provider must belong to exactly one quadtree");
			this.tileProvider.quadtree = this;
		}
		get tilesToRender() {
			return [...this.selected];
		}
		reset() {
			this.roots = [];
			this.selected = [];
		}
		selectTilesForRendering(frameState = {}) {
			const max = frameState.maximumLevel ?? 0, budget = frameState.maximumTiles ?? 4096;
			if (!Number.isSafeInteger(max) || max < 0 || max > 30 || !Number.isSafeInteger(budget) || budget < 1) throw new RangeError("Invalid quadtree selection limits");
			if (!this.roots.length) this.roots = QuadtreeTile.createLevelZeroTiles(this.tileProvider.tilingScheme);
			const selected = [], queue = [...this.roots];
			while (queue.length) {
				const tile = queue.shift();
				if (frameState.isVisible && !frameState.isVisible(tile)) continue;
				if (tile.level < max && (frameState.shouldRefine?.(tile) ?? true) && selected.length + queue.length + 4 <= budget) queue.push(...tile.children);
				else selected.push(tile);
			}
			if (selected.length > budget) throw new RangeError("Tile budget cannot contain visible roots");
			this.selected = selected;
			return [...selected];
		}
		async update(frameState = {}) {
			const tiles = this.selectTilesForRendering(frameState);
			const concurrency = frameState.maximumConcurrentLoads ?? 8;
			if (!Number.isSafeInteger(concurrency) || concurrency < 1) throw new RangeError("Concurrent loads must be a positive integer");
			const results = new Array(tiles.length);
			let cursor = 0;
			this.activeUpdates++;
			try {
				await Promise.all(Array.from({ length: Math.min(concurrency, tiles.length) }, async () => {
					while (cursor < tiles.length) {
						const index = cursor++;
						try {
							results[index] = {
								status: "fulfilled",
								value: await this.tileProvider.loadTile(tiles[index])
							};
						} catch (reason) {
							results[index] = {
								status: "rejected",
								reason
							};
						}
					}
				}));
				const data = [], errors = [];
				for (const result of results) if (result.status === "fulfilled") {
					data.push(result.value);
					frameState.renderTile?.(result.value);
				} else errors.push(result.reason);
				this.tileProvider.trimCache(this.tileCacheSize, new Set(tiles.map((tile) => tile.key)));
				if (errors.length) throw new AggregateError(errors, "One or more surface tiles failed to load");
				return data;
			} finally {
				this.activeUpdates--;
			}
		}
		destroy() {
			this.reset();
			this.tileProvider.destroy();
			this.tileProvider.quadtree = void 0;
		}
	};
	// src-gis/scene/GlobeSurfaceShaderSet.ts
	/** GLSL ES 1.00 source; the host renderer owns compilation and GPU resources. */
	var GlobeSurfaceShaderSet = class {
		baseVertexShaderSource = "attribute vec3 position; attribute vec2 uv; uniform mat4 modelViewProjection; varying vec2 vUv; void main(){vUv=uv;gl_Position=modelViewProjection*vec4(position,1.0);}";
		baseFragmentShaderSource = "precision mediump float; varying vec2 vUv; uniform vec4 baseColor;";
		cache = /* @__PURE__ */ new Map();
		getShader(textureCount = 0) {
			if (!Number.isInteger(textureCount) || textureCount < 0 || textureCount > 16) throw new RangeError("Texture count must be 0 to 16");
			let shader = this.cache.get(textureCount);
			if (!shader) {
				const declarations = Array.from({ length: textureCount }, (_, i) => `uniform sampler2D imagery${i}; uniform float alpha${i};`).join("\n");
				const blend = Array.from({ length: textureCount }, (_, i) => `vec4 t${i}=texture2D(imagery${i},vUv); color=mix(color,vec4(t${i}.rgb,1.0),t${i}.a*alpha${i});`).join("\n");
				shader = {
					vertex: this.baseVertexShaderSource,
					fragment: `${this.baseFragmentShaderSource}\n${declarations}\nvoid main(){vec4 color=baseColor;${blend}gl_FragColor=color;}`
				};
				this.cache.set(textureCount, shader);
			}
			return shader;
		}
		clear() {
			this.cache.clear();
		}
		destroy() {
			this.clear();
		}
	};
	// src-gis/scene/GlobeSurfaceTileProvider.ts
	var GlobeSurfaceTileProvider = class {
		quadtree;
		imageryLayers;
		surfaceShaderSet;
		terrain;
		cache = /* @__PURE__ */ new Map();
		pending = /* @__PURE__ */ new Map();
		controller = new AbortController();
		revision;
		generation = 0;
		destroyed = false;
		constructor(options) {
			this.terrain = options.terrainProvider;
			this.imageryLayers = options.imageryLayers;
			this.revision = this.imageryLayers.revision;
			this.surfaceShaderSet = options.surfaceShaderSet ?? new GlobeSurfaceShaderSet();
		}
		get terrainProvider() {
			return this.terrain;
		}
		set terrainProvider(provider) {
			if (provider !== this.terrain) {
				this.invalidate();
				this.terrain = provider;
				this.quadtree?.reset();
			}
		}
		get tilingScheme() {
			return this.terrain.tilingScheme;
		}
		get ready() {
			return !this.destroyed && this.terrain.ready;
		}
		get tilesLoaded() {
			return this.pending.size === 0;
		}
		get loadedTiles() {
			return [...this.cache.values()];
		}
		dispose(data) {
			for (const { image } of data.imagery) if ("close" in image && typeof image.close === "function") image.close();
			data.tile.state = QuadtreeTileLoadState.START;
		}
		invalidate() {
			this.generation++;
			this.controller.abort();
			this.controller = new AbortController();
			for (const data of this.cache.values()) this.dispose(data);
			this.cache.clear();
			this.pending.clear();
		}
		loadTile(tile) {
			if (!this.ready) return Promise.reject(/* @__PURE__ */ new Error("Tile provider is not ready"));
			if (this.revision !== this.imageryLayers.revision) {
				this.invalidate();
				this.revision = this.imageryLayers.revision;
			}
			const cached = this.cache.get(tile.key);
			if (cached) {
				this.cache.delete(tile.key);
				this.cache.set(tile.key, cached);
				tile.state = QuadtreeTileLoadState.DONE;
				return Promise.resolve(cached);
			}
			const pending = this.pending.get(tile.key);
			if (pending) return pending;
			tile.state = QuadtreeTileLoadState.LOADING;
			const generation = this.generation, request = { signal: this.controller.signal }, key = tile.key;
			const promise = (async () => {
				const terrain = await this.terrain.requestTileGeometry(tile.x, tile.y, tile.level, request);
				const imagery = [];
				try {
					for (const layer of this.imageryLayers) if (layer.show) {
						const scheme = layer.imageryProvider.tilingScheme, expected = this.tilingScheme;
						const a = scheme.tileXYToRectangle(tile.x, tile.y, tile.level), b = tile.rectangle;
						if (a.west !== b.west || a.east !== b.east || a.north !== b.north || a.south !== b.south || scheme.getNumberOfXTilesAtLevel(tile.level) !== expected.getNumberOfXTilesAtLevel(tile.level)) throw new RangeError("Imagery and terrain tiling schemes must match");
						imagery.push({
							layer,
							image: await layer.imageryProvider.requestImage(tile.x, tile.y, tile.level, request)
						});
					}
					request.signal.throwIfAborted();
					if (generation !== this.generation) throw new Error("Tile load superseded");
					const data = {
						tile,
						terrain,
						imagery,
						mesh: terrain.createMesh(tile.rectangle, this.tilingScheme.ellipsoid)
					};
					this.cache.set(key, data);
					tile.state = QuadtreeTileLoadState.DONE;
					return data;
				} catch (error) {
					for (const { image } of imagery) if ("close" in image && typeof image.close === "function") image.close();
					throw error;
				}
			})().catch((error) => {
				tile.state = QuadtreeTileLoadState.FAILED;
				throw error;
			}).finally(() => {
				if (this.pending.get(key) === promise) this.pending.delete(key);
			});
			this.pending.set(key, promise);
			return promise;
		}
		trimCache(limit, keep = /* @__PURE__ */ new Set()) {
			if (!Number.isInteger(limit) || limit < 0) throw new RangeError("Invalid cache limit");
			for (const [key, data] of this.cache) {
				if (this.cache.size <= limit) break;
				if (!keep.has(key)) {
					this.dispose(data);
					this.cache.delete(key);
				}
			}
		}
		destroy() {
			if (this.destroyed) return;
			this.destroyed = true;
			this.invalidate();
			this.surfaceShaderSet.destroy();
		}
	};
	// src-gis/scene/Globe.ts
	var Globe = class extends EventHandler {
		ellipsoid;
		imageLayers = new ImageryLayerCollection();
		_surfaceShaderSet = new GlobeSurfaceShaderSet();
		_surface;
		constructor(ellipsoid = Ellipsoid.WGS84) {
			super();
			this.ellipsoid = ellipsoid;
			this._surface = new QuadtreePrimitive({ tileProvider: new GlobeSurfaceTileProvider({
				terrainProvider: new EllipsoidTerrainProvider({ ellipsoid }),
				imageryLayers: this.imageLayers,
				surfaceShaderSet: this._surfaceShaderSet
			}) });
		}
		get imageryLayers() {
			return this.imageLayers;
		}
		get terrainProvider() {
			return this._surface.tileProvider.terrainProvider;
		}
		set terrainProvider(value) {
			if (value !== this.terrainProvider) {
				const e = value.tilingScheme.ellipsoid;
				if (e.x !== this.ellipsoid.x || e.y !== this.ellipsoid.y || e.z !== this.ellipsoid.z) throw new RangeError("Terrain must use the globe ellipsoid");
				this._surface.tileProvider.terrainProvider = value;
				this.fire("terrainProviderChanged", value);
			}
		}
		get tileCacheSize() {
			return this._surface.tileCacheSize;
		}
		set tileCacheSize(value) {
			if (!Number.isSafeInteger(value) || value < 0) throw new RangeError("Invalid cache size");
			this._surface.tileCacheSize = value;
		}
		get tilesLoaded() {
			return this._surface.tilesLoaded;
		}
		update(frameState = {}) {
			return this._surface.update(frameState);
		}
		getHeight(cartographic) {
			cartographic.validate();
			const tiles = this._surface.tileProvider.loadedTiles.sort((a, b) => b.tile.level - a.tile.level);
			for (const data of tiles) {
				const height = data.terrain.interpolateHeight(data.tile.rectangle, cartographic.longitude, cartographic.latitude);
				if (height !== void 0) return height;
			}
			return this.terrainProvider instanceof EllipsoidTerrainProvider ? 0 : void 0;
		}
		/** Ray intersection with the reference ellipsoid (terrain sampling is getHeight). */
		pick(ray, _scene, result = new Vec3()) {
			const e = this.ellipsoid, o = ray.origin.clone().divide(e.radii), d = ray.direction.clone().divide(e.radii), a = d.dot(d), b = 2 * o.dot(d), c = o.dot(o) - 1, disc = b * b - 4 * a * c;
			if (a === 0 || disc < 0) return void 0;
			const root = Math.sqrt(disc), q = -.5 * (b + (b >= 0 ? root : -root)), t0 = q / a, t1 = q === 0 ? 0 : c / q, t = Math.min(...[t0, t1].filter((t) => t >= 0));
			return Number.isFinite(t) ? result.copy(ray.direction).multiplyScalar(t).add(ray.origin) : void 0;
		}
		destroy() {
			this._surface.destroy();
			this.imageLayers.removeAll();
			this.removeAllListeners();
		}
	};
	// src-gis/index.ts
	var src_gis_exports = /* @__PURE__ */ __exportAll({
		Cartographic: () => Cartographic,
		DcImageryProvider: () => DcImageryProvider,
		DcTerrainProvider: () => DcTerrainProvider,
		Ellipsoid: () => Ellipsoid,
		EllipsoidGeodesic: () => EllipsoidGeodesic,
		EllipsoidTerrainProvider: () => EllipsoidTerrainProvider,
		GVec3: () => GVec3,
		GeographicTilingScheme: () => GeographicTilingScheme,
		Globe: () => Globe,
		GlobeSurfaceShaderSet: () => GlobeSurfaceShaderSet,
		GlobeSurfaceTileProvider: () => GlobeSurfaceTileProvider,
		HeightmapTerrainData: () => HeightmapTerrainData,
		ImageryLayer: () => ImageryLayer,
		ImageryLayerCollection: () => ImageryLayerCollection,
		ImageryProvider: () => ImageryProvider,
		QuadtreePrimitive: () => QuadtreePrimitive,
		QuadtreeTile: () => QuadtreeTile,
		QuadtreeTileLoadState: () => QuadtreeTileLoadState,
		Rectangle: () => Rectangle$1,
		TaskProcessor: () => TaskProcessor,
		TerrainProvider: () => TerrainProvider,
		UrlTemplateImageryProvider: () => UrlTemplateImageryProvider,
		wgs84OneOverRadii: () => wgs84OneOverRadii,
		wgs84OneOverRadiiSquared: () => wgs84OneOverRadiiSquared,
		wgs84Radii: () => wgs84Radii,
		wgs84RadiiSquared: () => wgs84RadiiSquared
	});
	// src/alg/curve.ts
	var Curve = class {
		/** Barry-Goldman interpolation; alpha=0 uniform, .5 centripetal, 1 chordal. */
		static catmullRom(points, t, options = {}) {
			const alpha = options.alpha ?? .5, closed = options.closed ?? false;
			if (!Number.isFinite(t) || !Number.isFinite(alpha) || alpha < 0 || alpha > 1) throw new RangeError("Invalid curve parameter");
			if (!points.length) throw new RangeError("A curve needs at least one control point");
			if (points.length === 1) return points[0].clone();
			const count = closed ? points.length : points.length - 1, u = (closed ? (t % 1 + 1) % 1 : Math.max(0, Math.min(1, t))) * count, i = Math.min(count - 1, Math.floor(u)), f = u - i;
			const at = (index) => closed ? points[(index % points.length + points.length) % points.length] : index < 0 ? points[0].clone().multiplyScalar(2).sub(points[1]) : index >= points.length ? points.at(-1).clone().multiplyScalar(2).sub(points.at(-2)) : points[index];
			const p = [
				at(i - 1),
				at(i),
				at(i + 1),
				at(i + 2)
			], knots = [0];
			for (let j = 1; j < 4; j++) knots.push(knots[j - 1] + (alpha === 0 ? 1 : Math.max(1e-12, p[j].distanceTo(p[j - 1]) ** alpha)));
			const value = knots[1] + f * (knots[2] - knots[1]);
			const mix = (a, b, lo, hi) => a.clone().lerp(b, (value - lo) / (hi - lo));
			const a1 = mix(p[0], p[1], knots[0], knots[1]), a2 = mix(p[1], p[2], knots[1], knots[2]), a3 = mix(p[2], p[3], knots[2], knots[3]);
			return mix(mix(a1, a2, knots[0], knots[2]), mix(a2, a3, knots[1], knots[3]), knots[1], knots[2]);
		}
		/** @deprecated Historical spelling. */
		static cutmull(points, t, options = {}) {
			return this.catmullRom(points, t, options);
		}
		static sample(points, segments = 32, options = {}) {
			if (!Number.isSafeInteger(segments) || segments < 1) throw new RangeError("Invalid segment count");
			return Array.from({ length: segments + 1 }, (_, i) => this.catmullRom(points, i / segments, options));
		}
	};
	// src/extends/split.ts
	function splitPlaneGeometry(plane, geometry, options = {}) {
		const position = geometry.getAttribute("position");
		if (!position || position.itemSize !== 3) throw new RangeError("Mesh requires a position attribute with itemSize 3");
		const data = {
			position: Array.from(position.array),
			index: geometry.index ? Array.from(geometry.index.array) : void 0
		};
		for (const channel of [
			"normal",
			"uv",
			"uv2",
			"tangent"
		]) {
			const attribute = geometry.getAttribute(channel);
			if (attribute) data[channel] = Array.from(attribute.array);
		}
		const split = Plane.splitGeometry(plane, data, options);
		const convert = (part) => {
			const result = new BufferGeometry().setFromGeometry(part);
			result.name = geometry.name;
			result.userData = structuredClone(geometry.userData);
			return result;
		};
		return {
			positive: convert(split.positive),
			negative: convert(split.negative),
			common: convert(split.common)
		};
	}
	// src/struct/data/ArrayObject.ts
	/** @deprecated Use ArrayList for new collections. Native array behavior is retained. */
	var ArrayObject = class ArrayObject extends Array {
		static get [Symbol.species]() {
			return Array;
		}
		get(index) {
			return this.at(index);
		}
		get first() {
			return this[0];
		}
		get last() {
			return this.at(-1);
		}
		forall(callback) {
			const seen = /* @__PURE__ */ new WeakSet();
			const visit = (array) => {
				if (seen.has(array)) return;
				seen.add(array);
				for (const value of array) {
					callback(value);
					if (Array.isArray(value)) visit(value);
				}
			};
			visit(this);
		}
		clone() {
			const copy = (value) => value && typeof value.clone === "function" ? value.clone() : Array.isArray(value) ? value.map(copy) : value !== null && typeof value === "object" ? structuredClone(value) : value;
			const result = new ArrayObject();
			for (const value of this) result.push(copy(value));
			return result;
		}
		classify(predicate) {
			const groups = [];
			for (const value of this) {
				const group = groups.find((group) => predicate(value, group[0], group));
				if (group) group.push(value);
				else groups.push([value]);
			}
			return groups;
		}
		unique(equal, compare) {
			if (compare) this.sort(compare);
			for (let i = 0; i < this.length; i++) for (let j = i + 1; j < this.length; j++) if (equal(this[i], this[j])) this.splice(j--, 1);
			return this;
		}
	};
	// src/alg/extrude/extrude.ts
	/** Object-oriented facade over the maintained sweep implementation. */
	var Extrude = class {
		options;
		constructor(options) {
			this.options = options;
		}
		toGeometry() {
			return extrude(this.options);
		}
		toBufferGeometry() {
			return new BufferGeometry().setFromGeometry(this.toGeometry());
		}
	};
	// src/alg/segmentset.ts
	/** Compose unordered segments into oriented chains, preserving all input objects. */
	function compose(segments, tolerance = 1e-8) {
		if (!Number.isFinite(tolerance) || tolerance < 0) throw new RangeError("Invalid joining tolerance");
		const remaining = segments.map((s) => s.clone()), chains = [];
		while (remaining.length) {
			const chain = [remaining.shift()];
			let changed = true;
			while (changed) {
				changed = false;
				for (let i = 0; i < remaining.length; i++) {
					const segment = remaining[i], head = chain[0].p0, tail = chain.at(-1).p1;
					if (segment.p0.distanceTo(tail) <= tolerance) chain.push(segment);
					else if (segment.p1.distanceTo(tail) <= tolerance) chain.push(new Segment(segment.p1, segment.p0));
					else if (segment.p1.distanceTo(head) <= tolerance) chain.unshift(segment);
					else if (segment.p0.distanceTo(head) <= tolerance) chain.unshift(new Segment(segment.p1, segment.p0));
					else continue;
					remaining.splice(i, 1);
					changed = true;
					break;
				}
			}
			chains.push(chain);
		}
		return chains;
	}
	// src/alg/delaunayslow.ts
	/**
	* 只考虑2d的散点，如果是3d的以后会新建一个Delaunay3
	*/
	var EPSILON = 1 / 1048576;
	var DelaunaySlow = class {
		vs;
		constructor(vs) {
			this.vs = vs;
		}
		supertriangle(vertices) {
			var xmin = 1e400, ymin = 1e400, xmax = -1e400, ymax = -1e400, i = vertices.length, dx, dy, dmax, xmid, ymid;
			for (; i--;) {
				if (vertices[i].x < xmin) xmin = vertices[i].x;
				if (vertices[i].x > xmax) xmax = vertices[i].x;
				if (vertices[i].y < ymin) ymin = vertices[i].y;
				if (vertices[i].y > ymax) ymax = vertices[i].y;
			}
			dx = xmax - xmin;
			dy = ymax - ymin;
			dmax = Math.max(dx, dy);
			xmid = xmin + dx * .5;
			ymid = ymin + dy * .5;
			return [
				new Vec3(xmid - 20 * dmax, ymid - dmax),
				new Vec3(xmid, ymid + 20 * dmax),
				new Vec3(xmid + 20 * dmax, ymid - dmax)
			];
		}
		triangulation(vs) {
			vs = vs.map((point) => point.clone());
			var vslen = vs.length;
			if (vslen < 3) return [];
			var indices = new Array(vslen);
			for (var i = vslen; i--;) indices[i] = i;
			indices.sort(function(i, j) {
				var diff = vs[j].x - vs[i].x;
				return diff !== 0 ? diff : i - j;
			});
			const superTriangle = this.supertriangle(vs);
			vs.push(...superTriangle);
			var open = [this.circumcircle(vs, vslen + 0, vslen + 1, vslen + 2)];
			var closed = [];
			for (let i = indices.length; i--;) {
				var edges = [];
				var c = indices[i];
				var point = vs[c];
				for (let j = open.length; j--;) {
					var openj = open[j];
					var dx = point.x - open[j].center.x;
					if (dx > 0 && dx * dx > open[j].radiusSqr) {
						closed.push(open[j]);
						open.splice(j, 1);
						continue;
					}
					var dy = vs[c].y - open[j].center.y;
					if (dx * dx + dy * dy - open[j].radiusSqr > EPSILON) continue;
					edges.push(openj.i, openj.j, openj.j, openj.k, openj.k, openj.i);
					open.splice(j, 1);
				}
				this.dedup(edges);
				for (let j = edges.length; j;) {
					var b = edges[--j];
					var a = edges[--j];
					open.push(this.circumcircle(vs, a, b, c));
				}
			}
			for (i = open.length; i--;) closed.push(open[i]);
			open.length = 0;
			var result = [];
			for (i = closed.length; i--;) {
				var close = closed[i];
				if (close.i < vslen && close.j < vslen && close.k < vslen) result.push(close.i, close.j, close.k);
			}
			return result;
		}
		/**
		* 外接圆
		* @param vertices 点击
		* @param i
		* @param j
		* @param k
		*/
		circumcircle(vertices, i, j, k) {
			var circle = new Circle().setFrom3Points(vertices[i], vertices[j], vertices[k]);
			circle.i = i;
			circle.j = j;
			circle.k = k;
			return circle;
		}
		dedup(edges) {
			var i, j = edges.length, a, b, m, n;
			for (; j;) {
				b = edges[--j];
				a = edges[--j];
				for (i = j; i;) {
					n = edges[--i];
					m = edges[--i];
					if (a === m && b === n || a === n && b === m) {
						edges.splice(j, 2);
						edges.splice(i, 2);
						break;
					}
				}
			}
		}
		contains(tri, p) {
			if (p.x < tri[0].x && p.x < tri[1].x && p.x < tri[2].x || p.x > tri[0].x && p.x > tri[1].x && p.x > tri[2].x || p.y < tri[0].y && p.y < tri[1].y && p.y < tri[2].y || p.y > tri[0].y && p.y > tri[1].y && p.y > tri[2].y) return null;
			var a = tri[1].x - tri[0].x, b = tri[2].x - tri[0].x, c = tri[1].y - tri[0].y, d = tri[2].y - tri[0].y, i = a * d - b * c;
			if (i === 0) return null;
			var u = (d * (p.x - tri[0].x) - b * (p.y - tri[0].y)) / i, v = (a * (p.y - tri[0].y) - c * (p.x - tri[0].x)) / i;
			if (u < 0 || v < 0 || u + v > 1) return null;
			return [u, v];
		}
	};
	exports.ArrayObject = ArrayObject;
	exports.BSP = BSP;
	exports.BTree = BTree;
	exports.Box = Box;
	exports.BufferAttribute = BufferAttribute;
	exports.BufferGeometry = BufferGeometry;
	Object.defineProperty(exports, "CSG", {
		enumerable: true,
		get: function() {
			return csg_exports;
		}
	});
	exports.Capsule = Capsule;
	exports.Circle = Circle;
	exports.ClipType = ClipType;
	exports.Color = Color;
	exports.ConvexHull = ConvexHull;
	exports.Curve = Curve;
	exports.DEGREES_PER_RADIAN = DEGREES_PER_RADIAN;
	exports.Delaunator = Delaunator;
	exports.Delaunay = Delaunay;
	exports.DelaunaySlow = DelaunaySlow;
	exports.Disk = Disk;
	exports.Distance = Distance;
	exports.EndType = EndType;
	exports.Euler = Euler;
	exports.EventHandler = EventHandler;
	exports.Extrude = Extrude;
	exports.Float32BufferAttribute = Float32BufferAttribute;
	exports.Float64BufferAttribute = Float64BufferAttribute;
	exports.Frustum = Frustum;
	Object.defineProperty(exports, "GIS", {
		enumerable: true,
		get: function() {
			return src_gis_exports;
		}
	});
	exports.HVec3 = HVec3;
	Object.defineProperty(exports, "IK", {
		enumerable: true,
		get: function() {
			return IKanimation_exports;
		}
	});
	exports.Int16BufferAttribute = Int16BufferAttribute;
	exports.Int32BufferAttribute = Int32BufferAttribute;
	exports.Int8BufferAttribute = Int8BufferAttribute;
	exports.IntersectType = IntersectType;
	exports.JoinType = JoinType;
	exports.KdTree = KdTree;
	exports.Line = Line;
	exports.Mat3 = Mat3;
	exports.Mat4 = Mat4;
	exports.MeshTool = MeshTool;
	exports.ONE_OVER_PI = ONE_OVER_PI;
	exports.ONE_OVER_TWO_PI = ONE_OVER_TWO_PI;
	exports.Orientation = Orientation;
	exports.PI = PI;
	exports.PI_OVER_FOUR = PI_OVER_FOUR;
	exports.PI_OVER_SIX = PI_OVER_SIX;
	exports.PI_OVER_THREE = PI_OVER_THREE;
	exports.PI_OVER_TWO = PI_OVER_TWO;
	exports.PI_TWO = PI_TWO;
	exports.Path = Path;
	exports.Plane = Plane;
	exports.Point = Point;
	exports.PolyTree = PolyTree;
	exports.Polygon = Polygon;
	exports.Polyline = Polyline;
	exports.QuadTree = QuadTree;
	exports.QuatTree = QuadTree;
	exports.Quat = Quat;
	exports.RADIANS_PER_ARCSECOND = RADIANS_PER_ARCSECOND;
	exports.RADIANS_PER_DEGREE = RADIANS_PER_DEGREE;
	exports.Ray = Ray;
	exports.Rectangle = Rectangle;
	Object.defineProperty(exports, "Robust", {
		enumerable: true,
		get: function() {
			return robust_exports;
		}
	});
	exports.Segment = Segment;
	exports.Shape = Shape;
	exports.Sphere = Sphere;
	exports.THREE_PI_OVER_TWO = THREE_PI_OVER_TWO;
	exports.ToDegrees = ToDegrees;
	exports.Tree = Tree;
	exports.Triangle = Triangle;
	exports.Uint16BufferAttribute = Uint16BufferAttribute;
	exports.Uint32BufferAttribute = Uint32BufferAttribute;
	exports.Uint8BufferAttribute = Uint8BufferAttribute;
	exports.Uint8ClampedBufferAttribute = Uint8ClampedBufferAttribute;
	exports.Vec2 = Vec2;
	exports.Vec3 = Vec3;
	exports.Vec4 = Vec4;
	exports.Voronoi = Voronoi;
	exports.angle = angle;
	exports.applyMatrix4 = applyMatrix4;
	exports.applyQuat = applyQuat;
	exports.approximateEqual = approximateEqual;
	exports.boundingBox = boundingBox;
	exports.calcCircleFromThreePoint = calcCircleFromThreePoint;
	exports.calculateVolume = calculateVolume;
	exports.ceilPowerOfTwo = ceilPowerOfTwo;
	exports.circle = circle;
	exports.circleDistance = circleDistance;
	exports.clamp = clamp;
	exports.classify = classify;
	exports.cleanPolygon = cleanPolygon;
	exports.clipPolygons = clipPolygons;
	exports.clone = clone;
	exports.closestPair = closestPair;
	exports.compose = compose;
	exports.convexHull = convexHull;
	exports.convexHull3D = convexHull3D;
	exports.delta4 = delta4;
	exports.delta5 = delta5;
	exports.delta6 = delta6;
	exports.delta7 = delta7;
	exports.delta8 = delta8;
	exports.delta9 = delta9;
	exports.disk = disk;
	exports.diskDistance = diskDistance;
	exports.distance = distance;
	exports.euler = euler;
	exports.extrude = extrude;
	exports.extrudeNext = extrudeNext;
	exports.extrudeToGeometryBuffer = extrudeToGeometryBuffer;
	exports.extrude_obsolete = extrude_obsolete;
	exports.flat = flat;
	exports.floorPowerOfTwo = floorPowerOfTwo;
	exports.forall = forall;
	exports.geometryFromJSON = geometryFromJSON;
	exports.intersects = intersects;
	exports.isInOnePlane = isInOnePlane;
	exports.isPowerOfTwo = isPowerOfTwo;
	exports.lerp = lerp;
	exports.line = line;
	exports.linkSide = linkSide;
	exports.linkSides = linkSides;
	exports.linkToGeometry = linkToGeometry;
	exports.linksToGeometry = linksToGeometry;
	exports.m3 = m3;
	exports.m4 = m4;
	exports.offsetPaths = offsetPaths;
	exports.pointsCollinear = pointsCollinear;
	exports.projectOnPlane = projectOnPlane;
	exports.quat = quat;
	exports.randFloat = randFloat;
	exports.randInt = randInt;
	exports.recognitionPlane = recognitionPlane;
	exports.reverseOnPlane = reverseOnPlane;
	exports.rotate = rotate;
	exports.rotateByUnitVectors = rotateByUnitVectors;
	exports.scale = scale;
	exports.segment = segment;
	exports.sign = sign;
	exports.simplifyPointList = simplifyPointList;
	exports.simplifyPolygon = simplifyPolygon;
	exports.smootherstep = smootherstep;
	exports.smoothstep = smoothstep;
	exports.splitPlaneGeometry = splitPlaneGeometry;
	exports.toFixed = toFixed;
	exports.toFixedAry = toFixedAry;
	exports.toGeometryBuffer = toGeometryBuffer;
	exports.toRadians = toRadians;
	exports.translate = translate;
	exports.triangulation = triangulation;
	exports.unique = unique;
	exports.v2 = v2;
	exports.v3 = v3;
	exports.v4 = v4;
	exports.vecs = vecs;
	exports.vectorCompare = vectorCompare;
});
