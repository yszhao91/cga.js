// Distances in model units. dss returns squared distance; the other queries return distance.
float dss(vec3 a, vec3 b) { vec3 d = b - a; return dot(d, d); }
float dssps(vec3 p, vec3 a, vec3 b, out int endpoint) {
    vec3 direction = b - a;
    float squaredLength = dot(direction, direction);
    float t = squaredLength == 0.0 ? 0.0 : clamp(dot(p - a, direction) / squaredLength, 0.0, 1.0);
    endpoint = t <= 0.0 ? 0 : (t >= 1.0 ? 1 : 2);
    return length(p - (a + t * direction));
}
// Explicit count avoids sentinel coordinates. A count below two has no segment.
float dsspss(vec3 p, in vec3 points[100], int count, out bool atPathEnd) {
    float best = 1.0e30;
    atPathEnd = false;
    for (int i = 0; i < 99; i++) {
        if (i + 1 >= count) break;
        int endpoint;
        float candidate = dssps(p, points[i], points[i + 1], endpoint);
        if (candidate < best) {
            best = candidate;
            atPathEnd = (i == 0 && endpoint == 0) || (i == count - 2 && endpoint == 1);
        }
    }
    return best;
}
// Compatibility: the historical array terminates at the first point with y < -99.
float dsspss(vec3 p, in vec3 points[100], out bool atPathEnd) {
    int count = 100;
    for (int i = 0; i < 100; i++) { if (points[i].y < -99.0) { count = i; break; } }
    return dsspss(p, points, count, atPathEnd);
}
#ifndef CGA_SDF_BOOLEAN
#define CGA_SDF_BOOLEAN
float sUnion(float a, float b) { return min(a, b); }
float sIntersect(float a, float b) { return max(a, b); }
float sDifference(float a, float b) { return max(a, -b); }
#endif
