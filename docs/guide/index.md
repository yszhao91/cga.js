# Quick start

Geometry queries and mesh tools for Node.js and the browser. The core has no runtime dependencies.

```sh
npm install @xort/cga
```

```js
import { v3, Segment, distance } from '@xort/cga';
const result = distance(v3(1, 2, 0), new Segment(v3(), v3(4, 0, 0)));
console.log(result.distance);   // 2
console.log(result.parameters); // [0, 0.25]
```

Queries return `distance`, `distanceSqr`, `closests` and `parameters` in operand order. Inputs remain unchanged. Constructors and clones own their coordinates.

| Need | Start here |
| --- | --- |
| Distance, intersection, polygons, point sets | [API](./api.md) |
| Decimal, CSG, IK, GIS | [Domain modules](./experimental.md) |
| Paths, sweeps, splits, Three.js | [Meshes](./meshes.md) |
| Runnable examples | [Playground](./playground.md) · [Gallery](./gallery.md) |

Use `require('@xort/cga')` for CommonJS. Browser globals are available in `build/@xort_cga.js`; ESM is in `build/cga.esm.js`. Optional adapters use `@xort/cga/three` and `@xort/cga/shaders`.
