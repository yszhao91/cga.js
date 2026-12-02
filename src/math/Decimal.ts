/** Decimal arithmetic owned by cga.js: signed BigInt coefficient × 10^exponent. */
export type DecimalValue = Decimal | string | number | bigint | { toString(): string };
export interface DecimalConfig {
    precision?: number;
    /** 0 up, 1 down, 2 ceil, 3 floor, 4 half-up, 5 half-down,
     * 6 half-even, 7 half-ceil, 8 half-floor. */
    rounding?: number;
}

const MAX_EXPONENT = 1_000_000;
const MAX_INPUT_DIGITS = 20_000;
const abs = (n: bigint) => (n < 0n ? -n : n);
const digits = (n: bigint) => abs(n).toString().length;
function power(n: number) {
    if (!Number.isSafeInteger(n) || n < 0 || n > 2 * MAX_EXPONENT + MAX_INPUT_DIGITS)
        throw new RangeError('Decimal exponent exceeds the supported range');
    return 10n ** BigInt(n);
}

function increment(
    q: bigint,
    remainder: bigint,
    divisor: bigint,
    sign: bigint,
    mode: number,
    sticky = false,
) {
    if (remainder === 0n && !sticky) return false;
    if (mode === 0) return true;
    if (mode === 1) return false;
    if (mode === 2) return sign > 0n;
    if (mode === 3) return sign < 0n;
    const compare = 2n * remainder - divisor;
    if (compare !== 0n) return compare > 0n;
    if (sticky) return true;
    return (
        mode === 4 ||
        (mode === 6 && abs(q) % 2n === 1n) ||
        (mode === 7 && sign > 0n) ||
        (mode === 8 && sign < 0n)
    );
}

function integerSqrt(n: bigint) {
    if (n < 2n) return n;
    let x = 1n << BigInt(Math.ceil(n.toString(2).length / 2));
    for (;;) {
        const next = (x + n / x) / 2n;
        if (next >= x) return x;
        x = next;
    }
}

/** Finite decimal subset used by HVec3, Robust and CSG.
 * Constructors preserve input digits; arithmetic rounds to configured significant digits.
 * Instances are immutable. Unsupported/non-finite inputs and division by zero throw.
 */
export default class Decimal {
    static precision = 20;
    static rounding = 4;
    static readonly ROUND_UP = 0;
    static readonly ROUND_DOWN = 1;
    static readonly ROUND_CEIL = 2;
    static readonly ROUND_FLOOR = 3;
    static readonly ROUND_HALF_UP = 4;
    static readonly ROUND_HALF_DOWN = 5;
    static readonly ROUND_HALF_EVEN = 6;
    static readonly ROUND_HALF_CEIL = 7;
    static readonly ROUND_HALF_FLOOR = 8;
    private coefficient: bigint;
    private exponent: number;

