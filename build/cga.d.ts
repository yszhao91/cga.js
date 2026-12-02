declare class Quat {
    _x: number;
    _y: number;
    _z: number;
    _w: number;
    isQuat: boolean;
    constructor(_x?: number, _y?: number, _z?: number, _w?: number);
    get x(): number;
    set x(value: number);
    get y(): number;
    set y(value: number);
    get z(): number;
    set z(value: number);
    get w(): number;
    set w(value: number);
    static slerp(qa: any, qb: any, qm: {
        copy: (arg0: any) => {
            (): any;
            new (): any;
            slerp: {
                (arg0: any, arg1: any): any;
                new (): any;
            };
        };
    }, t: any): any;
    static slerpFlat(dst: {
        [x: string]: any;
    }, dstOffset: number, src0: {
        [x: string]: any;
    }, srcOffset0: number, src1: {
        [x: string]: any;
    }, srcOffset1: number, t: number): void;
    static multiplyQuatsFlat(dst: {
        [x: string]: number;
    }, dstOffset: number, src0: {
        [x: string]: any;
    }, srcOffset0: number, src1: {
        [x: string]: any;
    }, srcOffset1: number): {
        [x: string]: number;
    };
    set(x: number, y: number, z: number, w: number): this;
    clone(): Quat;
    copy(quat: Quat): this;
    setFromEuler(euler: Euler, update?: boolean): this;
    setFromAxisAngle(axis: {
        x: number;
        y: number;
        z: number;
    }, angle: number): this;
    setFromRotationMat(m: {
        elements: any;
    }): this;
    setFromUnitVecs(vFrom: {
        dot: (arg0: any) => number;
        x: number;
        z: number;
        y: number;
    }, vTo: {
        z: number;
        y: number;
        x: number;
    }): this;
    angleTo(q: any): number;
    rotateTowards(q: any, step: number): this;
    inverse(): this;
    invert(): this;
    conjugate(): this;
    dot(v: Quat): number;
    lengthSq(): number;
    length(): number;
    normalize(): this;
    multiply(q: Quat, p?: Quat): this;
    premultiply(q: Quat): this;
    multiplyQuats(a: Quat, b: Quat): this;
    slerp(qb: Quat, t: number): this;
    equals(quat: Quat): boolean;
    fromArray(array: Array<number>, offset?: number): this;
    toArray(array?: number[], offset?: number): number[];
}
declare function quat(x?: number, y?: number, z?: number, w?: number): Quat;

type DistanceParameter = number | number[];
interface DistanceResult {
    /** Absolute bound on numerical distance error for iterative curved queries. */
    errorBound?: number;
    iterations?: number;
    rayParameter?: number;
    lineParameter?: number;
    closests: [Vec3, Vec3];
    parameters: [DistanceParameter, DistanceParameter];
    distance: number;
    distanceSqr: number;
    equidistant?: boolean;
    interior?: boolean;
    triangleParameters?: number[];
    rectangleParameters?: number[];
    circleClosest?: Vec3;
    signedDistance?: number;
    segmentIndex?: number;
    diskClosest?: Vec3;
}
interface IntersectResult extends DistanceResult {
    interserct?: boolean;
    equals?: boolean;
    intersetctPts: Array<Array<Vec3>>;
}

/** Shared contract of the basic geometric primitives. Set/copy mutate and chain;
 * clone owns its coordinates; queries do not mutate either operand. */
interface GeometryQuery<T> {
    readonly kind: GeometryKind;
    copy(source: T): this;
    clone(): T;
    distancePoint(point: Vec3): DistanceResult;
    queryDistance(other: GeometryQuery<any>, options?: CurvedQueryOptions): DistanceResult;
    toJSON(): GeometryData;
}
type GeometryKind = 'Point' | 'Line' | 'Ray' | 'Segment' | 'Triangle' | 'Plane' | 'Rectangle' | 'Circle' | 'Disk' | 'Sphere' | 'Capsule' | 'Box' | 'Polyline' | 'Polygon' | 'Shape';
interface GeometryData {
    kind: GeometryKind;
    vertices: number[][];
    normal?: number[];
    radius?: number;
    w?: number;
    startAngle?: number;
    lengthAngle?: number;
    empty?: boolean;
    holes?: number[][][];
}

declare class Circle implements GeometryQuery<Circle> {
    center: Vec3;
    radius: number;
    normal: Vec3;
    queryCurved(other: GeometryQuery<any>, options?: CurvedQueryOptions): DistanceResult;
    queryDistance(other: GeometryQuery<any>, options?: CurvedQueryOptions): DistanceResult;
    basis(): [Vec3, Vec3];
    pointAt(angle: number): Vec3;
    containsAngle(angle: number): boolean;
    closestPoint(point: Vec3): Vec3;
    startAngle: number;
    lengthAngle: number;
    radiusSqr: number;
    /**
     * 圆圈
     * @param  {Vec3} center 中心点
     * @param  {Vec3} normal 法线
     * @param  {Number} radius 半径
     */
    constructor(center?: Vec3, radius?: number, startAngle?: number, lengthAngle?: number, normal?: Vec3);
    area(): number;
    /**
     * 两个点
     * @param fixp0
     * @param fixp1
     * @param movep
     * @param normal
     */
    arc1(fixp0: Vec3, fixp1: Vec3, movep: Vec3, normal?: Vec3): this;
    /**
     * 全两个点确定半径，后面点确定 弧度 ,只需要检测鼠标移动时鼠标是否跨过第一条半径即可确定顺逆时针
     * @param fixp0
     * @param fixp1
     * @param movep
     */
    arc2(center: Vec3, fixp1: Vec3, movep: Vec3, ccw?: boolean, normal?: Vec3): this;
    setFrom3Points(p0: Vec3, p1: Vec3, p2: Vec3, normal?: Vec3): this;
    /**
     * 将圆环或者圆弧转化为路径点，生成XY平面上得三维点
     * @param center 中心点
     * @param radius 半径
     * @param startAngle 起始角 右手坐标系 以X正坐标轴为起点 单位弧度
     * @param lengthAngle 弧度长度   单位弧度
     * @param segment 分段
     */
    static toVecs(center: Vec3, radius: number, startAngle?: number, lengthAngle?: number, up?: Vec3, segment?: number): Vec3[];
    /**
     * 在p点延伸a，b两个方向，生成半径为r的圆弧，圆弧所在位置在a,b向量的内夹角
     * @param p 位置
     * @param a a方向
     * @param b b方向
     * @param r 圆弧半径
     */
    static PAdBdtoVecs(p: Vec3, a: Vec3, b: Vec3, r: number, segment?: number): Vec3[];
    static PApBptoVecs(p: Vec3, a: Vec3, b: Vec3, r: number, segment?: number): Vec3[];
    set(center: Vec3, radius: number, normal?: Vec3): this;
    copy(source: Circle): this;
    clone(): Circle;
    distancePoint(point: Vec3): DistanceResult;
    readonly kind: GeometryKind;
    toJSON(): GeometryData;
}
declare function circle(center?: Vec3, radius?: number): Circle;

declare class Disk implements GeometryQuery<Disk> {
    queryCurved(other: GeometryQuery<any>, options?: CurvedQueryOptions): DistanceResult;
    queryDistance(other: GeometryQuery<any>, options?: CurvedQueryOptions): DistanceResult;
    center: Vec3;
    normal: Vec3;
    radius: number;
    w: number;
    constructor(center: Vec3, radius: number, normal?: Vec3);
    area(): number;
    set(center: Vec3, radius: number, normal?: Vec3): this;
    copy(source: Disk): this;
    clone(): Disk;
    distancePoint(point: Vec3): DistanceResult;
    readonly kind: GeometryKind;
    toJSON(): GeometryData;
}
declare function disk(center: Vec3, radius: number, normal: Vec3): Disk;

type Geometry = GeometryQuery<any>;
interface CurvedQueryOptions {
    tolerance?: number;
    maximumIterations?: number;
}
/** Certified adaptive arc/chord bounds. errorBound is an absolute distance bound. */
declare function circleDistance(circle: Circle, other: Geometry, options?: CurvedQueryOptions): DistanceResult;
declare function diskDistance(disk: Disk, other: Geometry, options?: CurvedQueryOptions): DistanceResult;

type TypedArray = Int8Array | Uint8Array | Uint8ClampedArray | Int16Array | Uint16Array | Int32Array | Uint32Array | Float32Array | Float64Array;
type TypedArrayLike = number[] | Int8Array | Uint8Array | Int16Array | Uint16Array | Int32Array | Uint32Array | Float32Array | Float64Array;

declare class Mat3 {
    elements: number[];
    isMat3: boolean;
    constructor();
    set(n11: number, n12: number, n13: number, n21: number, n22: number, n23: number, n31: number, n32: number, n33: number): this;
    identity(): this;
    clone(): Mat3;
    copy(m: Mat3): this;
    setFromMat4(m: Mat4): this;
    applyToBufferAttribute(attribute: any): any;
    multiply(m: Mat3): this;
    premultiply(m: Mat3): this;
    multiplyMatrices(a: Mat3, b: Mat3): this;
    multiplyScalar(s: number): this;
    determinant(): number;
    getInverse(matrix: Mat3 | Mat4 | any, throwOnDegenerate?: boolean): this;
    transpose(): this;
    getNormalMat(mat4: Mat4): this;
    transposeIntoArray(r: number[]): this;
    setUvTransform(tx: any, ty: any, sx: number, sy: number, rotation: number, cx: number, cy: number): void;
    scale(sx: number, sy: number): this;
    rotate(theta: number): this;
    translate(tx: number, ty: number): this;
    equals(matrix: Mat3): boolean;
    fromArray(array: number[], offset?: number): this;
    toArray(array?: number[], offset?: number): number[];
}
declare function m3(): Mat3;

declare class Vec2 {
    private _x;
    private _y;
    isVec2: boolean;
    constructor(_x?: number, _y?: number);
    get x(): number;
    set x(value: number);
    get y(): number;
    set y(value: number);
    static isVec2(v: any): boolean;
    get width(): number;
    set width(value: number);
    get height(): number;
    set height(value: number);
    static get UnitX(): Vec2;
    static get UnitY(): Vec2;
    set(x: number, y: number): this;
    setScalar(scalar: number): this;
    setX(x: number): this;
    setY(y: number): this;
    setComponent(index: number, value: number): this;
    getComponent(index: number): number;
    clone(): Vec2;
    copy(v: Vec2): Vec2;
    add(v: Vec2, w?: Vec2): this;
    addScalar(s: number): this;
    addVecs(a: Vec2, b: Vec2): this;
    addScaledVec(v: Vec2, s: number): this;
    sub(v: Vec2, w: Vec2): this;
    subScalar(s: number): this;
    subVecs(a: Vec2, b: Vec2): this;
    multiply(v: Vec2): this;
    multiplyScalar(scalar: number): this;
    divide(v: Vec2): this;
    divideScalar(scalar: number): this;
    applyMat3(m: Mat3): this;
    min(v: Vec2): this;
    max(v: Vec2): this;
    clamp(min: Vec2, max: Vec2): this;
    clampScalar(minVal: number, maxVal: number): this;
    clampLength(min: number, max: number): this;
    floor(): this;
    ceil(): this;
    round(): this;
    roundToZero(): this;
    negate(): this;
    dot(v: Vec2): number;
    cross(v: Vec2): number;
    lengthSq(): number;
    length(): number;
    manhattanLength(): number;
    normalize(): this;
    angle(): number;
    distanceTo(v: Vec2): number;
    distanceToSquared(v: Vec2): number;
    manhattanDistanceTo(v: Vec2): number;
    setLength(length: number): this;
    lerp(v: Vec2, alpha: number): this;
    lerpVecs(v1: Vec2, v2: Vec2, alpha: number): this;
    equals(v: Vec2): boolean;
    fromArray(array: TypedArrayLike, offset?: number): this;
    toArray(array?: TypedArrayLike, offset?: number): TypedArrayLike;
    fromBufferAttribute(attribute: any, index: number, offset: any): this;
    rotateAround(center: Vec2, angle: number): this;
}
declare function v2(): Vec2;

declare class Vec4 {
    private _x;
    private _y;
    private _z;
    private _w;
    isVec4: boolean;
    constructor(_x?: number, _y?: number, _z?: number, _w?: number);
    get x(): number;
    set x(value: number);
    get y(): number;
    set y(value: number);
    get z(): number;
    set z(value: number);
    get w(): number;
    set w(value: number);
    static isVec4(v: Vec4): boolean;
    get width(): number;
    set width(value: number);
    get height(): number;
    set height(value: number);
    set(x: number, y: number, z: number, w: number): this;
    setScalar(scalar: number): this;
    setX(x: number): this;
    setY(y: number): this;
    setZ(z: number): this;
    setW(w: number): this;
    setComponent(index: number, value: number): this;
    getComponent(index: number): number;
    clone(): Vec4;
    copy(v: {
        x: number;
        y: number;
        z: number;
        w: number | undefined;
    }): this;
    add(v: Vec4, w?: Vec4): Vec4;
    addScalar(s: number): this;
    addVecs(a: Vec4, b: Vec4): this;
    addScaledVec(v: Vec4, s: number): this;
    sub(v: Vec4, w?: Vec4): this;
    subScalar(s: number): this;
    subVecs(a: Vec4, b: Vec4): this;
    multiplyScalar(scalar: number): this;
    applyMat4(m: {
        elements: any;
    }): this;
    divideScalar(scalar: number): this;
    setAxisAngleFromQuat(q: {
        w: number;
        x: number;
        y: number;
        z: number;
    }): this;
    setAxisAngleFromRotationMat(m: {
        elements: any;
    }): this;
    min(v: Vec4): this;
    max(v: Vec4): this;
    clamp(min: Vec4, max: Vec4): this;
    clampScalar(minVal: number, maxVal: number): this;
    clampLength(min: number, max: number): this;
    floor(): this;
    ceil(): this;
    round(): this;
    roundToZero(): this;
    negate(): this;
    dot(v: Vec4): number;
    lengthSq(): number;
    length(): number;
    manhattanLength(): number;
    normalize(): this;
    setLength(length: any): this;
    lerp(v: Vec4, alpha: number): this;
    lerpVecs(v1: Vec4, v2: any, alpha: any): Vec4;
    equals(v: Vec4): boolean;
    fromArray(array: TypedArrayLike, offset?: number): this;
    toArray(array?: TypedArrayLike, offset?: number): TypedArrayLike;
    fromBufferAttribute(attribute: any, index: any, offset: undefined): this;
}
declare function v4(x?: number, y?: number, z?: number, w?: number): Vec4;

declare enum JoinType {
    Square = 0,
    Round = 1,
    Miter = 2,
    Bevel = 0
}
declare enum EndType {
    Square = 0,
    Round = 1,
    Butt = 2,
    etClosedLine = 3,
    etClosedPolygon = 4,
    etOpenButt = 5,
    etOpenSquare = 6
}

