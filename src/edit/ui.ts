// 编辑器界面文案：只做 zh-CN + en 两种（主站固定文案的 10 语言机制是另一套，不在这里）。
// 编辑器是工具，界面语言与站点发布语言解耦：顶部切换 + localStorage 记住。
// schema v2 表单形态：你 / 链接 / 作品 / 更多设置，键数较 v1 大约砍半。
export type EditorLang = "zh-CN" | "en";

export interface EditorUI {
  // —— 顶栏 / 操作 ——
  heading: string;
  intro: string;
  form: string;
  preview: string;
  example: string;
  exampleHint: string;
  previewHint: string;
  needsName: string;
  nextStep: string;
  pTitle: string;
  pAvatar: string;
  avatarHint: string;
  pLinkLabel: string;
  pLinkUrl: string;
  styleGroup: string;
  siteGroup: string;
  repoGroup: string;
  repoHint: string;
  staleHint: string;
  statsGroup: string;
  statHint: string;
  pending: string;
  lineCount: string;
  home: string;
  clearConfirm: string;
  wordmark: string;
  langZh: string;
  langEn: string;
  copyYaml: string;
  copied: string;
  copyFailed: string;
  download: string;
  downloadShort: string;
  openSite: string;
  draftRestored: string;
  draftClear: string;
  draftDiscarded: string;
  draftRestore: string;
  replaceConfirm: string;
  // —— 导入 ——
  loadCurrent: string;
  uploadFile: string;
  uploadFailed: string;
  pasteHint: string;
  exportHint: string;
  yamlAria: string;
  importThis: string;
  discardDraft: string;
  draftUnimported: string;
  importFailed: string;
  // —— 校验 ——
  validationPrefix: string;
  urlInvalid: string;
  numberInvalid: string;
  linkMissingLabel: string;
  linkMissingUrl: string;
  workMissingName: string;
  statMissingLabel: string;
  statMissingValue: string;
  // —— 残留横幅 ——
  residueTitle: string;
  residueGithub: string;
  residueUrl: string;
  residueName: string;
  residueFooter: string;
  residueEnYaml: string;
  // —— 分组标题 ——
  groupYou: string;
  groupLinks: string;
  groupWorks: string;
  groupMore: string;
  moreHint: string;
  // —— 你 ——
  fName: string;
  pName: string;
  fTitle: string;
  fIntro: string;
  pIntro: string;
  fAvatar: string;
  // —— 链接 ——
  fLinkLabel: string;
  fLinkUrl: string;
  addLink: string;
  emptyLinks: string;
  // —— 作品 ——
  fWorkName: string;
  pWorkName: string;
  fWorkDesc: string;
  fWorkLink: string;
  fWorkStar: string;
  workMore: string;
  fWorkSource: string;
  fWorkImage: string;
  fWorkDate: string;
  fWorkVia: string;
  fWorkGroup: string;
  addWork: string;
  emptyWorks: string;
  // —— 数据（更多设置内）——
  fStatLabel: string;
  fStatValue: string;
  addStat: string;
  // —— 更多设置的其余字段 ——
  fUrl: string;
  fUrlPlaceholder: string;
  fColor: string;
  fTheme: string;
  fAppearance: string;
  fOpensource: string;
  fOpensourceSince: string;
  fStarLine: string;
  fOpensourceMax: string;
  optThemeDefault: string;
  optApDefault: string;
  optApAuto: string;
  optApLight: string;
  optApDark: string;
  fFooter: string;
  fMark: string;
  fLang: string;
  fLangPlaceholder: string;
  // —— 通用增删移 ——
  remove: string;
  removeLinkConfirm: string;
  removeWorkConfirm: string;
  removeStatConfirm: string;
  moveUp: string;
  moveDown: string;
}

