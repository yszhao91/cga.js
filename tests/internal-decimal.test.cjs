const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Decimal: D, HVec3, Robust } = require('../dist/index.cjs');
const configure = (config, run) => {
    const previous = { precision: D.precision, rounding: D.rounding };
    try {
        D.set(config);
        run();
    } finally {
        D.set(previous);
    }
};

test('internal decimal preserves long input and exact cancellation without binary floats', () => {
    const a = new D('1234567890123456789012345678901234567890.1');
    assert.equal(a.sub('1234567890123456789012345678901234567890').toString(), '0.1');
    assert.equal(new D('.1').add('0.2').toString(), '0.3');
    assert.equal(a.toString(), '1.2345678901234567890123456789012345678901e+39');
    assert.equal(new D(123n).mul('-0.25').toString(), '-30.75');
    assert.equal(new D('1e-900').div('1e100').toString(), '1e-1000');
    assert.equal(new D('-000.000').toString(), '0');
    assert.equal(new D('1.2300').eq('123e-2'), true);
    assert.equal(JSON.stringify(new D('12.30')), '"12.3"');
});
test('all nine rounding modes handle signs, halfway values and sticky division tails', () => {
    const positive = ['1.3', '1.2', '1.3', '1.2', '1.3', '1.2', '1.2', '1.3', '1.2'];
    const negative = ['-1.3', '-1.2', '-1.2', '-1.3', '-1.3', '-1.2', '-1.2', '-1.2', '-1.3'];
    for (let rounding = 0; rounding <= 8; rounding++)
        configure({ precision: 2, rounding }, () => {
            assert.equal(new D('1.25').mul(1).toString(), positive[rounding]);
            assert.equal(new D('-1.25').mul(1).toString(), negative[rounding]);
            assert.equal(new D('1.25').toFixed(1), positive[rounding]);
        });
    configure({ precision: 1, rounding: D.ROUND_HALF_EVEN }, () => {
        assert.equal(new D(5).div(2).toString(), '2');
        assert.equal(new D('5.000000000001').div(2).toString(), '3');
        assert.equal(new D('0.99999999999999').mul(1).toString(), '1');
    });
});
test('division and integer-Newton square roots scale to 1000 significant digits', () => {
    configure({ precision: 50, rounding: D.ROUND_HALF_UP }, () => {
        assert.equal(
            new D(2).sqrt().toString(),
            '1.4142135623730950488016887242096980785696718753769',
        );
        assert.equal(new D(1).div(7).toString(), '0.' + '142857'.repeat(8) + '14');
        assert.equal(new D('1e-1000').sqrt().toString(), '1e-500');
        assert.equal(new D('0.0004').sqrt().toString(), '0.02');
    });
    configure({ precision: 1000 }, () => {
        assert.equal(new D(1).div(3).toString(), '0.' + '3'.repeat(1000));
        const r = new D(2).sqrt();
        assert.ok(r.mul(r).sub(2).abs().lt('1e-998'));
    });
});
test('native Decimal feeds vector and plane operations and rejects invalid inputs', () => {
    assert.equal(new HVec3('0.1').x instanceof D, true);
    assert.equal(HVec3.isVec3(new HVec3()), true);
    assert.equal(new Robust.Vec('0.1', '0.2').dot(new Robust.Vec(1, 1)).eq('.3'), true);
    assert.equal(new D('-1e800').lt('-1e799'), true);
    assert.equal(new D('1e-800').gt(0), true);
    for (const value of [NaN, Infinity, '-Infinity', '', '1e', '0x10', '1e1000001'])
        assert.throws(() => new D(value), RangeError);
    assert.throws(() => new D(1).div(0), RangeError);
    assert.throws(() => new D(-1).sqrt(), RangeError);
    assert.throws(() => D.set({ precision: 0 }), RangeError);
    assert.throws(() => D.set({ rounding: 9 }), RangeError);
    assert.throws(() => new D(1).toFixed(-1), RangeError);
    assert.throws(() => new D('1e1000000').mul(10), RangeError);
});