    constructor(value: DecimalValue = 0) {
        if (value instanceof Decimal) {
            this.coefficient = value.coefficient;
            this.exponent = value.exponent;
            return;
        }
        const text = String(value).trim();
        const match = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:e([+-]?\d+))?$/i.exec(text);
        if (!match) throw new RangeError('Expected a finite decimal value');
        const fraction = match[3] ?? match[4] ?? '';
        const raw = ((match[2] ?? '') + fraction).replace(/^0+/, '') || '0';
        const exponent = Number(match[5] ?? 0) - fraction.length;
        if (
            raw.length > MAX_INPUT_DIGITS ||
            !Number.isSafeInteger(exponent) ||
            Math.abs(exponent) > MAX_EXPONENT
        )
            throw new RangeError('Decimal input exceeds the supported range');
        this.coefficient = BigInt((match[1] === '-' ? '-' : '') + raw);
        this.exponent = exponent;
        this.normalize();
    }

    static set(config: DecimalConfig) {
        const p = config.precision ?? this.precision,
            r = config.rounding ?? this.rounding;
        if (!Number.isInteger(p) || p < 1 || p > 1000)
            throw new RangeError('Decimal precision must be an integer from 1 to 1000');
        if (!Number.isInteger(r) || r < 0 || r > 8)
            throw new RangeError('Decimal rounding must be an integer from 0 to 8');
        this.precision = p;
        this.rounding = r;
        return this;
    }
    static config(config: DecimalConfig) {
        return this.set(config);
    }
    static isDecimal(value: unknown): value is Decimal {
        return value instanceof Decimal;
    }

    private normalize() {
        if (this.coefficient === 0n) {
            this.exponent = 0;
            return;
        }
        const text = abs(this.coefficient).toString();
        const trimmed = text.replace(/0+$/, '');
        this.exponent += text.length - trimmed.length;
        this.coefficient = BigInt(trimmed) * (this.coefficient < 0n ? -1n : 1n);
        if (Math.abs(this.exponent) > MAX_EXPONENT)
            throw new RangeError('Decimal result exceeds the supported exponent range');
    }

    private static make(coefficient: bigint, exponent: number, round = true, sticky = false) {
        const result = Object.create(Decimal.prototype) as Decimal;
        if (round && coefficient !== 0n) {
            const excess = digits(coefficient) - Decimal.precision;
            if (excess > 0) {
                const divisor = power(excess),
                    sign = coefficient < 0n ? -1n : 1n;
                const remainder = abs(coefficient % divisor);
                let q = coefficient / divisor;
                if (increment(q, remainder, divisor, sign, Decimal.rounding, sticky)) q += sign;
                coefficient = q;
                exponent += excess;
            }
        }
        result.coefficient = coefficient;
        result.exponent = exponent;
        result.normalize();
        return result;
    }

    add(value: DecimalValue): Decimal {
        const b = new Decimal(value),
            e = Math.min(this.exponent, b.exponent);
        return Decimal.make(
            this.coefficient * power(this.exponent - e) + b.coefficient * power(b.exponent - e),
            e,
        );
    }
    plus(value: DecimalValue) {
        return this.add(value);
    }
    sub(value: DecimalValue) {
        return this.add(new Decimal(value).negated());
    }
    minus(value: DecimalValue) {
        return this.sub(value);
    }
    mul(value: DecimalValue) {
        const b = new Decimal(value);
        return Decimal.make(this.coefficient * b.coefficient, this.exponent + b.exponent);
    }
    times(value: DecimalValue) {
        return this.mul(value);
    }
    div(value: DecimalValue) {
        const b = new Decimal(value);
        if (b.isZero()) throw new RangeError('Division by zero');
        if (this.isZero()) return new Decimal(0);
        const scale = Decimal.precision + 2 + digits(b.coefficient) - digits(this.coefficient);
        const numerator = this.coefficient * power(Math.max(0, scale));
        const denominator = b.coefficient * power(Math.max(0, -scale));
        return Decimal.make(
            numerator / denominator,
            this.exponent - b.exponent - scale,
            true,
            numerator % denominator !== 0n,
        );
    }
    dividedBy(value: DecimalValue) {
        return this.div(value);
    }
    sqrt() {
        if (this.coefficient < 0n) throw new RangeError('Square root requires a nonnegative value');
        if (this.isZero()) return new Decimal(0);
        let c = this.coefficient,
            e = this.exponent;
        if (e % 2 !== 0) {
            c *= 10n;
            e--;
        }
        const scale = Math.max(0, Decimal.precision + 2 - Math.ceil(digits(c) / 2));
        const radicand = c * power(2 * scale),
            root = integerSqrt(radicand);
        return Decimal.make(root, e / 2 - scale, true, root * root !== radicand);
    }
    negated() {
        return Decimal.make(-this.coefficient, this.exponent, false);
    }
    neg() {
        return this.negated();
    }
    abs() {
        return Decimal.make(abs(this.coefficient), this.exponent, false);
    }

    comparedTo(value: DecimalValue) {
        const b = new Decimal(value);
        if (this.coefficient === b.coefficient && this.exponent === b.exponent) return 0;
        if (this.coefficient < 0n && b.coefficient >= 0n) return -1;
        if (this.coefficient >= 0n && b.coefficient < 0n) return 1;
        if (this.isZero()) return b.isNegative() ? 1 : -1;
        if (b.isZero()) return this.isNegative() ? -1 : 1;
        const order = digits(this.coefficient) + this.exponent;
        const otherOrder = digits(b.coefficient) + b.exponent;
        if (order !== otherOrder)
            return (order < otherOrder ? -1 : 1) * (this.isNegative() ? -1 : 1);
        const e = Math.min(this.exponent, b.exponent);
        const a1 = this.coefficient * power(this.exponent - e);
        const b1 = b.coefficient * power(b.exponent - e);
        return a1 < b1 ? -1 : 1;
    }
    cmp(value: DecimalValue) {
        return this.comparedTo(value);
    }
    eq(value: DecimalValue) {
        return this.comparedTo(value) === 0;
    }
    equals(value: DecimalValue) {
        return this.eq(value);
    }
    lt(value: DecimalValue) {
        return this.comparedTo(value) < 0;
    }
    lte(value: DecimalValue) {
        return this.comparedTo(value) <= 0;
    }
    gt(value: DecimalValue) {
        return this.comparedTo(value) > 0;
    }
    gte(value: DecimalValue) {
        return this.comparedTo(value) >= 0;
    }
    isZero() {
        return this.coefficient === 0n;
    }
    isNegative() {
        return this.coefficient < 0n;
    }
    isPositive() {
        return this.coefficient > 0n;
    }
    isFinite() {
        return true;
    }
    isNaN() {
        return false;
    }
    toNumber() {
        return Number(this.toString());
    }
    toString() {
        const c = abs(this.coefficient).toString(),
            sign = this.isNegative() ? '-' : '';
        const order = c.length + this.exponent - 1;
        if (this.isZero()) return '0';
        if (order <= -7 || order >= 21)
            return (
                sign +
                c[0] +
                (c.length > 1 ? '.' + c.slice(1) : '') +
                'e' +
                (order >= 0 ? '+' : '') +
                order
            );
        const point = c.length + this.exponent;
        return (
            sign +
            (point <= 0
                ? '0.' + '0'.repeat(-point) + c
                : point >= c.length
                  ? c + '0'.repeat(point - c.length)
                  : c.slice(0, point) + '.' + c.slice(point))
        );
    }
    toFixed(decimalPlaces = 0, rounding = Decimal.rounding) {
        if (
            !Number.isInteger(decimalPlaces) ||
            decimalPlaces < 0 ||
            decimalPlaces > 1000 ||
            !Number.isInteger(rounding) ||
            rounding < 0 ||
            rounding > 8
        )
            throw new RangeError('Invalid decimal places or rounding');
        const shift = this.exponent + decimalPlaces;
        let q = this.coefficient;
        if (shift >= 0) q *= power(shift);
        else {
            const divisor = power(-shift),
                sign = q < 0n ? -1n : 1n,
                remainder = abs(q % divisor);
            q /= divisor;
            if (increment(q, remainder, divisor, sign, rounding)) q += sign;
        }
        const text = abs(q)
            .toString()
            .padStart(decimalPlaces + 1, '0');
        return (
            (q < 0n ? '-' : '') +
            (decimalPlaces === 0
                ? text
                : text.slice(0, -decimalPlaces) + '.' + text.slice(-decimalPlaces))
        );
    }
    toJSON() {
        return this.toString();
    }
    valueOf() {
        return this.toString();
    }
}