declare class ArrayList<T> {
    protected _array: Array<T>;
    isArrayList: boolean;
    constructor(data?: Array<T> | ArrayList<T>);
    get array(): T[];
    set array(val: T[]);
    get length(): number;
    get last(): any;
    get first(): T;
    map(callbackfn: (value: T, index: number, array: T[]) => unknown): unknown[];
    push(...values: any[]): void;
    reverse(): this;
    pop(): any;
    unshift(...items: any[]): number;
    insertAt(i: number, ...value: T[]): void;
    splice(start: number, deleteCount: number, ...items: any[]): void;
    get(index: number): any;
    /**
     * 遍历
     * @param {*} method
     */
    forall(method: (arg0: any) => void): void;
    /**
     * 克隆
     */
    clone(): any;
    /**
     * 分类
     * example:
     *      var arry = [1,2,3,4,5,6]
     *      var result = classify(this._array,(a)={return a%2===0})
     *
     * @param {Function} classifyMethod  分类方法
     */
    classify(classifyMethod: (value: T, representative: T, group: T[]) => boolean): T[][];
    /**
     * 去掉重复元素
     * @param {Function} uniqueMethod  去重复
     * @param {Function} sortMethod 排序
     */
    unique(uniqueMethod: (arg0: T, arg1: T) => boolean, sortMethod?: (a: T, b: T) => number): this;
}

declare class Polygon$1<T> extends Polyline<T> {
    queryCompound(other: GeometryQuery<any>, options?: CurvedQueryOptions): DistanceResult;
    readonly kind: GeometryKind;
    isPolygon: boolean;
    constructor(vs?: any[], normal?: Vec3);
    offset(distance: number, normal?: Vec3): Polygon$1<T>;
    containPoint(point: Vec3, tolerance?: number): boolean;
    containsPoint(point: Vec3, tolerance?: number): boolean;
    distancePoint(point: Vec3): DistanceResult;
}

declare enum ClipType {
    Intersection = 0,
    Union = 1,
    Difference = 2,
    Xor = 3
}
/**
 *  线段正反原则：右手坐标系中，所在平面为XZ平面，把指向方向看着负Z轴，x正为正方向，x负为负方向
 */
declare class Polyline<T> extends ArrayList<T> implements GeometryQuery<Polyline<T>> {
    queryCompound(other: GeometryQuery<any>, options?: CurvedQueryOptions): DistanceResult;
    queryDistance(other: GeometryQuery<any>, options?: CurvedQueryOptions): DistanceResult;
    readonly kind: GeometryKind;
    isCoPlanar: boolean;
    isPolyline: boolean;
    normal: Vec3;
    constructor(vs?: Array<T> | Polyline<T> | Polygon$1<T>, normal?: Vec3);
    static CleanPolygon(points: Vec3[], delta?: number): Vec3[];
    static OffsetPaths(paths: Vec3[][], delta: number, jointype?: JoinType, endtype?: EndType, limit?: number): Vec3[][];
    static SimplifyPolygon(points: Vec3[]): Vec3[][];
    /**
     * 偏移
     * @param {Number} distance  偏移距离
     * @param {Vector3} normal  折线所在平面法线
     */
    offset(distance: number, normal?: Vec3, endtype?: EndType, jointype?: JoinType): Polyline<T>;
    /**
     * 圆角   将折线拐点圆角化
     * @param {Number} useDistance 圆角段距离
     * @param {Number} segments 分切割段数
     */
    corner(useDistance: number, normal?: Vec3): Polyline<T>;
    set(points: T[]): this;
    copy(source: Polyline<T>): this;
    clone(): this;
    distancePoint(point: Vec3): DistanceResult;
    toJSON(): GeometryData;
}

/** A fixed-size geometry owns its vertices; array operations cannot change its arity. */
declare abstract class FixedVertices implements Iterable<Vec3> {
    queryDistance(other: GeometryQuery<any>, options?: CurvedQueryOptions): DistanceResult;
    readonly [index: number]: Vec3;
    protected readonly vertices: Vec3[];
    protected constructor(points: readonly Vec3[]);
    get length(): number;
    [Symbol.iterator](): IterableIterator<Vec3>;
    map<T>(callback: (point: Vec3, index: number) => T): T[];
    forEach(callback: (point: Vec3, index: number) => void): void;
    slice(start?: number, end?: number): Vec3[];
    toArray(): Vec3[];
}

declare class Triangle extends FixedVertices implements GeometryQuery<Triangle> {
    constructor(a: Vec3, b: Vec3, c: Vec3);
    get p0(): Vec3;
    get p1(): Vec3;
    get p2(): Vec3;
    distanceTriangle(triangle: Triangle): DistanceResult;
    distancePoint(point: Vec3): DistanceResult;
    distanceSegment(segment: Segment): DistanceResult;
    distancePlane(plane: Plane$1): DistanceResult;
    set(a: Vec3, b: Vec3, c: Vec3): this;
    copy(source: Triangle): this;
    clone(): Triangle;
    distanceLine(line: Line): DistanceResult;
    distanceRay(ray: Ray): DistanceResult;
    readonly kind: GeometryKind;
    distanceSphere(sphere: Sphere): DistanceResult;
    distanceCapsule(capsule: Capsule): DistanceResult;
    distanceRectangle(rectangle: Rectangle$1): DistanceResult;
    toJSON(): GeometryData;
}

declare class Segment extends FixedVertices implements GeometryQuery<Segment> {
    normal: Vec3 | undefined;
    /**
     * 线段
     * @param  {Point|Vec3} p0
     * @param  {Point|Vec3} p1
     */
    constructor(p0?: Vec3, p1?: Vec3);
    set(p0: Vec3, p1: Vec3): this;
    get center(): Vec3;
    get extentDirection(): Vec3;
    get extentSqr(): number;
    get extent(): number;
    get direction(): Vec3;
    get p0(): Vec3;
    set p0(v: Vec3);
    get p1(): Vec3;
    set p1(v: Vec3);
    offset(distance: number, normal?: Vec3): this;
    /**
     * 线段到线段的距离
     * @param  {Segment} segment
     */
    distanceSegment(segment: Segment): DistanceResult;
    distancePlane(plane: Plane$1): DistanceResult;
    intersectSegment(segment: Segment, tolerance?: number): {
        errorBound?: number;
        iterations?: number;
        rayParameter?: number;
        lineParameter?: number;
        closests: [Vec3, Vec3];
        parameters: [DistanceParameter, DistanceParameter];
        distance: number;
        distanceSqr: number;
        equidistant?: boolean;
        interior?: boolean;
        triangleParameters?: number[];
        rectangleParameters?: number[];
        circleClosest?: Vec3;
        signedDistance?: number;
        segmentIndex?: number;
        diskClosest?: Vec3;
        colinear: boolean;
        intersected: boolean;
        points: Vec3[];
    };
    distancePoint(point: Vec3): DistanceResult;
    distanceLine(line: Line): DistanceResult;
    distanceRay(ray: Ray): DistanceResult;
    distanceTriangle(triangle: Triangle): DistanceResult;
    intersectPlane(plane: Plane$1): Vec3 | Vec3[] | null;
    distanceSphere(sphere: Sphere): DistanceResult;
    distanceCapsule(capsule: Capsule): DistanceResult;
    copy(source: Segment): this;
    clone(): Segment;
    readonly kind: GeometryKind;
    distanceBox(box: Box): DistanceResult;
    distanceRectangle(rectangle: Rectangle$1): DistanceResult;
    toJSON(): GeometryData;
}
declare function segment(p0: Vec3, p1: Vec3): Segment;

declare class Rectangle$1 extends FixedVertices implements GeometryQuery<Rectangle$1> {
    constructor(a: Vec3, b: Vec3, c: Vec3, d?: Vec3);
    set(a: Vec3, b: Vec3, c: Vec3, d?: Vec3): this;
    get center(): Vec3;
    get axis(): Vec3[];
    get extent(): number[];
    copy(source: Rectangle$1): this;
    clone(): Rectangle$1;
    distancePoint(point: Vec3): DistanceResult;
    private query;
    distanceLine(line: Line): DistanceResult;
    distanceRay(ray: Ray): DistanceResult;
    distanceSegment(segment: Segment): DistanceResult;
    distanceTriangle(triangle: Triangle): DistanceResult;
    distancePlane(plane: Plane$1): DistanceResult;
    distanceRectangle(rectangle: Rectangle$1): DistanceResult;
    readonly kind: GeometryKind;
    toJSON(): GeometryData;
}

declare class Ray implements GeometryQuery<Ray> {
    queryDistance(other: GeometryQuery<any>, options?: CurvedQueryOptions): DistanceResult;
    origin: Vec3;
    direction: Vec3;
    constructor(origin: Vec3, direction: Vec3);
    /**
     * 射线到射线的距离
     * @param  {Ray} ray
     */
    distanceRay(ray: Ray): DistanceResult;
    /**
     * 射线到线段的距离
     * @param segment
     */
    distanceSegment(segment: Segment): DistanceResult;
    distanceTriangle(triangle: Triangle): DistanceResult;
    /** @deprecated Use distancePolyline. */
    distancePloyline(polyline: Polyline<Vec3> | Vec3[]): DistanceResult;
    distancePolyline(polyline: Polyline<Vec3> | Vec3[]): DistanceResult;
    distancePoint(point: Vec3): DistanceResult;
    intersectPlane(plane: Plane$1, result?: Vec3): Vec3 | undefined;
    distancePlane(plane: Plane$1): DistanceResult;
    distanceSphere(sphere: Sphere): DistanceResult;
    distanceCapsule(capsule: Capsule): DistanceResult;
    set(origin: Vec3, direction: Vec3): this;
    copy(source: Ray): this;
    clone(): Ray;
    distanceLine(line: Line): DistanceResult;
    readonly kind: GeometryKind;
    distanceBox(box: Box): DistanceResult;
    distanceRectangle(rectangle: Rectangle$1): DistanceResult;
    toJSON(): GeometryData;
}

declare class Sphere implements GeometryQuery<Sphere> {
    queryDistance(other: GeometryQuery<any>, options?: CurvedQueryOptions): DistanceResult;
    applyMat4(mat: Mat4): this;
    center: Vec3;
    radius: number;
    constructor(center?: Vec3, radius?: number);
    setComponents(cx: number, cy: number, cz: number, radius: number): this;
    copy(sphere: Sphere): this;
    clone(): Sphere;
    set(center: Vec3, radius: number): this;
    distancePoint(point: Vec3): DistanceResult;
    distanceLine(line: Line): DistanceResult;
    distanceRay(ray: Ray): DistanceResult;
    distanceSegment(segment: Segment): DistanceResult;
    distancePlane(plane: Plane$1): DistanceResult;
    distanceTriangle(triangle: Triangle): DistanceResult;
    distanceSphere(sphere: Sphere): DistanceResult;
    distanceCapsule(capsule: Capsule): DistanceResult;
    containsPoint(point: Vec3): boolean;
    readonly kind: GeometryKind;
    distanceBox(box: Box): DistanceResult;
    distanceRectangle(rectangle: Rectangle$1): DistanceResult;
    toJSON(): GeometryData;
}

/**
 * 几何体buffer属性
 * 记录每个几何数据属性的细节
 */
declare class BufferAttribute {
    name: string;
    itemSize: number;
    array: TypedArray;
    version: number;
    normalized: boolean;
    count: number;
    updateRange: {
        offset: number;
        count: number;
    };
    readonly isBufferAttribute: true;
    /**
     *
     * @param array {BufferArray} Buffer数据
     * @param itemSize 单元长度，vec3是3，vec4是4
     * @param normalized
     */
    constructor(array: TypedArray, itemSize: number, normalized?: boolean);
    set needsUpdate(value: boolean);
    onUploadCallback?: () => void;
    onUpload(callback: () => void): this;
    setUsage(usage: any): this;
    copy(source: BufferAttribute): this;
    copyAt(index1: number, attribute: BufferAttribute, index2: number): this;
    copyArray(array: ArrayLike<number>): this;
    copyColorsArray(colors: {
        r: number;
        g: number;
        b: number;
    }[]): this;
    copyVec2sArray(vectors: {
        x: number;
        y: number;
    }[]): this;
    copyVec3sArray(vectors: {
        x: number;
        y: number;
        z: number;
    }[]): this;
    copyVec4sArray(vectors: {
        x: number;
        y: number;
        z: number;
        w: number;
    }[]): this;
    applyMat3(m: Mat3): this;
    applyMat4(m: Mat4): this;
    applyNormalMat(m: Mat3): this;
    transformDirection(m: Mat4): this;
    set(value: ArrayLike<number>, offset: number): this;
    getX(index: number): number;
    setX(index: number, x: number): this;
    getY(index: number): number;
    setY(index: number, y: number): this;
    getZ(index: number): number;
    setZ(index: number, z: number): this;
    getW(index: number): number;
    setW(index: number, w: number): this;
    setXY(index: number, x: number, y: number): this;
    setXYZ(index: number, x: number, y: number, z: number): this;
    setXYZW(index: number, x: number, y: number, z: number, w: number): this;
    clone(): BufferAttribute;
    toJSON(): {
        itemSize: number;
        type: string;
        array: number[];
        normalized: boolean;
    };
}
declare class Int8BufferAttribute extends BufferAttribute {
    constructor(array: any, itemSize: number, normalized?: boolean);
}
declare class Uint8BufferAttribute extends BufferAttribute {
    constructor(array: any, itemSize: number, normalized?: boolean);
}
declare class Uint8ClampedBufferAttribute extends BufferAttribute {
    constructor(array: any, itemSize: number, normalized?: boolean);
}
declare class Int16BufferAttribute extends BufferAttribute {
    constructor(array: any, itemSize: number, normalized?: boolean);
}
declare class Uint16BufferAttribute extends BufferAttribute {
    constructor(array: any, itemSize: number, normalized?: boolean);
}
declare class Int32BufferAttribute extends BufferAttribute {
    constructor(array: any, itemSize: number, normalized?: boolean);
}
declare class Uint32BufferAttribute extends BufferAttribute {
    constructor(array: any, itemSize: number, normalized?: boolean);
}
declare class Float32BufferAttribute extends BufferAttribute {
    constructor(array: any, itemSize: number, normalized?: boolean);
}
declare class Float64BufferAttribute extends BufferAttribute {
    constructor(array: any, itemSize: number, normalized?: boolean);
}

interface IGeometry {
    position: number[];
    normal?: number[];
    index?: number[];
    uv?: number[];
    uv2?: number[];
    tangent?: number[];
}
interface IBufferGeometry {
    position: Float32Array | undefined;
    index?: Uint32Array | Uint16Array;
    normal?: Float32Array;
    uv?: Float32Array;
    uv2?: Float32Array;
    tangent?: Float32Array;
}
/**
 * BufferType 几何体，用于独立计算几何体
 */
declare class BufferGeometry {
    userData: Record<string, unknown>;
    name: string;
    boundingBox: Box | undefined;
    boundingSphere: Sphere | undefined;
    morphAttributes: any;
    morphTargetsRelative: boolean;
    index: BufferAttribute | undefined;
    attributes: {
        [key: string]: BufferAttribute;
    };
    groups: {
        start: number;
        count: number;
        materialIndex?: number;
    }[];
    drawRange: {
        start: number;
        count: number;
    };
    parameters: any;
    readonly isBufferGeometry: true;
    constructor();
    /**
     * 转化成BufferArray来计算
     * @param geo
     */
    setFromGeometry(geo: IGeometry | IBufferGeometry): this;
    getIndex(): BufferAttribute | undefined;
    setIndex(index: BufferAttribute | TypedArray | number[]): void;
    getAttribute(name: string): BufferAttribute;
    setAttribute(name: string, attribute: BufferAttribute): this;
    addAttribute(name: string, attribute: BufferAttribute | TypedArray | Array<number | Vec2 | Vec3 | Vec4>, itemSize?: number): this;
    deleteAttribute(name: string): this;
    addGroup(start: number, count: number, materialIndex?: number): void;
    clearGroups(): void;
    setDrawRange(start: number, count: number): void;
    applyMat4(matrix: Mat4): this;
    rotateX(angle: number): this;
    rotateY(angle: number): this;
    rotateZ(angle: number): this;
    translate(x: number, y: number, z: number): this;
    scale(x: number, y: number, z: number): this;
    lookAt(vector: Vec3): this;
    center(): this;
    setFromObject(object: any): this;
    setFromPoints(points: Vec3[]): this;
    updateFromObject(object: any): this;
    computeBoundingBox(): void;
    computeBoundingSphere(): void;
    computeFaceNormals(): this;
    computeVertexNormals(): void;
    merge(geometry: BufferGeometry, offset: number): this | undefined;
    normalizeNormals(): void;
    toFlat(): BufferGeometry;
    toNonIndexed(): BufferGeometry;
    toJSON(): any;
    clone(): BufferGeometry;
    copy(source: BufferGeometry): this;
}

