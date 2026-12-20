# 环境素材与代码

scenery-data.js 将以下 Poly Haven 原始 HDR 和 JPEG 文件以 Base64 嵌入，便于从本地文件直接启动。所有源文件已对照下载清单校验。环境素材采用 [Poly Haven CC0 授权](https://polyhaven.com/license)。

- [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) · 2K HDR
- [Kloppenheim 06 (Pure Sky)](https://polyhaven.com/a/kloppenheim_06_puresky) · 2K HDR
- [Aerial Asphalt 01](https://polyhaven.com/a/aerial_asphalt_01) · 1K 漫反射与 OpenGL 法线
- [Rock Boulder Dry](https://polyhaven.com/a/rock_boulder_dry) · 1K 漫反射与 OpenGL 法线
- [Snow 02](https://polyhaven.com/a/snow_02) · 1K 漫反射与 OpenGL 法线
- [Forest Ground 04](https://polyhaven.com/a/forest_ground_04) · 1K 漫反射与 OpenGL 法线

sky-reader.js 从 Three.js r160 RGBELoader 改写为离线脚本。代码许可见 THREE-LICENSE.txt。法拉利模型单独标注于 MODEL-CREDITS.md。

## 本地高清材质

极致和超清按场景加载 hd-*.js。含以上四组地表和 [Concrete Wall 007](https://polyhaven.com/a/concrete_wall_007) 的 2K 漫反射与 OpenGL 法线 JPEG。原始图像来自 [Poly Haven](https://polyhaven.com/license)，使用 CC0 授权，下载时逐个比对了资源清单中的 MD5。

## 上海夜景

pudong-night.js 收录 DvTor8303 拍摄的 [浦东夜景](https://commons.wikimedia.org/wiki/File:Pudong_skyline_at_night_from_Huangpu_River_20260417_(1).jpg)（Wikimedia Commons，CC0，3840 像素宽），用于天际线、幕墙和水面。

## 上海建筑模型和实拍立面

shanghai-assets.js 内的模型和图片可离线使用。材质按 walls 数组从 0 开始编号。照片选取局部，进行透视校正、缩放、JPEG 编码和 UV 映射。每份改编图片按下表对应的原许可发布。

| 素材 | 原作和作者 | 许可 |
| --- | --- | --- |
| 上海中心网格 | [Shanghai Tower](https://commons.wikimedia.org/wiki/File:Shanghai_Tower.stl)，Microsoft | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 0、7 | [East Nanjing Road at night, Shanghai](https://commons.wikimedia.org/wiki/File:East_Nanjing_Road_at_night,_Shanghai.jpg)，EditQ | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 1、5、8 | [The Bund at Night](https://commons.wikimedia.org/wiki/File:The_Bund_at_Night.png)，Maple Doctor | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 2 | [2024-Apr Shanghai East Nanjing Road at night 01](https://commons.wikimedia.org/wiki/File:2024-Apr_Shanghai_East_Nanjing_Road_at_night_01.jpg)，Chainwit. | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 3、4、6 | [Pudong skyline at night from Huangpu River 20260417 (1)](https://commons.wikimedia.org/wiki/File:Pudong_skyline_at_night_from_Huangpu_River_20260417_(1).jpg)，DvTor8303 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |

上海中心保留原模型的 26,896 个三角形，转换坐标轴和比例、合并重复顶点、量化坐标并添加环形 UV、夜景材质和灯带。其他街区沿用 OpenStreetMap 建筑轮廓，按建筑类型复用立面。模型比例、灯饰及纹理位置经过游戏化调整。

## 陆家嘴地标网格

landmarks-data.js 保存离线索引网格。以下两件 Polyfork 作品按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用。GLB 转换为量化顶点与索引，烘焙明暗，调整场景尺度和方向，换用夜间窗景与灯带。两者均为风格化近似模型。

- 东方明珠采用 Polyfork 的 [Tripod Three-Sphere Broadcast Tower](https://polyfork.dev/asset/tripod-three-sphere-broadcast-d1193b)，3,660 个三角形。
- 上海环球金融中心采用 Polyfork 的 [Trapezoidal Sky-Portal Glass Supertall Tower](https://polyfork.dev/asset/trapezoidal-sky-portal-glass-c4978e)，2,454 个三角形。
- 金茂大厦为本项目自制的 12,384 三角形近似网格，建筑形态参考设计单位 [SOM 的项目资料](https://www.som.com/projects/jin-mao-tower/)，未使用第三方金茂模型。
