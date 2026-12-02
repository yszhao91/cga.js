# 迁移到 0.1.1

本轮从 0.1.0 升至 0.1.1；全部实验模块进入类型检查和公开使用范围。发布是否完成见[版本状态](../release-status.md)。

| 旧行为 | 0.1.1 行为 |
| --- | --- |
| 几何类型各自选择 distanceX | 所有类型可用 `queryDistance(other, options?)`，保留已有直接方法；`Vec3.distanceTo` 仍返回数值 |
| Circle 忽略圆弧参数 | 点及组合查询限制在 startAngle / lengthAngle 范围；负长度表示顺时针 |
| 圆参数只验证点距离 | 全部基本几何组合；迭代查询附 errorBound，超预算抛错 |
| Shape 为空多边形子类 | 支持外轮廓、孔洞、剖分、距离和 holes 序列化；kind 为 Shape |
| 平面切割只保留侧面 | `{ cap: true }` 可封闭流形切口，默认仍只切侧面 |
| Path 单点崩溃、闭合漏边、变换后缓存不更新 | 构造、闭合设置、集合方法及变换刷新里程和标架；直接编辑 array 坐标后调用 init |
| cutmull 无实现 | `Curve.catmullRom` 和兼容名 cutmull；参数为点数组、归一化 t 和可选 alpha/closed |
| extrude 系列修改输入、部分分支不生成几何 | 同一实现处理转角、端盖、闭合、孔洞和属性；所有入口返回 IGeometry，索引相对于本次返回顶点 |
| BufferGeometry.userData 是抛错方法 | userData 为普通对象，clone/copy 深拷贝 |
| HVec3 多项操作无效果 | Decimal 分量正确赋值，除法为真正除法；零向量 normalize 保持零，除零抛错 |
| CSG 并/交空方法、差集取错对象 | `CSG.BSP` 返回新实体，输入保持不变；面须为闭合实体的一致外向凸面 |
| IK 无骨链模型和实际求解 | `IK.Skeleton.fromPoints`、Bone/Joint、CCD、铰链和滑块；约束数组拼写 contraints 为兼容别名 |
| 两个 Cartographic 类不一致 | 数学和 core 路径转发到同一类；fromDegrees 始终转换弧度 |
| GIS 部分常量 Y 轴朝北 | 统一 ECEF：X 指向 0°E，Y 指向 90°E，Z 向北；已有 Y-up 数据需交换/旋转坐标 |
| 地理瓦片根纬度超出极点 | 根范围为 ±90°纬度，默认 2×1；层数不再使用 32 位位移 |
| GIS 提供器自动 fetch 却不返回结果 | 构造器无隐藏请求；请求方法返回 Promise，可注入 fetch/解码器并支持 AbortSignal |
| 旧 THREE.Geometry / 全局 THREE | `@xort/cga/three` 使用当前 BufferGeometry、addons 和资源释放；安装可选 three peer |

圆弧的零角方向是世界 X 在圆平面上的投影；与法线平行时使用投影后的 Y，正角遵循法线右手方向。旧 `arc1 / arc2` 按给定端点确定实际起角。

实体、IK、GIS 和渲染适配的输入范围与具体用法见[模块指南](./experimental.md)和[网格指南](./meshes.md)。0.1.0 的历史变化保留在[原迁移说明](./migration.md)。