interface MeshSplitOptions {
    cap?: boolean;
    tolerance?: number;
}

declare enum IntersectType {
    None = 0,
    Parallel = 1,
    Perpendicular = 2,
    Collineation = 3
}
declare enum Orientation {
    None = -1,
    Positive = 1,
    Negative = 2,
    Common = 3,//共面
    Intersect = 3
}

interface ISplitResult {
    negative: Vec3[];
    positive: Vec3[];
    common: Vec3[];
    orientation: Orientation;
}

/** Plane equation: normal.dot(point) + w = 0. */
declare class Plane$1 implements GeometryQuery<Plane$1> {
    queryDistance(other: GeometryQuery<any>, options?: CurvedQueryOptions): DistanceResult;
    normal: Vec3;
    w: number;
    constructor(normal?: Vec3, w?: number);
    private validate;
    get origin(): Vec3;
    static setFromPointNormal(point: Vec3, normal: Vec3): Plane$1;
    setFromPointNormal(point: Vec3, normal: Vec3): this;
    set(normal: Vec3, w: number): this;
    copy(plane: Plane$1): this;
    clone(): Plane$1;
    setComponents(x: number, y: number, z: number, w: number): this;
    normalize(): this;
    setFromThreePoint(a: Vec3, b: Vec3, c: Vec3): this;
    negate(): this;
    signedDistanceToPoint(point: Vec3): number;
    frontback(point: Vec3): number;
    distancePoint(point: Vec3): DistanceResult;
    distanceRay(ray: Ray): DistanceResult;
    distanceLine(line: Line): DistanceResult;
    distanceSegment(segment: Segment): DistanceResult;
    distanceTriangle(triangle: Triangle): DistanceResult;
    distancePlane(plane: Plane$1): DistanceResult;
    intersectSegmentLw(segment: Segment | Vec3[]): Vec3 | Vec3[] | null;
    intersectLine(line: Line, result?: Vec3): Vec3 | undefined;
    intersectRay(ray: Ray, result?: Vec3): Vec3 | undefined;
    splitSegment(segment: Segment | Vec3[]): {
        negative: Vec3[];
        positive: Vec3[];
        common: Vec3[];
        orientation: Orientation;
        intersectPoint: Vec3 | undefined;
    };
    splitTriangle(triangle: Triangle | Vec3[], tolerance?: number): ISplitResult;
    /** Ordered polygons on either side; cut vertices are included in both. */
    splitConvexPolygon(polygon: Vec3[], tolerance?: number): ISplitResult;
    orientationPoint(point: Vec3): Orientation;
    /** Split a triangle mesh, interpolating attributes; optional closed manifold caps. */
    static splitGeometry(plane: Plane$1, geometry: IGeometry, options?: MeshSplitOptions): {
        positive: IGeometry;
        negative: IGeometry;
        common: IGeometry;
    };
    readonly kind: GeometryKind;
    toJSON(): GeometryData;
}

declare class Line implements GeometryQuery<Line> {
    origin: Vec3;
    end: Vec3;
    queryDistance(other: GeometryQuery<any>, options?: CurvedQueryOptions): DistanceResult;
    direction: Vec3;
    constructor(origin?: Vec3, end?: Vec3);
    set(origin: Vec3, end: Vec3): this;
    distancePoint(point: Vec3): DistanceResult;
    distanceSegment(segment: Segment): DistanceResult;
    /**
     * 直线到直线的距离
     * 参数与最近点顺序一致
     * @param  {Line} line
     */
    distanceLine(line: Line): DistanceResult;
    /**
     * 直线与射线的距离
     * @param {Ray} ray
     */
    distanceRay(ray: Ray): DistanceResult;
    /**
     *
     * @param triangle
     */
    distanceTriangle(triangle: Triangle): DistanceResult;
    distancePolyline(polyline: Polyline<Vec3> | Vec3[]): DistanceResult;
    /**
     * 线与平面相交
     * @param plane
     * @param result
     */
    intersectPlane(plane: Plane$1, result?: Vec3): Vec3 | undefined;
    distancePlane(plane: Plane$1): DistanceResult;
    distanceSphere(sphere: Sphere): DistanceResult;
    distanceCapsule(capsule: Capsule): DistanceResult;
    copy(source: Line): this;
    clone(): Line;
    readonly kind: GeometryKind;
    distanceBox(box: Box): DistanceResult;
    distanceRectangle(rectangle: Rectangle$1): DistanceResult;
    toJSON(): GeometryData;
}
declare function line(start?: Vec3, end?: Vec3): Line;

declare class Capsule extends Segment implements GeometryQuery<Capsule> {
    radius: number;
    /**
     * 胶囊体
     * @param {Point|Vec3} p0 点0
     * @param {Point|Vec3} p1 点1
     * @param {Number} radius  半径
     */
    constructor(p0: Vec3, p1: Vec3, radius?: number);
    copy(source: Capsule): this;
    clone(): Capsule;
    set(p0: Vec3, p1: Vec3, radius?: number): this;
    distancePoint(point: Vec3): DistanceResult;
    distanceSphere(sphere: Sphere): DistanceResult;
    distanceCapsule(capsule: Capsule): DistanceResult;
    distanceSegment(segment: Segment): DistanceResult;
    distanceLine(line: Line): DistanceResult;
    distanceRay(ray: Ray): DistanceResult;
    distancePlane(plane: Plane$1): DistanceResult;
    distanceTriangle(triangle: Triangle): DistanceResult;
    containsPoint(point: Vec3): boolean;
    readonly kind: GeometryKind;
    distanceBox(box: Box): DistanceResult;
    distanceRectangle(rectangle: Rectangle$1): DistanceResult;
    toJSON(): GeometryData;
}

declare class Box implements GeometryQuery<Box> {
    queryDistance(other: GeometryQuery<any>, options?: CurvedQueryOptions): DistanceResult;
    min: Vec3;
    max: Vec3;
    _center: Vec3;
    constructor(min?: Vec3, max?: Vec3);
    get center(): Vec3;
    /**
     *
     * @param {Array<Vec3>} points
     */
    setFromPoints(points: any): this;
    expand(...points: any[]): this;
    makeEmpty(): this;
    clone(): Box;
    copy(box: Box): this;
    setFromCenterAndSize(center: Vec3, size: Vec3): this;
    setFromBufferAttribute(attribute: BufferAttribute): this;
    expandByPoint(point: Vec3): this;
    isEmpty(): boolean;
    getCenter(target: Vec3): Vec3;
    set(min: Vec3, max: Vec3): this;
    containsPoint(point: Vec3): boolean;
    distancePoint(point: Vec3): DistanceResult;
    distanceBox(box: Box): DistanceResult;
    readonly kind: GeometryKind;
    distanceLine(line: Line): DistanceResult;
    distanceRay(ray: Ray): DistanceResult;
    distanceSegment(segment: Segment): DistanceResult;
    distanceSphere(sphere: Sphere): DistanceResult;
    distanceCapsule(capsule: Capsule): DistanceResult;
    distancePlane(plane: Plane$1): DistanceResult;
    distanceTriangle(triangle: Triangle): DistanceResult;
    distanceRectangle(rectangle: Rectangle$1): DistanceResult;
    toJSON(): GeometryData;
}

interface IVec2 {
    x: number;
    y: number;
}
interface IVec3 extends IVec2 {
    z: number;
}
interface IVec4 extends IVec3 {
    w: number;
}
declare class Vec3 implements IVec3 {
    private _x;
    private _y;
    private _z;
    queryDistance(other: GeometryQuery<any>, options?: CurvedQueryOptions): DistanceResult;
    constructor(_x?: number, _y?: number, _z?: number);
    get x(): number;
    set x(value: number);
    get y(): number;
    set y(value: number);
    get z(): number;
    set z(value: number);
    static isVec3(v: any): boolean;
    get isVec3(): boolean;
    static get Up(): Vec3;
    static get Down(): Vec3;
    static get UnitX(): Vec3;
    static get UnitY(): Vec3;
    static get UnitZ(): Vec3;
    set(x: number, y: number, z: number): this;
    setScalar(scalar: number): this;
    setComponent(index: number, value: number): this;
    getComponent(index: number): number;
    clone(): Vec3;
    copy(v: Vec3): this;
    add(v: Vec3, w?: Vec3): this;
    addScalar(s: number): this;
    addVecs(a: Vec3, b: Vec3): this;
    addScaledVec(v: Vec3, s: number): this;
    sub(v: Vec3, w?: Vec3): this;
    subScalar(s: number): this;
    subVecs(a: Vec3, b: Vec3): this;
    multiply(v: Vec3, w?: Vec3): this;
    multiplyScalar(scalar: number): this;
    multiplyVecs(a: Vec3, b: Vec3): this;
    applyEuler(euler: Euler): this;
    applyAxisAngle(axis: any, angle: any): this;
    applyNormalMat(m: Mat3): this;
    applyMat3(m: Mat3): this;
    applyMat4(m: Mat4): this;
    applyQuat(q: Quat): this;
    project(camera: {
        matrixWorldInverse: any;
        projectionMat: any;
    }): this;
    unproject(camera: {
        projectionMatInverse: any;
        matrixWorld: any;
    }): this;
    transformDirection(m: Mat4): this;
    divide(v: Vec3): this;
    divideScalar(scalar: number): this;
    min(v: Vec3): this;
    max(v: Vec3): this;
    clamp(min: Vec3, max: Vec3): this;
    clampScalar(minVal: number, maxVal: number): this;
    clampLength(min: number, max: number): this;
    floor(): this;
    ceil(): this;
    round(): this;
    roundToZero(): this;
    negate(): this;
    dot(v: Vec3): number;
    lengthSq(): number;
    length(): number;
    manhattanLength(): number;
    normalize(robust?: boolean): this;
    setLength(length: any): this;
    lerp(v: Vec3, alpha: number): this;
    lerpVecs(v1: Vec3, v2: any, alpha: any): this;
    slerp(v2: any, radian: number): void;
    /**
     *  v1 到 v2 选择angle弧度  v1，v2构成一个平面
     * @param v1
     * @param v2
     * @param alpha
     * @returns
     */
    slerpVecs(v1: Vec3, v2: any, radian: number): void;
    cross(v: Vec3, w?: Vec3): this;
    crossVecs(a: Vec3, b: Vec3): this;
    projectOnVec(vec: Vec3): this;
    /**
     * 投影到法线的所在平面  相当于平面上距离点最近的点
     * @param planeNormal
     * @returns
     */
    projectOnPlaneNormal(normal: Vec3, w?: number): this;
    /**
     * 投影到平面
     * @param normal 正交化的法线
     * @param w  距离
     * @returns
     */
    projectOnPlaneNormalDis(normal: Vec3, w: number): this;
    /**
     * 投影到平面
     * @param plane 平面
     * @returns
     */
    projectOnPlane(plane: Plane$1): this;
    /**
     * 从指定方向线(斜线，也可能是法线)上投影到平面
     * @param planeNormal
     * @param dir
     */
    projectDirectionOnPlane(plane: Plane$1, dir: Vec3): this;
    reflect(normal: any): this;
    /**
     * 两个向量的夹角
     * @param v
     * @param normal
     * @returns
     */
    angleTo(v: Vec3, normal?: Vec3 | any): number;
    /**
     * 一个向量到另一个向量的角度
     * @param v
     * @param normal
     * @returns
     */
    angleToEx(v: Vec3, normal: Vec3): number;
    distanceTo(v: any): number;
    distanceToSquared(v: Vec3): number;
    manhattanDistanceTo(v: Vec3): number;
    setFromSpherical(s: {
        radius: number;
        phi: number;
        theta: number;
    }): this;
    setFromSphericalCoords(radius: number, phi: number, theta: number): this;
    setFromCylindrical(c: {
        radius: any;
        theta: any;
        y: any;
    }): this;
    setFromCylindricalCoords(radius: number, theta: number, y: number): this;
    setFromMatPosition(m: {
        elements: any;
    }): this;
    setFromMatScale(m: any): this;
    setFromMatColumn(m: {
        elements: any;
    }, index: number): this;
    equals(v: Vec3): boolean;
    fromArray(array: ArrayLike<number>, offset?: number): this;
    toArray(): number[];
    toArray<T extends TypedArrayLike>(array: T, offset?: number): T;
    fromBufferAttribute(attribute: {
        getX: (arg0: any) => number;
        getY: (arg0: any) => number;
        getZ: (arg0: any) => number;
    }, index: any, offset?: number): this;
    toFixed(fractionDigits: number | undefined): this;
    distancePoint(point: Vec3): DistanceResult;
    distanceVec3(point: Vec3): DistanceResult;
    /**
     * 点到直线的距离  point distance to Line
     * @param line
     */
    distanceLine(line: Line): DistanceResult;
    /**
     * Test success
     * 到射线的距离
     * @param  {Line} line
     * @returns {Object} lineParameter 最近点的参数  lineClosest 最近点  distanceSqr 到最近点距离的平方  distance 到最近点距离
     */
    distanceRay(ray: Ray): DistanceResult;
    /**
     * Test success
     * 到线段的距离
     * @param  {Line} line
     * @returns {Object} lineParameter 最近点的参数  lineClosest 最近点  distanceSqr 到最近点距离的平方  distance 到最近点距离
     */
    distanceSegment(segment: Segment): DistanceResult;
    /**
     * 点与线段的距离
     * @param plane
     */
    distancePlane(plane: Plane$1): DistanceResult;
    /**
     * 点与圆圈的距离
     * @param {*} circle
     * @param {*} disk
     * @returns {} result
     */
    distanceCircle(circle: Circle): DistanceResult;
    /**
     * 点与圆盘的距离
     * @param {*} Disk
     * @returns {} result
     */
    distanceDisk(disk: Disk): DistanceResult;
    /**
     * 点与线段的距离
     * 点与折线的距离 测试排除法，平均比线性检索(暴力法)要快两倍以上
     * @param { Polyline | Vec3[]} polyline
     */
    distancePolyline(polyline: Polyline<Vec3> | Vec3[]): DistanceResult;
    /**
     * 点到三角形的距离
     * @param {Triangle} triangle
     */
    distanceTriangle(triangle: Triangle): DistanceResult;
    /**
     * 点到矩形的距离
     * @param  {Rectangle} rectangle
     */
    distanceRectangle(rectangle: Rectangle$1): DistanceResult;
    /**
     * 点到胶囊的距离
     * @param {Capsule} capsule
     */
    distanceCapsule(capsule: Capsule): DistanceResult;
    distanceSphere(sphere: Sphere): DistanceResult;
    distanceBox(box: Box): DistanceResult;
    readonly kind: 'Point';
    toJSON(): GeometryData;
}
declare function v3(x?: number, y?: number, z?: number): Vec3;

