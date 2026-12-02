const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Worker } = require('node:worker_threads');
const http = require('node:http');
const { GIS, EventHandler, Ray, v3 } = require('../dist/index.cjs');

test('task processor resolves, rejects, applies backpressure and releases workers', async () => {
    let release;
    const local = new GIS.TaskProcessor(async (value) => {
        await new Promise((resolve) => (release = resolve));
        return value * 2;
    }, 1);
    const pending = local.scheduleTask(3);
    assert.equal(local.scheduleTask(4), undefined);
    await Promise.resolve();
    release();
    assert.equal(await pending, 6);
    assert.equal(local.activeTasks, 0);
    const worker = new Worker(
        `const {parentPort}=require('node:worker_threads');parentPort.on('message',({id,parameters})=>{if(parameters.fail) parentPort.postMessage({id,error:{name:'RangeError',message:'bad task'}});else parentPort.postMessage({id,result:parameters},parameters.buffer?[parameters.buffer]:[]);});`,
        { eval: true },
    );
    const callbacks = new Map();
    let terminated = false;
    const adapter = {
        postMessage: (message, transfer) => worker.postMessage(message, transfer),
        addEventListener: (type, fn) => {
            const wrap =
                type === 'message'
                    ? (data) => fn({ data })
                    : (error) => fn({ message: error.message });
            callbacks.set(fn, wrap);
            worker.on(type, wrap);
        },
        removeEventListener: (type, fn) => worker.off(type, callbacks.get(fn)),
        terminate: () => {
            terminated = true;
            return worker.terminate();
        },
    };
    const tasks = new GIS.TaskProcessor(adapter);
    try {
        const bytes = new Uint8Array([1, 2, 3]);
        const transfer = tasks.scheduleTask({ buffer: bytes.buffer }, [bytes.buffer]);
        assert.equal(bytes.byteLength, 0);
        assert.deepEqual([...new Uint8Array((await transfer).buffer)], [1, 2, 3]);
        await assert.rejects(tasks.scheduleTask({ fail: true }), {
            name: 'RangeError',
            message: 'bad task',
        });
        assert.equal(tasks.activeTasks, 0);
    } finally {
        tasks.destroy();
    }
    assert.equal(terminated, true);
    assert.equal(tasks.isDestroyed(), true);
    await assert.rejects(tasks.scheduleTask({}), /destroyed/);
    const slow = new GIS.TaskProcessor(() => new Promise(() => {}));
    const cancelled = slow.scheduleTask(1);
    slow.destroy();
    await assert.rejects(cancelled, /destroyed/);
});

test('imagery and terrain fetch real HTTP resources and propagate failures', async (t) => {
    const seen = [];
    const server = http.createServer((req, res) => {
        seen.push(req.url);
        if (req.url.startsWith('/terrain/')) {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ width: 2, height: 2, buffer: [10, 20, 30, 40] }));
        } else if (req.url.startsWith('/image/')) {
            res.setHeader('Content-Type', 'image/png');
            res.end(Buffer.from([137, 80, 78, 71]));
        } else {
            res.statusCode = 404;
            res.end();
        }
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    t.after(() => {
        server.closeAllConnections();
        server.close();
    });
    const base = `http://127.0.0.1:${server.address().port}`;
    const imagery = new GIS.UrlTemplateImageryProvider({
        url: base + '/image/{z}/{x}/{reverseY}.png',
    });
    const image = await imagery.requestImage(1, 0, 0);
    assert.equal(image.size, 4);
    assert.ok(seen.includes('/image/0/1/0.png'));
    const terrain = new GIS.DcTerrainProvider({ url: base + '/terrain/{z}/{x}/{y}' }),
        data = await terrain.requestTileGeometry(0, 0, 0);
    assert.equal(
        data.interpolateHeight(GIS.Rectangle.fromDegrees(-180, -90, 0, 90), -Math.PI / 2, 0),
        25,
    );
    assert.equal(data.createMesh(terrain.tilingScheme.tileXYToRectangle(0, 0, 0)).index.length, 6);
    await assert.rejects(
        new GIS.UrlTemplateImageryProvider({ url: base + '/missing' }).requestImage(0, 0, 0),
        /404/,
    );
    await assert.rejects(
        new GIS.DcTerrainProvider({ url: base + '/missing' }).requestTileGeometry(0, 0, 0),
        /404/,
    );
    assert.throws(
        () => new GIS.HeightmapTerrainData({ width: 2, height: 2, buffer: [0] }),
        RangeError,
    );
    const abort = new AbortController();
    abort.abort();
    await assert.rejects(imagery.requestImage(0, 0, 0, { signal: abort.signal }), {
        name: 'AbortError',
    });
});