const zh: EditorUI = {
  heading: "制作你的主页",
  intro: "先填名字，再添加链接和作品。只有名字必填。",
  form: "填写",
  preview: "主页预览",
  example: "本站示例",
  exampleHint: "当前显示本站示例。填写后会换成你的内容，示例不会导出。",
  previewHint: "预览展示个人资料和作品。新图片、GitHub 数据和开源项目会在构建时更新。",
  needsName: "请先填写名字。",
  nextStep: "如何发布",
  pTitle: "例如，独立开发者",
  pAvatar: "/avatar.jpg 或图片网址",
  avatarHint: "留空时，构建会从你添加的 GitHub 链接获取头像。",
  pLinkLabel: "例如，博客",
  pLinkUrl: "https://example.com",
  styleGroup: "主题与外观",
  siteGroup: "站点信息",
  repoGroup: "开源项目",
  repoHint: "超过置顶线的仓库全部展示，按星数排序。其余按最近一次人工提交排序，必要时会补齐最后一行。",
  staleHint: "YAML 还有未导入的修改，当前预览显示表单内容。",
  statsGroup: "个人数据",
  statHint: "支持数字或文字，填「自动」可显示 GitHub 总星数。",
  pending: "未导入",
  lineCount: "{n} 行",
  home: "返回主页",
  clearConfirm: "清空表单和本机草稿？此操作无法撤销。",
  wordmark: "排版台",
  langZh: "中文",
  langEn: "EN",
  copyYaml: "复制 YAML",
  copied: "已复制",
  copyFailed: "复制失败，请改用「下载 projects.yaml」。",
  download: "下载 projects.yaml",
  downloadShort: "下载",
  openSite: "打开你的站看看",
  draftRestored: "已恢复上次编辑的内容。",
  draftClear: "清空草稿",
  draftDiscarded: "你改动了表单。之前未导入的 YAML 可以恢复。",
  draftRestore: "恢复 YAML",
  replaceConfirm: "载入会替换你正在填写的内容，继续？",
  loadCurrent: "载入本站配置",
  uploadFile: "导入 YAML 文件",
  uploadFailed: "无法读取该文件，请重新选择。",
  pasteHint: "粘贴或修改 YAML 后，点击「导入这段 YAML」同步到表单。支持 .yaml 和 .yml 文件。",
  exportHint: "下载或复制 YAML，替换仓库中的 src/data/projects.yaml 并提交。",
  yamlAria: "YAML 校样，可直接改文字再点「导入这段 YAML」",
  importThis: "导入这段 YAML",
  discardDraft: "放弃修改",
  draftUnimported: "YAML 有未导入的修改。请先导入或放弃修改，再复制或下载。",
  importFailed: "这个 YAML 读不进来：",
  validationPrefix: "暂时无法导出。",
  urlInvalid: "网址要写完整地址，以 https:// 开头，例如 https://你的用户名.github.io",
  numberInvalid: "「{field}」要填不小于 0 的数字。",
  linkMissingLabel: "第 {n} 条链接缺少标签",
  linkMissingUrl: "第 {n} 条链接缺少网址",
  workMissingName: "第 {n} 条作品缺少名字",
  statMissingLabel: "第 {n} 条数据缺少标签",
  statMissingValue: "第 {n} 条数据缺少值",
  residueTitle: "请检查这些模板内容",
  residueGithub: "链接里的 GitHub 还是模板作者的（rockbenben），记得换成你自己的。",
  residueUrl: "网址还是模板作者的（me.newzone.top），记得换成你自己的。",
  residueName: "名字还是模板作者的（Benson），记得改成你的。",
  residueFooter: "页脚还带着模板作者的落款（rockbenben），记得改成你自己的或删掉。",
  residueEnYaml: "你的英文页还是模板作者的内容。这条要到仓库里改（src/data/projects.en.yaml，改成你的翻译或删掉），不影响你现在填表。",
  groupYou: "个人资料",
  groupLinks: "个人链接",
  groupWorks: "作品",
  groupMore: "更多设置",
  moreHint: "可选。调整配色、站点信息、统计和开源项目。",
  fName: "名字（必填）",
  pName: "例如，林小满",
  fTitle: "头衔",
  fIntro: "个人介绍",
  pIntro: "介绍一下你在做什么，或者最近关注的事。",
  fAvatar: "头像",
  fLinkLabel: "显示文字",
  fLinkUrl: "链接地址",
  addLink: "添加链接",
  emptyLinks: "可以添加 GitHub、博客或邮箱。第一个链接会显示为主按钮。",
  fWorkName: "作品名称（必填）",
  pWorkName: "作品名字",
  fWorkDesc: "一句话介绍",
  fWorkLink: "作品链接",
  fWorkStar: "设为代表作",
  workMore: "更多字段（源码 / 图 / 日期 / 出处 / 分类）",
  fWorkSource: "源码（第二个链接，如仓库地址）",
  fWorkImage: "图（缩略图；留空自动抓链接页的封面）",
  fWorkDate: "日期（原样显示，如 2026-05）",
  fWorkVia: "出处（发表在哪，如《少数派》/ B站）",
  fWorkGroup: "分类（同分类自动归组；留空=单一列表）",
  addWork: "添加作品",
  emptyWorks: "展示项目、文章或视频。勾选「设为代表作」可在主页优先展示。",
  fStatLabel: "标签",
  fStatValue: "数值或文字",
  addStat: "添加数据",
  fUrl: "网址（你的站点地址）",
  fUrlPlaceholder: "https://你的用户名.github.io",
  fColor: "强调色（如 #c8402e）",
  fTheme: "主题（整套配色）",
  fAppearance: "外观（明暗）",
  fOpensource: "最低星数（留空隐藏开源项目）",
  fOpensourceSince: "起始月份（之后创建的仓库不受最低星数限制）",
  fStarLine: "置顶星标线（默认 30）",
  fOpensourceMax: "其他项目上限（留空不限，填 0 只显示置顶项目）",
  optThemeDefault: "朱砂（默认）",
  optApDefault: "默认",
  optApAuto: "自动（跟随系统）",
  optApLight: "亮",
  optApDark: "暗",
  fFooter: "页脚（支持 <a> 链接）",
  fMark: "顶栏标记",
  fLang: "主页语言",
  fLangPlaceholder: "中文 / English / 日本語 …",
  remove: "删除",
  removeLinkConfirm: "删除链接「{name}」？",
  removeWorkConfirm: "删除作品「{name}」？",
  removeStatConfirm: "删除数据「{name}」？",
  moveUp: "上移",
  moveDown: "下移",
};

