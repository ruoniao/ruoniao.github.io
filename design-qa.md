# Design QA

## 本轮范围

- 默认入口：`/` 跳转到 `/Article/`，页眉品牌链接同样指向 Article。
- 导航目前只有 `Article`（`_config.yml` 的 `navigation` 中已注释 Knowledge Graph 条目）。
- Knowledge Graph 暂时隐藏：页面仍构建在 `/knowledge-map/`，带 `noindex`，不出现在任何导航或站内链接中；取消 `_config.yml` 中对应注释即可恢复。
- `/Daily/`、`/about-me/` 保留旧地址但不再出现在导航中；`/blog/` 继续跳转到 `/Article/`。
- Article 列表包含全部已发布文章；原来只出现在 Daily 的 `section: notes` 文章（《AI时代，应该写点什么》）现在也归入 Article，文章页的返回链接统一为 Article。

## 视觉方向

- 简洁浅色皮肤：白底、深蓝灰正文、单一蓝色强调色、无衬线系统字体、细浅分隔线、圆角控件与卡片。
- 用 `assets/css/minimal.css` 取代 `assets/css/editorial.css`；`assets/css/personal-mindmap.css` 同步重写。
- Knowledge Graph 分支配色改为低饱和度的蓝、青、琥珀、玫红、紫、绿；一级分支沿用顶部主题色，二级分类按分类分配颜色。
- 保留默认径向图与目录视图的切换，只重做外观、工具栏和详情区样式。

## 验证（本地 Jekyll 构建，Chrome 无头）

- 1440×1024、390×844，以及 320 / 360 / 768 / 1024 / 1280 宽度：无横向溢出，页眉品牌与导航不重叠。
- `/` 跳转到 `/Article/`；导航只有 Article 一项，当前页高亮正确；品牌链接指向 Article；站内不再有指向 `/knowledge-map/` 的导航链接。
- `/knowledge-map/` 直接访问仍返回 200，页面带 `noindex` 与 `Article` 返回导航。
- Article 列表 11 篇（含原 Daily 文章）；文章页的目录、代码块、TOC 锚点、上一篇 / 下一篇导航正常；notes 文章返回链接与高亮均为 Article。
- Knowledge Graph：初始 3/176 个节点，展开 AI 分支 7/176，全部展开 176，全部收起 3；目录视图 175 个节点；目录选择、字号切换、目录栏拖动与键盘调整、缩放 / 拖动画布 / 滚轮缩放、视图切换与刷新后保持视图、localStorage 记忆均正常。
- 桌面与移动端浏览器控制台无错误；跳转到内容的 skip link 是第一项键盘焦点。

## 结论

**passed**
