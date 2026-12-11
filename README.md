# 星图手记 · 个人研究主页

双击 `index.html` 即可浏览。页面、字体回退、图片和点云示例都可以在离线状态下使用。若要在本机通过 HTTP 预览，可以在本目录运行 `python -m http.server 8080 --bind 127.0.0.1`。

## 在 GitHub 上更新

网站通过 GitHub Pages 从 `main` 分支根目录发布，域名为 [tangjh-jt.cv](https://tangjh-jt.cv/)。

打开 [notebook/content.js](notebook/content.js) 编辑资料。可以在 `...NotebookSample.content` 后添加 `profile: { ...NotebookSample.content.profile, name: "你的姓名", intro: "首页简介", bio: "关于我正文" },`，并按需填写 `role`、`location`、`email`。六个板块的内容在同一文件的 `entries` 数组中维护。提交到 `main` 后，GitHub Pages 会重新发布。

## 浏览

- 首页共有八片星云。中央的蟹状星云 M1 以九秒为一轮轻微伸缩。外围七片各沿不同半径和倾角的圆轨道公转，经透视投影呈现近大远小；前后半圈的亮度和遮挡随深度区分。鼠标在星图空白处移动可轻微改变视角，悬停或用键盘选中外围入口会暂停公转。
- 首页默认隐藏轨道线。勾选星图角落的「显示轨道线」即可在公转过程中查看路径，再点一次即可隐藏。
- 各板块的主行星缓慢自转，每条内容对应一颗带独立轨道的行星。它在公转时自转，标签保持水平。点击行星即可阅读正文。「关于我」的六颗行星通往六个板块。研究方向页保留本页各方向的轨道，筛选作用于地图和下方列表，每页最多展示六颗。
- 首页从星空开始。下拉或点「向下浏览」先进入「关于我」，再往下是板块概览。六张板块导航卡片随页面上移，到达视口顶部后停留，手机上可以横向滑动。用 `#browse/profile` 可直达首页的「关于我」，`#browse/projects` 可直达项目概览。板块页底部的前后链接支持上下推页，顶栏动画开关同时控制滚动和页面切换动效。
- 星球地图用固定的地形和编号标记条目。选中地点即可预览摘要，点标题或阅读入口进入正文。地图编号与下方列表一致，研究方向筛选同时作用于两者。「关于我」的地图通往六个板块。浏览器后退会恢复本次浏览的滚动位置和地图选择。
- 板块和条目有独立地址。项目区为 `#projects`，点云实验为 `#projects/atlas-example-cloud-slice`。地址可以收藏，刷新和浏览器前进、后退均可使用。
- 在板块页按左右方向键可切换板块，按 Esc 可返回上一级。点云滑块获得焦点后，方向键用于改变切片高度。
- 顶栏可切换 11 种语言。动画默认跟随设备的「减少动态效果」设置，也可手动暂停。

## 内容与视觉

`notebook/content.js` 接受和原网站相同的 `FIELDNOTES_FILE` 资料。当前展示的 16 个示例来自 `notebook/sample.js`，随示例提供 11 种语言。自填内容在没有预置译文时显示原文。

### 在已有板块添加一条内容

打开 [notebook/content.js](notebook/content.js)，在 `entries` 数组中追加一项并刷新本地页面。例如，在 `...NotebookSample.content.entries,` 下面插入以下项目记录，用自己的标题和正文替换示例文字。

```js
{
  id: "indoor-reconstruction",
  kind: "project",
  title: "室内场景重建",
  summary: "由多视角照片重建室内场景。",
  detail: "这里填写方法、结果和个人贡献。"
},
```

`id` 是条目的唯一标识，也用于详情地址。板块由 `kind` 决定：研究成果用 `study`，研究方向用 `topic`，项目用 `project`，工作用 `work`，社会活动用 `social`，兴趣用 `interest`。研究方向可另填 `track`（`ai`、`vision`、`embodied` 或 `neuro`）。网站会分配已有的行星外观，并同时生成公转圈、地图标记、列表项和详情入口。

`data.js` 保留原始星系配置与原型示例。板块的行星类型与星图入口的基础尺寸取自 `sectors`。实际展示的姓名、条目和简介取自手记资料。原型中虚构的个人履历留在参考数据里。

`orbit.js` 管理星空、星云公转和镜头。`main.js` 的 `clouds` 将星云影像、目录编号和署名与各入口对应。八张 ESA/Hubble 观测照片已缩放并转换为本地 `art/nebula-*.webp`，显示时使用渐隐边缘；首页概览末尾可展开完整署名及原图链接。[ESA/Hubble 影像使用说明](https://esahubble.org/copyright/)

「关于我」的中心是单独显示的岩质月球，「研究成果」是金色沙丘，「工作经历」是熔岩行星，「兴趣爱好」是赤岩行星。分栏内的球面纹理绕轴转动，星环保持原有倾角。`art/spin-*.mp4` 是从原画生成的本地无声循环，受顶栏动画开关控制。`tools/bake-planet-spins.py` 可用 Pillow、NumPy、OpenCV 和 imageio-ffmpeg 重新生成这些素材。

星空图片与研究配图来自本地网站的 `art/`，`art/cloud-slice.webp` 是从点云演示渲染的预览。样式位于 `style.css`。
