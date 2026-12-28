# 大余中学 · 老校区增补版（基于 [JelsonWang/dayu-campus](https://github.com/JelsonWang/dayu-campus)）

## [进入校园漫游 →](https://hankquan669.github.io/dayu-campus/)

手机和电脑都能直接在浏览器里进入增补版，无需下载。首次进入会先制作纪念校牌，之后会自动读取本机保存的校牌。

我借用 [JelsonWang/dayu-campus](https://github.com/JelsonWang/dayu-campus) 的源码和模型，结合实拍照片、卫星影像和校园回忆，改进了大余中学老校区的部分场景。

按 J 看 92 个取景点，按 M 打开校园地图。电脑用 WASD 移动，手机用左侧摇杆移动、右侧滑动转向。在「操作」里可把移动速度调到 1～2 倍，默认 1.3 倍，每次调节 0.1 倍。浏览器会记住设置，自动导览单独调速。

[![点击进入校园漫游。图为车棚、楼后小路、弯道景石和食堂南门](preview/yard.jpg)](https://hankquan669.github.io/dayu-campus/)

## 老校区改动

- 食堂南门外的车道沿车棚弯向东门。车棚延伸到萤竹楼和梅国楼背后，靠墙只留一条约两米宽的步行过道。
- 调整了食堂内的东侧档口、卷帘门和桌椅过道，补充了图书馆、丽泽楼的柱廊和树下景石。
- 丽泽楼一楼的三道拱门两侧恢复白色实墙和深灰墙裙，两个梯口在穿堂两侧相对，从中间向左右上楼。第一跑紧挨一楼走廊，走廊一侧只设扶手。转过平台，沿第二跑上到二楼。二楼以上保留原有双跑楼梯。首层踏步数和转角位置按空间估算。
- 从南门沿中轴穿过图书馆、丽泽楼和宿舍院门，可以走到最后一栋宿舍。宿舍院墙为实心墙，院门和穿堂沿用教学楼中间的单个圆拱，尺寸按回忆估算。
- 根据卫星图调整了三排宿舍的间距。蓝顶小屋东边的围墙接到食堂西南角，西边的路口敞开。小屋临路有两扇窗，西侧有一扇窗和一扇门，尺寸为估算。
- 田径场、乒乓球区和篮球场在同一高度，比校道低一米。修正了四级台阶、弯坡和田径场旁的舞台。
- 补充了两座校门、宿舍围墙、水城古城墙、章水河岸及周边建筑。树木位置、景石间距、舞台尺寸和远山轮廓为估算。

![沿中轴从宿舍院门看向最后一栋宿舍](preview/dorm.jpg)

[丽泽楼正面与双梯](preview/lize.jpg)　·　[从南门和宿舍两端核对中轴](preview/axis.jpg)　·　[查看蓝顶小屋和宿舍间距](preview/bluehouse.jpg)

参考了[校庆相册](https://www.meipian.cn/4wzeleq9)、[校园图集](https://www.meipian.cn/563uzcws)、[东门附近的现场照片](https://www.meipian.cn/5p7dj4z8)、[历史影像](https://www.meipian.cn/4d19pvaj)和[老校区航拍](https://www.bilibili.com/video/BV1mJ41157Eq/)。

## 本地构建

安装 Node.js 和 Chrome，在项目目录执行以下命令。

```sh
cd source
npm ci
npm run build
```

输出目录为 `outputs/`。`大余中学·双校区漫游3.0.html` 是正式版。`老校区·快速检查.html` 供本地检查模型使用，直接进入校园，不办理校牌。修改模型后可用 `npm run build:all` 更新缩略图、影像对照和楼距图。

增补版由 GitHub Pages 从 `gh-pages` 分支的根目录发布。更新时将正式版同步到 `main` 分支的 `preview/dayu-campus.html` 和 `gh-pages` 分支的 `index.html`。`docs/` 保留[原作发布页](https://jelsonwang.github.io/dayu-campus/)。

## 署名与许可

原作《大余中学 · 双校区漫游》的主要作者为 [JelsonWang](https://github.com/JelsonWang/dayu-campus)。本仓库是原项目的 Fork，改动见上文。程序源代码遵循 [MIT](LICENSE) 许可。原作模型和渲染图遵循 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.zh-hans) 许可，适用范围和例外见[素材许可说明](LICENSE-ASSETS.md)。
