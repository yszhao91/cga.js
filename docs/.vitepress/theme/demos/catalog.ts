import { geometryDemos } from './geometry';
import { planarDemos } from './planar';
import { algebraDemos } from './algebra';
import { meshDemos } from './meshes';
import { spatialDemos } from './spatial';
import { domainDemos } from './domains';
import { graphicsDemos } from './graphics';
import { supplementDemos } from './supplement';
import { reviewDemos } from './review';
export const demos = [
    ...geometryDemos,
    ...planarDemos,
    ...algebraDemos,
    ...meshDemos,
    ...spatialDemos,
    ...domainDemos,
    ...graphicsDemos,
    ...supplementDemos,
    ...reviewDemos,
];
export const categories = [...new Set(demos.map((d) => d.category))];