const en: EditorUI = {
  heading: "Build your homepage",
  intro: "Start with your name. Links, projects and everything else are optional.",
  form: "Edit",
  preview: "Preview",
  example: "Site example",
  exampleHint: "Start typing to preview your page. This example is not exported.",
  previewHint: "Preview your profile and work here. New images, GitHub stats and repositories update at build time.",
  needsName: "Enter your name to continue.",
  nextStep: "How to publish",
  pTitle: "e.g. Independent developer",
  pAvatar: "/avatar.jpg or an image URL",
  avatarHint: "Leave blank to use the avatar from your GitHub link at build time.",
  pLinkLabel: "e.g. Blog",
  pLinkUrl: "https://example.com",
  styleGroup: "Theme and appearance",
  siteGroup: "Site details",
  repoGroup: "Open source",
  repoHint: "Repositories above the threshold are pinned by star count. Others follow the latest human commit, with extras to fill the last row.",
  staleHint: "The preview shows the form. Import your YAML changes to see them here.",
  statsGroup: "Stats",
  statHint: "Use a number or text. Enter “auto” to show GitHub stars.",
  pending: "Not imported",
  lineCount: "{n} lines",
  home: "Back to home",
  clearConfirm: "Clear the form and the saved draft on this device? This cannot be undone.",
  wordmark: "Editor",
  langZh: "中文",
  langEn: "EN",
  copyYaml: "Copy YAML",
  copied: "Copied",
  copyFailed: "Copy failed. Use “Download projects.yaml” instead.",
  download: "Download projects.yaml",
  downloadShort: "Download",
  openSite: "Open your site",
  draftRestored: "Restored your last edit.",
  draftClear: "Clear draft",
  draftDiscarded: "You edited the form. You can restore the previous YAML changes.",
  draftRestore: "Restore YAML",
  replaceConfirm: "Loading this will replace what you've filled in. Continue?",
  loadCurrent: "Load current site",
  uploadFile: "Import YAML file",
  uploadFailed: "The file could not be read. Select it again.",
  pasteHint: "Paste or edit YAML, then select “Import this YAML” to update the form. Files can end in .yaml or .yml.",
  exportHint: "Download or copy the YAML, replace src/data/projects.yaml in your repository and commit the change.",
  yamlAria: 'YAML proof. Edit the text here, then click "Import this YAML".',
  importThis: "Import this YAML",
  discardDraft: "Discard changes",
  draftUnimported: "Import or discard your YAML changes before copying or downloading.",
  importFailed: "Couldn't read this YAML: ",
  validationPrefix: "Cannot export yet. ",
  urlInvalid: "The URL must be a full address starting with https://, e.g. https://your-username.github.io",
  numberInvalid: "Enter a number of 0 or greater for “{field}”.",
  linkMissingLabel: "Link {n} is missing a label",
  linkMissingUrl: "Link {n} is missing a URL",
  workMissingName: "Work {n} is missing a name",
  statMissingLabel: "Stat {n} is missing a label",
  statMissingValue: "Stat {n} is missing a value",
  residueTitle: "Check these template details",
  residueGithub: "The GitHub link is still the template author's (rockbenben) — use your own.",
  residueUrl: "The site URL is still the template author's (me.newzone.top) — use your own.",
  residueName: "The name is still the template author's (Benson) — change it to yours.",
  residueFooter: "The footer still carries the template author's sign-off (rockbenben) — change or remove it.",
  residueEnYaml: "Your English page still shows the template author's content. Fix it in the repo (src/data/projects.en.yaml — replace it with your translation, or delete the file); it won't stop you from filling out this form now.",
  groupYou: "Profile",
  groupLinks: "Links",
  groupWorks: "Projects",
  groupMore: "More settings",
  moreHint: "Optional. Set colors, site details, stats and open source projects.",
  fName: "Name (required)",
  pName: "e.g. Alex Chen",
  fTitle: "Title",
  fIntro: "Bio",
  pIntro: "What do you work on? What interests you?",
  fAvatar: "Avatar",
  fLinkLabel: "Label",
  fLinkUrl: "URL",
  addLink: "Add link",
  emptyLinks: "Add your GitHub, blog or email. The first link is the primary button.",
  fWorkName: "Project name (required)",
  pWorkName: "Work name",
  fWorkDesc: "One-line intro",
  fWorkLink: "Project URL",
  fWorkStar: "Feature this project",
  workMore: "More fields (source / image / date / via / category)",
  fWorkSource: "Source (a second link, e.g. the repo)",
  fWorkImage: "Image (thumbnail; auto-fetched from the link if blank)",
  fWorkDate: "Date (shown as-is, e.g. 2026-05)",
  fWorkVia: "Via (where it was published)",
  fWorkGroup: "Category (same category groups together; blank = single list)",
  addWork: "Add project",
  emptyWorks: "Share a project, article or video. Select “Feature this project” to show it first.",
  fStatLabel: "Label",
  fStatValue: "Value",
  addStat: "Add stat",
  fUrl: "URL (your site's address)",
  fUrlPlaceholder: "https://your-username.github.io",
  fColor: "Accent color (e.g. #c8402e)",
  fTheme: "Theme (full palette)",
  fAppearance: "Appearance (light/dark)",
  fOpensource: "Minimum stars (blank hides open source projects)",
  fOpensourceSince: "Include all repositories created since this month",
  fStarLine: "Star threshold for pinned projects (default 30)",
  fOpensourceMax: "Other projects (blank for all, 0 for pinned only)",
  optThemeDefault: "Cinnabar (default)",
  optApDefault: "Default",
  optApAuto: "Auto (follow system)",
  optApLight: "Light",
  optApDark: "Dark",
  fFooter: "Footer (supports <a> links)",
  fMark: "Top bar label",
  fLang: "Homepage language",
  fLangPlaceholder: "中文 / English / 日本語 …",
  remove: "Remove",
  removeLinkConfirm: "Delete link “{name}”?",
  removeWorkConfirm: "Delete work “{name}”?",
  removeStatConfirm: "Delete stat “{name}”?",
  moveUp: "Move up",
  moveDown: "Move down",
};

export const EDITOR_STRINGS: Record<EditorLang, EditorUI> = { "zh-CN": zh, en };

/** 由主文件语言定编辑器默认界面语言：zh 开头 → zh-CN，其余/缺失 → en */
export function resolveEditorLang(siteLang?: string): EditorLang {
  return siteLang && /^zh/i.test(siteLang) ? "zh-CN" : "en";
}
