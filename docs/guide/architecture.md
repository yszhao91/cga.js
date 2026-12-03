# Architecture and roadmap

| Layer | Responsibility |
| --- | --- |
| `src/math`, `src/struct` | Owned data, numeric types and geometry contracts |
| `src/alg` | Queries, polygon kernels, point sets, sweeps and mesh operations |
| `src/robust`, `src/csg`, `src/IKanimation`, `src-gis` | Domain algorithms |
| `src/three.ts`, `src/shader` | Optional rendering adapters and GPU text chunks |

Computation stays independent of renderers. The [API](./api.md), [domain](./experimental.md) and [mesh](./meshes.md) guides define ownership, units and limits.

## Remaining work

- Dedicated examples for more matrix, transform and buffer-attribute methods.
- Reproducible error/performance benchmarks for large contours and difficult numeric scales.
- Adaptive predicates, constrained Delaunay, BVH and incremental geometry updates.
- Additional curves/surfaces, high-eccentricity geodesics and GIS protocols.

These are future capabilities, not implemented release claims. [Coverage records](../maintainers/index.md) distinguish public entries from individual methods.
