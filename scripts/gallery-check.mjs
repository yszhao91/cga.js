import assert from 'node:assert/strict';
export async function checkGallery(page, base, { matrix = true, changes = true } = {}) {
    await page.goto(base + '/guide/playground.html');
    const root = page.locator('.algorithm-playground');
    await root.waitFor();
    const options = await root
        .locator('[data-testid=case-select] option')
        .evaluateAll((nodes) => nodes.map((n) => ({ id: n.value, title: n.textContent })));
    const failures = [];
    let passed = 0;
    for (const { id } of options) {
        await root.locator('[data-testid=case-select]').selectOption(id);
        await page.waitForFunction((id) => {
            const e = document.querySelector('.algorithm-playground');
            return (
                e?.dataset.case === id &&
                e.dataset.busy === 'false' &&
                (e.dataset.error || Number(e.dataset.rendered) >= Number(e.dataset.revision))
            );
        }, id);
        let error = await root.getAttribute('data-error');
        if (error) {
            failures.push({ id, error });
            continue;
        }
        try {
            assert.ok(await root.locator('canvas').count(), id + ' missing canvas');
            const output = await root.locator('[data-testid=result]').textContent();
            assert.ok(output.length > 0, id + ' no result');
            assert.ok(
                (await root.locator('[data-testid=code]').textContent()).includes(
                    'console.log(result)',
                ),
                id + ' invalid code',
            );
            if (changes) {
                const control = root.locator('input[type=range]').first();
                if (await control.count()) {
                    const beforeImage = await root.locator('canvas').evaluate((e) => e.toDataURL());
                    const old = Number(await root.getAttribute('data-revision'));
                    const values = await control.evaluate((e) => ({
                        min: Number(e.min),
                        max: Number(e.max),
                        value: Number(e.value),
                    }));
                    const value =
                        values.value < values.max ? (values.value + values.max) / 2 : values.min;
                    await control.fill(String(value));
                    await control.dispatchEvent('input');
                    await page.waitForFunction((old) => {
                        const e = document.querySelector('.algorithm-playground');
                        return (
                            e.dataset.busy === 'false' &&
                            (e.dataset.error ||
                                (Number(e.dataset.revision) > old &&
                                    Number(e.dataset.rendered) >= Number(e.dataset.revision)))
                        );
                    }, old);
                    error = await root.getAttribute('data-error');
                    assert.equal(error, '', id + ' changed input: ' + error);
                    // Image resources finish after the calculation; require the rendered image to change.
                    if (await root.getAttribute('data-visual-invariant'))
                        assert.notEqual(
                            await root.locator('[data-testid=result]').textContent(),
                            output,
                            id + ' invariant result did not change',
                        );
                    else
                        await page.waitForFunction(
                            (before) =>
                                document
                                    .querySelector('.algorithm-playground canvas')
                                    .toDataURL() !== before,
                            beforeImage,
                            { timeout: 10000 },
                        );
                    await root.locator('[data-testid=reset]').click();
                    await page.waitForFunction(
                        () =>
                            document.querySelector('.algorithm-playground').dataset.busy ===
                            'false',
                    );
                }
                // Cover every exposed selector and both ends of every range.
                // Geometry selectors have their complete Cartesian product below.
                if (id !== 'geometry-distance') {
                    for (const select of await root.locator('select[data-control]').all()) {
                        const options = await select
                            .locator('option')
                            .evaluateAll((nodes) => nodes.map((n) => n.value));
                        for (const value of options) {
                            await select.selectOption(value);
                            await page.waitForFunction(
                                () =>
                                    document.querySelector('.algorithm-playground').dataset.busy ===
                                    'false',
                            );
                            assert.equal(
                                await root.getAttribute('data-error'),
                                '',
                                'Invalid selector ' + id + '/' + value,
                            );
                        }
                        await root.locator('[data-testid=reset]').click();
                        await page.waitForFunction(
                            () =>
                                document.querySelector('.algorithm-playground').dataset.busy ===
                                'false',
                        );
                    }
                }
                for (const control of await root.locator('input[type=range]').all()) {
                    const ends = await control.evaluate((e) => [e.min, e.max]);
                    for (const value of ends) {
                        await control.fill(value);
                        await control.dispatchEvent('input');
                        await page.waitForFunction(
                            () =>
                                document.querySelector('.algorithm-playground').dataset.busy ===
                                'false',
                        );
                        assert.equal(
                            await root.getAttribute('data-error'),
                            '',
                            'Invalid range bound ' + id + '/' + value,
                        );
                    }
                    await root.locator('[data-testid=reset]').click();
                    await page.waitForFunction(
                        () =>
                            document.querySelector('.algorithm-playground').dataset.busy ===
                            'false',
                    );
                }
            }
            passed++;
        } catch (error) {
            failures.push({ id, error: String(error) });
        }
    }
    if (matrix) {
        await root.locator('[data-testid=case-select]').selectOption('geometry-distance');
        const kinds = await root
            .locator('[data-control=a] option')
            .evaluateAll((nodes) => nodes.map((n) => n.value));
        for (const a of kinds)
            for (const b of kinds) {
                await root.locator('[data-control=a]').selectOption(a);
                await root.locator('[data-control=b]').selectOption(b);
                await page.waitForFunction(
                    () => document.querySelector('.algorithm-playground').dataset.busy === 'false',
                );
                const error = await root.getAttribute('data-error');
                if (error) failures.push({ id: a + '/' + b, error });
            }
    }
    console.log(JSON.stringify({ galleryCases: options.length, passed, failures }, null, 2));
    return { passed, total: options.length, failures };
}
