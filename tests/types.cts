import cga = require('@xort/cga');
const result: cga.DistanceResult = cga.distance(
    cga.v3(1, 2, 0),
    new cga.Segment(cga.v3(), cga.v3(4, 0, 0)),
);
const length: number = result.distance;
void length;
