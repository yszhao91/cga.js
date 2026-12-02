import { v3, Segment, distance } from '../src/index';

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `<h1>cga.js 几何查询</h1><p>调整点的高度，查看点到线段的距离与最近点。</p>
<label>高度 <input id="height" type="range" min="-5" max="5" step="0.1" value="2"></label>
<svg viewBox="0 0 600 300" aria-label="点与线段的最近距离"><line x1="100" y1="150" x2="500" y2="150" stroke="#777" stroke-width="4"/>
<line id="distance" stroke="#16a085" stroke-width="2" stroke-dasharray="5 5"/>
<circle id="point" cx="200" r="7" fill="#4f46e5"/><circle cx="200" cy="150" r="5" fill="#16a085"/></svg><pre id="result"></pre>`;
const input = app.querySelector<HTMLInputElement>('#height')!;
const update = () => {
    const height = Number(input.value),
        result = distance(v3(1, height, 0), new Segment(v3(), v3(4, 0, 0)));
    app.querySelector('#point')!.setAttribute('cy', String(150 - height * 25));
    const line = app.querySelector('#distance')!;
    for (const [key, value] of Object.entries({ x1: 200, x2: 200, y1: 150 - height * 25, y2: 150 }))
        line.setAttribute(key, String(value));
    app.querySelector('#result')!.textContent = JSON.stringify(
        {
            distance: result.distance,
            parameters: result.parameters,
            closests: result.closests.map((p) => p.toArray()),
        },
        null,
        2,
    );
};
input.addEventListener('input', update);
update();
