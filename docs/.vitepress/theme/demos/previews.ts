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
        title: '几何体距离与最近点',
        caption: '独立移动胶囊体与三角形，观察真实输入和最近点。',
        parameters: { a: 'Capsule', b: 'Triangle', ax: 0.5, ay: 3, az: 1 },
    },
    {
        id: 'triangulation-multiple-holes',
        title: '凹轮廓与多个孔洞',
        caption: '真实三角形索引、孔洞和桥连接。',
        parameters: { x: 1.5 },
    },
    {
        id: 'polygon-topology',
        title: '多边形布尔与孔洞',
        caption: '交、并、差、异或以及接触和分离轮廓。',
        parameters: { x: 0, operation: 'difference' },
    },
    {
        id: 'offset-open-caps',
        title: '斜线描边与端盖',
        caption: '平、方、圆端盖对比与解析面积校验。',
        parameters: { angle: 53, radius: 1, cap: 'Square' },
    },
    {
        id: 'delaunay-delaunay',
        title: 'Delaunay 三角网',
        caption: '固定种子生成点集，直接绘制计算出的网格。',
        parameters: { count: 32 },
    },
    {
        id: 'voronoi',
        title: 'Voronoi 单元与邻居',
        caption: '裁剪单元、最近站点及其邻接关系。',
        parameters: { x: 1, count: 16 },
    },
    {
        id: 'extrude-holes-closed',
        title: '带孔截面与路径扫掠',
        caption: '闭合路径、孔洞、截面厚度与真实网格。',
        parameters: { width: 0.65, closed: '是' },
    },
    {
        id: 'mesh-split-volume',
        title: '切割封口与体积守恒',
        caption: '分开观察两侧网格，并比较封口后的总体积。',
        parameters: { z: 1.5, cap: '是' },
    },
    {
        id: 'csg-subtract',
        title: '高精度实体差集',
        caption: 'Decimal BSP 保留真实多边形，输入保持独立。',
        parameters: { x: 0.5 },
    },
    {
        id: 'ik-hinge',
        title: '带限位铰链的逆运动学',
        caption: '移动目标，观察骨长、限位、误差与收敛。',
        parameters: { x: 1.5, y: 2 },
    },
    {
        id: 'gis-globe',
        title: 'GIS 球面瓦片',
        caption: '单位球上的真实地形网格加载和分层细分。',
        parameters: { level: 2 },
    },
    {
        id: 'gis-geodesic',
        title: '椭球测地线',
        caption: 'WGS84 椭球表面的路径与位置插值，可切换跨日期线和近对跖线路。',
        parameters: { route: '北京—伦敦', fraction: 0.5 },
    },
    {
        id: 'shader-classicnoise3d',
        title: 'GPU 三维噪声',
        caption: '在真实片元着色器中编译、调整频率与相位。',
        parameters: { frequency: 6, phase: 1.3 },
    },
    {
        id: 'hull-degeneracy',
        title: '三维凸包及退化维度',
        caption: '从立体点云到共面、共线与重复点。',
        parameters: { thickness: 1, mode: '点云' },
    },
];