declare class Mat4 {
    elements: number[];
    isMat4: boolean;
    constructor();
    set(n11: number, n12: number, n13: number, n14: number, n21: number, n22: number, n23: number, n24: number, n31: number, n32: number, n33: number, n34: number, n41: number, n42: number, n43: number, n44: number): this;
    static get Identity(): Mat4;
    identity(): this;
    clone(): Mat4;
    copy(m: Mat4): this;
    copyPosition(m: {
        elements: any;
    }): this;
    extractBasis(xAxis: Vec3, yAxis: Vec3, zAxis: Vec3): this;
    makeBasis(xAxis: Vec3, yAxis: Vec3, zAxis: Vec3): this;
    extractRotation(m: Mat4): this;
    makeRotationFromEuler(euler: Euler): this;
    makeRotationFromQuat(q: any): this;
    lookAt(eye: Vec3, target: Vec3, up: Vec3): this;
    multiply(m: Mat4, n?: Mat4): this;
    premultiply(m: Mat4): this;
    multiplyMats(a: Mat4, b: Mat4): this;
    multiplyScalar(s: number): this;
    applyToBufferAttribute(attribute: {
        count: any;
        getX: (arg0: number) => number;
        getY: (arg0: number) => number;
        getZ: (arg0: number) => number;
        setXYZ: (arg0: number, arg1: number, arg2: number, arg3: number) => void;
    }): {
        count: any;
        getX: (arg0: number) => number;
        getY: (arg0: number) => number;
        getZ: (arg0: number) => number;
        setXYZ: (arg0: number, arg1: number, arg2: number, arg3: number) => void;
    };
    determinant(): number;
    transpose(): this;
    setPosition(x: number | Vec3 | any, y?: number, z?: number): this;
    /**
     * 矩阵求逆
     * @returns  自己
     */
    invert(): Mat4;
    getInverse(m: Mat4, throwOnDegenerate?: boolean): this;
    scale(v: {
        x: any;
        y: any;
        z: any;
    }): this;
    getMaxScaleOnAxis(): number;
    makeTranslation(x: number, y: number, z: number): this;
    makeRotationX(theta: number): this;
    makeRotationY(theta: number): this;
    makeRotationZ(theta: number): this;
    makeRotationAxis(axis: {
        x: any;
        y: any;
        z: any;
    }, angle: number): this;
    makeScale(x: number, y: number, z: number): this;
    /**
     *  6个参数 都是由两个值来影响  [v1][v2]  v1表示v2轴在v1轴产生效果
     * @param xy
     * @param xz
     * @param yx
     * @param yz
     * @param zx
     * @param zy
     * @returns
     */
    makeShear(xy: number, xz: number, yx: number, yz: number, zx: number, zy: number): this;
    compose(position: Vec3, quat: Quat, scale: Euler | Vec3): this;
    decompose(position: Vec3, quat: Quat, scale: Vec3): this;
    makePerspective(left: number, right: number, top: number, bottom: number, near: number, far: number): this;
    makeOrthographic(left: number, right: number, top: number, bottom: number, near: number, far: number): this;
    equals(matrix: {
        elements: any;
    }): boolean;
    fromArray(array: number[], offset?: number): this;
    toArray(array?: number[], offset?: number): number[];
}
declare function m4(): Mat4;

declare class Euler {
    _x: number;
    _y: number;
    _z: number;
    _order: string;
    isEuler: boolean;
    constructor(_x?: number, _y?: number, _z?: number, _order?: string);
    get x(): number;
    set x(value: number);
    get y(): number;
    set y(value: number);
    get z(): number;
    set z(value: number);
    get order(): string;
    set order(value: string);
    set(x: number, y: number, z: number, order: string): this;
    clone(): Euler;
    copy(Euler: {
        _x: number;
        _y: number;
        _z: number;
        _order: string;
    }): this;
    setFromRotationMat(m: Mat4, order: string, update: boolean | undefined): this | undefined;
    setFromQuat(q: Quat, order?: any, update?: boolean): this | undefined;
    setFromVec3(v: {
        x: any;
        y: any;
        z: any;
    }, order: any): this;
    reorder(newOrder: any): this | undefined;
    equals(Euler: {
        _x: number;
        _y: number;
        _z: number;
        _order: string;
    }): boolean;
    fromArray(array: any[]): this;
    toArray(array?: any[], offset?: number): any[];
    toVec3(optionalResult: {
        set: (arg0: number, arg1: number, arg2: number) => any;
    }): any;
}
declare function euler(x?: number, y?: number, z?: number): Euler;

declare const delta4 = 0.0001;
declare const delta5 = 0.00001;
declare const delta6 = 0.000001;
declare const delta7 = 1e-7;
declare const delta8 = 1e-8;
declare const delta9 = 1e-9;
/**
 * pi
 *
 * @type {Number}
 * @constant
 */
declare const PI: number;
/**
 * 1/pi
 *
 * @type {Number}
 * @constant
 */
declare const ONE_OVER_PI: number;
/**
 * pi/2
 *
 * @type {Number}
 * @constant
 */
declare const PI_OVER_TWO: number;
/**
 * pi/3
 *
 * @type {Number}
 * @constant
 */
declare const PI_OVER_THREE: number;
/**
 * pi/4
 *
 * @type {Number}
 * @constant
 */
declare const PI_OVER_FOUR: number;
/**
 * pi/6
 *
 * @type {Number}
 * @constant
 */
declare const PI_OVER_SIX: number;
/**
 * 3pi/2
 *
 * @type {Number}
 * @constant
 */
declare const THREE_PI_OVER_TWO: number;
/**
 * 2pi
 *
 * @type {Number}
 * @constant
 */
declare const PI_TWO: number;
/**
 * 1/2pi
 *
 * @type {Number}
 * @constant
 */
declare const ONE_OVER_TWO_PI: number;
/**
 * The number of radians in a degree.
 *
 * @type {Number}
 * @constant
 */
declare const RADIANS_PER_DEGREE: number;
/**
 * The number of degrees in a radian.
 *
 * @type {Number}
 * @constant
 */
declare const DEGREES_PER_RADIAN: number;
/**
 * The number of radians in an arc second.
 *
 * @type {Number}
 * @constant
 */
declare const RADIANS_PER_ARCSECOND: number;
declare function sign(value: number): -1 | 1;
declare function approximateEqual(v1: number, v2: number, precision?: number): boolean;
declare function clamp(value: number, min: number, max: number): number;
declare function lerp(x: number, y: number, t: number): number;
declare function smoothstep(x: number, min: number, max: number): number;
declare function smootherstep(x: number, min: number, max: number): number;
declare function randInt(low: number, high: number): number;
/**
 * 生成一个low~high之间的浮点数
 * @param {*} low
 * @param {*} high
 */
declare function randFloat(low: number, high: number): number;
declare function isPowerOfTwo(value: number): boolean;
declare function ceilPowerOfTwo(value: number): number;
declare function floorPowerOfTwo(value: number): number;
declare function toRadians(degrees: number): number;
declare function ToDegrees(radians: number): number;
/**
 * 数字或者向量固定位数
 * @param {Object} obj 数字或者向量
 * @param {*} fractionDigits
 */
declare function toFixed(obj: number, fractionDigits?: number): number;
declare function toFixed<T extends {
    x?: number;
    y?: number;
    z?: number;
    w?: number;
}>(obj: T, fractionDigits?: number): T;
/**
 * 数组中所有数字或者向量固定位数
 * @param {Array} array
 * @param {Number} precision
 */
declare function toFixedAry(array: Array<any>, precision?: number): any[];

/**
 * 遍历多级数组中所有对象
 * @param {Array} array
 * @param {Function} method
 */
declare function forall(array: Array<any>, method: (arg0: any, index?: number, that?: Array<any>) => void): void;
declare function flat(array: any[]): any[];
/**
 * 分类
 * example:
 *      var arry = [1,2,3,4,5,6]
 *      var result = classify(array,(a)={return a%2===0})
 *
 * @param {Array} array
 * @param {Function} classifyMethod  分类方法
 */
declare function classify(array: Array<any>, classifyMethod: (arg0: any, arg1: any, arg2: any[]) => any): any[][];
/**
 * 去掉重复元素
 * @param {Array} array
 * @param {Function} uniqueMethod  去重复
 * @param {Function} sortMethod 排序 存在就先排序再去重复
 */
declare function unique(array: any[], uniqueMethod: (arg0: any, arg1: any) => boolean, sortMethod?: (a: any, b: any) => number): any[];

declare class Color {
    _r: number;
    _g: number;
    _b: number;
    _a: number;
    constructor(r?: number, g?: number, b?: number, a?: number);
    get isColor(): boolean;
    get r(): number;
    set r(value: number);
    get g(): number;
    set g(value: number);
    get b(): number;
    set b(value: number);
    get a(): number;
    set a(value: number);
    set(value: any): this;
    setHex(hex: number): this;
    setHexCssString(style: string): this | undefined;
    setRGB(r: number, g: number, b: number, a?: number): this;
    clone(): any;
    lerp(other: Color, t: number): this;
    getHex(): number;
    copy(color: this): this;
    equals(c: this): boolean;
    toArray(array?: number[], offset?: number): number[];
    fromArray(array?: number[], offset?: number): number[];
    private byteToFloat;
    private floatToByte;
    getHexCssString(): string;
    toJSON(): string;
    static get White(): Readonly<Color>;
    static get Red(): Color;
    static get Green(): Color;
    static get Blue(): Color;
}

/**
 * 当向量以数组的方式出现，一个计算单元库
 * @Description  : 向量数组
 * @Author       : 赵耀圣
 * @QQ           : 549184003
 * @Date         : 2021-08-02 15:09:33
 * @LastEditTime : 2021-08-02 15:50:16
 * @FilePath     : \cga.js\src\math\VecArray.ts
 */

/**
 * 矢量几何操作，数字数组/矢量数组，常用工具集合
 */
declare class vecs {
    /**
     * 去除相邻的重复向量
     * @param vs 矢量集合
     * @param delta 误差
     * @returns
     */
    static uniqueNeighborVecs(vs: Array<Vec3>, delta?: number): Vec3[];
    /**
     * 找到最大值
     * @param array
     * @returns
     */
    static max(array: ArrayLike<number>): number;
    /**
     * 找到最小值
     * @param array
     * @returns
     */
    static min(array: ArrayLike<number>): number;
    /**
     * 去除相邻没有重复点
     */
    static uniqueNeighbor(vs: number[], component?: number, delta?: number): number[];
    /**
     * 去除任意重复点
     * @param vs 向量数组
     * @param component 向量组件数量
     * @returns 无重复向量数组
     */
    static unique(vs: number[], component?: number): number[];
    /**
     *  翻转向量数组
     * @param vecs 向量数组
     * @param component  组件数量
     * @returns
     */
    static reverse(vecs: number[], component?: number): number[];
    /**
     * 点积
     * @param vecs
     * @returns
     */
    static dot(...vecs: number[]): number;
    /**
     * 长度平方
     * @param vecs
     * @returns
     */
    static distanceSq(...vecs: number[]): number;
    /**
     * 长度
     * @param vecs
     * @returns
     */
    static distance(...vecs: number[]): number;
    /**
     * 相加
     * @param vecs
     * @returns
     */
    static add(...vecs: number[]): number[] | (number & any[]);
    /**
     * 相减
     * @param vecs
     * @returns
     */
    static sub(...vecs: number[]): number[];
    /**
     * 相乘
     * @param vecs
     * @returns
     */
    static mul(...vecs: number[]): number[] | (number & any[]);
    /**
     * 获取矢量数组的i个矢量
     * @param vecs
     * @param i
     * @param component
     * @returns
     */
    static getVecAt(vecs: number[], i: number, component?: number): number[];
    /**
     * 在第 i 个位置插入一个向量
     * @param vecs
     * @param i
     * @param vec
     */
    static insertAt(vecs: number[], i: number, ...vec: number[]): void;
    /**
     * 是否逆时针
     * counterclockwise
     */
    static isCCW<T>(shape: Array<T> | ArrayList<T>, component?: number): boolean;
    /**
     * 将向量深度拆解为数字
     * @param {Array} Array<Vec4 | Vec3 | Vec2 | any> | any
     * @param {String} comSort  'x','y','z','w' 按顺序选取后自由组合
     * @returns {Array<Number>} 数字数组
     */
    static verctorToNumbers(vectors: Array<Vec4 | Vec3 | Vec2 | any> | any, comSort?: string): number[];
    static vec(component?: number): Vec2 | Vec3 | Vec4;
    /**
     * 数字数组 转 适量数组
     * @param vss  数字数组
     * @param component 矢量维度，默认为3
     * @returns
     */
    static numbersToVecs(vss: TypedArrayLike, component?: number): Vec2[] | Vec3[] | Vec4[];
    static applyQuat(vss: TypedArrayLike, quat: Quat, component?: number): void;
    static applyMat4(vss: TypedArrayLike, mat: Mat4, component?: number): void;
    static translate(vss: TypedArrayLike, distance: number[], component?: number): void;
    static rotate(vss: TypedArrayLike, axis: Vec3, angle: number): void;
    static scale(vss: TypedArrayLike, _scale: number[], component?: number): void;
}

/**
 * 数组深度复制
 * @param {Array} array
 */
declare function clone(array: any | any[]): any;
/**
 * 点排序函数 xyz 有序排序回调
 * @param {Vector*} a
 * @param {Vector*} b
 */
declare function vectorCompare(a: any | Vec3, b: any | Vec3): number;
/**
 * 计算包围盒
 * @param {*} points  点集
 * @returns {Array[min,max]} 返回最小最大值
 */
declare function boundingBox(points: Vec3[]): Vec3[];
/**
 *
 * @param {*} points
 * @param {*} quat
 * @param {Boolean} ref 是否是引用
 */
declare function applyQuat(points: any | Vec3[], quat: Quat, ref?: boolean): Vec3 | any;
/**
 * 平移
 * @param {*} points
 * @param {*} distance
 * @param {*} ref
 */
declare function translate(points: any | Vec3[], distance: Vec3, ref?: boolean): Vec3[] | any;
/**
 * 旋转
 * @param {*} points
 * @param {*} axis
 * @param {*} angle
 * @param {*} ref
 */
declare function rotate(points: any | Vec3[], axis: Vec3, angle: number, ref?: boolean): any;
/**
 * 两个向量之间存在的旋转量来旋转点集
 * @param {*} points
 * @param {*} axis
 * @param {*} angle
 * @param {*} ref
 */
declare function rotateByUnitVectors(points: any | Vec3[], vFrom: Vec3, vTo: Vec3, ref?: boolean): any;
/**
 * 缩放
 * @param {*} points
 * @param {*} axis
 * @param {*} angle
 * @param {*} ref
 */
declare function scale(points: any | Vec3[], _scale: Vec3, ref?: boolean): Vec3[] | any;
/**
 * 响应矩阵
 * @param {*} points
 * @param {*} axis
 * @param {*} angle
 * @param {*} ref
 */
declare function applyMatrix4(points: any | Vec3[], matrix: Mat4, ref?: boolean): Vec3[] | any;
/**
 * 简化点集数组，折线，路径
 * @param {*} points 点集数组，折线，路径 ,继承Array
 * @param {*} maxDistance  简化最大距离
 * @param {*} maxAngle  简化最大角度
 */
declare function simplifyPointList(points: any | Vec3[], maxDistance?: number, maxAngle?: number): any;
/**
 * 以某个平面生成对称镜像
 * @param {*} points  点集
 * @param {*} plane 对称镜像平面
 */
