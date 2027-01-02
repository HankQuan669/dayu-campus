# 《回家》校园画笺

[挑一幅画](https://dayucampus.github.io/dayu-campus/postcards/)　·　[十二景明信片](https://dayucampus.github.io/dayu-campus/postcards/cards.pdf)　·　[开放素材](https://dayucampus.github.io/dayu-campus/resources/)　·　[回到校园](https://dayucampus.github.io/dayu-campus/)

## 这些画怎么用

《回家》两册里，O01 至 O132 取自老校区，N01 至 N124 取自新校区。画稿以漫游取景为蓝本，借助图像生成工具绘制。窗外的景色、楼内的隔间、校外的街角都还值得再去看看。标为“入口参照”或“楼外参照”的画，帮你找到那栋楼。室内格局要等校友的照片和手绘来补。

用点号、楼名或拍摄任务名搜画。点开能看大图和取景依据。翻面写几句话，可以保存纸背图片或和卡片一同打印。文字留在当前页面，关掉页面就会清空，下载的 GLB 里没有这些字。点 “＋” 选画，一张做明信片，两张或四张夹在棉线上，三张配信箱托架。进入排版后可用左箭头调换位置，拖动模型看背面。下载的 GLB 自带贴图，三维软件可直接导入。

三个校门的信箱下方都放了明信片。走近点纸片，或进信箱选「明信片」。可翻到背面换一句话，保存当前一面。字只留在打开的页面，关掉页面前记得存图。写给校友的公开来信仍用「写寄语」。

## 下载与打印

- [画稿包](https://github.com/DayuCampus/dayu-campus/releases/latest/download/dayu-postcards.zip)里的 art 有 256 幅取景画，notes 有 24 幅小品和 4 幅跨栏插画。papers 另收两册封面、丽泽楼和课桌上的相机四幅无字原画。catalog.json 记录点号、册页、参照类别和各幅原图的 SHA-256。预览页 index.html 可以离线查图。离线排版时，十二景可以直接用。其他画请按提示选一次解压后的 art 文件夹，浏览器就能在本机读取。
- [模型包](https://github.com/DayuCampus/dayu-campus/releases/latest/download/dayu-card-models.zip)的 cards 目录里，每幅取景画都有同名 GLB。examples 另有单张、双夹、四夹和两校区的信箱托架。把模型拖进编辑器就能用。选「本机换画」可以自己装入 1 至 4 幅 JPG 或 PNG。相片及其元数据会留在导出的模型里，分享前请检查隐私。
- cards.pdf 是十二景印刷版。A4 纸横向，选「实际大小」和「短边翻转」，关闭页眉页脚。每两页是一张纸的正反面，纸背已按左右反排。先试印第 1 至 2 页，透光看两面的 O01 是否在同一张卡上。沿外缘的小短线对齐裁开，成品约 140 × 96 毫米。自行选图打印时同样设置。

## 在模型里换画

坐标单位为米。正面朝 +Z，+Y 向上，单张卡纸原点在纸的中心。纸张宽 0.14 米，高 0.096 米。每张画各有一块独立的平面和贴图。节点 extras.slot 从 0 开始，extras.artwork 对应图号。修改这一块的颜色贴图就能换画。与画框比例不同时，在局部 X 或 Y 方向等比留白，保持原图不变。

每个托架的安装位取自 examples/postcards.json 的 locations。先载入对应校区，再把托架放在 x、y、z，绕 +Y 转 yaw 弧度。完整校园 GLB 含现有托架。替换前，先在对象树里找到「校友信箱 · 明信片托架」。

## 在项目中更新

原稿在 docs/postcards/art、docs/postcards/notes 和 docs/postcards/papers。点号、地点、标题、章节、取景依据和原册页见 source/postcards/subjects.json。十二景及六张信箱画由 edition.json 指定。重画时沿用点号，同步核对取景依据、标题和出处。换了信箱画，用同一份校订画稿导出一张等比例、宽约 704 像素的 WebP，在 source 目录运行以下命令。此例更新第一张。

```sh
node postcards/miniature.cjs O01 path/to/O01.webp
npm run resources
npm run postcards
npm run test:resources
npm run test:postcards
```

需要在电脑上直接双击打开全部画稿时，可在生成画笺后运行 `node postcards/portable.cjs`。`outputs/distribution/dayu-postcards.html` 内含所有画稿、装帧模板和印刷 PDF，断网也能换画或导出模型。单文件较大，手机上可优先使用[在线选画](https://dayucampus.github.io/dayu-campus/postcards/)。

变动涉及信箱托架或信箱小图时，按仓库说明重新构建漫游并导出校园模型。画稿、手册和网页共享点号。私人照片不会因为在浏览器中试排而进入公开素材。

## 署名

大余中学 · 双校区漫游，JelsonWang、HankQuan669、Simuluv 及项目贡献者，[项目主页](https://github.com/DayuCampus/dayu-campus)。原创画稿与模型采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.zh-hans)，改编请注明变化。代码采用 MIT。校徽、校名题字、实物标识和第三方作品的原有权利见 [许可说明](https://github.com/DayuCampus/dayu-campus/blob/main/LICENSE-ASSETS.md)。
