# 公共 UI 底座

`styles.js` 导出 `SHARED_CSS` 和 `injectSharedStyles(root)`。后者使用
`root.ownerDocument`，可向普通元素或 ShadowRoot 注入样式，并在同一 root 内去重。
有既有 style 时将公共样式前置合入，保留其类名、原 CSS 和 DOM 结构；否则新建 style。
宿主的颜色、字体和圆角变量优先；没有宿主颜色时，使用 `light-dark()` 跟随系统主题。
宿主可通过 `--color-scheme: light` 或 `dark` 指定无颜色变量时的回退主题。
样式只作用于 `.fun-ui` 和 `.fun-ui-*`，不会重设旧面板选择器。

主入口的出游、回忆样式包含 `SHARED_CSS`；家和故事入口在挂载后注入公共样式。
现有面板继续使用原有 DOM、颜色默认值及布局，主入口同时具名导出五个组件工厂。
独立挂载子面板并使用新组件时，应自行调用 `injectSharedStyles(root)`。

组件可直接从 `components.js` 导入，返回 DOM 元素，不自动挂载或请求数据：

- `createCard({ title, subtitle, badge, body, actions, className, doc })`：标题和副标题是文本；
  badge 可为文本或节点；body 可为文本、节点或嵌套数组；actions 可为节点或按钮描述数组。
- `createBadge(text, tone = 'neutral', doc)`：tone 为 neutral、accent、warm、open、danger，未知值回退 neutral。
- `createEmptyState({ icon, title, description, actionLabel, onAction, doc })`：icon 可为文本或节点；
  同时提供按钮文字和回调时才渲染操作按钮。
- `createActionBar(buttons, doc)`：buttons 可含已有按钮节点，或
  `{ label, onClick, disabled, variant, className, ariaLabel }`；variant 为 primary、secondary、ghost、danger。
- `createBanner(text, tone = 'neutral', doc)`：danger 使用 alert，其余使用 status；
  可添加 `.fun-ui-toast` 复用提示样式，组件不处理定时关闭。

不传 doc 时使用 `el` 的全局 document；传 doc 时整棵新建子树使用 `elIn`。
传入的现有节点保持身份与事件处理器；文本不作为 HTML 解析。
徽章可添加 `.fun-ui-chip` 获得胶囊圆角。

验证：`node webui/shared/shared.test.mjs`。