declare function reverseOnPlane(points: Vec3[], plane: Plane$1, ref?: boolean): Vec3[];
/**
 * 投影到平面
 * @param {*} points 点集
 * @param {*} plane  投影平面
 * @param {*} projectDirect  默认是法线的方向
 */
declare function projectOnPlane(points: Vec3[], plane: Plane$1, direction?: Vec3, ref?: boolean): Vec3[];
/**
 * 计算共面点集所在的平面
 * @param {Array<Vec3|Point>} points
 */
declare function recognitionPlane(points: Vec3[]): Plane$1;
/**
 * 判断所有点是否在同一个平面
 * @param {Array<Vec3|Point>} points
 * @param {*} precision
 * @returns {Boolean|Plane} 如果在同一个平面返回所在平面，否则返回false
 */
declare function isInOnePlane(points: Vec3[], precision?: number): Plane$1 | false;
/**
 * 判断多边是否共线:
 * 考虑情况点之间的距离应该大于最小容忍值
 * @param  {...Vec3[]} ps
 */
declare function pointsCollinear(...points: Vec3[]): boolean;
/**
 * 三点计算圆
 * @param p0
 * @param p1
 * @param p2
 */
declare function calcCircleFromThreePoint(p0: Vec3, p1: Vec3, p2: Vec3): Circle;
declare function angle(v0: Vec3, v1: Vec3, normal?: Vec3): number;

declare class Delaunator {
    coords: Float64Array;
    _triangles: Uint32Array;
    _halfedges: Int32Array;
    _hashSize: number;
    _hullPrev: Uint32Array;
    _hullNext: Uint32Array;
    _hullTri: Uint32Array;
    _hullHash: Int32Array;
    _ids: Uint32Array;
    _dists: Float64Array;
    hull: Uint32Array;
    triangles: Uint32Array;
    halfedges: any;
    _cx: any;
    _cy: any;
    _hullStart: number;
    trianglesLen: number;
    static from(points: number[]): Delaunator;
    static fromVecs(points: Vec2[] | Vec3[]): Delaunator;
    constructor(coords: Float64Array);
    update(): void;
    _hashKey(x: number, y: number): number;
    _legalize(a: number): number;
    _link(a: number, b: number): void;
    _addTriangle(i0: number, i1: number, i2: number, a: number, b: number, c: number): number;
}

declare class Voronoi {
    delaunay: any;
    _circumcenters: Float64Array;
    vectors: Float64Array;
    xmax: number;
    xmin: number;
    ymax: number;
    ymin: number;
    circumcenters: any;
    constructor(delaunay: Delaunay, [xmin, ymin, xmax, ymax]?: [number, number, number, number]);
    update(): this;
    _init(): void;
    cellPolygons(): Generator<any, void, unknown>;
    cellPolygon(i: number): number[][] | null;
    _renderSegment(x0: any, y0: any, x1: any, y1: any, context: {
        moveTo: (arg0: any, arg1: any) => void;
        lineTo: (arg0: any, arg1: any) => void;
    }): void;
    contains(i: any, x: number | any, y: number | any): boolean;
    neighbors(i: any): Generator<any, void, unknown>;
    _cell(i: string | number): any[] | null;
    _clip(i: number): any;
    _clipFinite(i: any, points: string | any[]): any;
    _clipSegment(x0: number, y0: number, x1: number, y1: number, c0: number, c1: number): number[] | null;
    _clipInfinite(i: any, points: any, vx0: number, vy0: number, vxn: number, vyn: number): unknown[];
    _edge(i: any, e0: number, e1: number, P: any[], j: number): number;
    _project(x0: any, y0: any, vx: number, vy: number): any[] | null;
    _edgecode(x: unknown, y: unknown): number;
    _regioncode(x: number, y: number): number;
}

declare class Delaunay {
    _delaunator: Delaunator;
    inedges: Int32Array;
    _hullIndex: Int32Array;
    points: Float64Array;
    collinear?: Int32Array;
    halfedges: any;
    hull: Uint32Array;
    triangles: Uint32Array;
    static from(points: number[]): Delaunay;
    constructor(points: Float64Array);
    update(): this;
    _init(): void;
    voronoi(bounds: [number, number, number, number] | undefined): Voronoi;
    neighbors(i: number): Generator<number, void, unknown>;
    find(x: number, y: number, i?: number): number;
    _step(i: number, x: number, y: number): number;
}

interface IDistanceResut {
    isNode: boolean;
    point: Vec3;
    direction: Vec3;
}
/** Polyline with mileage and frame caches. Call init after editing coordinates through array. */
declare class Path<T extends Vec3 = Vec3> extends ArrayList<T> {
    _closed: boolean;
    _calcNoraml: boolean;
    constructor(vs?: T[] | ArrayList<T>, closed?: boolean, calcNormal?: boolean);
    init(calcNormal?: boolean): this;
    set closed(value: boolean);
    get closed(): boolean;
    get tlen(): any;
    applyMat4(matrix: Mat4): this;
    scale(x: number, y: number, z: number): this;
    getPointByDistance(distance: number, left?: number, right?: number): IDistanceResut | null;
    getPointByDistancePure(distance: number, left?: number, right?: number): Vec3 | null;
    splitByFromToDistance(from?: number, to?: number): Path<Vec3> | null;
    splitAverage(count: number): Path<T>;
    splitAverageLength(length: number, integer?: boolean): Path<T>;
    add(...points: T[]): this;
    push(...points: T[]): void;
    pop(): T | undefined;
    unshift(...points: T[]): number;
    insertAt(index: number, ...points: T[]): void;
    splice(start: number, deleteCount: number, ...points: T[]): void;
    reverse(): this;
    clone(): Path<T>;
    static totalMileages(points: ArrayLike<Vec3>): number;
    static getPerMileages(points: ArrayLike<Vec3>, normalize?: boolean, totalMileage?: number): number[];
}

type AxisPlane = 'xy' | 'xz' | 'yz' | 'xyz';
interface ITriangulationOption {
    feature?: AxisPlane;
    dim?: number;
    normal?: Vec3;
}
/**
 * 自有 TypeScript 三角剖分：耳切法与可见桥孔洞连接。
 * @param {Array} boundary 边界
 * @param {Array<Array>} holes 洞的数组
 * @param {options:{feature,dim,normal}} feature 选择平平面
 * @returns {Array<Number>} 三角形索引数组
 */
declare function triangulation(boundary: Vec3[], holes?: Vec3[][], options?: ITriangulationOption): number[];

type Position = IVec3 | IVec2;
interface ILinkSideOption {
    side0: Position[] | number[];
    side1: Position[] | number[];
    holes0?: Vec3[][];
    holes1?: Vec3[][];
    shapeClosed?: boolean;
    autoUV?: boolean;
    uvScalars?: number[];
    segs?: number[];
}
declare function linkSide(options: ILinkSideOption): Array<number | Vec3>;
interface ILinkSideOptions {
    shapes: Position[][];
    orgShape?: Position[];
    orgHoles?: Position[][];
    sealStart?: boolean;
    sealEnd?: boolean;
    shapeClosed?: boolean;
    pathClosed?: boolean;
    index?: {
        index: number;
    };
    autoIndex?: boolean;
    generateUV?: boolean;
    axisPlane?: AxisPlane;
    holes?: Position[][][];
    enableSmooth?: boolean;
    smoothAngle?: number;
}
/** Stitch profiles and holes, adding oriented caps and complete vertex attributes. */
declare function linkSides(options: ILinkSideOptions): IGeometry;
interface IExtrudeOptions {
    fixedY?: boolean;
    shapeClosed?: boolean;
    isClosed2?: boolean;
    textureEnable?: boolean;
    textureScale?: Vec2;
    smoothAngle?: number;
    sealStart?: boolean;
    sealEnd?: boolean;
    normal?: Vec3;
}
interface IExtrudeOptionsEx {
    shape: Array<Vec3 | IVec3 | Vec2 | IVec2>;
    path: Array<Vec3 | IVec3>;
    holes?: Array<Vec3 | IVec3 | Vec2 | IVec2>[];
    ups?: Array<Vec3 | IVec3>;
    up?: Vec3 | IVec3;
    right?: Vec3;
    shapeClosed?: boolean;
    pathClosed?: boolean;
    textureEnable?: boolean;
    smoothAngle?: number;
    enableSmooth?: boolean;
    sealStart?: boolean;
    sealEnd?: boolean;
    normal?: Vec3;
    autoIndex?: boolean;
    axisPlane?: AxisPlane;
    generateUV?: boolean;
    index?: {
        index: number;
    };
}
interface IExtrudeOptionsNext extends Omit<IExtrudeOptionsEx, 'up' | 'right'> {
    up?: Array<Vec3 | IVec3> | Vec3 | IVec3;
    right?: Vec3[] | Vec3;
    shapeCenter?: Vec3;
    jtType?: JoinType;
    etType?: EndType;
    bevelSize?: number;
    roundSegments?: number;
    miterLimit?: number;
}
declare function extrude(options: IExtrudeOptionsEx): IGeometry;
declare function extrudeNext(options: IExtrudeOptionsNext): IGeometry;
/** @deprecated Use extrude with explicit options. */
declare function extrude_obsolete<T extends Vec3>(shape: ArrayList<T>, path: Vec3[] | Path<Vec3>, options?: IExtrudeOptions): IGeometry;

/** Monotone-chain convex hull of coplanar points, without a repeated end point. */
declare function convexHull(points: Vec3[], normal?: Vec3): Vec3[];
/** Compatibility wrapper for the class historically shown in the README. */
declare class ConvexHull {
    hull: Vec3[];
    constructor(points: Vec3[], options?: {
        planeNormal?: Vec3;
    });
}
/** 3D closest pair, divide-and-conquer with a packed YZ strip grid: O(n log n). */
declare function closestPair(points: Vec3[]): DistanceResult;
interface ConvexHull3DResult {
    dimension: 0 | 1 | 2 | 3;
    vertices: Vec3[];
    faces: number[][];
}
/** Incremental outward oriented 3D hull. Degenerate inputs report their affine dimension. */
declare function convexHull3D(points: readonly Vec3[], tolerance?: number): ConvexHull3DResult;

/** Uniform entry point; also resolves symmetric queries defined on one operand. */
declare function distance(a: GeometryQuery<any>, b: GeometryQuery<any>, options?: CurvedQueryOptions): DistanceResult;
declare function intersects(a: GeometryQuery<any>, b: GeometryQuery<any>, tolerance?: number): boolean;

/**
 * 计算体积
 * @param faces 一个几何体的所有三角面
 */
declare function calculateVolume(faces: Vec3[][]): number;

declare class Distance {
    static Point2Point_Number(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): number;
    static Point2Line_Number(x: number, y: number, z: number, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number): number;
    /**
     *
     * @param point
     * @param origin
     * @param dir 默认已经正交化
     */
    static Point2Line_Vec3(point: Vec3, origin: Vec3, dir: Vec3, result?: Vec3): Vec3;
}

/**
 * 网格工具
 */
declare class MeshTool {
    static indexable(obj: any[] | any, refIndexInfo?: {
        index: number;
    }, force?: boolean): void;
    static triangListToBuffer(vertices: Vec3[], triangleList: Vec3[]): BufferGeometry;
    /**
     * 顶点纹理坐标所以转化为buffer数据
     * @param {Array<Verctor3|Number>} vertices
     * @param {Array<Number>} indices
     * @param {Array<Verctor2|Number>} uvs
     */
    static toGeoBuffer(vertices: BufferAttribute | Array<number | Vec2 | Vec3 | Vec4> | TypedArray, indices: number[] | Uint32Array | Uint16Array, uvs?: BufferAttribute | TypedArray | Array<Vec2 | number>): BufferGeometry;
    /**
     * 三角剖分后转成几何体
     * 只考虑XY平面
     * @param {*} boundary
     * @param {*} hole
     * @param {*} options
     */
    static trianglutionToGeometryBuffer(boundary: any, holes?: any[], options?: any): BufferGeometry;
}

/**
 * 视锥体
 */
declare class Frustum {
    planes: Plane$1[];
    constructor();
    get front(): Plane$1;
    get back(): Plane$1;
    get top(): Plane$1;
    get bottom(): Plane$1;
    get left(): Plane$1;
    get right(): Plane$1;
    /**
     * 从投影矩阵计算视锥体
     * @param m
     * @returns
     */
    setFromProjectionMatrix(m: Mat4): this;
    static fromProjectionMatrix(m: Mat4): Frustum;
    /** fov is the vertical field of view in radians. OpenGL depth range [-1, 1]. */
    setFromPerspective(position: Vec3, target: Vec3, up: Vec3, fov: number, aspect: number, near: number, far: number): this;
    intersectsObject(geometry: BufferGeometry, mat: Mat4): boolean;
    intersectsSphere(sphere: Sphere): boolean;
    intersectsSphereComponents(cx: number, cy: number, cz: number, radius: number): boolean;
    containsPoint(point: Vec3): boolean;
    /** Clip a segment against all six half spaces. Returns independent endpoints, or null. */
    intersectSegment(segment: Segment | Vec3[]): Vec3[] | null;
    simpleIntersectVS(vs: Vec3[]): Vec3[];
    copy(frustum: Frustum): this;
    clone(): any;
}

declare class Point extends Vec3 implements GeometryQuery<Point> {
    constructor(_x?: number, _y?: number, _z?: number);
    clone(): Point;
}

declare function toGeometryBuffer(geo: IGeometry): BufferGeometry;
/**
 * shape 挤压后转几何体
 * @param {*} shape
 * @param {*} arg_path
 * @param {*} options
 */
declare function extrudeToGeometryBuffer(shape: ArrayList<Vec3>, arg_path: Array<Vec3>, options: IExtrudeOptions): BufferGeometry;
/**
 * 两个轮廓缝合
 * @param {*} shape
 * @param {*} arg_path
 * @param {*} options
 * @param {*} material
 */
declare function linkToGeometry(shape: Array<Vec3>, shape1: Array<Vec3>, axisPlane?: AxisPlane, shapeClose?: boolean): BufferGeometry;
/**
 * 多个轮廓缝合
 * @param shapes
 * @param isClose
 * @param material
 */
declare function linksToGeometry(shapes: Array<Vec3>[], pathClosed?: boolean, shapeClosed?: boolean): BufferGeometry;

declare class Tree<T = any> {
    /**
     * N个子节点
     */
    N: number;
    /**
     * 最大深度
     */
    maxDepth: number;
    /**
     * 子节点
     */
    children: Array<Tree<T> | undefined>;
    /**
     * 容器，用来放满足该层级条件的数据
     */
    protected readonly items: T[];
    get objects(): readonly T[];
    constructor(N?: number);
    add(obj: T): this;
    remove(obj: T): boolean;
    find(condition: T | ((obj: T) => boolean)): T[];
}

/**
 *
 */
declare class BSP$1<T = any> extends Tree<T> {
    plane?: Plane$1;
    constructor();
    /** Classify whole objects; straddling objects stay at the dividing node. */
    partition(plane: Plane$1, classify: (value: T, plane: Plane$1) => number): this;
    static fromPoints(points: readonly Vec3[], leafSize?: number): BSP$1<Vec3>;
    /** Visit the containing leaf plus every ancestor's straddling objects. */
    queryPoint(point: Vec3): T[];
    get pos(): Tree<T> | undefined;
    get neg(): Tree<T> | undefined;
    add(obj: any): this;
    remove(obj: any): boolean;
    find(condition: any): any[];
}