test('layer order, visibility events, tile state, cache invalidation and globe lifecycle', async () => {
    const events = new EventHandler(),
        seen = [];
    const stop = events.on('event', (v) => seen.push(v));
    events.once('event', (v) => seen.push(v * 10));
    events.fire('event', 2);
    stop();
    events.fire('event', 3);
    assert.deepEqual(seen, [2, 20]);
    const globe = new GIS.Globe(GIS.Ellipsoid.UNIT_SPHERE);
    const layers = globe.imageryLayers,
        changes = [];
    layers.on('layerMoved', (event) => changes.push(event));
    const options = {
        url: 'image/{z}/{x}/{y}',
        tilingScheme: new GIS.GeographicTilingScheme({ ellipsoid: GIS.Ellipsoid.UNIT_SPHERE }),
        fetch: async () => new Response('image'),
    };
    const a = layers.addImageryProvider(new GIS.UrlTemplateImageryProvider(options)),
        b = layers.addImageryProvider(new GIS.DcImageryProvider(options));
    layers.lower(b);
    assert.equal(layers.get(0), b);
    assert.equal(b.layerIndex, 0);
    assert.equal(changes[0].previousIndex, 1);
    layers.show(a, false);
    const pending = globe.update({ maximumLevel: 1 });
    assert.equal(globe.tilesLoaded, false);
    const tiles = await pending;
    assert.equal(tiles.length, 8);
    assert.equal(
        tiles.every((t) => t.tile.state === GIS.QuadtreeTileLoadState.DONE),
        true,
    );
    assert.equal(tiles[0].imagery.length, 1);
    assert.equal(globe.tilesLoaded, true);
    assert.equal(globe.getHeight(GIS.Cartographic.fromDegrees(45, 30)), 0);
    assert.ok(globe.pick(new Ray(v3(2, 0, 0), v3(-1, 0, 0))).distanceTo(v3(1, 0, 0)) < 1e-12);
    assert.equal(globe.pick(new Ray(v3(2, 0, 0), v3(1, 0, 0))), undefined);
    let draws = 0;
    await globe.update({ renderTile: () => draws++ });
    assert.equal(draws, 2);
    layers.show(a, true);
    const reloaded = await globe.update();
    assert.equal(reloaded[0].imagery.length, 2);
    const shader = globe._surfaceShaderSet.getShader(2);
    assert.match(shader.fragment, /imagery1/);
    assert.equal(globe._surfaceShaderSet.getShader(2), shader);
    layers.remove(b);
    assert.equal(a.layerIndex, 0);
    globe.destroy();
    assert.equal(globe.imageryLayers.length, 0);
});

test('quadtree bounds concurrent loads and reports provider failures', async () => {
    const globe = new GIS.Globe();
    let active = 0,
        maximum = 0;
    class Terrain extends GIS.TerrainProvider {
        ready = true;
        tilingScheme = new GIS.GeographicTilingScheme();
        async requestTileGeometry(x, y, level) {
            active++;
            maximum = Math.max(maximum, active);
            await new Promise((resolve) => setTimeout(resolve, 2));
            active--;
            if (x === 0 && y === 0) throw new Error('tile unavailable');
            return new GIS.HeightmapTerrainData({ width: 2, height: 2, buffer: [0, 0, 0, 0] });
        }
    }
    globe.terrainProvider = new Terrain();
    try {
        await assert.rejects(
            globe.update({ maximumLevel: 1, maximumConcurrentLoads: 2 }),
            AggregateError,
        );
        assert.ok(maximum <= 2);
        assert.equal(globe.tilesLoaded, true);
        assert.ok(
            globe._surface.tilesToRender.some(
                (tile) => tile.state === GIS.QuadtreeTileLoadState.FAILED,
            ),
        );
    } finally {
        globe.destroy();
    }
});
