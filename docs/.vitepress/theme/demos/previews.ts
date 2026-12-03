import type { Parameters } from './model';
export interface Preview {
    id: string;
    title: string;
    caption: string;
    parameters: Parameters;
}
export const previews: Preview[] = [
    {
        id: 'geometry-distance',
        title: 'Geometry distance and closest points',
        caption: 'Move a capsule and triangle to inspect inputs and closest points.',
        parameters: { a: 'Capsule', b: 'Triangle', ax: 0.5, ay: 3, az: 1 },
    },
    {
        id: 'triangulation-multiple-holes',
        title: 'Concave outline with holes',
        caption: 'Inspect returned triangle indices, holes and bridges.',
        parameters: { x: 1.5 },
    },
    {
        id: 'polygon-topology',
        title: 'Polygon booleans and holes',
        caption: 'Compare boolean operations on touching and disconnected contours.',
        parameters: { x: 0, operation: 'difference' },
    },
    {
        id: 'offset-open-caps',
        title: 'Diagonal stroke and caps',
        caption: 'Compare butt, square and round caps against analytic area.',
        parameters: { angle: 53, radius: 1, cap: 'Square' },
    },
    {
        id: 'delaunay-delaunay',
        title: 'Delaunay triangulation',
        caption: 'Triangulate a seeded point set and draw the returned mesh.',
        parameters: { count: 32 },
    },
    {
        id: 'voronoi',
        title: 'Voronoi cells and neighbors',
        caption: 'Clipped cells, nearest sites and adjacency.',
        parameters: { x: 1, count: 16 },
    },
    {
        id: 'extrude-holes-closed',
        title: 'Hollow profiles and path sweeps',
        caption: 'Inspect closed paths, holes, profile thickness and generated meshes.',
        parameters: { width: 0.65, closed: 'Yes' },
    },
    {
        id: 'mesh-split-volume',
        title: 'Capped split and volume conservation',
        caption: 'Separate both halves and compare the total capped volume.',
        parameters: { z: 1.5, cap: 'Yes' },
    },
    {
        id: 'csg-subtract',
        title: 'High-precision solid difference',
        caption: 'Decimal BSP returns solid polygons without mutating inputs.',
        parameters: { x: 0.5 },
    },
    {
        id: 'ik-hinge',
        title: 'Inverse kinematics with hinge limits',
        caption: 'Move a target to inspect bone lengths, limits, error and convergence.',
        parameters: { x: 1.5, y: 2 },
    },
    {
        id: 'gis-globe',
        title: 'GIS globe tiles',
        caption: 'Load terrain meshes and refine tiles on a unit sphere.',
        parameters: { level: 2 },
    },
    {
        id: 'gis-geodesic',
        title: 'Ellipsoid geodesics',
        caption: 'Sample WGS84 routes, including date-line and nearly antipodal cases.',
        parameters: { route: 'Beijing–London', fraction: 0.5 },
    },
    {
        id: 'shader-classicnoise3d',
        title: 'GPU 3D noise',
        caption: 'Compile a real fragment shader and adjust frequency and phase.',
        parameters: { frequency: 6, phase: 1.3 },
    },
    {
        id: 'hull-degeneracy',
        title: '3D hulls and degeneracy',
        caption: 'Inspect spatial, coplanar, collinear and duplicate point sets.',
        parameters: { thickness: 1, mode: 'Point cloud' },
    },
];