/** Balanced binary search tree, rebuilt after edits. Equal keys retain duplicates. */
declare class BTree<T = number> extends Tree<T> {
    private readonly compare;
    private root?;
    private dirty;
    constructor(compare?: (a: T, b: T) => number);
    add(value: T): this;
    remove(value: T): boolean;
    find(condition: T | ((value: T) => boolean)): T[];
}

/** Lazily rebuilt balanced 3D k-d tree. Coordinates are copied on insertion. */
declare class KdTree extends Tree<Vec3> {
    private root?;
    private dirty;
    constructor(points?: readonly Vec3[]);
    get size(): number;
    get objects(): readonly Vec3[];
    add(point: Vec3): this;
    remove(point: Vec3): boolean;
    find(condition: Vec3 | ((point: Vec3) => boolean)): Vec3[];
    private rebuild;
    nearest(point: Vec3, count?: number): Vec3[];
    range(min: Vec3, max: Vec3): Vec3[];
}

interface PolyNode {
    contour: Vec3[];
    parent?: PolyNode;
    children: PolyNode[];
    depth: number;
    isHole: boolean;
}
declare class PolyTree extends Tree {
    contours: PolyNode[];
    buildContours(rings: readonly (readonly Vec3[])[], tolerance?: number): this;
    containsPoint(point: Vec3, tolerance?: number): boolean;
    constructor();
    add(obj: any): this;
    remove(obj: any): boolean;
    find(condition: any): any[];
}

/** Balanced-by-subdivision XY quadtree, with lazy rebuilds after edits. */
declare class QuadTree extends Tree<Vec3> {
    private readonly capacity;
    private root?;
    private dirty;
    constructor(points?: readonly Vec3[], capacity?: number);
    get size(): number;
    get objects(): readonly Vec3[];
    add(point: Vec3): this;
    remove(point: Vec3): boolean;
    find(condition: Vec3 | ((point: Vec3) => boolean)): Vec3[];
    private rebuild;
    range(min: Vec3, max: Vec3): Vec3[];
    nearest(point: Vec3, count?: number): Vec3[];
}

/** Even-odd Boolean clipping, including self intersections, holes and shared edges.
 * Project-owned TypeScript arrangement, O(E²) edge intersection phase. */
declare function clipPolygons(subject: Vec3[][], clip: Vec3[][], operation?: 'intersection' | 'union' | 'difference' | 'xor', normal?: Vec3, scale?: number): Vec3[][];
/** Offset with miter/square/round joins. Round arcs use at most 7.5° steps. */
declare function offsetPaths(rings: Vec3[][], delta: number, normal?: Vec3, join?: number, end?: number, miterLimit?: number, scale?: number): Vec3[][];
declare function cleanPolygon(points: Vec3[], tolerance?: number, normal?: Vec3): Vec3[];
declare function simplifyPolygon(points: Vec3[], normal?: Vec3): Vec3[][];

/** Restore owned geometry from plain data. Never trusts a serialized prototype. */
declare function geometryFromJSON(data: GeometryData): GeometryQuery<any>;

/** Decimal arithmetic owned by cga.js: signed BigInt coefficient × 10^exponent. */
type DecimalValue = Decimal | string | number | bigint | {
    toString(): string;
};
interface DecimalConfig {
    precision?: number;
    /** 0 up, 1 down, 2 ceil, 3 floor, 4 half-up, 5 half-down,
     * 6 half-even, 7 half-ceil, 8 half-floor. */
    rounding?: number;
}
/** Finite decimal subset used by HVec3, Robust and CSG.
 * Constructors preserve input digits; arithmetic rounds to configured significant digits.
 * Instances are immutable. Unsupported/non-finite inputs and division by zero throw.
 */
declare class Decimal {
    static precision: number;
    static rounding: number;
    static readonly ROUND_UP = 0;
    static readonly ROUND_DOWN = 1;
    static readonly ROUND_CEIL = 2;
    static readonly ROUND_FLOOR = 3;
    static readonly ROUND_HALF_UP = 4;
    static readonly ROUND_HALF_DOWN = 5;
    static readonly ROUND_HALF_EVEN = 6;
    static readonly ROUND_HALF_CEIL = 7;
    static readonly ROUND_HALF_FLOOR = 8;
    private coefficient;
    private exponent;
    constructor(value?: DecimalValue);
    static set(config: DecimalConfig): typeof Decimal;
    static config(config: DecimalConfig): typeof Decimal;
    static isDecimal(value: unknown): value is Decimal;
    private normalize;
    private static make;
    add(value: DecimalValue): Decimal;
    plus(value: DecimalValue): Decimal;
    sub(value: DecimalValue): Decimal;
    minus(value: DecimalValue): Decimal;
    mul(value: DecimalValue): Decimal;
    times(value: DecimalValue): Decimal;
    div(value: DecimalValue): Decimal;
    dividedBy(value: DecimalValue): Decimal;
    sqrt(): Decimal;
    negated(): Decimal;
    neg(): Decimal;
    abs(): Decimal;
    comparedTo(value: DecimalValue): number;
    cmp(value: DecimalValue): number;
    eq(value: DecimalValue): boolean;
    equals(value: DecimalValue): boolean;
    lt(value: DecimalValue): boolean;
    lte(value: DecimalValue): boolean;
    gt(value: DecimalValue): boolean;
    gte(value: DecimalValue): boolean;
    isZero(): boolean;
    isNegative(): boolean;
    isPositive(): boolean;
    isFinite(): boolean;
    isNaN(): boolean;
    toNumber(): number;
    toString(): string;
    toFixed(decimalPlaces?: number, rounding?: number): string;
    toJSON(): string;
    valueOf(): string;
}

interface IHVec2 {
    x: Decimal;
    y: Decimal;
}
interface IHVec3 extends IHVec2 {
    z: Decimal;
}
interface IHVec4 extends IHVec3 {
    w: Decimal;
}
/** Mutable decimal vector. Pass strings to preserve more precision than a JS number. */
declare class HVec3 implements IHVec3 {
    x: Decimal;
    y: Decimal;
    z: Decimal;
    constructor(x?: DecimalValue, y?: DecimalValue, z?: DecimalValue);
    static isVec3(v: unknown): v is IHVec3;
    get isVec3(): boolean;
    static get Up(): HVec3;
    static get Down(): HVec3;
    static get UnitX(): HVec3;
    static get UnitY(): HVec3;
    static get UnitZ(): HVec3;
    set(x: DecimalValue, y: DecimalValue, z: DecimalValue): this;
    setScalar(s: DecimalValue): this;
    setComponent(index: number, value: DecimalValue): this;
    getComponent(index: number): Decimal;
    copy(v: IHVec3): this;
    clone(): HVec3;
    add(v: IHVec3, w?: IHVec3): this;
    addVecs(a: IHVec3, b: IHVec3): this;
    sub(v: IHVec3, w?: IHVec3): this;
    subVecs(a: IHVec3, b: IHVec3): this;
    multiplyScalar(s: DecimalValue): this;
    divideScalar(s: DecimalValue): this;
    cross(v: IHVec3, w?: IHVec3): this;
    crossVecs(a: IHVec3, b: IHVec3): this;
    dot(v: IHVec3): Decimal;
    lengthSq(): Decimal;
    length(): Decimal;
    normalize(): this;
    lerp(v: IHVec3, alpha: DecimalValue): this;
    distanceTo(v: IHVec3): Decimal;
    equals(v: IHVec3): boolean;
    toArray(): Decimal[];
    toJSON(): string[];
}

declare class Vec {
    _data: Decimal[];
    constructor(...values: DecimalValue[]);
    get dim(): number;
    check(v: Vec): boolean;
    private requireDimension;
    copy(v: Vec): this;
    clone(): Vec;
    add(v: Vec): this;
    sub(v: Vec): this;
    multiplyScalar(s: DecimalValue): this;
    cross(v: Vec): this;
    get extentSq(): Decimal;
    get extent(): Decimal;
    normalize(): this;
    dot(v: Vec): Decimal;
    toJSON(): string[];
}

/** n·p + w = 0; normals are normalized on construction. */
declare class Plane {
    normal: Vec;
    w: Decimal;
    constructor(point: Vec, normal: Vec);
    signedDistanceTo(point: Vec): Decimal;
    projectPoint(point: Vec): Vec;
    clone(): Plane;
    flip(): this;
}

type index_d$3_HVec3 = HVec3;
declare const index_d$3_HVec3: typeof HVec3;
type index_d$3_Plane = Plane;
declare const index_d$3_Plane: typeof Plane;
type index_d$3_Vec = Vec;
declare const index_d$3_Vec: typeof Vec;
declare namespace index_d$3 {
  export {
    index_d$3_HVec3 as HVec3,
    index_d$3_Plane as Plane,
    index_d$3_Vec as Vec,
  };
}

declare enum Side {
    COPLANAR = 0,
    FRONT = 1,
    BACK = 2,
    SPANNING = 3
}
declare class Polygon {
    w: Decimal;
    normal: HVec3;
    vertices: HVec3[];
    readonly epsilon: Decimal;
    constructor(vertices?: readonly HVec3[], epsilon?: DecimalValue);
    calcPlane(): this;
    flip(): this;
    classifyVertex(v: HVec3): Side.COPLANAR | Side.FRONT | Side.BACK;
    classifySide(p: Polygon): Side;
    splitPolygon(p: Polygon, coplanarFront?: Polygon[], coplanarBack?: Polygon[], front?: Polygon[], back?: Polygon[]): void;
    clone(): Polygon;
}

declare class Node {
    front?: Node;
    back?: Node;
    divider?: Polygon;
    polygons: Polygon[];
    constructor(polygons?: readonly Polygon[]);
    clone(): Node;
    invert(): this;
    clipPolygons(polygons: readonly Polygon[]): Polygon[];
    clipTo(node: Node): this;
    allPolygons(): Polygon[];
    build(polygons: readonly Polygon[]): this;
}

/** BSP solid booleans on closed, consistently outward oriented convex polygon faces. */
declare class BSP {
    tree: Node;
    constructor(faces?: readonly Polygon[]);
    toPolygons(): Polygon[];
    clone(): BSP;
    inverse(): BSP;
    sub(other: BSP): BSP;
    subtract(other: BSP): BSP;
    union(other: BSP): BSP;
    intersect(other: BSP): BSP;
}

type index_d$2_BSP = BSP;
declare const index_d$2_BSP: typeof BSP;
type index_d$2_Node = Node;
declare const index_d$2_Node: typeof Node;
type index_d$2_Polygon = Polygon;
declare const index_d$2_Polygon: typeof Polygon;
type index_d$2_Side = Side;
declare const index_d$2_Side: typeof Side;
declare namespace index_d$2 {
  export {
    index_d$2_BSP as BSP,
    BSP as CSG,
    Polygon as CSGPolygon,
    index_d$2_Node as Node,
    index_d$2_Polygon as Polygon,
    index_d$2_Side as Side,
  };
}

declare class Joint {
    position: Vec3;
    rotation: Quat;
    constructor(position?: Vec3);
}

declare enum ISpace {
    Globe = 0,
    Local = 1
}
declare abstract class TypedConstraint {
    space: ISpace;
    matrix: Mat4;
    abstract readonly kind: 'hinge' | 'slider';
    abstract axis: Vec3;
    worldAxis(bone: Bone): Vec3;
}

declare class Bone {
    constraints: TypedConstraint[];
    matrix: Mat4;
    rotation: Quat;
    start: Joint;
    end: Joint;
    readonly restDirection: Vec3;
    constructor(start?: Joint | Vec3, end?: Joint | Vec3);
    /** @deprecated Typo retained for source compatibility. */
    get contraints(): TypedConstraint[];
    set contraints(value: TypedConstraint[]);
    get length(): number;
    updateMatrix(): this;
}

/** One connected chain; distinct branches use distinct Skeleton instances. */
declare class Skeleton {
    bones: Bone[][];
    constructor(chain?: readonly Bone[]);
    static fromPoints(points: readonly Vec3[]): Skeleton;
    get chain(): Bone[];
    get rootBone(): Bone;
    get boneNum(): number;
    get effector(): Vec3 | undefined;
}

interface SolveOptions {
    iterations?: number;
    tolerance?: number;
}
interface SolveResult {
    converged: boolean;
    iterations: number;
    distance: number;
}
interface ISolver {
    updateTarget(target: Vec3): this;
    solveIK(skeleton: Skeleton, target?: Vec3, options?: SolveOptions): SolveResult;
}

declare class CCDSolver implements ISolver {
    target: Vec3;
    constructor(target?: Vec3);
    updateTarget(target: Vec3): this;
    projectPlane(v: Vec3, normal: Vec3): Vec3;
    calcAngle(a: Vec3, b: Vec3, axis: Vec3): number;
    solveTranslate(target: Vec3, zeroPos: Vec3, effector: Vec3): Vec3;
    solveRotation(target: Vec3, origin: Vec3, effector: Vec3, constraints?: TypedConstraint[], bone?: Bone): Quat;
    solveIK(skeleton: Skeleton, target?: Vec3, options?: SolveOptions): SolveResult;
    solve(bones: Skeleton | readonly Bone[], target?: Vec3, options?: SolveOptions): SolveResult;
}

declare class HingeConstraint extends TypedConstraint {
    axis: Vec3;
    minAngle: number;
    maxAngle: number;
    readonly kind = "hinge";
    angle: number;
    constructor(axis?: Vec3, minAngle?: number, maxAngle?: number);
    clampDelta(delta: number): number;
}

declare class SliderConstraint extends TypedConstraint {
    axis: Vec3;
    min: number;
    max: number;
    readonly kind = "slider";
    position: number;
    constructor(axis?: Vec3, min?: number, max?: number);
    clampDelta(delta: number): number;
}

type index_d$1_Bone = Bone;
declare const index_d$1_Bone: typeof Bone;
type index_d$1_CCDSolver = CCDSolver;
declare const index_d$1_CCDSolver: typeof CCDSolver;
type index_d$1_HingeConstraint = HingeConstraint;
declare const index_d$1_HingeConstraint: typeof HingeConstraint;
type index_d$1_ISolver = ISolver;
type index_d$1_ISpace = ISpace;
declare const index_d$1_ISpace: typeof ISpace;
type index_d$1_Joint = Joint;
declare const index_d$1_Joint: typeof Joint;
type index_d$1_Skeleton = Skeleton;
declare const index_d$1_Skeleton: typeof Skeleton;
type index_d$1_SliderConstraint = SliderConstraint;
declare const index_d$1_SliderConstraint: typeof SliderConstraint;
type index_d$1_SolveOptions = SolveOptions;
type index_d$1_SolveResult = SolveResult;
type index_d$1_TypedConstraint = TypedConstraint;
declare const index_d$1_TypedConstraint: typeof TypedConstraint;
declare namespace index_d$1 {
  export { index_d$1_Bone as Bone, index_d$1_CCDSolver as CCDSolver, index_d$1_HingeConstraint as HingeConstraint, HingeConstraint as HingeContraint, index_d$1_ISpace as ISpace, index_d$1_Joint as Joint, index_d$1_Skeleton as Skeleton, index_d$1_SliderConstraint as SliderConstraint, index_d$1_TypedConstraint as TypedConstraint };
  export type { index_d$1_ISolver as ISolver, index_d$1_SolveOptions as SolveOptions, index_d$1_SolveResult as SolveResult };
}

