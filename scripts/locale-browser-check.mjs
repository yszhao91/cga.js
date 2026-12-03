export async function checkLocales(page, docsURL) {
    // Native locale routing must preserve the latest edited state, not only the initial URL.
    await page.goto(docsURL + '/guide/playground.html#geometry-distance?ay=3.5');
    await page.waitForFunction(
        () => document.querySelector('.algorithm-playground')?.dataset.busy === 'false',
    );
    await page.locator('[data-control=ay]').fill('4.5');
    await page.locator('[data-control=ay]').dispatchEvent('input');
    await page.waitForFunction(() => location.hash.includes('ay=4.5'));
    await page.locator('.VPNavBarTranslations button').click();
    await page
        .locator('.VPNavBarTranslations')
        .getByRole('link', { name: '简体中文', exact: true })
        .click();
    await page.waitForURL('**/zh/guide/playground.html*');
    await page.waitForFunction(
        () => document.querySelector('.algorithm-playground')?.dataset.busy === 'false',
    );
    await page.waitForFunction(() => document.documentElement.lang === 'zh-Hans');
    if ((await page.locator('html').getAttribute('lang')) !== 'zh-Hans')
        throw Error('Chinese document language missing');
    if ((await page.locator('[data-control=ay]').inputValue()) !== '4.5')
        throw Error('Locale switch lost edited parameters');
    if (!(await page.locator('.demo-title').textContent()).includes('距离'))
        throw Error('Chinese demo title missing');
    await page.locator('.VPNavBarTranslations button').click();
    await page
        .locator('.VPNavBarTranslations')
        .getByRole('link', { name: 'English', exact: true })
        .click();
    await page.waitForURL((url) => !url.pathname.includes('/zh/'));
    await page.waitForFunction(
        () => document.querySelector('.algorithm-playground')?.dataset.busy === 'false',
    );
    await page.waitForFunction(() => document.documentElement.lang === 'en');
    if ((await page.locator('html').getAttribute('lang')) !== 'en')
        throw Error('English document language missing');
    if ((await page.locator('[data-control=ay]').inputValue()) !== '4.5')
        throw Error('Returning to English lost parameters');
    if (/\p{Script=Han}/u.test(await page.locator('.demo-stage').innerText()))
        throw Error('Default demo UI contains untranslated text');
    await page.goto(docsURL + '/zh/guide/playground.html#mesh-split-volume?cap=%E6%98%AF&z=1.5');
    await page.waitForFunction(
        () => document.querySelector('.algorithm-playground')?.dataset.busy === 'false',
    );
    if ((await page.locator('[data-control=cap]').inputValue()) !== 'Yes')
        throw Error('Legacy Chinese option value lost');
    await page.goto(docsURL + '/zh/guide/gallery.html');
    await page.locator('.preview-card').first().locator('a').first().click();
    await page.waitForURL('**/zh/guide/playground.html*');
}
