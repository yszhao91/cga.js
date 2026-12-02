# 集合和数组

- [分类、去重与扁平化](./playground.html#array-utilities)：通用数组函数与历史 ArrayObject。
- [扁平向量数组](./playground.html#packed-vectors)：支持 2/3/4 分量，注意区分点索引与分量索引。
- [路径里程与采样](./playground.html#path-mileage)：Path 负责维护长度缓存。

新代码优先使用原生数组；需要几何集合语义时使用 Polyline、Polygon、Shape 或 Path。