/** Earth centered, Earth fixed frame: X at 0°E, Y at 90°E, Z north. */
declare class Ellipsoid {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    static readonly WGS84: Readonly<Ellipsoid>;
    static readonly UNIT_SPHERE: Readonly<Ellipsoid>;
    constructor(x: number, y: number, z: number);
    get radii(): Vec3;
    get radiiSquared(): Vec3;
    get maximumRadius(): number;
    get minimumRadius(): number;
    geodeticSurfaceNormal(p: Vec3, result?: Vec3): Vec3;
    cartographicToCartesian(c: Cartographic, result?: Vec3): Vec3;
    scaleToGeodeticSurface(p: Vec3, result?: Vec3): Vec3 | undefined;
    cartesianToCartographic(p: Vec3, result?: Cartographic): Cartographic | undefined;
}

declare const wgs84Radii: Vec3;
declare const wgs84RadiiSquared: Vec3;
declare const wgs84OneOverRadii: Vec3;
declare const wgs84OneOverRadiiSquared: Vec3;

/** Longitude / geodetic latitude in radians; height in meters for WGS84. */
declare class Cartographic {
    longitude: number;
    latitude: number;
    height: number;
    constructor(longitude?: number, latitude?: number, height?: number);
    validate(): this;
    static fromRadians(longitude?: number, latitude?: number, height?: number, result?: Cartographic): Cartographic;
    static fromDegrees(longitude?: number, latitude?: number, height?: number, result?: Cartographic): Cartographic;
    static fromGVec3(vec: Vec3, ellipsoid?: Readonly<Ellipsoid>): Cartographic | undefined;
    clone(): Cartographic;
}

/**
 * A two dimensional region specified as longitude and latitude coordinates.
 *
 * @alias Rectangle
 * @constructor
 *
 * @param {Number} [west=0.0] The westernmost longitude, in radians, in the range [-Pi, Pi].
 * @param {Number} [south=0.0] The southernmost latitude, in radians, in the range [-Pi/2, Pi/2].
 * @param {Number} [east=0.0] The easternmost longitude, in radians, in the range [-Pi, Pi].
 * @param {Number} [north=0.0] The northernmost latitude, in radians, in the range [-Pi/2, Pi/2].
 *
 * @see Packable
 */
declare class Rectangle {
    west: number;
    south: number;
    east: number;
    north: number;
    validate(): this;
    clone(): Rectangle;
    contains(position: Cartographic): boolean;
    constructor(west?: number, south?: number, east?: number, north?: number);
    /**
     * 计算宽度 单位弧度
     */
    static computeWidth: (rectangle: Rectangle) => number;
    /**
     * 计算高度弧度
     */
    static computeHeight: (rectangle: Rectangle) => number;
    static fromDegrees(west?: number, south?: number, east?: number, north?: number, result?: Rectangle): Rectangle;
    static fromRadians(west?: number, south?: number, east?: number, north?: number, result?: Rectangle): Rectangle;
    get width(): number;
    get height(): number;
    /**
     * Computes the northeast corner of a rectangle.
     *
     * @param {Rectangle} rectangle The rectangle for which to find the corner
     * @param {Cartographic} [result] The object onto which to store the result.
     * @returns {Cartographic} The modified result parameter or a new Cartographic instance if none was provided.
     */
    northeast(result?: Cartographic): Cartographic;
    /**
     * Computes the southeast corner of a rectangle.
     */
    southeast(result?: Cartographic): Cartographic;
}

/** Internal TypeScript Karney geodesics; antipodal inputs are supported. */
declare class EllipsoidGeodesic {
    ellipsoid: Ellipsoid;
    start: Cartographic;
    end: Cartographic;
    surfaceDistance: number;
    startHeading: number;
    endHeading: number;
    private geodesic;
    constructor(ellipsoid?: Ellipsoid, start?: Cartographic, end?: Cartographic);
    private createGeodesic;
    setEndPoints(start: Cartographic, end: Cartographic): this;
    computeProperties(ellipsoid?: Ellipsoid): this;
    interpolateUsingSurfaceDistance(distance: number, result?: Cartographic): Cartographic;
    interpolateUsingFraction(fraction: number, result?: Cartographic): Cartographic;
}

declare class GVec3 extends Vec3 {
    static fromDegrees(longitude: number, latitude: number, height?: number, ellipsoid?: Vec3 | Ellipsoid): GVec3;
    static fromRadians(longitude: number, latitude: number, height?: number, ellipsoid?: Vec3 | Ellipsoid): GVec3;
    static toCartographic(point: Vec3, ellipsoid?: Readonly<Ellipsoid>): Cartographic | undefined;
    toCartographic(ellipsoid?: Readonly<Ellipsoid>): Cartographic | undefined;
}

interface IGeographicTilingScheme {
    ellipsoid?: Ellipsoid;
    rectangle?: Rectangle;
    numberOfLevelZeroTilesX?: number;
    numberOfLevelZeroTilesY?: number;
}
declare class GeographicTilingScheme {
    static readonly MAX_VALUE: Readonly<Rectangle>;
    readonly ellipsoid: Ellipsoid;
    readonly rectangle: Rectangle;
    private nx;
    private ny;
    constructor(options?: IGeographicTilingScheme);
    private count;
    getNumberOfXTilesAtLevel(level: number): number;
    getNumberOfYTilesAtLevel(level: number): number;
    tileXYToRectangle(x: number, y: number, level: number, result?: Rectangle): Rectangle;
    positionToTileXY(position: Cartographic, level: number): {
        x: number;
        y: number;
    } | undefined;
}

interface TaskMessage<Result = unknown> {
    id: number;
    result?: Result;
    error?: {
        name?: string;
        message?: string;
        stack?: string;
    } | string;
}
interface TaskWorker {
    postMessage(message: unknown, transfer: Transferable[]): void;
    addEventListener(type: 'message' | 'error', listener: (event: any) => void): void;
    removeEventListener(type: 'message' | 'error', listener: (event: any) => void): void;
    terminate(): unknown;
}
type TaskExecutor<Input, Output> = (input: Input) => Output | Promise<Output>;
declare class TaskProcessor<Input = unknown, Output = unknown> {
    private executor;
    private maximumActiveTasks;
    private workerFactory;
    private nextID;
    private worker?;
    private destroyed;
    private pending;
    constructor(executor: string | URL | TaskExecutor<Input, Output> | TaskWorker, maximumActiveTasks?: number, workerFactory?: (url: string | URL) => TaskWorker);
    get activeTasks(): number;
    private complete;
    private fail;
    private detachWorker;
    scheduleTask(parameters: Input, transferableObjects?: Transferable[]): Promise<Output> | undefined;
    isDestroyed(): boolean;
    destroy(): void;
}

interface HeightmapOptions {
    buffer: ArrayLike<number>;
    width: number;
    height: number;
    heightScale?: number;
    heightOffset?: number;
}
/** Samples run west to east, rows north to south. Heights are meters on WGS84. */
declare class HeightmapTerrainData {
    readonly buffer: Float64Array;
    readonly width: number;
    readonly height: number;
    constructor(options: HeightmapOptions);
    interpolateHeight(rectangle: Rectangle, longitude: number, latitude: number): number | undefined;
    createMesh(rectangle: Rectangle, ellipsoid?: Ellipsoid): IGeometry;
}

interface TileRequest {
    signal?: AbortSignal;
}
declare abstract class TerrainProvider {
    abstract readonly tilingScheme: GeographicTilingScheme;
    abstract readonly ready: boolean;
    abstract requestTileGeometry(x: number, y: number, level: number, request?: TileRequest): Promise<HeightmapTerrainData>;
    getTileDataAvailable(x: number, y: number, level: number): boolean;
}

interface IEllipsoidTerrainProviderOprion {
    ellipsoid?: Ellipsoid;
}
declare class EllipsoidTerrainProvider extends TerrainProvider {
    readonly ready = true;
    readonly tilingScheme: GeographicTilingScheme;
    constructor(options?: IEllipsoidTerrainProviderOprion);
    requestTileGeometry(x: number, y: number, level: number, request?: TileRequest): Promise<HeightmapTerrainData>;
}

interface IDcTerrainProviderParamters {
    url: string;
    ellipsoid?: Ellipsoid;
    fetch?: typeof fetch;
    minimumLevel?: number;
    maximumLevel?: number;
}
/** URL template returning JSON { width, height, buffer: number[], heightScale?, heightOffset? }. */
declare class DcTerrainProvider extends TerrainProvider {
    private options;
    readonly ready = true;
    readonly tilingScheme: GeographicTilingScheme;
    private fetcher;
    constructor(options: IDcTerrainProviderParamters);
    getTileDataAvailable(x: number, y: number, level: number): boolean;
    requestTileGeometry(x: number, y: number, level: number, request?: TileRequest): Promise<HeightmapTerrainData>;
}

type ImageResource = ImageBitmap | HTMLImageElement | Blob;
interface ImageLoaderOptions {
    fetch?: typeof fetch;
    decodeImage?: (blob: Blob, url: string) => ImageResource | Promise<ImageResource>;
}
declare abstract class ImageryProvider {
    abstract readonly ready: boolean;
    abstract readonly tilingScheme: GeographicTilingScheme;
    abstract requestImage(x: number, y: number, level: number, request?: TileRequest): Promise<ImageResource>;
    static loadImage(options: ImageLoaderOptions, url: string, request?: TileRequest): Promise<ImageResource>;
}

interface UrlTemplateOptions extends ImageLoaderOptions {
    url: string;
    tilingScheme?: GeographicTilingScheme;
    tileWidth?: number;
    tileHeight?: number;
    minimumLevel?: number;
    maximumLevel?: number;
    subdomains?: readonly string[];
}
declare class UrlTemplateImageryProvider extends ImageryProvider {
    readonly options: UrlTemplateOptions;
    readonly ready = true;
    readonly tilingScheme: GeographicTilingScheme;
    readonly tileWidth: number;
    readonly tileHeight: number;
    constructor(options: UrlTemplateOptions);
    get rectangle(): Rectangle;
    buildImageUrl(x: number, y: number, level: number): string;
    requestImage(x: number, y: number, level: number, request?: TileRequest): Promise<ImageResource>;
}

declare class DcImageryProvider extends ImageryProvider {
    private provider;
    constructor(options: UrlTemplateOptions | ImageryProvider);
    get ready(): boolean;
    get tilingScheme(): GeographicTilingScheme;
    requestImage(x: number, y: number, level: number, request?: TileRequest): Promise<ImageResource>;
}

type EventListener<T = unknown> = (data: T) => void;
declare class EventHandler<Events extends object = Record<string, unknown>> {
    private listeners;
    on<K extends keyof Events>(type: K, listener: EventListener<Events[K]>): () => this;
    off<K extends keyof Events>(type: K, listener: EventListener<Events[K]>): this;
    once<K extends keyof Events>(type: K, listener: EventListener<Events[K]>): () => this;
    fire<K extends keyof Events>(type: K, data: Events[K]): this;
    removeAllListeners(): void;
}

declare class ImageryLayer {
    imageryProvider: ImageryProvider;
    show: boolean;
    alpha: number;
    layerIndex: number;
    constructor(imageryProvider: ImageryProvider);
    destroy(): void;
}
interface LayerEvent {
    layer: ImageryLayer;
    index: number;
    previousIndex?: number;
}
interface LayerEvents {
    layerAdded: LayerEvent;
    layerRemoved: LayerEvent;
    layerMoved: LayerEvent;
    layerShownOrHidden: LayerEvent;
}
declare class ImageryLayerCollection extends EventHandler<LayerEvents> {
    static readonly EventType: {
        readonly layerAdded: 'layerAdded';
        readonly layerRemoved: 'layerRemoved';
        readonly layerMoved: 'layerMoved';
        readonly layerShownOrHidden: 'layerShownOrHidden';
    };
    private layers;
    revision: number;
    get length(): number;
    get(index: number): ImageryLayer;
    [Symbol.iterator](): ArrayIterator<ImageryLayer>;
    add(layer: ImageryLayer, index?: number): ImageryLayer;
    addImageryProvider(provider: ImageryProvider, index?: number): ImageryLayer;
    remove(layer: ImageryLayer, destroy?: boolean): boolean;
    removeAll(destroy?: boolean): void;
    contains(layer: ImageryLayer): boolean;
    indexOf(layer: ImageryLayer): number;
    move(layer: ImageryLayer, index: number): void;
    raise(layer: ImageryLayer): void;
    lower(layer: ImageryLayer): void;
    show(layer: ImageryLayer, value: boolean): void;
    _update(): void;
}

/**
 * Defines a member that can have a value or be undefined.
 */
type Undefinable<T> = undefined | T;

declare enum QuadtreeTileLoadState {
    /**
     * The tile is new and loading has not yet begun.
     */
    START = 0,
    /**
     * Loading is in progress.
     */
    LOADING = 1,
    /**
     * Loading is complete.
     */
    DONE = 2,
    /**
     * The tile has failed to load.
     */
    FAILED = 3
}
interface IQuadtreeTileOptions {
    tilingScheme: GeographicTilingScheme;
    x: number;
    y: number;
    level: number;
    parent?: QuadtreeTile;
}
declare class QuadtreeTile {
    get x(): number;
    get y(): number;
    get level(): number;
    get parent(): Undefinable<QuadtreeTile>;
    get rectangle(): Rectangle;
    get tilingScheme(): GeographicTilingScheme;
    get key(): string;
    private _tilingScheme;
    private _x;
    private _y;
    private _level;
    private _parent;
    private _rectangle;
    private _southwestChild;
    private _southeastChild;
    private _northwestChild;
    private _northeastChild;
    replacementPrevious: any;
    replacementNext: any;
    state: QuadtreeTileLoadState;
    constructor(options: IQuadtreeTileOptions);
    get northwestChild(): QuadtreeTile;
    get southwestChild(): QuadtreeTile;
    get southeastChild(): QuadtreeTile;
    get northeastChild(): QuadtreeTile;
    get children(): QuadtreeTile[];
    static createLevelZeroTiles(tilingScheme: GeographicTilingScheme): QuadtreeTile[];
}

interface SurfaceShader {
    vertex: string;
    fragment: string;
}
/** GLSL ES 1.00 source; the host renderer owns compilation and GPU resources. */
declare class GlobeSurfaceShaderSet {
    baseVertexShaderSource: string;
    baseFragmentShaderSource: string;
    private cache;
    getShader(textureCount?: number): SurfaceShader;
    clear(): void;
    destroy(): void;
}

interface SurfaceTile {
    tile: QuadtreeTile;
    terrain: HeightmapTerrainData;
    mesh: IGeometry;
    imagery: Array<{
        layer: ImageryLayer;
        image: ImageResource;
    }>;
}
interface IGlobeSurfaceTileProviderOption {
    terrainProvider: TerrainProvider;
    imageryLayers: ImageryLayerCollection;
    surfaceShaderSet?: GlobeSurfaceShaderSet;
}
declare class GlobeSurfaceTileProvider {
    quadtree?: QuadtreePrimitive;
    readonly imageryLayers: ImageryLayerCollection;
    readonly surfaceShaderSet: GlobeSurfaceShaderSet;
    private terrain;
    private cache;
    private pending;
    private controller;
    private revision;
    private generation;
    private destroyed;
    constructor(options: IGlobeSurfaceTileProviderOption);
    get terrainProvider(): TerrainProvider;
    set terrainProvider(provider: TerrainProvider);
    get tilingScheme(): GeographicTilingScheme;
    get ready(): boolean;
    get tilesLoaded(): boolean;
    get loadedTiles(): SurfaceTile[];
    private dispose;
    invalidate(): void;
    loadTile(tile: QuadtreeTile): Promise<SurfaceTile>;
    trimCache(limit: number, keep?: ReadonlySet<string>): void;
    destroy(): void;
}

interface IQuadtreePrimitiveOption {
    tileProvider: GlobeSurfaceTileProvider;
}
interface TileFrameState {
    maximumConcurrentLoads?: number;
    maximumLevel?: number;
    maximumTiles?: number;
    isVisible?: (tile: QuadtreeTile) => boolean;
    shouldRefine?: (tile: QuadtreeTile) => boolean;
    renderTile?: (tile: SurfaceTile) => void;
}
declare class QuadtreePrimitive {
    private roots;
    private selected;
    tileCacheSize: number;
    private activeUpdates;
    get tilesLoaded(): boolean;
    readonly tileProvider: GlobeSurfaceTileProvider;
    constructor(options: IQuadtreePrimitiveOption);
    get tilesToRender(): QuadtreeTile[];
    reset(): void;
    selectTilesForRendering(frameState?: TileFrameState): QuadtreeTile[];
    update(frameState?: TileFrameState): Promise<SurfaceTile[]>;
    destroy(): void;
}

declare class Globe extends EventHandler<{
    terrainProviderChanged: TerrainProvider;
}> {
    readonly ellipsoid: Ellipsoid;
    readonly imageLayers: ImageryLayerCollection;
    readonly _surfaceShaderSet: GlobeSurfaceShaderSet;
    readonly _surface: QuadtreePrimitive;
    constructor(ellipsoid?: Ellipsoid);
    get imageryLayers(): ImageryLayerCollection;
    get terrainProvider(): TerrainProvider;
    set terrainProvider(value: TerrainProvider);
    get tileCacheSize(): number;
    set tileCacheSize(value: number);
    get tilesLoaded(): boolean;
    update(frameState?: TileFrameState): Promise<SurfaceTile[]>;
    getHeight(cartographic: Cartographic): number | undefined;
    /** Ray intersection with the reference ellipsoid (terrain sampling is getHeight). */
    pick(ray: Ray, _scene?: unknown, result?: Vec3): Vec3 | undefined;
    destroy(): void;
}

type index_d_Cartographic = Cartographic;
declare const index_d_Cartographic: typeof Cartographic;
type index_d_DcImageryProvider = DcImageryProvider;
declare const index_d_DcImageryProvider: typeof DcImageryProvider;
type index_d_DcTerrainProvider = DcTerrainProvider;
declare const index_d_DcTerrainProvider: typeof DcTerrainProvider;
type index_d_Ellipsoid = Ellipsoid;
declare const index_d_Ellipsoid: typeof Ellipsoid;
type index_d_EllipsoidGeodesic = EllipsoidGeodesic;
declare const index_d_EllipsoidGeodesic: typeof EllipsoidGeodesic;
type index_d_EllipsoidTerrainProvider = EllipsoidTerrainProvider;
declare const index_d_EllipsoidTerrainProvider: typeof EllipsoidTerrainProvider;
type index_d_GVec3 = GVec3;
declare const index_d_GVec3: typeof GVec3;
type index_d_GeographicTilingScheme = GeographicTilingScheme;
declare const index_d_GeographicTilingScheme: typeof GeographicTilingScheme;
type index_d_Globe = Globe;
declare const index_d_Globe: typeof Globe;
type index_d_GlobeSurfaceShaderSet = GlobeSurfaceShaderSet;
declare const index_d_GlobeSurfaceShaderSet: typeof GlobeSurfaceShaderSet;
type index_d_GlobeSurfaceTileProvider = GlobeSurfaceTileProvider;
declare const index_d_GlobeSurfaceTileProvider: typeof GlobeSurfaceTileProvider;
type index_d_HeightmapOptions = HeightmapOptions;
type index_d_HeightmapTerrainData = HeightmapTerrainData;
declare const index_d_HeightmapTerrainData: typeof HeightmapTerrainData;
type index_d_IDcTerrainProviderParamters = IDcTerrainProviderParamters;
type index_d_IEllipsoidTerrainProviderOprion = IEllipsoidTerrainProviderOprion;
type index_d_IGeographicTilingScheme = IGeographicTilingScheme;
type index_d_IGlobeSurfaceTileProviderOption = IGlobeSurfaceTileProviderOption;
type index_d_IQuadtreePrimitiveOption = IQuadtreePrimitiveOption;
type index_d_IQuadtreeTileOptions = IQuadtreeTileOptions;
type index_d_ImageLoaderOptions = ImageLoaderOptions;
type index_d_ImageResource = ImageResource;
type index_d_ImageryLayer = ImageryLayer;
declare const index_d_ImageryLayer: typeof ImageryLayer;
type index_d_ImageryLayerCollection = ImageryLayerCollection;
declare const index_d_ImageryLayerCollection: typeof ImageryLayerCollection;
type index_d_ImageryProvider = ImageryProvider;
declare const index_d_ImageryProvider: typeof ImageryProvider;
type index_d_LayerEvent = LayerEvent;
type index_d_QuadtreePrimitive = QuadtreePrimitive;
declare const index_d_QuadtreePrimitive: typeof QuadtreePrimitive;
type index_d_QuadtreeTile = QuadtreeTile;
declare const index_d_QuadtreeTile: typeof QuadtreeTile;
type index_d_QuadtreeTileLoadState = QuadtreeTileLoadState;
declare const index_d_QuadtreeTileLoadState: typeof QuadtreeTileLoadState;
type index_d_Rectangle = Rectangle;
declare const index_d_Rectangle: typeof Rectangle;
type index_d_SurfaceShader = SurfaceShader;
type index_d_SurfaceTile = SurfaceTile;
type index_d_TaskExecutor<Input, Output> = TaskExecutor<Input, Output>;
type index_d_TaskMessage<Result = unknown> = TaskMessage<Result>;
type index_d_TaskProcessor<Input = unknown, Output = unknown> = TaskProcessor<Input, Output>;
declare const index_d_TaskProcessor: typeof TaskProcessor;
type index_d_TaskWorker = TaskWorker;
type index_d_TerrainProvider = TerrainProvider;
declare const index_d_TerrainProvider: typeof TerrainProvider;
type index_d_TileFrameState = TileFrameState;
type index_d_TileRequest = TileRequest;
type index_d_UrlTemplateImageryProvider = UrlTemplateImageryProvider;
declare const index_d_UrlTemplateImageryProvider: typeof UrlTemplateImageryProvider;
type index_d_UrlTemplateOptions = UrlTemplateOptions;
declare const index_d_wgs84OneOverRadii: typeof wgs84OneOverRadii;
declare const index_d_wgs84OneOverRadiiSquared: typeof wgs84OneOverRadiiSquared;
declare const index_d_wgs84Radii: typeof wgs84Radii;
declare const index_d_wgs84RadiiSquared: typeof wgs84RadiiSquared;
declare namespace index_d {
  export { index_d_Cartographic as Cartographic, index_d_DcImageryProvider as DcImageryProvider, index_d_DcTerrainProvider as DcTerrainProvider, index_d_Ellipsoid as Ellipsoid, index_d_EllipsoidGeodesic as EllipsoidGeodesic, index_d_EllipsoidTerrainProvider as EllipsoidTerrainProvider, index_d_GVec3 as GVec3, index_d_GeographicTilingScheme as GeographicTilingScheme, index_d_Globe as Globe, index_d_GlobeSurfaceShaderSet as GlobeSurfaceShaderSet, index_d_GlobeSurfaceTileProvider as GlobeSurfaceTileProvider, index_d_HeightmapTerrainData as HeightmapTerrainData, index_d_ImageryLayer as ImageryLayer, index_d_ImageryLayerCollection as ImageryLayerCollection, index_d_ImageryProvider as ImageryProvider, index_d_QuadtreePrimitive as QuadtreePrimitive, index_d_QuadtreeTile as QuadtreeTile, index_d_QuadtreeTileLoadState as QuadtreeTileLoadState, index_d_Rectangle as Rectangle, index_d_TaskProcessor as TaskProcessor, index_d_TerrainProvider as TerrainProvider, index_d_UrlTemplateImageryProvider as UrlTemplateImageryProvider, index_d_wgs84OneOverRadii as wgs84OneOverRadii, index_d_wgs84OneOverRadiiSquared as wgs84OneOverRadiiSquared, index_d_wgs84Radii as wgs84Radii, index_d_wgs84RadiiSquared as wgs84RadiiSquared };
  export type { index_d_HeightmapOptions as HeightmapOptions, index_d_IDcTerrainProviderParamters as IDcTerrainProviderParamters, index_d_IEllipsoidTerrainProviderOprion as IEllipsoidTerrainProviderOprion, index_d_IGeographicTilingScheme as IGeographicTilingScheme, index_d_IGlobeSurfaceTileProviderOption as IGlobeSurfaceTileProviderOption, index_d_IQuadtreePrimitiveOption as IQuadtreePrimitiveOption, index_d_IQuadtreeTileOptions as IQuadtreeTileOptions, index_d_ImageLoaderOptions as ImageLoaderOptions, index_d_ImageResource as ImageResource, index_d_LayerEvent as LayerEvent, index_d_SurfaceShader as SurfaceShader, index_d_SurfaceTile as SurfaceTile, index_d_TaskExecutor as TaskExecutor, index_d_TaskMessage as TaskMessage, index_d_TaskWorker as TaskWorker, index_d_TileFrameState as TileFrameState, index_d_TileRequest as TileRequest, index_d_UrlTemplateOptions as UrlTemplateOptions };
}

interface CatmullRomOptions {
    closed?: boolean;
    alpha?: number;
}
declare class Curve {
    /** Barry-Goldman interpolation; alpha=0 uniform, .5 centripetal, 1 chordal. */
    static catmullRom(points: readonly Vec3[], t: number, options?: CatmullRomOptions): Vec3;
    /** @deprecated Historical spelling. */
    static cutmull(points: readonly Vec3[], t: number, options?: CatmullRomOptions): Vec3;
    static sample(points: readonly Vec3[], segments?: number, options?: CatmullRomOptions): Vec3[];
}

declare function splitPlaneGeometry(plane: Plane$1, geometry: BufferGeometry, options?: MeshSplitOptions): {
    positive: BufferGeometry;
    negative: BufferGeometry;
    common: BufferGeometry;
};

declare class Shape<T extends Vec3 = Vec3> extends Polygon$1<T> {
    readonly kind: GeometryKind;
    holes: T[][];
    constructor(points?: T[], holes?: T[][], normal?: Vec3);
    triangulate(): number[];
    toGeometry(): IGeometry;
    toBufferGeometry(): BufferGeometry;
    clone(): this;
    copy(source: Shape<T>): this;
    containPoint(point: Vec3, tolerance?: number): boolean;
    queryCompound(other: GeometryQuery<any>, options?: CurvedQueryOptions): DistanceResult;
    private queryTriangles;
    distancePoint(point: Vec3): DistanceResult;
    toJSON(): GeometryData;
}

/** @deprecated Use ArrayList for new collections. Native array behavior is retained. */
declare class ArrayObject<T = any> extends Array<T> {
    static get [Symbol.species](): ArrayConstructor;
    get(index: number): T | undefined;
    get first(): T;
    get last(): T | undefined;
    forall(callback: (value: T) => void): void;
    clone(): ArrayObject<T>;
    classify(predicate: (value: T, representative: T, group: T[]) => boolean): T[][];
    unique(equal: (a: T, b: T) => boolean, compare?: (a: T, b: T) => number): this;
}

/** Object-oriented facade over the maintained sweep implementation. */
declare class Extrude {
    options: IExtrudeOptionsEx;
    constructor(options: IExtrudeOptionsEx);
    toGeometry(): IGeometry;
    toBufferGeometry(): BufferGeometry;
}

/** Compose unordered segments into oriented chains, preserving all input objects. */
declare function compose(segments: readonly Segment[], tolerance?: number): Segment[][];

declare class DelaunaySlow {
    private vs?;
    constructor(vs?: Vec3[] | undefined);
    supertriangle(vertices: Vec3[]): Vec3[];
    triangulation(vs: Vec3[]): number[];
    /**
     * 外接圆
     * @param vertices 点击
     * @param i
     * @param j
     * @param k
     */
    circumcircle(vertices: Vec3[], i: number, j: number, k: number): Circle;
    dedup(edges: any[]): void;
    contains(tri: Vec3[], p: Vec3): number[] | null;
}

export { ArrayObject, BSP$1 as BSP, BTree, Box, BufferAttribute, BufferGeometry, index_d$2 as CSG, Capsule, Circle, ClipType, Color, ConvexHull, Curve, DEGREES_PER_RADIAN, Decimal, Delaunator, Delaunay, DelaunaySlow, Disk, Distance, EndType, Euler, EventHandler, Extrude, Float32BufferAttribute, Float64BufferAttribute, Frustum, index_d as GIS, HVec3, index_d$1 as IK, Int16BufferAttribute, Int32BufferAttribute, Int8BufferAttribute, IntersectType, JoinType, KdTree, Line, Mat3, Mat4, MeshTool, ONE_OVER_PI, ONE_OVER_TWO_PI, Orientation, PI, PI_OVER_FOUR, PI_OVER_SIX, PI_OVER_THREE, PI_OVER_TWO, PI_TWO, Path, Plane$1 as Plane, Point, PolyTree, Polygon$1 as Polygon, Polyline, QuadTree, Quat, QuadTree as QuatTree, RADIANS_PER_ARCSECOND, RADIANS_PER_DEGREE, Ray, Rectangle$1 as Rectangle, index_d$3 as Robust, Segment, Shape, Sphere, THREE_PI_OVER_TWO, ToDegrees, Tree, Triangle, Uint16BufferAttribute, Uint32BufferAttribute, Uint8BufferAttribute, Uint8ClampedBufferAttribute, Vec2, Vec3, Vec4, Voronoi, angle, applyMatrix4, applyQuat, approximateEqual, boundingBox, calcCircleFromThreePoint, calculateVolume, ceilPowerOfTwo, circle, circleDistance, clamp, classify, cleanPolygon, clipPolygons, clone, closestPair, compose, convexHull, convexHull3D, delta4, delta5, delta6, delta7, delta8, delta9, disk, diskDistance, distance, euler, extrude, extrudeNext, extrudeToGeometryBuffer, extrude_obsolete, flat, floorPowerOfTwo, forall, geometryFromJSON, intersects, isInOnePlane, isPowerOfTwo, lerp, line, linkSide, linkSides, linkToGeometry, linksToGeometry, m3, m4, offsetPaths, pointsCollinear, projectOnPlane, quat, randFloat, randInt, recognitionPlane, reverseOnPlane, rotate, rotateByUnitVectors, scale, segment, sign, simplifyPointList, simplifyPolygon, smootherstep, smoothstep, splitPlaneGeometry, toFixed, toFixedAry, toGeometryBuffer, toRadians, translate, triangulation, unique, v2, v3, v4, vecs, vectorCompare };
export type { AxisPlane, CatmullRomOptions, ConvexHull3DResult, CurvedQueryOptions, DecimalConfig, DecimalValue, DistanceParameter, DistanceResult, EventListener, GeometryData, GeometryKind, GeometryQuery, IBufferGeometry, IDistanceResut, IExtrudeOptions, IExtrudeOptionsEx, IExtrudeOptionsNext, IGeometry, IHVec2, IHVec3, IHVec4, ILinkSideOption, ILinkSideOptions, ITriangulationOption, IVec2, IVec3, IVec4, IntersectResult, MeshSplitOptions, PolyNode };
