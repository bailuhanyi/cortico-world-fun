// webui/ui-text.js
var ZH = {
  storyWrite: "编写故事",
  storyEditorExpand: "展开",
  storyEditorCollapse: "收起",
  storyEditorDirty: "有未保存修改",
  storyEmptyTitle: "还没有故事",
  storyEmptyBody: "点「编写故事」写第一篇。可使用作者表单或完整 JSON，保留 v1/v2 校验、隔离试玩与只读预览。",
  storyEdit: "编辑",
  storyEditing: "正在编辑",
  storyEditLoading: "正在读取编辑草稿…",
  storyEditLoaded: "完整故事已载入高级 JSON 编辑器；所有节点和扩展字段均保留。",
  storyEditRetained: "已恢复未保存的编辑草稿。",
  storyEditChanged: "读取期间草稿已修改；保留当前内容，请再次点击编辑。",
  storyNewJson: "新建 JSON 草稿",
  storyNewJsonReady: "已切回新建 JSON 草稿；其他故事的编辑草稿仍保留在本面板中。",
  storyDraftHint: "新建表单与完整 JSON 草稿分别保留在当前面板中；收起、刷新列表、预览或失败不会清空。关闭面板前请保存或复制草稿。",
  storyEditorTitle: "编写故事",
  storySimpleForm: "新建故事表单",
  storyJsonEditor: "高级编辑 · 查看或粘贴完整 JSON",
  storySaved: "已保存故事包",
  storyGroupWork: "作品信息",
  storyGroupStart: "故事起点",
  storyGroupBranches: "分支选项",
  storyGroupTiming: "触发时段（可选）",
  storyGroupProgress: (done, total) => `${done}/${total} 已填写`,
  storyGroupOptional: "可选设置",
  settingsTab: "设置",
  settingsTitle: "高级设置",
  settingsIntro: "主持方式和剧情图片来源在这里选择。宿主默认模式不会加载或显示外接密钥；外接接口与本机 ComfyUI 的设置仅在对应模式展开。",
  settingsPartElsewhere: "其他高级选项",
  settingsElsewhereTitle: "更多故事设置",
  settingsWhereLength: "故事长度、文字通道、作者工具与自动游玩上限可在「配置 → 从0开始的肥鱼大冒险」的高级项调整。",
  settingsWhereArtwork: "本地插画：「地点册 → 本地插画」；换浏览器或清缓存会没有，重新导入即可。",
  settingsElsewhereNote: "标有「高级」的配置项仍在配置页；地点、住所与画风：「地点册」；场所与故事分支：「故事工坊」。",
  settingsKeyTitle: "文本主持密钥",
  settingsKeySummary: "仅外接接口模式使用；API Key 只存本机 DPAPI 密文。",
  settingsKeyHint: "地址与模型名按你的兼容接口填写；API Key 不写入配置或故事数据，只存本机 DPAPI 密文。切换到宿主默认后，本机密钥不会被读取。",
  settingsDmMode: "主持方式",
  settingsDmHost: "宿主默认（推荐）",
  settingsDmExternal: "外接接口",
  settingsDmUrl: "接口地址（HTTP(S)）",
  settingsDmModel: "模型名（可留空）",
  settingsDmTest: "测试连接",
  settingsDmTesting: "正在测试外接接口…",
  settingsDmTestSuccess: "外接接口连接成功。",
  settingsDmTestFailure: "外接接口测试失败；请检查设置后重试。",
  settingsImageMode: "剧情图片来源",
  settingsImageSourceOff: "关闭",
  settingsImageSourceDelegate: "委派给生图工作室",
  settingsImageSourceDirect: "本机 ComfyUI 直连",
  settingsImageUrl: "ComfyUI loopback 根地址",
  settingsImageManualTitle: "直连出图",
  settingsImageManualSummary: "只在图片来源是本机 ComfyUI 时出现。",
  settingsImageManualHint: "手动生成当前场景的一张图。委派来源不需要这一块：自动准备配图就够了。",
  storyImageManual: "生成当前场景图片",
  settingsAutoImage: "自动配图",
  settingsAutoImageHint: "出游中、且总闸开着，才会自动准备委派参数。",
  settingsAutoImageMasterOff: "剧情图片已关闭：在「剧情图片来源」中选择委派或本机直连即可开启。",
  settingsAutoImageNoTrip: "有进行中的行程时才能自动准备配图。",
  settingsAutoImageOn: "自动配图已打开：每到新的一处会准备参数。",
  settingsAutoImageOff: "自动配图已关闭。",
  settingsAutoImageFailed: "没保存成功，已恢复原来的设置。",
  storyDmHelpSummary: "查看密钥保存说明",
  storyImageHelpSummary: "查看直连与失败处理",
  storyImageOff: "已关闭",
  storyImageOn: "已开启",
  storyDmApiKey: "API Key",
  storyDmApiSaved: "已保存",
  storyDmApiUnset: "未设置",
  storyDmApiPending: "已输入，尚未保存",
  storyDmApiClear: "清除密钥",
  storyDmApiHint: "使用 OpenAI 兼容 POST /chat/completions。密钥只在本机用 Windows DPAPI CurrentUser 加密保存，不交给宿主或其他插件，也不写进普通配置。换机器或重装需重填，随时可以清除。主持超时或失败会回退宿主一次并明确提示，手动游玩始终可用。",
  storyDmApiUnsupported: "此机器不支持私密密钥存储；当前仅 Windows 支持本机 DPAPI 加密。可以切回宿主默认主持。",
  storyImageTitle: "剧情图片生成",
  storyImageWorkflowTitle: "自定义工作流（可选）",
  storyImageWorkflowLabel: "工作流 JSON（留空用内置）",
  storyImageWorkflowPlaceholder: '{\n  "1": { "class_type": "CheckpointLoaderSimple", "inputs": { "ckpt_name": "your.safetensors" } },\n  "2": { "class_type": "CLIPTextEncode", "inputs": { "text": "{{prompt}}", "clip": ["1", 0] } }\n}',
  storyImageWorkflowSummary: "贴 ComfyUI 的 API 格式 JSON，用 {{prompt}} 标出提示词；只对直连本机 ComfyUI 生效。",
  storyImageWorkflowHint: "怎么导出：在 ComfyUI 里搭好工作流 → 菜单「Save (API Format)」→ 把整段 JSON 贴进来。把你的正向提示词那段文字换成 {{prompt}}（必填），想固定种子就写 {{seed}}（不写则每次自动随机，免得 ComfyUI 缓存出同一张图）。模型、尺寸、步数全由你的工作流决定，本插件不再用内置的 512×512；最多 32 KB、200 个节点。",
  storyImageWorkflowInvalid: "工作流 JSON 解析失败：请确认是从 ComfyUI 用「Save (API Format)」导出的。",
  storyImageWorkflowNoPrompt: "工作流里必须有一个 {{prompt}} 占位符，用来放这一段的正向提示词。",
  storyImageWorkflowOn: "自定义工作流",
  storyImageWorkflowOff: "内置工作流",
  storyImagePending: "正在生成当前场景图片…",
  storyImageDelegated: "已把委派参数递给她（45 分钟内有效）；画不画由她定，也可以按上面的 JSON 交给指定插件。",
  storyImageDirect: "图片已保存在本插件本地数据目录。",
  storyImageNoPlugin: "尚未确认安装「鱼的生图包」；请安装启用，或复制委派参数交给主对话。",
  storyImageUnavailable: "当前无法生成图片；文字故事照常继续。",
  storyImageFailed: "图片请求失败；文字故事照常继续，请检查来源后重试。",
  storyImageParams: "可复制的委派参数",
  storyImageAlt: "当前剧情生成的本地图片",
  settingsSave: "保存设置",
  settingsCancel: "取消输入",
  settingsReload: "读取设置",
  settingsLoading: "正在读取设置…",
  settingsSaving: "正在保存设置…",
  settingsSaved: "设置已保存；私密输入已清空。",
  settingsCancelled: "已清除界面输入；没有发送保存或清除请求。",
  settingsCleared: "密钥已立即清除，接口将回到宿主模型。",
  settingsFailure: "设置请求失败；已保留当前输入，请重试。",
  settingsClearing: "正在清除密钥…",
  settingsLoadFailure: "读取设置失败；当前输入已保留，可重试读取。",
  settingsClearFailure: "清除未获确认；请重试或读取设置核对。",
  settingsDraft: "有未保存的设置输入",
  settingsPartialDm: "密钥已保存，但自定义工作流没保存；请重试工作流，密钥不用重填。",
  storyTitle: "故事手账",
  storyCatalogTitle: "地点与故事",
  storyCatalogIntro: "挑一张卡开始自由故事，或写下自己的开场。",
  storyAuthorHint: "地点册管理住所、画风与封面；去哪儿管理可玩区域；这里的「编写故事」管理自己的故事包。",
  storyEnabled: "已启用故事",
  storyCustom: "自定义故事",
  storyStart: "现在出发",
  storyContinue: "先继续当前行程",
  storyProgress: "进度由从0开始的肥鱼大冒险保存",
  storyBlocked: "暂时无法出发"
};
var EN = {
  storyWrite: "Write a story",
  storyEditorExpand: "Expand",
  storyEditorCollapse: "Collapse",
  storyEditorDirty: "Unsaved changes",
  storyEmptyTitle: "No stories yet",
  storyEmptyBody: "Choose “Write a story” to create your first one. Use the author form or complete JSON, with v1/v2 validation, isolated playtesting and read-only previews.",
  storyEdit: "Edit",
  storyEditing: "Editing",
  storyEditLoading: "Loading an editing draft…",
  storyEditLoaded: "The complete story is in the advanced JSON editor; every node and extension field is preserved.",
  storyEditRetained: "Restored your unsaved editing draft.",
  storyEditChanged: "The draft changed while loading. Your current text is preserved; choose Edit again.",
  storyNewJson: "New JSON draft",
  storyNewJsonReady: "Returned to the new JSON draft. Other editing drafts remain in this panel.",
  storyDraftHint: "The author form and complete JSON drafts are kept separately in this panel. Collapsing, refreshing the list, previewing and failures do not clear them. Save or copy drafts before closing the panel.",
  storyEditorTitle: "Write a story",
  storySimpleForm: "New story form",
  storyJsonEditor: "Advanced · View or paste complete JSON",
  storySaved: "Story pack saved",
  storyGroupWork: "Work details",
  storyGroupStart: "Story opening",
  storyGroupBranches: "Branches",
  storyGroupTiming: "Trigger window (optional)",
  storyGroupProgress: (done, total) => `${done}/${total} filled`,
  storyGroupOptional: "Optional settings",
  settingsTab: "Settings",
  settingsTitle: "Advanced settings",
  settingsIntro: "Choose the DM and story-image source here. Host default mode neither loads nor shows external credentials; external DM and local ComfyUI controls appear only in their selected modes.",
  settingsPartElsewhere: "Other advanced options",
  settingsElsewhereTitle: "More story settings",
  settingsWhereLength: "Story length, text tools, author controls and autoplay limits are under Advanced in Configuration → Adventures of Fat Fish from Scratch.",
  settingsWhereArtwork: "Local artwork: Place Book → Local artwork. It lives in this browser, so clearing site data removes it — import again.",
  settingsElsewhereNote: "Configuration items prefixed “Advanced” remain in the configuration page; places, home and style: Place Book; venues and story branches: Story Workshop.",
  settingsKeyTitle: "Text DM key",
  settingsKeySummary: "Used only for external DM; the API key is encrypted locally with DPAPI.",
  settingsKeyHint: "Enter the endpoint and model for your compatible API. The API key never enters configuration or story data; only local DPAPI ciphertext is stored. Host-default mode does not read this key.",
  settingsDmMode: "DM mode",
  settingsDmHost: "Host default (recommended)",
  settingsDmExternal: "External endpoint",
  settingsDmUrl: "Endpoint URL (HTTP(S))",
  settingsDmModel: "Model name (optional)",
  settingsDmTest: "Test connection",
  settingsDmTesting: "Testing external endpoint…",
  settingsDmTestSuccess: "External endpoint connected.",
  settingsDmTestFailure: "External endpoint test failed. Check the settings and retry.",
  settingsImageMode: "Story image source",
  settingsImageSourceOff: "Off",
  settingsImageSourceDelegate: "Delegate to Image Studio",
  settingsImageSourceDirect: "Direct local ComfyUI",
  settingsImageUrl: "ComfyUI loopback root URL",
  settingsImageManualTitle: "Direct image generation",
  settingsImageManualSummary: "Only shown when the image source is local ComfyUI.",
  settingsImageManualHint: "Generate one image for the current scene by hand. Delegation sources do not need this — automatic preparation is enough.",
  storyImageManual: "Generate current scene image",
  settingsAutoImage: "Auto images",
  settingsAutoImageHint: "Parameters are prepared automatically only during a trip and with the master switch on.",
  settingsAutoImageMasterOff: "Story images are off. Choose delegation or direct local generation under “Story image source” to turn them on.",
  settingsAutoImageNoTrip: "Automatic preparation needs a trip in progress.",
  settingsAutoImageOn: "Auto images on: parameters are prepared at each new spot.",
  settingsAutoImageOff: "Auto images off.",
  settingsAutoImageFailed: "Could not save; the previous setting was restored.",
  storyDmHelpSummary: "Show key storage details",
  storyImageHelpSummary: "Show direct-generation and failure details",
  storyImageOff: "Off",
  storyImageOn: "On",
  storyDmApiKey: "API key",
  storyDmApiSaved: "Saved",
  storyDmApiUnset: "Not set",
  storyDmApiPending: "Entered, not saved",
  storyDmApiClear: "Clear key",
  storyDmApiHint: "Uses OpenAI-compatible POST /chat/completions. The key is encrypted on this machine with Windows DPAPI CurrentUser, never sent to the host or other plugins, and never written into ordinary configuration. Re-enter after moving machines or reinstalling, and clear it at any time. External failures fall back to the host once with a visible notice; manual play remains available.",
  storyDmApiUnsupported: "Private key storage is unavailable on this machine; local DPAPI encryption currently requires Windows. You can switch back to host-default DM.",
  storyImageTitle: "Story image generation",
  storyImageWorkflowTitle: "Custom workflow (optional)",
  storyImageWorkflowLabel: "Workflow JSON (blank uses the built-in one)",
  storyImageWorkflowPlaceholder: '{\n  "1": { "class_type": "CheckpointLoaderSimple", "inputs": { "ckpt_name": "your.safetensors" } },\n  "2": { "class_type": "CLIPTextEncode", "inputs": { "text": "{{prompt}}", "clip": ["1", 0] } }\n}',
  storyImageWorkflowSummary: "Paste a ComfyUI API-format JSON and mark the prompt with {{prompt}}. Only used for local ComfyUI.",
  storyImageWorkflowHint: 'In ComfyUI build the graph, then use "Save (API Format)" and paste the whole JSON. Replace your positive prompt text with {{prompt}} (required); add {{seed}} if you want a fixed seed (otherwise every run gets a random one so ComfyUI does not cache the same image). Model, size and steps come from your workflow — the built-in 512×512 is not used. At most 32 KB and 200 nodes.',
  storyImageWorkflowInvalid: `Workflow JSON could not be parsed. Make sure it was exported with ComfyUI's "Save (API Format)".`,
  storyImageWorkflowNoPrompt: "The workflow must contain a {{prompt}} placeholder for the positive prompt.",
  storyImageWorkflowOn: "Custom workflow",
  storyImageWorkflowOff: "Built-in workflow",
  storyImagePending: "Generating the current scene image…",
  storyImageDelegated: "Drawing parameters are handed to her (valid for 45 minutes); whether to draw is up to her, or run the JSON above with a chosen plugin.",
  storyImageDirect: "The image was saved in this plugin’s local data directory.",
  storyImageNoPlugin: "Fish Image Pack installation is unverified. Install and enable it, or copy the delegation parameters to the main conversation.",
  storyImageUnavailable: "Image generation is unavailable. The text story can continue.",
  storyImageFailed: "Image request failed. The text story can continue; check the source and retry.",
  storyImageParams: "Copyable delegation parameters",
  storyImageAlt: "Locally generated image for the current story",
  settingsSave: "Save settings",
  settingsCancel: "Cancel input",
  settingsReload: "Read settings",
  settingsLoading: "Reading settings…",
  settingsSaving: "Saving settings…",
  settingsSaved: "Settings saved; private inputs cleared.",
  settingsCancelled: "Interface inputs cleared. No save or clear request was sent.",
  settingsCleared: "The key was cleared immediately. The endpoint will use the host model.",
  settingsFailure: "Settings request failed. Your input is preserved; retry when ready.",
  settingsClearing: "Clearing key…",
  settingsLoadFailure: "Could not read settings. Your input is preserved; retry reading.",
  settingsClearFailure: "Key removal was not confirmed. Retry or read settings to check.",
  settingsDraft: "Unsaved settings input",
  settingsPartialDm: "The key was saved, but the custom workflow was not. Retry the workflow; the key need not be re-entered.",
  storyTitle: "Story Journal",
  storyCatalogTitle: "Places and stories",
  storyCatalogIntro: "Pick a free-form story or write an opening of your own.",
  storyAuthorHint: "The location book manages homes, art styles and covers; Places manages playable areas. “Write a story” here manages your own story packs.",
  storyEnabled: "Enabled story",
  storyCustom: "Custom story",
  storyStart: "Set out now",
  storyContinue: "Continue the current trip first",
  storyProgress: "Fun saves your progress",
  storyBlocked: "Cannot set out yet"
};
function storyText(language) {
  return /^en(?:[-_]|$)/i.test(language ?? "") ? EN : ZH;
}

// webui/artwork.js
var line = (d, extra = "") => `<path d="${d}" ${extra}/>`;
var rect = (x, y, w, h, r = 3, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${extra}/>`;
var circle = (x, y, r, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}" ${extra}/>`;
var warm = 'fill="var(--f-art-warm,#e9b97e)"';
var mint = 'fill="var(--f-art-mint,#99c7b9)"';
var blue = 'fill="var(--f-art-blue,#9abfd0)"';
var pink = 'fill="var(--f-art-pink,#d9abc1)"';
var paper = 'fill="var(--f-card,#fbfbfb)"';
var scenes = {
  amusement: circle(139, 48, 34, blue) + line("M139 14V82M105 48H173M115 24L163 72M115 72L163 24M139 48L113 108H165Z") + [[139, 14], [173, 48], [139, 82], [105, 48]].map(([x, y]) => rect(x - 6, y - 4, 12, 10, 3, warm)).join("") + line("M202 104V64H267V104M196 64L235 38L274 64Z", warm) + rect(220, 77, 25, 27, 5, pink) + line("M39 91V45M39 45L69 53L39 63Z", mint),
  aquarium: line("M68 108V57C68 8 249 8 249 57V108", blue) + line("M88 108V58C88 31 229 31 229 58V108", paper) + line("M132 56C154 39 180 41 192 52L210 45V67L192 60C170 73 144 68 132 56Z", mint) + circle(181, 52, 1.5, 'fill="currentColor"') + line("M105 108L108 87L117 100L121 78L128 108M208 108L215 82L219 99L228 89L231 108") + circle(111, 57, 3) + circle(118, 43, 2),
  templefair: line("M67 108V38M91 108V38M225 108V38M249 108V38M52 31Q157 47 264 31L260 44H56ZM58 56H258", warm) + line("M102 80H215M109 80V107M207 80V107M99 79L158 54L218 79Z", mint) + [111, 157, 203].map((x) => circle(x, 60, 9, pink) + line(`M${x} 47V51M${x} 69V74`)).join(""),
  con: rect(77, 35, 164, 72, 5, paper) + rect(91, 48, 63, 47, 3, pink) + line("M107 83L116 65L124 76L137 57L146 83Z") + rect(169, 49, 56, 13, 2, warm) + line("M169 73H225M169 83H209M91 107V114M227 107V114") + line("M47 57L53 43L59 57L73 63L59 69L53 83L47 69L33 63Z", blue),
  cinema: rect(75, 23, 174, 79, 5, blue) + rect(89, 35, 146, 53, 2, paper) + line("M149 46L149 76L175 61Z", warm) + [98, 131, 164, 197, 230].map((x) => rect(x - 9, 96, 21, 16, 4, pink)).join("") + line("M42 96L38 68H62L58 96Z", warm) + line("M40 68Q39 54 48 59Q58 48 62 62"),
  zoo: rect(73, 36, 177, 71, 10, mint) + line("M82 42L100 22H224L243 42", warm) + line("M117 107V72Q117 46 142 46Q167 46 167 72V107", paper) + circle(137, 62, 3) + circle(153, 62, 3) + line("M140 78Q146 84 152 78M201 107V67M195 67Q177 42 193 43Q200 24 207 43Q226 38 219 57Z", blue) + circle(53, 61, 18, mint) + line("M53 79V107"),
  park: line("M119 114Q125 89 154 78Q176 67 178 49", warm) + circle(76, 54, 27, mint) + circle(236, 49, 33, mint) + line("M76 65V109M236 62V109") + rect(104, 75, 63, 10, 3, paper) + line("M110 86V102M160 86V102M105 67H166M113 67V76M157 67V76") + circle(157, 25, 13, warm),
  arcade: rect(105, 25, 85, 82, 7, pink) + rect(116, 35, 63, 39, 3, blue) + line("M129 58L139 45L150 60L159 49L169 65") + line("M105 81L94 94H199L190 81Z", warm) + circle(126, 88, 3) + circle(168, 88, 3) + line("M122 85V78") + rect(128, 98, 37, 4, 1, paper) + line("M224 45L235 34M233 62H251M215 32V19"),
  ktv: rect(62, 29, 126, 69, 6, blue) + line("M78 47H161M78 62H134M78 77H151") + line("M220 53L190 95Q187 103 195 106Q201 108 205 103L234 64", warm) + circle(231, 48, 17, pink) + line("M220 35L242 60M214 43L235 65M206 106Q236 121 255 99M272 31V61Q258 55 257 65Q260 77 273 69V40L290 35V55"),
  museum: line("M64 47L159 15L253 47Z", warm) + rect(65, 47, 188, 10, 1, paper) + [86, 125, 164, 203].map((x) => rect(x, 57, 16, 43, 2, blue)).join("") + rect(61, 101, 195, 10, 1, paper) + circle(159, 36, 8, mint) + line("M41 110H278"),
  catcafe: rect(66, 30, 123, 71, 5, warm) + line("M76 43H178M128 43V101M76 77H178") + line("M201 97C177 89 185 72 199 73L198 58L211 67L225 59L228 78C242 102 217 110 201 97Z", pink) + circle(207, 81, 1.5, 'fill="currentColor"') + circle(220, 81, 1.5, 'fill="currentColor"') + line("M206 91Q215 96 221 88M237 98Q263 100 253 83") + rect(89, 87, 18, 15, 3, paper) + line("M107 90Q119 90 112 98"),
  hiking: line("M45 108L128 21L197 108Z", mint) + line("M127 21L104 47L128 43L145 47Z", paper) + line("M143 108L219 42L278 108Z", blue) + line("M150 108L145 94L164 79L164 70M219 42L205 56H232", paper) + circle(241, 24, 12, warm) + line("M83 109V85M75 93L83 79L91 93ZM248 109V86M239 96L248 78L257 96Z"),
  cafe: rect(77, 30, 159, 77, 4, warm) + line("M69 48H243L232 25H81Z", pink) + rect(89, 61, 61, 46, 3, blue) + rect(167, 61, 55, 34, 3, paper) + line("M177 73H204V85H177ZM204 75Q216 74 211 82M183 64Q178 59 184 55M195 64Q190 59 196 55M119 62V106M89 82H150"),
  milktea: rect(77, 29, 164, 78, 5, pink) + rect(88, 38, 141, 15, 2, paper) + line("M107 64L113 105H145L151 64Z", warm) + line("M102 64H156M127 64L135 40", paper) + [119, 129, 139].map((x) => circle(x, 94, 2.5, 'fill="currentColor"')).join("") + rect(174, 67, 40, 40, 3, blue) + line("M179 80H209M179 89H201"),
  diner: rect(67, 29, 183, 78, 6, warm) + rect(80, 40, 69, 48, 3, blue) + line("M114 41V87M80 64H149") + line("M171 80H225M177 81V105M220 81V105") + line("M184 69H216Q217 56 201 56Q184 56 184 69ZM201 56V51", paper) + line("M183 36V47M196 32V43M209 36V47") + rect(88, 95, 51, 11, 3, pink),
  library: rect(71, 29, 177, 78, 4, warm) + line("M87 35V99M155 35V99M231 35V99M87 65H231M87 99H231") + [95, 110, 126, 164, 179, 211].map((x, i) => rect(x, i % 2 ? 45 : 41, 10, i % 2 ? 19 : 23, 1, i % 2 ? mint : blue)).join("") + line("M106 83Q133 75 159 85Q183 75 208 83V111Q183 102 159 111Q134 102 106 111ZM159 85V111", paper),
  market: line("M51 31Q156 58 269 30") + [75, 116, 158, 200, 242].map((x) => circle(x, x === 158 ? 52 : 45, 7, warm)).join("") + line("M60 104V77H130V104M49 77L67 59H123L141 77Z", pink) + line("M180 104V77H250V104M169 77L187 59H243L261 77Z", blue) + line("M73 90H118M192 89H237M81 104V92M225 104V90") + rect(142, 93, 22, 14, 2, mint),
  bathhouse: rect(69, 33, 181, 74, 5, warm) + line("M60 34L89 18H229L258 34Z", blue) + rect(89, 53, 142, 54, 2, paper) + line("M89 54H231V76Q211 66 195 76Q177 67 160 77Q141 67 124 76Q105 66 89 76ZM160 54V107", mint) + line("M112 44Q102 34 112 25M156 45Q145 34 156 25M200 44Q189 34 200 25"),
  thrift: rect(67, 29, 179, 78, 4, mint) + line("M60 48H253L241 26H73Z", warm) + rect(84, 64, 56, 43, 3, paper) + circle(112, 81, 12, blue) + line("M112 72V81L119 84") + line("M163 80L180 65L197 80M180 65V59Q180 53 187 55M163 80H197", pink) + rect(205, 86, 26, 21, 2, pink) + line("M210 86V79H226V86M90 103L102 96H129"),
  riverside: line("M36 90Q93 80 151 90T284 90M36 103Q93 93 151 103T284 103M52 115Q99 107 145 115M187 115Q224 107 269 115", blue) + line("M62 82V57M88 82V57M114 82V57M140 82V57M57 63H147M57 75H147") + line("M165 60Q202 8 262 60M173 60V78M253 60V78M170 60H259", warm) + circle(103, 26, 13, pink) + line("M218 105L230 96H253L247 105Z", mint),
  // Built-in story destinations: a folded-paper harbour and a rainy corner lane.
  "user-ezfvd": line("M46 108Q150 88 274 108M52 108V62H268V108M52 62L160 22L268 62", blue) + line("M160 22V60M160 60Q130 60 128 82Q127 105 160 105Q193 105 192 82Q190 60 160 60", paper) + circle(160, 44, 7, warm) + line("M214 108V74H248V108M208 74L231 58L254 74M221 88H241", mint) + circle(96, 34, 5, warm),
  "user-f3u9p": line("M52 108V54H150V108M150 108V70H246V108M44 54L101 26L158 54M142 70L198 48L252 70", blue) + line("M78 54Q104 74 130 54M64 108V88H92V108M176 108V84H206V108", paper) + line("M156 30V52M152 52H160", warm) + circle(226, 32, 6, mint) + line("M60 116Q100 110 140 116M170 116Q212 110 254 116", mint)
};
function venueArtwork(id) {
  const drawing = scenes[id] ?? line("M83 107V51L160 20L237 51V107Z", mint) + rect(108, 64, 32, 43, 3, paper) + rect(169, 62, 42, 27, 3, blue);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 128" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M28 112H292" opacity=".2"/><g>${drawing}</g></svg>`;
}
var symbols = {
  ticket: line("M4 6H20V10Q16 12 20 14V18H4V14Q8 12 4 10ZM14 7V9M14 11V13M14 15V17"),
  keychain: circle(9, 7, 4) + line("M9 11V15M7 15H15L18 21H5Z"),
  bookmark: line("M7 3H17V21L12 17L7 21ZM10 7H14M10 10H14"),
  postcard: rect(3, 5, 18, 14, 2) + line("M14 8V16M17 9H19M6 14L9 10L12 14ZM6 16H12"),
  sticker: line("M4 4H20V15L15 20H4ZM15 20V15H20") + circle(9, 9, 1) + circle(15, 9, 1) + line("M8 12Q12 16 16 12"),
  coin: circle(12, 12, 9) + circle(12, 12, 6) + line("M12 7L14 10L17 12L14 14L12 17L10 14L7 12L10 10Z"),
  cup: line("M5 8H16V17Q10 22 5 17ZM16 10H20V15H16M8 3V5M12 3V5"),
  light: line("M8 15Q1 7 8 4Q16 0 19 8Q20 12 16 15V19H8ZM9 22H15M9 16H15"),
  plush: circle(6, 6, 3) + circle(18, 6, 3) + circle(12, 10, 7) + line("M7 16Q4 23 12 22Q20 23 17 16") + circle(9, 9, 1) + circle(15, 9, 1) + line("M11 12H13"),
  charm: line("M12 3V6M7 6H17L20 12L17 21H7L4 12ZM9 10H15M9 14H15M10 18H14"),
  generic: rect(4, 8, 16, 13, 2) + rect(3, 5, 18, 4, 1) + line("M12 5V21M12 5Q4 4 7 1Q10 0 12 5Q14 0 17 1Q20 4 12 5")
};
function souvenirCategory(name) {
  const value = String(name ?? "");
  return /票|券|入场/.test(value) ? "ticket" : /钥匙|挂件|挂饰|吊坠/.test(value) ? "keychain" : /书签/.test(value) ? "bookmark" : /明信片|卡片|画片|海报/.test(value) ? "postcard" : /贴纸|贴画|徽章/.test(value) ? "sticker" : /币|章/.test(value) ? "coin" : /杯|茶|咖啡/.test(value) ? "cup" : /灯/.test(value) ? "light" : /玩偶|公仔|小熊|毛绒/.test(value) ? "plush" : /御守|护符|签/.test(value) ? "charm" : "generic";
}
function souvenirArtwork(name) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${symbols[souvenirCategory(name)]}</svg>`;
}

// webui/dom.js
function el(tag, props, ...kids) {
  const node2 = document.createElement(tag);
  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value === null || value === void 0 || value === false) continue;
      if (key === "class") node2.className = value;
      else if (key === "text") node2.textContent = value;
      else if (key === "html") node2.innerHTML = value;
      else if (key.startsWith("on") && typeof value === "function") node2.addEventListener(key.slice(2), value);
      else if (key === "style" && typeof value === "object") Object.assign(node2.style, value);
      else if (key === "style") node2.setAttribute("style", String(value));
      else if (key === "hidden") node2.hidden = Boolean(value);
      else node2.setAttribute(key, value);
    }
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid === null || kid === void 0 || kid === false) continue;
    node2.appendChild(typeof kid === "string" || typeof kid === "number" ? document.createTextNode(String(kid)) : kid);
  }
  return node2;
}
function elIn(doc, tag, attrs = {}, ...children) {
  const element = doc.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === null || value === void 0 || value === false) continue;
    if (name === "class") element.className = value;
    else if (name === "text") element.textContent = String(value);
    else if (name === "style") element.setAttribute("style", value);
    else if (name === "hidden") element.hidden = Boolean(value);
    else if (name.startsWith("on") && typeof value === "function") element.addEventListener(name.slice(2), value);
    else element.setAttribute(name, String(value));
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === void 0 || child === false) continue;
    element.append(typeof child === "object" ? child : String(child));
  }
  return element;
}
function errorCard(err, retry, retained = false) {
  return el(
    "div",
    { class: "fun-err fun-error-card", role: "alert", "data-retained": retained ? "true" : null },
    el("span", { class: "fun-error-icon", "aria-hidden": "true", text: "⚠" }),
    el("span", { text: retained ? `刷新失败，保留上次内容：${err?.message ?? String(err)}` : `面板加载失败：${err?.message ?? String(err)}` }),
    retry ? el("button", { type: "button", onclick: () => {
      void retry();
    } }, "重试") : null
  );
}
function heading(title, subtitle) {
  return el(
    "header",
    { class: "fun-heading" },
    el("p", { class: "fun-kicker", text: `从0开始的肥鱼大冒险 · ${title}` }),
    el("h2", { text: title }),
    subtitle ? el("p", { class: "fun-heading-lead", text: subtitle }) : null
  );
}
function feedback(box) {
  const node2 = el("div", { class: "fun-feedback" });
  box.appendChild(node2);
  return node2;
}

// webui/shared/components.js
var TONES = /* @__PURE__ */ new Set(["neutral", "accent", "warm", "open", "danger"]);
var VARIANTS = /* @__PURE__ */ new Set(["primary", "secondary", "ghost", "danger"]);
var toneClass = (tone) => `fun-ui-tone-${TONES.has(tone) ? tone : "neutral"}`;
var factory = (doc) => doc ? (tag, props, ...children) => elIn(doc, tag, props, ...children) : el;
var present = (value) => value !== null && value !== void 0 && value !== false && value !== "";
function createBadge(text2, tone = "neutral", doc) {
  return factory(doc)("span", { class: `fun-ui fun-ui-badge ${toneClass(tone)}`, text: text2 });
}
function createActionBar(buttons = [], doc) {
  const node2 = factory(doc);
  return node2("div", { class: "fun-ui fun-ui-action-bar" }, buttons.map((button2) => {
    if (!button2 || typeof button2 !== "object") return null;
    if (typeof button2.nodeType === "number" || typeof button2.tagName === "string") return button2;
    const { label: label2, onClick, disabled = false, variant = "secondary", className = "", ariaLabel } = button2;
    return node2("button", {
      type: "button",
      class: `fun-ui-button fun-ui-button-${VARIANTS.has(variant) ? variant : "secondary"}${className ? ` ${className}` : ""}`,
      text: label2,
      onclick: onClick,
      disabled,
      "aria-label": ariaLabel
    });
  }));
}
function createCard({ title, subtitle, badge: badge2, body, actions, className = "", doc } = {}) {
  const node2 = factory(doc);
  const actionBar = Array.isArray(actions) ? actions.length ? createActionBar(actions, doc) : null : actions;
  return node2(
    "section",
    { class: `fun-ui fun-ui-card${className ? ` ${className}` : ""}` },
    present(title) || present(subtitle) || present(badge2) ? node2(
      "header",
      { class: "fun-ui-card-header" },
      present(title) || present(subtitle) ? node2(
        "div",
        { class: "fun-ui-card-heading" },
        present(title) ? node2("h3", { class: "fun-ui-title", text: title }) : null,
        present(subtitle) ? node2("p", { class: "fun-ui-subtitle", text: subtitle }) : null
      ) : null,
      typeof badge2 === "string" || typeof badge2 === "number" ? createBadge(badge2, "neutral", doc) : badge2
    ) : null,
    present(body) ? node2("div", { class: "fun-ui-card-body" }, body) : null,
    present(actionBar) ? node2("div", { class: "fun-ui-card-actions" }, actionBar) : null
  );
}
function createEmptyState({ icon: icon2, title, description, actionLabel, onAction, doc } = {}) {
  const node2 = factory(doc);
  return node2(
    "div",
    { class: "fun-ui fun-ui-empty-state" },
    present(icon2) ? node2("div", { class: "fun-ui-empty-icon", "aria-hidden": "true" }, icon2) : null,
    present(title) ? node2("h3", { class: "fun-ui-title", text: title }) : null,
    present(description) ? node2("p", { class: "fun-ui-description", text: description }) : null,
    present(actionLabel) && typeof onAction === "function" ? node2("button", { class: "fun-ui-button fun-ui-button-primary", type: "button", text: actionLabel, onclick: onAction }) : null
  );
}
function createBanner(text2, tone = "neutral", doc) {
  return factory(doc)("div", {
    class: `fun-ui fun-ui-banner ${toneClass(tone)}`,
    role: tone === "danger" ? "alert" : "status",
    "aria-atomic": "true",
    text: text2
  });
}

// webui/shared/styles.js
var SHARED_CSS = `
.fun-ui {
  color-scheme: var(--color-scheme, light dark);
  --fun-ui-surface: var(--surface, light-dark(#fbfbfb, #242628));
  --fun-ui-foreground: var(--foreground, light-dark(#1b1a1e, #eeeeef));
  --fun-ui-muted: var(--muted-foreground, light-dark(#5c5c60, #b2b2b8));
  --fun-ui-border: var(--border, light-dark(#e3e4e3, #45474a));
  --fun-ui-accent: var(--accent, light-dark(#00865b, #62d4a3));
  --fun-ui-accent-foreground: var(--accent-foreground, light-dark(#fff, #102b20));
  --fun-ui-radius: var(--radius-sm, 6px);
  --fun-ui-font: var(--sans, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif);
  --fun-ui-soft: color-mix(in srgb, var(--fun-ui-surface) 92%, var(--fun-ui-foreground));
  --fun-ui-warm: color-mix(in srgb, #a45d1b 45%, var(--fun-ui-foreground));
  --fun-ui-open: color-mix(in srgb, var(--fun-ui-accent) 68%, var(--fun-ui-foreground));
  --fun-ui-danger: var(--destructive, light-dark(#b3261e, #ffb4ab));
  font: 13px/1.6 var(--fun-ui-font);
  color: var(--fun-ui-foreground);
  overflow-wrap: anywhere;
}
.fun-ui, .fun-ui :where(*) { box-sizing: border-box; }
.fun-ui[hidden], .fun-ui [hidden] { display: none !important; }
.fun-ui .fun-ui-title { margin: 0; font-size: 15px; line-height: 1.4; font-weight: 600; }
.fun-ui .fun-ui-subtitle, .fun-ui .fun-ui-description { margin: 4px 0 0; color: var(--fun-ui-muted); }
.fun-ui-muted { color: var(--fun-ui-muted); }
.fun-ui .fun-ui-button {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  padding: 5px 9px; border: 1px solid var(--fun-ui-border); border-radius: var(--fun-ui-radius);
  background: var(--fun-ui-surface); color: var(--fun-ui-foreground); font: inherit; cursor: pointer;
}
.fun-ui .fun-ui-button-primary { background: var(--fun-ui-accent); border-color: var(--fun-ui-accent); color: var(--fun-ui-accent-foreground); font-weight: 600; }
.fun-ui .fun-ui-button-secondary { background: var(--fun-ui-soft); }
.fun-ui .fun-ui-button-ghost { background: transparent; border-color: transparent; }
.fun-ui .fun-ui-button-danger { background: color-mix(in srgb, var(--fun-ui-danger) 10%, var(--fun-ui-surface)); border-color: var(--fun-ui-danger); color: var(--fun-ui-danger); }
.fun-ui .fun-ui-button:hover:not(:disabled) { border-color: var(--fun-ui-accent); filter: brightness(1.06); }
.fun-ui .fun-ui-button:focus-visible { outline: 2px solid var(--fun-ui-accent); outline-offset: 2px; }
.fun-ui .fun-ui-button:disabled { opacity: .55; cursor: default; filter: none; }
.fun-ui-card { min-width: 0; padding: 14px; border: 1px solid var(--fun-ui-border); border-radius: var(--fun-ui-radius); background: var(--fun-ui-surface); }
.fun-ui-card-header { display: flex; align-items: start; justify-content: space-between; gap: 10px; }
.fun-ui-card-heading { min-width: 0; }
.fun-ui-card-header + .fun-ui-card-body, .fun-ui-card-actions { margin-top: 10px; }
.fun-ui-action-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.fun-ui-tone-neutral { --fun-ui-tone: var(--fun-ui-muted); }
.fun-ui-tone-accent { --fun-ui-tone: var(--fun-ui-accent); }
.fun-ui-tone-warm { --fun-ui-tone: var(--fun-ui-warm); }
.fun-ui-tone-open { --fun-ui-tone: var(--fun-ui-open); }
.fun-ui-tone-danger { --fun-ui-tone: var(--fun-ui-danger); }
.fun-ui-badge, .fun-ui-chip {
  display: inline-flex; align-items: center; gap: 4px; max-width: 100%; padding: 2px 8px;
  border: 1px solid color-mix(in srgb, var(--fun-ui-tone, var(--fun-ui-muted)) 35%, var(--fun-ui-border));
  border-radius: var(--fun-ui-radius); font-size: 12px;
  background: color-mix(in srgb, var(--fun-ui-tone, var(--fun-ui-muted)) 8%, var(--fun-ui-surface));
  color: var(--fun-ui-tone, var(--fun-ui-muted));
}
.fun-ui-chip { border-radius: 999px; }
.fun-ui-empty-state { padding: 22px 12px; text-align: center; border: 1px dashed var(--fun-ui-border); border-radius: var(--fun-ui-radius); background: var(--fun-ui-surface); }
.fun-ui-empty-icon { margin-bottom: 8px; font-size: 22px; }
.fun-ui-empty-state > .fun-ui-button { margin-top: 12px; }
.fun-ui-banner, .fun-ui-toast {
  padding: 9px 12px; border: 1px solid var(--fun-ui-border); border-left: 3px solid var(--fun-ui-tone, var(--fun-ui-accent));
  border-radius: var(--fun-ui-radius); background: var(--fun-ui-soft); color: var(--fun-ui-foreground);
}
`;
function injectSharedStyles(root) {
  const existing = root.querySelector("style.fun-ui-style") ?? [...root.querySelectorAll("style")].find((node2) => node2.tagName?.toLowerCase() === "style");
  if (existing) {
    if (!existing.textContent.includes(SHARED_CSS)) existing.textContent = SHARED_CSS + existing.textContent;
    return existing;
  }
  const style = elIn(root.ownerDocument, "style", { class: "fun-ui-style", text: SHARED_CSS });
  root.appendChild(style);
  return style;
}

// webui/shared/png-card.js
var PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
var MAX_TEXT_BYTES = 512 * 1024;
var encoder = typeof TextEncoder === "function" ? new TextEncoder() : null;
var decoder = typeof TextDecoder === "function" ? new TextDecoder("utf-8", { fatal: true }) : null;
var crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let bit = 0; bit < 8; bit++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(bytes2) {
  let crc = 4294967295;
  for (const byte of bytes2) crc = crcTable[(crc ^ byte) & 255] ^ crc >>> 8;
  return (crc ^ 4294967295) >>> 0;
}
function readU32(bytes2, offset) {
  return (bytes2[offset] << 24 >>> 0 | bytes2[offset + 1] << 16 | bytes2[offset + 2] << 8 | bytes2[offset + 3]) >>> 0;
}
function writeU32(value) {
  return new Uint8Array([value >>> 24 & 255, value >>> 16 & 255, value >>> 8 & 255, value & 255]);
}
function hasSignature(bytes2) {
  return bytes2 instanceof Uint8Array && bytes2.length >= PNG_SIGNATURE.length && PNG_SIGNATURE.every((value, index) => bytes2[index] === value);
}
function chunk(type, data) {
  const typeBytes = new Uint8Array(type.split("").map((char) => char.charCodeAt(0)));
  const body = new Uint8Array(typeBytes.length + data.length);
  body.set(typeBytes);
  body.set(data, typeBytes.length);
  const result = new Uint8Array(12 + data.length);
  result.set(writeU32(data.length), 0);
  result.set(body, 4);
  result.set(writeU32(crc32(body)), 8 + data.length);
  return result;
}
function textBytes(keyword, text2) {
  if (typeof keyword !== "string" || !/^[\x20-\x7e]{1,79}$/u.test(keyword) || keyword.includes("=")) {
    throw new TypeError("PNG tEXt keyword must be 1–79 printable Latin-1 characters.");
  }
  if (typeof text2 !== "string") throw new TypeError("PNG tEXt value must be a string.");
  const key = new Uint8Array(keyword.split("").map((char) => char.charCodeAt(0)));
  const value = encoder ? encoder.encode(text2) : new Uint8Array(unescape(encodeURIComponent(text2)).split("").map((char) => char.charCodeAt(0)));
  if (value.length > MAX_TEXT_BYTES) throw new RangeError(`PNG card metadata exceeds ${MAX_TEXT_BYTES} bytes.`);
  const data = new Uint8Array(key.length + 1 + value.length);
  data.set(key);
  data[key.length] = 0;
  data.set(value, key.length + 1);
  return data;
}
function encodePngTextChunk(pngUint8Array, keyword, text2) {
  const png = pngUint8Array instanceof Uint8Array ? pngUint8Array : new Uint8Array(pngUint8Array ?? []);
  if (!hasSignature(png)) throw new Error("Invalid PNG signature.");
  const metadata = chunk("tEXt", textBytes(keyword, text2));
  let offset = 8;
  while (offset + 12 <= png.length) {
    const length = readU32(png, offset);
    const end = offset + 12 + length;
    if (end > png.length) throw new Error("Truncated PNG chunk.");
    const type = String.fromCharCode(...png.subarray(offset + 4, offset + 8));
    if (type === "IEND") {
      const result = new Uint8Array(png.length + metadata.length);
      result.set(png.subarray(0, offset));
      result.set(metadata, offset);
      result.set(png.subarray(offset), offset + metadata.length);
      return result;
    }
    offset = end;
  }
  throw new Error("PNG has no IEND chunk.");
}
function decodePngTextChunk(pngUint8Array, keyword) {
  const png = pngUint8Array instanceof Uint8Array ? pngUint8Array : new Uint8Array(pngUint8Array ?? []);
  if (!hasSignature(png)) return null;
  let offset = 8;
  while (offset + 12 <= png.length) {
    const length = readU32(png, offset);
    const end = offset + 12 + length;
    if (end > png.length) throw new Error("Truncated PNG chunk.");
    const typeBytes = png.subarray(offset + 4, offset + 8);
    const type = String.fromCharCode(...typeBytes);
    const body = png.subarray(offset + 4, offset + 8 + length);
    const expected = readU32(png, offset + 8 + length);
    if (crc32(body) !== expected) throw new Error(`PNG ${type} CRC mismatch.`);
    if (type === "tEXt") {
      const zero = png.indexOf(0, offset + 8);
      if (zero >= 0 && zero < offset + 8 + length) {
        const found = String.fromCharCode(...png.subarray(offset + 8, zero));
        if (found === keyword) {
          const value = png.subarray(zero + 1, offset + 8 + length);
          if (value.length > MAX_TEXT_BYTES) throw new RangeError(`PNG card metadata exceeds ${MAX_TEXT_BYTES} bytes.`);
          try {
            return decoder ? decoder.decode(value) : decodeUtf8(value);
          } catch {
            throw new Error("PNG tEXt value is not valid UTF-8.");
          }
        }
      }
    }
    offset = end;
    if (type === "IEND") break;
  }
  return null;
}
function decodeUtf8(bytes2) {
  let result = "";
  for (let i = 0; i < bytes2.length; ) {
    const first = bytes2[i++];
    if (first < 128) result += String.fromCharCode(first);
    else if (first < 224) result += String.fromCharCode((first & 31) << 6 | bytes2[i++] & 63);
    else if (first < 240) result += String.fromCharCode((first & 15) << 12 | (bytes2[i++] & 63) << 6 | bytes2[i++] & 63);
    else {
      const code = (first & 7) << 18 | (bytes2[i++] & 63) << 12 | (bytes2[i++] & 63) << 6 | bytes2[i++] & 63;
      result += String.fromCodePoint(code);
    }
  }
  return result;
}
var MINIMAL_PNG = new Uint8Array([
  137,
  80,
  78,
  71,
  13,
  10,
  26,
  10,
  0,
  0,
  0,
  13,
  73,
  72,
  68,
  82,
  0,
  0,
  0,
  1,
  0,
  0,
  0,
  1,
  8,
  6,
  0,
  0,
  0,
  31,
  21,
  196,
  137,
  0,
  0,
  0,
  13,
  73,
  68,
  65,
  84,
  120,
  156,
  99,
  248,
  207,
  192,
  240,
  31,
  0,
  5,
  0,
  1,
  255,
  137,
  153,
  61,
  29,
  0,
  0,
  0,
  0,
  73,
  69,
  78,
  68,
  174,
  66,
  96,
  130
]);
function createCoverPng({ title = "", subtitle = "", color = "#00a870" } = {}) {
  const doc = globalThis.document;
  if (doc?.createElement) {
    try {
      const canvas = doc.createElement("canvas");
      canvas.width = 900;
      canvas.height = 500;
      const context = canvas.getContext?.("2d");
      if (context && typeof canvas.toDataURL === "function") {
        context.fillStyle = color;
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = "#ffffff";
        context.font = "bold 48px sans-serif";
        context.fillText(String(title).slice(0, 28), 54, 220);
        context.font = "24px sans-serif";
        context.fillText(String(subtitle).slice(0, 52), 56, 275);
        const encoded = canvas.toDataURL("image/png").split(",")[1];
        return base64ToBytes(encoded);
      }
    } catch {
    }
  }
  return new Uint8Array(MINIMAL_PNG);
}
function base64ToBytes(value) {
  if (typeof atob === "function") {
    const binary = atob(value);
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  }
  return Uint8Array.from(Buffer.from(value, "base64"));
}
function bytesToBase64(bytes2) {
  if (typeof btoa === "function") {
    let binary = "";
    for (const byte of bytes2) binary += String.fromCharCode(byte);
    return btoa(binary);
  }
  return Buffer.from(bytes2).toString("base64");
}

// webui/stories.js
var CSS = `
.fun-stories{--fs-line:var(--border,#dfe6df);--fs-ink:var(--foreground,#243b38);--fs-dim:var(--muted-foreground,#6a7c76);--fs-card:var(--surface,#fffefa);--fs-soft:color-mix(in srgb,var(--fs-card) 93%,var(--fs-ink));--fs-accent:var(--accent,#397568);--fs-error:var(--destructive,#b34a45);font:14px/1.7 var(--sans,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif);color:var(--fs-ink);padding:8px 4px 24px;overflow-wrap:anywhere}
.fun-stories *{box-sizing:border-box}
.fun-stories h2,.fun-stories h3,.fun-stories h4,.fun-stories p{margin:0}
.fun-stories h2{font-size:20px}.fun-stories h3{font-size:15px}.fun-stories h4{font-size:14px}
.fun-story-heading{margin-bottom:14px;padding:4px 0 12px;border-bottom:1px solid var(--fs-line)}
.fun-story-note,.fun-story-field,.fun-story-feedback{color:var(--fs-dim);font-size:12px}
.fun-story-editor,.fun-story-pack{border:1px solid var(--fs-line);border-radius:16px;background:var(--fs-card);padding:16px;margin-bottom:12px;box-shadow:0 5px 18px color-mix(in srgb,var(--fs-ink) 5%,transparent)}
.fun-story-editor{background:var(--fs-soft);margin-bottom:16px}
.fun-stories [hidden]{display:none!important}.fun-story-authoring{min-width:0}.fun-story-editor-head{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}.fun-story-editor-head h3{margin-right:auto}.fun-story-editor-toggle{white-space:normal}.fun-story-dirty{color:var(--fs-error);font-size:12px}.fun-stories :is(input,select,textarea,fieldset,section,details){min-width:0;max-width:100%}.fun-story-author-content{margin-top:10px}.fun-story-advanced{margin:8px 0 14px}.fun-story-advanced>summary{cursor:pointer;font-weight:600}.fun-story-editor>summary{cursor:pointer;font-weight:600}
.fun-story-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(160px,100%),1fr));gap:6px 10px;margin:8px 0}
.fun-story-grid :is(input,select){display:block;width:100%;min-width:0;margin-top:3px}
.fun-story-branches{grid-template-columns:repeat(auto-fit,minmax(min(235px,100%),1fr))}
.fun-story-branch{margin:0;padding:6px 9px;min-width:0;border:1px solid var(--fs-line);border-radius:var(--radius-sm,6px)}
.fun-story-branch>.fun-story-field{margin:5px 0}
.fun-story-row{display:flex;align-items:center;gap:6px 8px;flex-wrap:wrap;margin:6px 0}
.fun-story-row>h3,.fun-story-row>h4{margin-right:auto}
.fun-story-field{display:block;font-weight:600}
.fun-story-row label{display:inline-flex;align-items:center;gap:5px}
.fun-stories button,.fun-stories select,.fun-stories textarea,.fun-story-grid input{font:inherit;color:inherit;background:var(--fs-card);border:1px solid var(--fs-line);border-radius:var(--radius-sm,6px);padding:4px 9px}
.fun-stories button,.fun-stories select{min-height:31px;max-width:100%}
.fun-stories button{cursor:pointer}
.fun-stories button:hover{border-color:var(--fs-accent)}
.fun-stories button[aria-disabled=true]{opacity:.55;cursor:default}
.fun-stories :is(button,select,textarea,input):focus-visible{outline:2px solid var(--fs-accent);outline-offset:2px}
.fun-stories .fun-story-primary{border-color:var(--fs-accent);background:var(--fs-accent);color:var(--accent-foreground,#fff);font-weight:600}
.fun-stories .fun-story-danger,.fun-story-errors{color:var(--fs-error)}
.fun-stories textarea{display:block;width:100%;margin:4px 0;resize:vertical;font:12px/1.55 ui-monospace,Consolas,monospace}
.fun-story-badge{font-size:11.5px;color:var(--fs-dim);border:1px solid var(--fs-line);border-radius:999px;padding:0 7px;background:var(--fs-soft)}
.fun-story-unavailable{border-style:dashed}
.fun-stories ul,.fun-stories ol{margin:3px 0;padding-inline-start:19px}
.fun-story-feedback>:empty,.fun-story-result:empty,.fun-story-confirm:empty{display:none}
.fun-story-counter{display:block;text-align:right;color:var(--fs-dim);font-size:11px;font-weight:400}.fun-story-inline-hint{display:block;color:var(--fs-dim);font-size:11px;font-weight:400}.fun-story-inline-hint[data-state=error]{color:var(--fs-error)}.fun-story-tabs,.fun-story-template-row{display:flex;flex-wrap:wrap;gap:7px;margin:8px 0}.fun-story-tabs [aria-selected=true]{border-color:var(--fs-accent);background:var(--fs-soft);font-weight:700}.fun-story-preview{border:1px solid var(--fs-line);border-radius:12px;background:var(--fs-card);padding:12px}
.fun-story-confirm,.fun-story-result{margin-top:8px}
.fun-story-node{padding:5px 0;border-bottom:1px solid var(--fs-line)}
.fun-story-node:last-child{border-bottom:0}
.fun-story-node p{white-space:pre-wrap}
.fun-story-group{border:1px solid color-mix(in srgb,var(--fs-line) 86%,var(--fs-accent));border-radius:10px;background:color-mix(in srgb,var(--fs-card) 97%,var(--fs-accent));margin:10px 0;overflow:hidden}.fun-story-group>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:8px;padding:10px 12px;font-weight:700}.fun-story-group>summary::-webkit-details-marker{display:none}.fun-story-group>summary:before{content:'›';display:grid;place-items:center;width:18px;height:18px;border:1px solid var(--fs-line);border-radius:5px;color:var(--fs-dim);transition:transform .15s}.fun-story-group[open]>summary:before{transform:rotate(90deg)}.fun-story-group>summary .fun-story-group-progress{margin-left:auto;color:var(--fs-dim);font-size:11px;font-weight:500}.fun-story-group-content{padding:0 12px 10px}.fun-story-group-content>.fun-story-grid{margin-top:0}.fun-story-sticky-actions{margin-top:16px;padding-top:14px;border-top:1px solid var(--fs-line)}
/* 作品库页签只露「已收录故事包」，编写故事页签只露编写表单：同一块，按 data-mode 切。 */
.fun-story-pane[data-mode=packs] .fun-story-heading,.fun-story-pane[data-mode=packs] .fun-story-authoring{display:none!important}
.fun-story-pane[data-mode=author] .fun-story-library{display:none!important}.fun-story-sticky-actions .fun-story-row{margin:0}.fun-story-sticky-actions .fun-story-field{margin-left:auto;color:var(--fs-dim);font-size:11px}.fun-story-branches{margin-top:0}.fun-story-editor-head{padding-bottom:4px}.fun-story-editor-toggle{min-width:72px}.fun-story-simple>details+details{margin-top:10px}
.fun-story-mode{display:flex;gap:6px;margin:4px 0 10px;flex-wrap:wrap;align-items:center}
.fun-story-mode button{border:1px solid var(--fs-line);border-radius:99px;background:var(--fs-card);color:inherit;padding:5px 12px;font:inherit;font-size:12px;cursor:pointer}
.fun-story-mode button[aria-pressed=true]{border-color:var(--fs-accent);background:color-mix(in srgb,var(--fs-accent) 12%,var(--fs-card));font-weight:700}
.fun-story-mode-note{margin:0 0 8px;color:var(--fs-dim);font-size:11.5px}
.fun-story-free-note{margin:6px 0 10px;color:var(--fs-dim);font-size:12px}
/* 折叠只负责收起/展开：小箭头 + 文字，不再像第三个创建入口 */
.fun-stories .fun-story-editor-toggle{display:inline-flex;align-items:center;gap:4px;min-width:0;min-height:0;padding:3px 8px;border:1px solid transparent;border-radius:7px;background:none;color:var(--fs-dim);font-size:11.5px}
.fun-stories .fun-story-editor-toggle::before{content:'▾';font-size:11px;line-height:1;display:inline-block;transition:transform .15s}
.fun-stories .fun-story-editor-toggle[aria-expanded=false]::before{transform:rotate(-90deg)}
.fun-stories .fun-story-editor-toggle:hover{border-color:var(--fs-line);color:var(--fs-accent);background:none}
/* 从文件导入：选文件是主路径，粘贴保留 */
.fun-story-file{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:8px 0 4px}
.fun-stories .fun-story-file-btn{min-height:0;padding:5px 14px;border:1px solid var(--fs-accent);border-radius:999px;background:var(--fs-card);color:var(--fs-accent);font-size:12.5px;font-weight:600}
.fun-story-file-btn:hover{background:color-mix(in srgb,var(--fs-accent) 8%,var(--fs-card))}
.fun-story-file-note{margin:0;font-size:11.5px;color:var(--fs-dim)}
.fun-story-file-note[data-state=ok]{color:var(--fs-accent)}
.fun-story-file-note[data-state=error]{color:var(--fs-error)}
/* 地点编号对不上时的就地改绑（导入失败与作品卡共用） */
.fun-story-bind{margin:8px 0;padding:8px 10px;border:1px dashed var(--fs-line);border-radius:10px;background:color-mix(in srgb,var(--fs-accent) 5%,var(--fs-card))}
.fun-story-bind>.fun-story-note{margin:0 0 4px}
.fun-story-bind .fun-story-row{margin:0}
.fun-story-bind .fun-story-bind-place{max-width:100%}
@media(max-width:520px){.fun-story-group-content{padding-inline:9px}.fun-story-sticky-actions{padding-top:12px}.fun-story-sticky-actions .fun-story-row{align-items:stretch}.fun-story-sticky-actions .fun-story-row>button{flex:1}.fun-story-sticky-actions .fun-story-sticky-status{width:100%;margin:0;text-align:center}}
/* 作品库：一个创建入口 + 作品卡；去掉右栏，正文收窄到 1040 居中 */
.fun-story-head{display:flex;justify-content:space-between;align-items:flex-start;gap:14px 18px;flex-wrap:wrap;padding-bottom:14px;margin-bottom:18px;border-bottom:1px solid var(--fs-line)}
.fun-story-head h2{margin:3px 0 5px}
.fun-story-kicker{font-size:11px;letter-spacing:.14em;color:var(--fs-dim);text-transform:uppercase}
.fun-story-head-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.fun-story-new{min-height:40px!important;padding:0 18px!important;border-radius:999px!important;white-space:nowrap}
.fun-stories{max-width:1040px;margin:0 auto}
.fun-story-layout{display:grid;gap:20px}
.fun-story-main{min-width:0}
@media(max-width:999px){.fun-stories{max-width:none}}
.fun-story-filters{display:flex;gap:7px;flex-wrap:wrap;margin:12px 0 14px}
.fun-story-filters button{border-radius:999px;padding:5px 13px;background:transparent;min-height:32px;font-size:12.5px}
.fun-story-filters button[aria-pressed=true]{border-color:var(--fs-accent);background:color-mix(in srgb,var(--fs-accent) 12%,var(--fs-card));font-weight:700}
.fun-story-count{font-size:11.5px;color:var(--fs-dim);margin-left:auto}
.fun-story-pack{padding:0;overflow:hidden}
@media(min-width:720px){.fun-story-pack{display:grid;grid-template-columns:132px minmax(0,1fr);align-items:stretch}}
.fun-story-cover{display:flex;align-items:center;justify-content:center;min-height:96px;padding:12px;background:color-mix(in srgb,var(--fs-accent) 5%,var(--fs-card));border-right:1px solid var(--fs-line);color:color-mix(in srgb,var(--fs-ink) 66%,var(--fs-card));--f-card:color-mix(in srgb,var(--fs-card) 88%,var(--fs-ink) 12%)}
.fun-story-cover svg{display:block;width:100%;height:auto;max-height:118px}
.fun-story-body{min-width:0;padding:12px 14px}
.fun-story-body>p{margin-top:5px}
.fun-story-body>.fun-story-row:last-of-type{margin-bottom:0}
.fun-story-body .fun-story-result,.fun-story-body .fun-story-confirm,.fun-story-body .fun-story-feedback{margin-top:8px}
@media(max-width:719px){
  .fun-story-cover{border-right:0;border-bottom:1px solid var(--fs-line);min-height:0;padding:8px 14px}
  .fun-story-cover svg{max-height:74px}
}
.fun-story-required-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--fs-error);flex:none}.fun-story-required-dot[hidden]{display:none!important}.fun-story-group-progress{white-space:nowrap}.fun-story-group-content{padding-top:2px}.fun-story-group-content .fun-story-grid{gap:12px 14px;margin:10px 0}.fun-story-group-content .fun-story-field{display:flex;flex-direction:column;gap:5px;font-size:12px}.fun-story-group-content :is(input,select){height:36px;border-radius:8px;padding:6px 10px}.fun-story-group-content textarea{border-radius:8px;padding:8px 10px}.fun-story-sticky-actions .fun-story-sticky-status{margin-left:auto;color:var(--fs-dim);font-size:11px}.fun-story-sticky-actions .fun-story-sticky-status:empty{display:none}
@media(max-width:420px){.fun-stories{padding-inline:0}.fun-story-editor{padding:10px}.fun-story-body{padding:10px 11px}}
.fun-stories .fun-story-pack{padding:0}
.fun-story-pack>.fun-ui-card-body{display:contents}
.fun-stories .fun-ui-badge{font-size:11px}
`;
function messageList(messages) {
  return messages?.length ? el("ul", {}, messages.map((message) => el("li", {}, String(message)))) : null;
}
function feedback2() {
  const status = el("div", { role: "status" });
  const alert = el("div", { class: "fun-story-errors", role: "alert" });
  return {
    node: el("div", { class: "fun-story-feedback" }, status, alert),
    set(text2 = "", result) {
      const warnings = messageList(result?.warnings);
      status.replaceChildren(...[text2 ? document.createTextNode(text2) : null, warnings].filter(Boolean));
      const errors = [...new Set([result?.error, ...result?.errors ?? []].filter(Boolean))];
      if (result?.ok === false && !errors.length) errors.push("操作失败，请重试。");
      alert.replaceChildren(...errors.length ? [messageList(errors)] : []);
    }
  };
}
function previewGraph(result) {
  const nodes = (result.nodes ?? []).map((node2) => {
    const when = node2.when && Object.keys(node2.when).length ? `条件：${typeof node2.when === "string" ? node2.when : JSON.stringify(node2.when)}` : "";
    const choices = (node2.choices ?? []).map((choice) => el("li", {}, `${choice.label || choice.id} → ${choice.next || "结束"}`));
    return el(
      "li",
      { class: "fun-story-node" },
      el("strong", {}, `${node2.id}${node2.area ? ` · ${node2.area}` : ""}`),
      node2.event ? el("p", {}, node2.event) : null,
      when ? el("p", { class: "fun-story-note" }, when) : null,
      node2.next ? el("p", { class: "fun-story-note" }, `下一节点 → ${node2.next}`) : null,
      choices.length ? el("ul", {}, choices) : null,
      !node2.next && !choices.length ? el("p", { class: "fun-story-note" }, "结束") : null
    );
  });
  return el(
    "section",
    { class: "fun-story-graph", "aria-label": "只读节点图" },
    el("h4", {}, result.title || "节点图"),
    el("p", { class: "fun-story-note" }, result.eligible ? "当前预览条件匹配" : "当前预览条件未匹配"),
    el("ol", {}, nodes)
  );
}
function label(text2, control, countMax, extra) {
  const children = [text2, control];
  if (countMax !== void 0) {
    const counter = el("span", { class: "fun-story-counter", "aria-live": "polite" });
    const update = () => {
      counter.textContent = String(control.value ?? "").length + (countMax ? " / " + countMax : "") + " 字";
    };
    control.addEventListener("input", update);
    update();
    children.push(counter);
  }
  if (extra) children.push(extra);
  return el("label", { class: "fun-story-field" }, ...children);
}
function fillSelect(select, items, placeholder) {
  const selected = select.value;
  select.replaceChildren(
    el("option", { value: "" }, placeholder),
    ...items.map(({ value, label: label2 }) => el("option", { value }, label2)),
    ...selected && !items.some((item) => item.value === selected) ? [el("option", { value: selected }, selected)] : []
  );
  select.value = selected || "";
}
function simpleEditor(button2, save, onDirty = () => {
}, t = storyText(), confirmTemplate = () => true) {
  const select = (key) => el("select", { class: `fun-story-author-${key}`, "data-story-field": key });
  const input = (key, max, type = "text") => el("input", { class: `fun-story-author-${key}`, type, "data-story-field": key, ...max ? { maxlength: String(max) } : {} });
  const place = select("place");
  const area = select("area");
  const id = input("id", 24);
  id.value = `user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const title = input("title", 80);
  const author = input("author", 80);
  const release = input("release", 24);
  release.value = "1.0.0";
  const genre = input("genre", 40);
  genre.value = "日常";
  const synopsis = input("synopsis", 240);
  const participation = select("participation");
  fillSelect(participation, [{ value: "solo", label: "单人" }, { value: "duo", label: "双人" }], "选择参与方式");
  participation.value = "solo";
  const duration = input("duration", null, "number");
  duration.min = "1";
  duration.max = "600";
  const decisionActor = select("decision-actor");
  fillSelect(decisionActor, [{ value: "owner", label: "用户回合" }, { value: "fish", label: "鱼的回合" }, { value: "joint", label: "共同决定" }], "选择当前行动者");
  decisionActor.value = "owner";
  const jointResolution = select("joint-resolution");
  fillSelect(jointResolution, [{ value: "require-agreement", label: "必须一致；分歧保持待定" }, { value: "owner-final", label: "分歧时按用户明确选择" }, { value: "fish-final", label: "分歧时按鱼明确选择" }], "选择分歧规则");
  jointResolution.value = "require-agreement";
  const requirements = input("requirements", 480);
  const event = input("event", 120);
  const prompt = input("prompt", 160);
  const playtestBox = el("div", { class: "fun-story-playtest" });
  const from = input("from", null, "time");
  const to = input("to", null, "time");
  const branches = ["a", "b"].map((key, index) => {
    const choice = input(`${key}-label`, 160);
    const result = input(`${key}-result`, 160);
    const event2 = input(`${key}-event`, 120);
    const area2 = select(`${key}-area`);
    const node3 = el(
      "fieldset",
      { class: "fun-story-branch" },
      el("legend", { class: "fun-story-field" }, `选项 ${index + 1}`),
      label("选项文字", choice),
      label("选择结果", result),
      label("后续事件", event2),
      label("后续区域", area2)
    );
    return { key, choice, result, event: event2, area: area2, node: node3 };
  });
  let places = [];
  const report = feedback2();
  const updateAreas = () => {
    const areas = (places.find((item) => item.id === place.value)?.areas ?? []).map((name) => ({ value: name, label: name }));
    fillSelect(area, areas, "选择起始区域");
    for (const branch of branches) fillSelect(branch.area, areas, "同起始区域");
  };
  place.addEventListener("change", () => {
    area.value = "";
    for (const branch of branches) branch.area.value = "";
    updateAreas();
  });
  const buildPack = () => {
    const start = {
      id: "start",
      area: area.value,
      event: event.value.trim(),
      prompt: prompt.value.trim(),
      ...participation.value === "duo" ? { actor: decisionActor.value } : {},
      choices: branches.map((branch) => ({ id: branch.key, label: branch.choice.value.trim(), result: branch.result.value.trim(), next: `end-${branch.key}` }))
    };
    if (from.value) start.when = { from: from.value, to: to.value };
    const nodes = [start, ...branches.map((branch) => ({ id: `end-${branch.key}`, area: branch.area.value || area.value, event: branch.event.value.trim() }))];
    const metadata = {
      author: author.value.trim(),
      release: release.value.trim(),
      genre: genre.value.trim(),
      synopsis: synopsis.value.trim(),
      participation: participation.value,
      requirements: requirements.value.split(/[，,\n]/).map((item) => item.trim()).filter(Boolean),
      ...duration.value ? { durationMinutes: Number(duration.value) } : {},
      ...participation.value === "duo" ? { jointResolution: jointResolution.value } : {}
    };
    return { version: 2, id: id.value.trim(), title: title.value.trim(), description: synopsis.value.trim(), metadata, placeId: place.value, start: start.id, nodes };
  };
  const validateForm = () => {
    const fields = [
      place,
      area,
      id,
      title,
      author,
      release,
      genre,
      synopsis,
      participation,
      event,
      prompt,
      ...participation.value === "duo" ? [decisionActor, jointResolution] : [],
      ...branches.flatMap((branch) => [branch.choice, branch.result, branch.event])
    ];
    const missing = fields.find((field) => !field.value.trim());
    if (missing) {
      report.set("", { ok: false, error: "请填写作品资料、参与方式、地点与故事内容。" });
      missing.focus();
      return false;
    }
    if (!/^user-[a-z0-9_-]{1,19}$/.test(id.value.trim())) {
      report.set("", { ok: false, error: "标识须以 user- 开头，最多 24 字符，只能含小写字母、数字、短横线或下划线。" });
      id.focus();
      return false;
    }
    if (Boolean(from.value) !== Boolean(to.value) || from.value && from.value === to.value) {
      report.set("", { ok: false, error: "请填写不同的开始和结束时间，或将两项都留空。" });
      (from.value && !to.value ? to : from).focus();
      return false;
    }
    if (duration.value && (!Number.isInteger(Number(duration.value)) || Number(duration.value) < 1 || Number(duration.value) > 600)) {
      report.set("", { ok: false, error: "试玩时长须为 1–600 分钟的整数；留空即显示未知。" });
      duration.focus();
      return false;
    }
    return true;
  };
  const renderPlaytest = (result, path, json) => {
    if (!result?.ok) {
      report.set("隔离试玩未能继续。", result);
      playtestBox.replaceChildren();
      return;
    }
    report.set(result.complete ? "试玩结局已显示；没有写入行程、回忆或解锁。" : "试玩仅使用临时状态；没有写入行程、回忆或解锁。", result);
    const current = result.current;
    playtestBox.replaceChildren(current ? el(
      "div",
      {},
      el("strong", {}, current.event),
      current.prompt ? el("p", {}, current.prompt) : null,
      el("div", { class: "fun-story-row" }, (current.options ?? []).map((option) => button2(option.label, async () => {
        const nextPath = [...path, option.id];
        const next = await save(report, json, "playtest", nextPath);
        renderPlaytest(next, nextPath, json);
      }, { class: "fun-story-action" })))
    ) : el("p", {}, "试玩路径已结束。"));
  };
  const previewButton = button2("预览表单草稿", async () => {
    if (!validateForm()) return;
    const result = await save(report, JSON.stringify(buildPack()), "preview", []);
    if (result?.ok) playtestBox.replaceChildren(previewGraph(result));
  }, { class: "fun-story-action" });
  const playtestButton = button2("隔离试玩", async () => {
    if (!validateForm()) return;
    const json = JSON.stringify(buildPack());
    playtestBox.replaceChildren();
    const result = await save(report, json, "playtest", []);
    renderPlaytest(result, [], json);
  }, { class: "fun-story-action" });
  let stickyStatus;
  const saveButton = button2("保存新故事包", async () => {
    if (!validateForm()) return;
    const submitted = fingerprint();
    const result = await save(report, JSON.stringify(buildPack()), "import", []);
    if (result?.ok && submitted === fingerprint()) {
      baseline = submitted;
      stickyStatus.textContent = t.storySaved;
    }
    onDirty();
  }, { class: "fun-story-action fun-story-primary" });
  const duoSettings = el(
    "div",
    { class: "fun-story-grid fun-story-duo-settings" },
    label("双人起始行动者", decisionActor),
    label("共同选择分歧规则", jointResolution)
  );
  const syncDuoSettings = () => {
    duoSettings.hidden = participation.value !== "duo";
  };
  participation.addEventListener("change", () => {
    playtestBox.replaceChildren();
    report.set();
    syncDuoSettings();
  });
  syncDuoSettings();
  const group = (title2, fields, content, open = false, optional = false) => {
    const badge2 = el("span", { class: "fun-story-group-progress" });
    const requiredDot = el("span", { class: "fun-story-required-dot", "aria-hidden": "true" });
    const detail = el("details", { class: "fun-story-group fun-story-static-group", ...open ? { open: "" } : {} });
    const update2 = () => {
      const missing = fields.some((field) => !String(field.value ?? "").trim());
      requiredDot.hidden = optional || !missing;
      const done = fields.length - fields.filter((field) => !String(field.value ?? "").trim()).length;
      badge2.textContent = optional ? t.storyGroupOptional : typeof t.storyGroupProgress === "function" ? t.storyGroupProgress(done, fields.length) : `${done}/${fields.length}`;
      detail.setAttribute("class", `fun-story-group fun-story-static-group${!optional && missing ? " fun-story-group-incomplete" : ""}`);
    };
    detail.append(el("summary", {}, title2, requiredDot, badge2), el("div", { class: "fun-story-group-content" }, content));
    update2();
    return { node: detail, update: update2 };
  };
  const placeHint = el("span", { class: "fun-story-inline-hint", "data-state": "ok" });
  const gWork = group(
    t.storyGroupWork,
    [place, area, id, title, author, release, genre, synopsis, participation],
    el(
      "div",
      {},
      el("div", { class: "fun-story-grid" }, label("地点", place, void 0, placeHint), label("起始区域", area), label("故事标题", title, 80), label("故事标识", id)),
      el("div", { class: "fun-story-grid" }, label("作者", author), label("作品版本", release), label("类型", genre), label("参与方式", participation)),
      el("div", { class: "fun-story-grid" }, label("无剧透简介", synopsis, 240), label("试玩时长（分钟，可留空；留空显示未知）", duration), label("能力要求（可选，用逗号分隔）", requirements))
    ),
    true
  );
  const gStart = group(
    t.storyGroupStart,
    [event, prompt],
    el("div", {}, el("div", { class: "fun-story-grid" }, label("起始事件", event, 120), label("选择提问", prompt, 160)), duoSettings),
    true
  );
  const gBranches = group(
    t.storyGroupBranches,
    branches.flatMap((branch) => [branch.choice, branch.result, branch.event]),
    el("div", { class: "fun-story-grid fun-story-branches" }, branches.map((branch) => branch.node)),
    false
  );
  const gTiming = group(
    t.storyGroupTiming,
    [from, to],
    el("div", { class: "fun-story-grid" }, label("开始时间", from), label("结束时间", to)),
    false,
    true
  );
  const syncPlaceHint = () => {
    if (!place.value) {
      placeHint.setAttribute("data-state", "error");
      placeHint.textContent = "请先选择一处绑定地点";
    } else if (places.length && !places.some((item) => item.id === place.value)) {
      placeHint.setAttribute("data-state", "error");
      placeHint.textContent = `当前地点「${place.value}」不在本地地点库中`;
    } else {
      placeHint.setAttribute("data-state", "ok");
      placeHint.textContent = "";
    }
  };
  place.addEventListener("change", syncPlaceHint);
  stickyStatus = el("span", { class: "fun-story-sticky-status", role: "status", "aria-live": "polite" });
  const storyFields = {
    title,
    synopsis,
    event,
    prompt,
    participation,
    "a-label": branches[0].choice,
    "a-result": branches[0].result,
    "a-event": branches[0].event,
    "b-label": branches[1].choice,
    "b-result": branches[1].result,
    "b-event": branches[1].event
  };
  const templateButtons = el(
    "div",
    { class: "fun-story-template-row", "aria-label": "一键故事模板" },
    ...["单人选项短篇", "双人共决小品"].map((name, index) => button2(name, () => {
      if (!confirmTemplate()) return;
      const values = index ? { title: "一起决定的雨夜", synopsis: "两个人在雨夜的车站做一个共同决定。", event: "末班车还有十分钟，站台广播忽然停了。", prompt: "你们要先找工作人员，还是一起查看时刻表？", "a-label": "找工作人员", "a-result": "你们决定一起求助。", "a-event": "工作人员拿来一张手绘线路图。", "b-label": "查看时刻表", "b-result": "你们一起发现临时改道。", "b-event": "广播重新响起。", participation: "duo" } : { title: "公园里的纸飞机", synopsis: "一架纸飞机落在长椅边，里面夹着一句邀请。", event: "午后的风把纸飞机送到你们脚边。", prompt: "要沿着纸飞机上的线索走，还是先找找是谁折的？", "a-label": "沿线索寻找", "a-result": "你发现了藏在树下的小画。", "a-event": "画背面写着湖边见。", "b-label": "寻找折纸的人", "b-result": "远处有人朝你挥手。", "b-event": "一场小小的惊喜开始了。", participation: "solo" };
      for (const [key, value] of Object.entries(values)) {
        if (storyFields[key]) storyFields[key].value = value;
      }
      id.value = "user-story-template";
      author.value = "故事工坊";
      genre.value = "日常";
      release.value = "1.0.0";
      place.value = places[0]?.id ?? "";
      updateAreas();
      syncPlaceHint();
      area.value = places[0]?.areas?.[0] ?? "";
      for (const branch of branches) branch.area.value = area.value;
      for (const field of controls) {
        field.dispatchEvent?.(new Event("input"));
        field.fire?.("input");
      }
      markDirty();
    }))
  );
  const stickyActions = el(
    "div",
    { class: "fun-story-sticky-actions" },
    templateButtons,
    el("div", { class: "fun-story-row" }, saveButton, previewButton, playtestButton, stickyStatus)
  );
  const node2 = el(
    "section",
    { class: "fun-story-simple", "aria-label": t.storySimpleForm },
    gWork.node,
    gStart.node,
    gBranches.node,
    gTiming.node,
    stickyActions,
    report.node,
    playtestBox
  );
  const controls = [...node2.querySelectorAll("input"), ...node2.querySelectorAll("select")];
  const fingerprint = () => JSON.stringify(controls.map((field) => field.value));
  function update(items) {
    places = items;
    fillSelect(place, items.map((item) => ({ value: item.id, label: item.name || item.id })), "选择地点");
    updateAreas();
    syncPlaceHint();
    gWork.update();
  }
  update([]);
  let baseline = fingerprint();
  const markDirty = () => {
    onDirty();
    gWork.update();
    gStart.update();
    gBranches.update();
    gTiming.update();
    stickyStatus.textContent = fingerprint() === baseline ? "" : t.storyEditorDirty;
  };
  for (const field of controls) for (const eventName of ["input", "change"]) field.addEventListener(eventName, markDirty);
  return { node: node2, update, isDirty: () => fingerprint() !== baseline };
}
function freeEditor(button2, save, onDirty = () => {
}, t = storyText(), confirmTemplate = () => true) {
  const input = (key, max, type = "text") => el("input", { class: `fun-story-free-${key}`, type, "data-free-field": key, ...max ? { maxlength: String(max) } : {} });
  const area = (key, rows = 3) => el("textarea", { class: `fun-story-free-${key}`, rows: String(rows), "data-free-field": key });
  const select = (key) => el("select", { class: `fun-story-free-${key}`, "data-free-field": key });
  const place = select("place");
  const id = input("id", 24);
  id.value = `user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const title = input("title", 80);
  const synopsis = input("synopsis", 240);
  const author = input("author", 80);
  const release = input("release", 24);
  release.value = "1.0.0";
  const genre = input("genre", 40);
  genre.value = "日常";
  const participation = select("participation");
  fillSelect(participation, [{ value: "solo", label: "单人" }, { value: "duo", label: "双人" }, { value: "group", label: "多人（群里只有鱼写）" }], "选择参与方式");
  participation.value = "solo";
  const maxTurns = input("max-turns", null, "number");
  maxTurns.min = "1";
  maxTurns.max = "200";
  maxTurns.value = "20";
  const premise = area("premise", 2);
  const opening = area("opening", 3);
  const canon = area("canon", 5);
  const forbidden = area("forbidden", 2);
  const castName = input("cast-name", 40);
  const castRole = input("cast-role", 120);
  const castSecret = input("cast-secret", 120);
  const locName = input("loc-name", 40);
  const locDesc = input("loc-desc", 160);
  const flagLabel = input("flag-label", 40);
  flagLabel.value = "关键进展";
  const counterLabel = input("counter-label", 40);
  counterLabel.value = "信任";
  const counterMax = input("counter-max", null, "number");
  counterMax.min = "1";
  counterMax.max = "100";
  counterMax.value = "5";
  const factLabel = input("fact-label", 40);
  factLabel.value = "那件事的现状";
  const factInitial = input("fact-initial", 200);
  factInitial.value = "还没有人碰过";
  const goalText = input("goal-text", 120);
  goalText.value = "弄清那件事";
  const endText = input("end-text", 120);
  endText.value = "在天黑前把话说开";
  const endThreshold = input("end-threshold", null, "number");
  endThreshold.min = "0";
  endThreshold.max = "100";
  endThreshold.value = "2";
  const report = feedback2();
  const playtestBox = el("div", { class: "fun-story-playtest" });
  const lines = (value) => String(value ?? "").split(/\r?\n/).map((line2) => line2.trim()).filter(Boolean);
  const buildPack = () => {
    const canonLines = lines(canon.value);
    const forbiddenLines = lines(forbidden.value);
    const limit = Number(counterMax.value) || 5;
    const threshold = Number(endThreshold.value) || 0;
    return {
      version: 3,
      id: id.value.trim(),
      title: title.value.trim(),
      description: synopsis.value.trim(),
      placeId: place.value,
      metadata: {
        mode: "free",
        author: author.value.trim(),
        release: release.value.trim(),
        genre: genre.value.trim(),
        synopsis: synopsis.value.trim(),
        participation: participation.value,
        maxTurns: Number(maxTurns.value) || 20
      },
      setting: {
        premise: premise.value.trim(),
        canon: canonLines,
        ...forbiddenLines.length ? { forbidden: forbiddenLines } : {},
        cast: [{ id: "someone", name: castName.value.trim(), role: castRole.value.trim(), secret: castSecret.value.trim() }],
        locations: [{ id: "here", name: locName.value.trim(), desc: locDesc.value.trim() }],
        opening: opening.value.trim(),
        flags: [{ id: "progress", label: flagLabel.value.trim(), initial: false }],
        counters: [{ id: "trust", label: counterLabel.value.trim(), initial: 0, min: 0, max: limit }],
        facts: [{ id: "state", label: factLabel.value.trim(), initial: factInitial.value.trim() }],
        goals: [{ id: "finish", text: goalText.value.trim(), when: { all: [{ flag: "progress" }] } }],
        ends: [{ id: "wrap", text: endText.value.trim(), when: { all: [{ flag: "progress" }, { counter: "trust", gte: threshold }] } }]
      }
    };
  };
  const required = [place, id, title, synopsis, author, release, genre, premise, opening, castName, locName, flagLabel, counterLabel, counterMax, factLabel, goalText, endText, endThreshold];
  const validateForm = () => {
    const missing = required.find((field) => !String(field.value ?? "").trim());
    if (missing) {
      report.set("", { ok: false, error: "请填写作品资料、大方向、开场、人物、地点和收尾条件。" });
      missing.focus();
      return false;
    }
    if (lines(canon.value).length < 3) {
      report.set("", { ok: false, error: "正史（canon）至少写三条：每行一条，主持不能推翻它们。" });
      canon.focus();
      return false;
    }
    if (!/^user-[a-z0-9_-]{1,19}$/.test(id.value.trim())) {
      report.set("", { ok: false, error: "标识须以 user- 开头，最多 24 字符，只能含小写字母、数字、短横线或下划线。" });
      id.focus();
      return false;
    }
    const limit = Number(counterMax.value);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      report.set("", { ok: false, error: "计数上限须为 1–100 的整数。" });
      counterMax.focus();
      return false;
    }
    const threshold = Number(endThreshold.value);
    if (!Number.isInteger(threshold) || threshold < 0 || threshold > limit) {
      report.set("", { ok: false, error: "收尾阈值须为 0 到计数上限之间的整数。" });
      endThreshold.focus();
      return false;
    }
    const turns = Number(maxTurns.value);
    if (!Number.isInteger(turns) || turns < 1 || turns > 200) {
      report.set("", { ok: false, error: "回合上限须为 1–200 的整数。" });
      maxTurns.focus();
      return false;
    }
    return true;
  };
  const freePreview = (result) => {
    if (!result?.free) return el("p", {}, "预览没有返回场景包设定。");
    const setting = result.setting ?? {};
    return el(
      "section",
      { class: "fun-story-graph", "aria-label": "场景包只读预览" },
      el("h4", {}, result.title || "场景包预览"),
      el("p", { class: "fun-story-note" }, result.eligible ? "当前条件可开始" : "当前条件未满足（地点或版本）"),
      setting.premise ? el("p", {}, setting.premise) : null,
      setting.opening ? el("p", { class: "fun-story-note" }, `开场：${setting.opening}`) : null,
      (setting.canon ?? []).length ? el(
        "div",
        {},
        el("strong", {}, "正史（不可改写）"),
        el("ul", {}, setting.canon.map((line2) => el("li", {}, line2)))
      ) : null,
      (setting.cast ?? []).length ? el("p", { class: "fun-story-note" }, `人物：${setting.cast.join("、")}`) : null,
      (setting.ends ?? []).length ? el("p", { class: "fun-story-note" }, `可能的收尾：${setting.ends.join("、")}`) : null
    );
  };
  const previewButton = button2("预览表单草稿", async () => {
    if (!validateForm()) return;
    const result = await save(report, JSON.stringify(buildPack()), "preview", []);
    if (result?.ok) playtestBox.replaceChildren(freePreview(result));
  }, { class: "fun-story-action" });
  const playtestButton = button2("隔离试玩", async () => {
    if (!validateForm()) return;
    playtestBox.replaceChildren();
    const result = await save(report, JSON.stringify(buildPack()), "playtest", []);
    if (!result?.ok) {
      report.set("隔离试玩未能继续。", result);
      return;
    }
    report.set("试玩只显示开场；真正的每一回合要开始故事之后才有主持。没有写入行程、回忆或解锁。", result);
    playtestBox.replaceChildren(el("div", {}, el("strong", {}, result.path?.[0]?.event ?? "（没有开场）")));
  }, { class: "fun-story-action" });
  let stickyStatus;
  const saveButton = button2("保存自由场景包", async () => {
    if (!validateForm()) return;
    const submitted = fingerprint();
    const result = await save(report, JSON.stringify(buildPack()), "import", []);
    if (result?.ok && submitted === fingerprint()) {
      baseline = submitted;
      stickyStatus.textContent = t.storySaved;
    }
    onDirty();
  }, { class: "fun-story-action fun-story-primary fun-story-free-save" });
  const group = (name, content, open = true) => el(
    "details",
    { class: "fun-story-group fun-story-free-group", ...open ? { open: "" } : {} },
    el("summary", {}, name),
    el("div", { class: "fun-story-group-content" }, content)
  );
  const node2 = el(
    "section",
    { class: "fun-story-simple fun-story-free-form", "aria-label": "自由场景包表单" },
    el("p", { class: "fun-story-free-note" }, "只写大方向、正史、人物和收尾条件；每一回合怎么演交给主持。写到一半可以展开下面的 JSON 看结构。"),
    group("作品资料", el(
      "div",
      {},
      el("div", { class: "fun-story-grid" }, label("地点", place), label("故事标题", title, 80), label("故事标识", id), label("参与方式", participation)),
      el("div", { class: "fun-story-grid" }, label("作者", author), label("作品版本", release), label("类型", genre), label("回合上限", maxTurns)),
      el("div", { class: "fun-story-grid" }, label("无剧透简介", synopsis, 240))
    )),
    group("大方向与正史", el(
      "div",
      {},
      el("div", { class: "fun-story-grid" }, label("大方向（premise）", premise)),
      el("div", { class: "fun-story-grid" }, label("开场白", opening, 0)),
      el("div", { class: "fun-story-grid" }, label("正史：每行一条，至少三条，主持不能推翻", canon, 0)),
      el("div", { class: "fun-story-grid" }, label("禁区：每行一条，可选", forbidden))
    )),
    group("人物与地点", el(
      "div",
      {},
      el("div", { class: "fun-story-grid" }, label("人物名字", castName), label("身份 / 关系", castRole), label("他的秘密（玩家不知道）", castSecret)),
      el("div", { class: "fun-story-grid" }, label("这一幕的地方名", locName), label("这一处的样子", locDesc))
    )),
    group("状态与收尾", el(
      "div",
      {},
      el("div", { class: "fun-story-grid" }, label("进展标记（flag）", flagLabel), label("计数（counter）", counterLabel), label("计数上限", counterMax)),
      el("div", { class: "fun-story-grid" }, label("现状（fact）", factLabel), label("现状初值", factInitial)),
      el("div", { class: "fun-story-grid" }, label("目标文案", goalText), label("收尾文案", endText), label("收尾阈值", endThreshold)),
      el("p", { class: "fun-story-note" }, "达成「进展标记」且计数到阈值时，主持才能请求收尾；程序判定通过才真的结束。")
    )),
    el(
      "div",
      { class: "fun-story-sticky-actions" },
      el("div", { class: "fun-story-template-row", "aria-label": "自由叙事模板" }, button2("自由叙事模板", () => {
        if (!confirmTemplate()) return;
        const freeFields = { title, synopsis, premise, opening, canon, "cast-name": castName, "loc-name": locName };
        const values = { title: "夜半灯塔小记", synopsis: "在海边灯塔里听一段关于旧信件的自由故事。", premise: "夜色降临后，灯塔守望员正准备收拾桌面上的旧信封。", opening: "海风拍打着灯塔的玻璃窗，桌上的铜铃轻轻响了一声。", canon: "灯塔里一直保存着十年前寄出却被退回的信。\n守望员只在有人真诚询问时才提起信上的地址。\n天亮前潮水不会退去。", "cast-name": "阿汐", "loc-name": "海边灯塔" };
        for (const [key, value] of Object.entries(values)) {
          if (freeFields[key]) freeFields[key].value = value;
        }
        if (!place.value && place.options?.length > 1) place.value = place.options[1].value;
        for (const field of controls) {
          field.dispatchEvent?.(new Event("input"));
          field.fire?.("input");
        }
        markDirty();
      })),
      el("div", { class: "fun-story-row" }, saveButton, previewButton, playtestButton, stickyStatus = el("span", { class: "fun-story-sticky-status", role: "status", "aria-live": "polite" }))
    ),
    report.node,
    playtestBox
  );
  const controls = [...node2.querySelectorAll("input"), ...node2.querySelectorAll("select"), ...node2.querySelectorAll("textarea")];
  const fingerprint = () => JSON.stringify(controls.map((field) => field.value));
  let baseline = fingerprint();
  const markDirty = () => {
    onDirty();
    stickyStatus.textContent = fingerprint() === baseline ? "" : t.storyEditorDirty;
  };
  for (const field of controls) for (const eventName of ["input", "change"]) field.addEventListener(eventName, markDirty);
  function update(items) {
    const selected = place.value;
    place.replaceChildren(
      el("option", { value: "" }, "选择地点"),
      ...items.map((item) => el("option", { value: item.id }, item.name || item.id))
    );
    place.value = selected || "";
    if (!selected) baseline = fingerprint();
  }
  update([]);
  return { node: node2, update, isDirty: () => fingerprint() !== baseline };
}
function mountStories(ctx) {
  const { root } = ctx;
  const t = storyText(ctx.language);
  const storageKey = `fun:story-editor:v2:${ctx.worldId ?? ctx.pageId ?? "world:fun"}`;
  const storage = () => root.ownerDocument?.defaultView?.localStorage ?? globalThis.localStorage;
  let expanded = false;
  try {
    expanded = storage()?.getItem(storageKey) === "expanded";
  } catch {
  }
  const box = el("div", { class: "fun-ui fun-stories" });
  root.replaceChildren(el("style", {}, SHARED_CSS + CSS), box);
  let busy = false;
  let listRequest = 0;
  let lastPacks;
  let draftEdits = 0;
  let jsonBaseline = "";
  let editingId = "";
  const jsonDrafts = /* @__PURE__ */ new Map();
  const dirtyBadge = el("span", { class: "fun-story-dirty", role: "status" });
  const authorContent = el("div", { class: "fun-story-author-content", id: "fun-story-author-content" });
  const editorToggle = button2("", () => setExpanded(!expanded), { class: "fun-story-editor-toggle", "aria-controls": "fun-story-author-content" });
  const authoring = el(
    "section",
    { class: "fun-story-editor fun-story-authoring", "aria-label": t.storyEditorTitle },
    el("div", { class: "fun-story-editor-head" }, el("h3", {}, t.storyEditorTitle), dirtyBadge, editorToggle),
    authorContent
  );
  function updateDirty() {
    const otherDirty = [...jsonDrafts].some(([id, cached]) => id !== editingId && cached.value !== cached.baseline);
    const dirty = Boolean(simple?.isDirty() || free?.isDirty() || draft?.value !== jsonBaseline || otherDirty);
    dirtyBadge.textContent = dirty ? t.storyEditorDirty : "";
    dirtyBadge.hidden = !dirty;
  }
  function setExpanded(value, scroll = false) {
    expanded = value;
    authorContent.hidden = !value;
    editorToggle.setAttribute("aria-expanded", String(value));
    editorToggle.textContent = value ? t.storyEditorCollapse : t.storyEditorExpand;
    try {
      storage()?.setItem(storageKey, value ? "expanded" : "collapsed");
    } catch {
    }
    updateDirty();
    if (scroll) authoring.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }
  function button2(text2, handler, attrs = {}) {
    const node2 = el("button", { type: "button", ...attrs }, text2);
    node2.addEventListener("click", () => {
      if (node2.getAttribute("aria-disabled") !== "true" && !ctx.signal?.aborted) handler();
    });
    return node2;
  }
  const errorResult = (error) => ({ ok: false, error: error?.message ?? String(error) });
  function downloadBytes(bytes2, filename, type = "application/octet-stream") {
    const doc = root.ownerDocument;
    if (typeof Blob !== "function" || !doc?.createElement) return false;
    const href = globalThis.URL?.createObjectURL?.(new Blob([bytes2], { type }));
    if (!href) return false;
    const link = doc.createElement("a");
    link.href = href;
    link.download = filename;
    link.click?.();
    globalThis.URL.revokeObjectURL?.(href);
    return true;
  }
  const cardBytes = (json, title) => encodePngTextChunk(
    createCoverPng({ title, subtitle: "从0开始的肥鱼大冒险 · 故事卡" }),
    "cortico-fun-story",
    bytesToBase64(new TextEncoder().encode(json))
  );
  function setBusy(value) {
    busy = value;
    for (const node2 of box.querySelectorAll(".fun-story-action")) node2.setAttribute("aria-disabled", String(value));
  }
  async function run(report, pending, method, args, render) {
    if (busy) return;
    setBusy(true);
    report.set(pending);
    try {
      const result = await ctx.invoke(method, [args]);
      if (!ctx.signal?.aborted) await render(result ?? { ok: false, error: "返回结果为空。" });
      return result;
    } catch (error) {
      if (!ctx.signal?.aborted) report.set("", errorResult(error));
      return errorResult(error);
    } finally {
      if (!ctx.signal?.aborted) setBusy(false);
    }
  }
  const place = el("select", { class: "fun-story-place" });
  const defaultPlace = () => el("option", { value: "" }, "默认地点");
  place.appendChild(defaultPlace());
  const draft = el("textarea", { class: "fun-story-json", rows: "8", spellcheck: "false", placeholder: "粘贴故事包 JSON…" });
  const overwrite = el("input", { type: "checkbox", class: "fun-story-overwrite" });
  const editorReport = feedback2();
  const editorResult = el("div", { class: "fun-story-result" });
  const importBind = el("div", { class: "fun-story-bind fun-story-bind-import", hidden: true });
  let bindTarget = "";
  function hideImportBind() {
    importBind.hidden = true;
    importBind.replaceChildren();
    bindTarget = "";
  }
  function showImportBind(placeId) {
    const venues = lastData?.places ?? [];
    if (!venues.length) return;
    const select = el("select", { class: "fun-story-bind-place", "aria-label": "导入时绑定到的地点" });
    select.appendChild(el("option", { value: "" }, "选择要绑定到的地点"));
    for (const venue of venues) select.appendChild(el("option", { value: venue.id }, `${venue.name || venue.id} · ${venue.id}`));
    select.value = venues.some((venue) => venue.id === bindTarget) ? bindTarget : "";
    select.addEventListener("change", () => {
      bindTarget = select.value;
    });
    importBind.replaceChildren(
      el("p", { class: "fun-story-note" }, `包里写的地点编号「${placeId}」在地点册里没有。选一处现有地点，再点「导入故事包」，这次会直接把包绑过去。`),
      el("div", { class: "fun-story-row" }, select)
    );
    importBind.hidden = false;
  }
  draft.addEventListener("input", () => {
    draftEdits += 1;
    if (!busy) editorReport.set();
    editorResult.replaceChildren();
    hideImportBind();
    updateDirty();
  });
  const editingLabel = el("p", { class: "fun-story-note fun-story-editing", role: "status" });
  const retainJson = () => jsonDrafts.set(editingId, { value: draft.value, baseline: jsonBaseline, overwrite: overwrite.checked });
  function loadJson(value, id = "", title = "") {
    ctx.openEditor?.();
    retainJson();
    editingId = id;
    const cached = jsonDrafts.get(id);
    const retained = id && cached?.value === cached?.baseline ? null : cached;
    draft.value = retained?.value ?? value;
    jsonBaseline = retained?.baseline ?? value;
    overwrite.checked = retained?.overwrite ?? Boolean(id);
    draftEdits += 1;
    editingLabel.textContent = id ? `${t.storyEditing} · ${title || id}` : "";
    editorResult.replaceChildren();
    editorReport.set(retained && retained.value !== retained.baseline ? t.storyEditRetained : id ? t.storyEditLoaded : t.storyNewJsonReady);
    setAuthorMode("json");
    setExpanded(true, true);
    draft.focus({ preventScroll: true });
  }
  function editAction(text2, method, pending) {
    return button2(text2, () => {
      const json = draft.value;
      const edits = draftEdits;
      const placeId = place.value;
      const args = method === "template" ? placeId ? { placeId } : {} : { json };
      if (method === "import") {
        if (overwrite.checked) args.replace = true;
        if (bindTarget) args.bindPlaceId = bindTarget;
      }
      editorResult.replaceChildren();
      void run(editorReport, pending, method, args, async (result) => {
        const changed = draftEdits !== edits || draft.value !== json;
        const previous = changed ? "上次提交：" : "";
        if (method === "template") {
          if (result.ok && !changed && (!draft.value || draft.value === jsonBaseline)) {
            if (typeof result.json !== "string") throw new Error("模板没有返回 JSON。");
            draft.value = result.json;
            jsonBaseline = "";
            editingId = "";
            editingLabel.textContent = "";
            overwrite.checked = false;
            updateDirty();
          } else if (result.ok && !changed) {
            const output = el("textarea", { class: "fun-story-export", rows: "6", readonly: "", spellcheck: "false" });
            output.value = result.json;
            editorResult.appendChild(output);
          }
          editorReport.set(result.ok ? changed || draft.value !== result.json ? "草稿已修改，保留当前内容。" : "模板已填入。" : "", result);
        } else if (method === "validate") {
          editorReport.set(previous + (result.ok ? result.placeMissing ? "结构校验通过，但包里的地点在本地没有。" : "校验通过。" : "校验未通过。"), result);
          if (result.ok && result.placeMissing) showImportBind(result.pack?.placeId ?? "");
        } else if (method === "preview") {
          editorReport.set(previous + (result.ok ? "只读预览已生成。" : "预览失败。"), result);
          if (result.ok) editorResult.appendChild(previewGraph(result));
          if (result.ok && result.placeMissing) showImportBind(result.placeId ?? "");
        } else {
          editorReport.set(previous + (result.ok ? `已导入${result.id ? ` · ${result.id}` : ""}。` : "导入失败。"), result);
          if (!result.ok && result.placeMissing) showImportBind(result.placeId ?? "");
          if (result.ok) {
            hideImportBind();
            if (!changed) jsonBaseline = json;
            overwrite.checked = false;
            updateDirty();
            await load();
          }
        }
      });
    }, { class: `fun-story-action${method === "import" ? " fun-story-primary" : ""}` });
  }
  const loadReport = feedback2();
  const libraryReport = feedback2();
  const packList = el("div", { class: "fun-story-list" });
  const refreshButton = button2("刷新列表", () => {
    void load();
  });
  let packFilter = "all";
  let lastData = null;
  const countNote = el("span", { class: "fun-story-count" });
  const filterButtons = [];
  const filters = el("nav", { class: "fun-story-filters", "aria-label": "作品筛选" });
  for (const [id, label2] of [["all", "全部作品"], ["builtin", "内置故事"], ["mine", "我的作品"]]) {
    const node2 = button2(label2, () => {
      packFilter = id;
      syncFilters();
      renderCards();
    }, { "aria-pressed": "false" });
    node2.setAttribute("data-filter", id);
    filterButtons.push(node2);
    filters.appendChild(node2);
  }
  function syncFilters() {
    for (const node2 of filterButtons) node2.setAttribute("aria-pressed", String(node2.getAttribute("data-filter") === packFilter));
  }
  syncFilters();
  const savePack = (report, json, method = "import", path = []) => run(
    report,
    method === "playtest" ? "正在隔离试玩…" : "正在保存新故事包…",
    method,
    { json, ...method === "playtest" ? { path } : {} },
    async (result) => {
      if (method === "preview") {
        report.set(result.ok ? "只读预览已生成，没有保存故事或推进行程。" : "预览失败。", result);
        return;
      }
      if (method === "playtest") {
        report.set(result.ok ? "试玩仅使用临时状态，没有写入正式行程或解锁。" : "隔离试玩失败。", result);
        return;
      }
      report.set(result.ok ? `已保存新故事包${result.id ? ` · ${result.id}` : ""}。` : "保存失败。", result);
      if (result.ok) await load();
    }
  );
  const confirmTemplate = () => {
    if (!simple?.isDirty() && !free?.isDirty()) return true;
    const confirm = root.ownerDocument?.defaultView?.confirm ?? globalThis.confirm;
    return typeof confirm === "function" && confirm.call(root.ownerDocument?.defaultView, "当前表单有未保存的修改，确定要用模板覆盖吗？");
  };
  const simple = simpleEditor(button2, savePack, updateDirty, t, confirmTemplate);
  const free = freeEditor(button2, savePack, updateDirty, t, confirmTemplate);
  let authorMode = "static";
  const MODES = [
    ["static", "选项式故事", "先选地点，再写开场、人物与分支。想让故事顺着走，也可以做一个只写设定的场景包。"],
    ["free", "自由场景包", "只写大方向、正史、人物和收尾条件；每一回合怎么演交给主持。"],
    ["json", "从文件导入", "选一个导出的 .json 文件，或直接粘贴；校验、预览与导入都在这儿，导入会写进故事库。"]
  ];
  const modeButtons = new Map(MODES.map(([id, label2]) => [id, button2(label2, () => setAuthorMode(id), { class: "fun-story-mode-tab", "aria-pressed": "false" })]));
  const modeBar = el("div", { class: "fun-story-mode", role: "group", "aria-label": "从哪儿开始" }, [...modeButtons.values()]);
  const modeNote = el("p", { class: "fun-story-mode-note" });
  function setAuthorMode(mode) {
    authorMode = mode;
    for (const [id, node2] of modeButtons) node2.setAttribute("aria-pressed", String(id === mode));
    simple.node.hidden = mode !== "static";
    free.node.hidden = mode !== "free";
    jsonPane.hidden = mode !== "json";
    modeNote.textContent = MODES.find(([id]) => id === mode)?.[2] ?? "";
    updateDirty();
  }
  const jsonFile = el("input", { type: "file", accept: ".json,.png,application/json,image/png", hidden: true, class: "fun-story-json-file", "aria-label": "选择故事包 JSON 或 PNG 文件" });
  const jsonFileNote = el("p", { class: "fun-story-file-note", role: "status" }, "单个 .json 或 PNG 故事卡，≤ 32 KB；也可以直接粘贴到下面");
  const jsonPick = button2("选择 JSON / PNG 文件…", () => jsonFile.click(), { class: "fun-story-file-btn" });
  jsonFile.addEventListener("change", () => {
    const file = jsonFile.files?.[0];
    jsonFile.value = "";
    if (!file) return;
    const size = Number(file.size) || 0;
    if (size > 32 * 1024) {
      jsonFileNote.setAttribute("data-state", "error");
      jsonFileNote.textContent = `「${file.name}」有 ${(size / 1024).toFixed(1)} KB，超过 32 KB 上限`;
      return;
    }
    void (async () => {
      try {
        let text2;
        if (String(file.type).toLowerCase() === "image/png" || /\.png$/iu.test(file.name)) {
          const encoded = decodePngTextChunk(new Uint8Array(await file.arrayBuffer()), "cortico-fun-story");
          if (!encoded) throw new Error("这张 PNG 没有故事卡元数据。");
          text2 = new TextDecoder().decode(base64ToBytes(encoded));
        } else text2 = String(await file.text()).replace(/^\uFEFF/, "");
        JSON.parse(text2);
        draft.value = text2;
        jsonBaseline = "";
        editingId = "";
        editingLabel.textContent = "";
        draftEdits += 1;
        setAuthorMode("json");
        jsonFileNote.setAttribute("data-state", "ok");
        jsonFileNote.textContent = `已选 ${file.name} · ${(size / 1024).toFixed(1)} KB，确认无误再点「导入故事包」`;
        updateDirty();
      } catch (error) {
        jsonFileNote.setAttribute("data-state", "error");
        jsonFileNote.textContent = error instanceof SyntaxError ? "这个文件不是有效的 JSON，先确认导出的是故事包。" : error?.message || "这个文件读不出来，换一个 .json 或 .png 试试。";
      }
    })();
  });
  const jsonDraftLabel = el("label", { class: "fun-story-field" }, "故事包 JSON", draft);
  const jsonPreviewBox = el("div", { class: "fun-story-preview", hidden: true });
  let jsonSubTab = "edit";
  const renderJsonPreview = () => {
    const raw = String(draft.value ?? "").trim();
    if (!raw) {
      jsonPreviewBox.replaceChildren(el("p", { class: "fun-story-note" }, "还没有 JSON 内容，先在「编辑」页签粘贴或选择文件。"));
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      jsonPreviewBox.replaceChildren(el("p", { class: "fun-story-inline-hint", "data-state": "error" }, "JSON 格式有误，请切回「编辑」页签检查语法。"));
      return;
    }
    const pack = parsed?.pack && typeof parsed.pack === "object" ? parsed.pack : parsed;
    const isFree = pack?.version === 3 || pack?.metadata?.mode === "free";
    const part = pack?.metadata?.participation === "duo" ? "双人" : pack?.metadata?.participation === "group" ? "多人" : "单人";
    const nodeCount = Array.isArray(pack?.nodes) ? pack.nodes.length : isFree ? 1 : 0;
    const placeId = String(pack?.placeId || "").trim();
    const localPlaces = lastData?.places ?? [];
    const matchedPlace = placeId ? localPlaces.find((item) => item.id === placeId) : null;
    const placeStatus = !placeId ? "未填写绑定地点（placeId）" : localPlaces.length && !matchedPlace ? `本地地点库未找到「${placeId}」（导入后可在作品卡上改绑）` : matchedPlace?.name || placeId;
    const warnings = [];
    if (!pack?.title) warnings.push("缺少故事标题（title）");
    if (!isFree && (!Array.isArray(pack?.nodes) || !pack.nodes.length)) warnings.push("选项式故事缺少 nodes 节点列表");
    if (!isFree && !pack?.start) warnings.push("缺少起始节点（start）");
    jsonPreviewBox.replaceChildren(
      el(
        "div",
        { class: "fun-story-row" },
        el("strong", {}, pack?.title || pack?.id || "未命名故事包"),
        createBadge(isFree ? "自由叙事" : "选项式"),
        createBadge(part)
      ),
      el("p", { class: "fun-story-note" }, `节点数：${nodeCount} · 格式 v${pack?.version ?? 1} · 绑定地点：${placeStatus}`),
      pack?.description ? el("p", {}, pack.description) : null,
      warnings.length ? el("div", { class: "fun-story-inline-hint", "data-state": "error" }, warnings.join("；")) : null
    );
  };
  const jsonEditTab = button2("编辑", () => setJsonSubTab("edit"), { class: "fun-story-tab-btn", role: "tab", "aria-selected": "true" });
  const jsonPreviewTab = button2("预览", () => setJsonSubTab("preview"), { class: "fun-story-tab-btn", role: "tab", "aria-selected": "false" });
  function setJsonSubTab(tab) {
    jsonSubTab = tab;
    jsonEditTab.setAttribute("aria-selected", String(tab === "edit"));
    jsonPreviewTab.setAttribute("aria-selected", String(tab === "preview"));
    jsonDraftLabel.hidden = tab !== "edit";
    jsonPreviewBox.hidden = tab !== "preview";
    if (tab === "preview") renderJsonPreview();
  }
  draft.addEventListener("input", () => {
    if (jsonSubTab === "preview") renderJsonPreview();
  });
  const jsonPane = el(
    "section",
    { class: "fun-story-advanced fun-story-json-editor fun-story-json-pane fun-story-mode-pane", "data-pane": "json", "aria-label": "从文件导入", hidden: true },
    el("div", { class: "fun-story-file" }, jsonPick, jsonFile, jsonFileNote),
    el("div", { class: "fun-story-row" }, el("h3", {}, "完整 JSON"), button2(t.storyNewJson, () => loadJson(""))),
    editingLabel,
    el(
      "div",
      { class: "fun-story-row" },
      el("label", { class: "fun-story-field" }, "模板地点", place),
      editAction("填入模板", "template", "正在取模板…"),
      button2("自由模式模板", () => {
        const placeId = place.value;
        const args = { ...placeId ? { placeId } : {}, mode: "free" };
        editorResult.replaceChildren();
        void run(editorReport, "正在取模板…", "template", args, (result) => {
          if (!result.ok || typeof result.json !== "string") {
            editorReport.set("模板没有返回 JSON。", result);
            return;
          }
          draft.value = result.json;
          jsonBaseline = "";
          editingId = "";
          editingLabel.textContent = "";
          setAuthorMode("json");
          setExpanded(true, true);
          updateDirty();
          if (jsonSubTab === "preview") renderJsonPreview();
          editorReport.set("自由模式模板已填入：只写设定与收尾条件，不写分支。", result);
        });
      }, { class: "fun-story-action" })
    ),
    el("div", { class: "fun-story-tabs", role: "tablist", "aria-label": "JSON 导入视图" }, jsonEditTab, jsonPreviewTab),
    jsonDraftLabel,
    jsonPreviewBox,
    el(
      "div",
      { class: "fun-story-row" },
      editAction("校验 JSON", "validate", "正在校验…"),
      editAction("预览草稿", "preview", "正在预览…"),
      editAction("导入故事包", "import", "正在导入…"),
      el("label", { class: "fun-story-field" }, overwrite, "覆盖同 ID 故事包")
    ),
    importBind,
    editorReport.node,
    editorResult
  );
  authorContent.appendChild(el("p", { class: "fun-story-note" }, t.storyDraftHint));
  authorContent.appendChild(modeBar);
  authorContent.appendChild(modeNote);
  authorContent.appendChild(simple.node);
  authorContent.appendChild(free.node);
  authorContent.appendChild(jsonPane);
  setAuthorMode("static");
  setExpanded(expanded);
  function startNew(mode) {
    setAuthorMode(mode);
    setExpanded(true, true);
    const first = mode === "free" ? free.node.querySelector(".fun-story-free-title") : simple.node.querySelector(".fun-story-author-title");
    first?.focus?.({ preventScroll: true });
  }
  const newButton = button2(`＋ ${t.storyWrite}`, () => startNew("static"), { class: "fun-story-primary fun-story-new" });
  box.replaceChildren(
    el(
      "header",
      { class: "fun-story-heading fun-story-head" },
      el(
        "div",
        { class: "fun-story-head-main" },
        el("p", { class: "fun-story-kicker" }, "从0开始的肥鱼大冒险 · 给下一次出游，写一个故事。"),
        el("h2", {}, "给下一次出游，写一个故事。"),
        el("p", { class: "fun-story-note" }, "故事库、创作与试玩放在一起；平时只看作品，编辑时再展开。")
      ),
      el("div", { class: "fun-story-head-actions" }, newButton)
    ),
    el(
      "div",
      { class: "fun-story-layout" },
      el(
        "div",
        { class: "fun-story-main" },
        authoring,
        el(
          "section",
          { class: "fun-story-library", "aria-label": "故事包列表" },
          el("div", { class: "fun-story-row" }, el("h3", {}, "已收录故事包"), countNote, refreshButton),
          filters,
          loadReport.node,
          libraryReport.node,
          packList
        )
      )
    )
  );
  function packCard(pack) {
    const title = pack.title || pack.id;
    const metadata = pack.metadata;
    const durationLabel = metadata?.durationMinutes === void 0 ? "时长未知" : `${metadata.durationMinutes} 分钟`;
    const report = feedback2();
    const resultBox = el("div", { class: "fun-story-result" });
    const confirm = el("div", { class: "fun-story-confirm" });
    const packAction = (text2, key, handler, css = "") => button2(text2, handler, {
      class: `fun-story-action ${css}`,
      "aria-disabled": String(busy),
      "aria-label": `${text2} ${title}`,
      "data-story-focus": `${pack.id}:${key}`
    });
    const read = (method, label2) => {
      const opener = packAction(label2, method, () => {
        confirm.replaceChildren();
        resultBox.replaceChildren();
        void run(report, method === "preview" ? "正在预览…" : "正在导出…", method, { id: pack.id }, (result) => {
          report.set(result.ok ? method === "preview" ? "只读预览已生成。" : "已导出，可复制 JSON。" : "", result);
          if (!result.ok) return;
          if (method === "preview") {
            resultBox.appendChild(previewGraph(result));
          } else {
            if (typeof result.json !== "string") throw new Error("导出没有返回 JSON。");
            const output = el("textarea", { class: "fun-story-export", rows: "6", readonly: "", spellcheck: "false" });
            output.value = result.json;
            resultBox.appendChild(el("label", { class: "fun-story-field" }, `导出的 JSON · ${title}`, output));
            resultBox.appendChild(button2("导出故事卡 (PNG)", () => {
              if (!downloadBytes(cardBytes(result.json, title), `${pack.id || "story-card"}.png`, "image/png")) {
                report.set("当前环境不支持下载 PNG 故事卡。", { ok: false });
              }
            }));
          }
          resultBox.appendChild(button2("收起", () => {
            resultBox.replaceChildren();
            report.set();
            opener.focus();
          }));
        });
      });
      return opener;
    };
    const mutate = (method, label2) => {
      void run(report, `正在${label2}…`, method, { id: pack.id }, async (result) => {
        libraryReport.set();
        report.set("", result);
        if (!result.ok) return;
        libraryReport.set(`已${label2}「${title}」。`, result);
        await load();
        confirm.replaceChildren();
      });
    };
    const toggle = pack.enabled ? ["disable", "停用"] : ["enable", "启用"];
    const remove = pack.builtin ? null : packAction("移除", "remove", () => {
      const cancel = button2("取消", () => {
        confirm.replaceChildren();
        remove.focus();
      });
      confirm.replaceChildren(
        el("span", {}, `移除「${title}」？`),
        el("div", { class: "fun-story-row" }, cancel, packAction("确认移除", "confirm", () => mutate("remove", "移除"), "fun-story-danger"))
      );
      cancel.focus();
    }, "fun-story-danger");
    const warnings = pack.warnings?.length ? pack.warnings : pack.available === false ? ["绑定地点或区域当前不匹配。"] : [];
    const placeBind = pack.placeMissing ? (() => {
      const venues = lastData?.places ?? [];
      const select = el("select", { class: "fun-story-bind-place", "aria-label": `把「${title}」绑定到的地点` });
      select.appendChild(el("option", { value: "" }, "选择要绑定到的地点"));
      for (const venue of venues) select.appendChild(el("option", { value: venue.id }, `${venue.name || venue.id} · ${venue.id}`));
      const apply = pack.builtin ? null : packAction("绑定到此处", "bind", () => {
        if (!select.value) {
          report.set("先在下拉里选一处地点。");
          return;
        }
        const target = select.value;
        void run(report, "正在绑定…", "rebind", { id: pack.id, placeId: target }, async (result) => {
          report.set("", result);
          if (!result.ok) return;
          libraryReport.set(result.message || "已绑定。", result);
          await load();
        });
      });
      return el(
        "div",
        { class: "fun-story-bind" },
        el("p", { class: "fun-story-note" }, `包里写的地点编号是「${pack.placeId}」，本地没有这处。`),
        apply && venues.length ? el("div", { class: "fun-story-row" }, select, apply) : null
      );
    })() : null;
    const cover = el("div", { class: "fun-story-cover", "aria-hidden": "true" });
    cover.innerHTML = venueArtwork(pack.placeId || "");
    const body = el(
      "div",
      { class: "fun-story-body" },
      el(
        "div",
        { class: "fun-story-row" },
        el("h4", {}, title),
        createBadge(pack.builtin ? "内置" : "自定义"),
        createBadge(pack.enabled ? "已启用" : "已停用", pack.enabled ? "open" : "neutral"),
        pack.available === false ? el("span", { class: "fun-story-badge fun-story-unavailable" }, "暂不可用") : null
      ),
      el("p", { class: "fun-story-note" }, `${pack.placeName || pack.placeId || "未绑定地点"} · ${pack.nodeCount} 个节点 · 格式 v${pack.formatVersion ?? 1} · ${pack.revision}`),
      metadata ? el("p", { class: "fun-story-note" }, `作者：${metadata.author} · 类型：${metadata.genre} · ${metadata.participation === "duo" ? "双人" : "单人"} · 时长：${durationLabel}`) : el("p", { class: "fun-story-note" }, `时长未知 · ${pack.nodeCount} 个节点不用于估算时长`),
      pack.description ? el("p", {}, pack.description) : null,
      warnings.length ? el("div", { class: "fun-story-note" }, messageList(warnings)) : null,
      placeBind,
      el(
        "div",
        { class: "fun-story-row" },
        packAction(t.storyEdit, "edit", () => {
          const edits = draftEdits;
          const before = draft.value;
          void run(report, t.storyEditLoading, "export", { id: pack.id }, (result) => {
            if (!result.ok) {
              report.set("", result);
              return;
            }
            if (typeof result.json !== "string") throw new Error("导出没有返回 JSON。");
            if (draftEdits !== edits || draft.value !== before) {
              report.set(t.storyEditChanged);
              return;
            }
            loadJson(result.json, pack.id, title);
            report.set();
          });
        }),
        read("preview", "预览"),
        read("export", "导出 JSON"),
        packAction(toggle[1], "toggle", () => mutate(...toggle)),
        remove
      ),
      confirm,
      report.node,
      resultBox
    );
    const card = createCard({ className: "fun-story-pack", body: [cover, body] });
    card.setAttribute("data-pack-id", pack.id);
    return card;
  }
  function renderCards() {
    if (!lastData) return;
    const packs = lastData.packs ?? [];
    const visible = packs.filter((pack) => packFilter === "all" || (packFilter === "builtin" ? Boolean(pack.builtin) : !pack.builtin));
    countNote.textContent = `${visible.length} 篇故事 · 选项式与自由模式`;
    lastPacks = `${packFilter}|${JSON.stringify(packs)}`;
    syncFilters();
    if (visible.length) {
      packList.replaceChildren(...visible.map(packCard));
      return;
    }
    packList.replaceChildren(el(
      "section",
      { class: "fun-story-empty" },
      el("h4", {}, packFilter === "all" ? t.storyEmptyTitle : packFilter === "builtin" ? "还没有内置故事" : "还没有自己的作品"),
      el("p", { class: "fun-story-note" }, packFilter === "all" ? t.storyEmptyBody : packFilter === "builtin" ? "内置故事随版本提供，停用后仍会留在这里。" : "从右侧新建一篇，或用完整 JSON 导入。"),
      packFilter === "all" ? button2(t.storyWrite, () => {
        ctx.openEditor?.();
        setExpanded(true, true);
        editorToggle.focus({ preventScroll: true });
      }) : null
    ));
  }
  function renderList(data) {
    lastData = data;
    const selected = place.value;
    place.replaceChildren(
      defaultPlace(),
      ...data.places.map((item) => el("option", { value: item.id }, item.name || item.id)),
      ...selected && !data.places.some((item) => item.id === selected) ? [el("option", { value: selected }, selected)] : []
    );
    place.value = selected;
    simple.update(data.places);
    free.update(data.places);
    const signature = `${packFilter}|${JSON.stringify(data.packs)}`;
    if (signature === lastPacks) return;
    const focused = root.activeElement ?? document.activeElement;
    const buttonWasFocused = [...packList.querySelectorAll("button")].includes(focused);
    const focusKey = focused?.getAttribute?.("data-story-focus");
    renderCards();
    if (buttonWasFocused) {
      const replacement = [...packList.querySelectorAll("button")].find((node2) => focusKey && node2.getAttribute("data-story-focus") === focusKey);
      (replacement || refreshButton).focus();
    }
  }
  async function load() {
    if (ctx.signal?.aborted) return;
    const sequence = ++listRequest;
    refreshButton.setAttribute("aria-disabled", "true");
    loadReport.set("正在读取故事包…");
    try {
      const data = await ctx.invoke("list", []);
      if (sequence !== listRequest || ctx.signal?.aborted) return;
      if (!data?.ok) {
        loadReport.set("列表加载失败。", data ?? { ok: false });
        return;
      }
      renderList(data);
      loadReport.set("", data);
    } catch (error) {
      if (sequence === listRequest && !ctx.signal?.aborted) loadReport.set("列表加载失败。", errorResult(error));
    } finally {
      if (sequence === listRequest && !ctx.signal?.aborted) {
        refreshButton.setAttribute("aria-disabled", "false");
        refreshButton.textContent = loadReport.node.querySelector(".fun-story-errors").textContent ? "重试" : "刷新列表";
      }
    }
  }
  void load();
  return { refresh: load, expand: () => setExpanded(true, true) };
}

// webui/story/controller.js
function createStoryController(ctx, onChange = () => {
}, environment = {}) {
  const doc = environment.document ?? globalThis.document;
  const win = environment.window ?? globalThis.window;
  const state = {
    snapshot: null,
    loading: true,
    busy: "",
    error: "",
    notice: "",
    reason: "",
    dmBusy: false,
    autoRunning: false,
    autoAuthorized: false,
    autoplay: false,
    recovering: false,
    ready: false,
    batch: null
  };
  let mounted = !ctx.signal?.aborted;
  let generation = 0;
  let requestVersion = 0;
  let autoJob = null;
  let modeJob = null;
  let mutationJob = null;
  let pauseJob = null;
  const hidden = () => doc?.visibilityState === "hidden";
  const alive = () => mounted && !ctx.signal?.aborted;
  const emit = () => {
    if (alive()) onChange(state);
  };
  const trip = () => state.snapshot?.trip;
  const token = () => state.snapshot?.autonomy?.token;
  const description = (error) => typeof error === "string" ? error : error?.message ?? "请求未完成，请重新读取实际进度。";
  const waits = /* @__PURE__ */ new Set();
  const invalidate = () => {
    generation += 1;
    state.autoAuthorized = false;
    state.loading = false;
    for (const cancel of [...waits]) cancel();
  };
  function pace() {
    const ms = environment.pacingMs ?? 650;
    if (ms <= 0) return Promise.resolve();
    return new Promise((resolve) => {
      let timer;
      const finish = () => {
        waits.delete(finish);
        timer?.dispose();
        resolve();
      };
      waits.add(finish);
      if (ctx.timeout) timer = ctx.timeout(finish, ms);
      else {
        const id = setTimeout(finish, ms);
        timer = { dispose: () => clearTimeout(id) };
      }
    });
  }
  const same = (identity) => alive() && !hidden() && state.autoAuthorized && generation === identity.generation && trip()?.id === identity.id && trip()?.stamp === identity.stamp && token() === identity.token && state.snapshot?.autonomy?.enabled === true;
  async function call(method, payload, opts = {}) {
    if (typeof ctx.storyCall !== "function") throw new Error("故事面板尚未连接调用适配器，请提供 ctx.storyCall。");
    const result = await ctx.storyCall(method, payload, {
      timeoutMs: method === "auto" && payload?.batch !== void 0 ? 1e5 : ["say", "decide", "dmPropose", "improvise"].includes(method) ? 15e4 : 2e4,
      ...opts.keepalive ? {} : { signal: ctx.signal },
      ...opts
    });
    if (!result || result.ok !== true && !(method === "auto" && payload?.batch !== void 0 && result.batch)) throw new Error(description(result?.error ?? "服务没有返回可确认的结果。"));
    return result;
  }
  function apply(snapshot) {
    if (!snapshot || !Object.hasOwn(snapshot, "trip") || !snapshot.autonomy) {
      throw new Error("故事状态不完整，请重新读取实际进度。");
    }
    state.snapshot = snapshot;
    state.ready = true;
    state.autoplay = snapshot.autoplay === true;
    if (!snapshot.trip || snapshot.trip.state !== "active" || !snapshot.autonomy.enabled) state.autoAuthorized = false;
  }
  function identityPayload() {
    const current = trip();
    if (!current || current.stamp === void 0 || current.stamp === null) throw new Error("缺少行程版本，请先刷新进度。");
    return { tripId: current.id, stamp: current.stamp };
  }
  async function pause(reason = "", quiet = false) {
    invalidate();
    if (reason) state.notice = reason;
    state.autoRunning = false;
    const current = trip();
    const currentToken = token();
    if (!current || !currentToken) {
      emit();
      return;
    }
    if (pauseJob) {
      emit();
      return pauseJob;
    }
    const version = ++requestVersion;
    const job = (async () => {
      try {
        const snapshot = await call("pause", { tripId: current.id, token: currentToken }, { keepalive: true });
        if (alive() && version === requestVersion) apply(snapshot);
      } catch (error) {
        if (alive() && !quiet) state.error = `暂停未获确认：${description(error)} 请刷新核对。`;
      } finally {
        if (pauseJob === job) pauseJob = null;
        emit();
      }
    })();
    pauseJob = job;
    emit();
    return job;
  }
  function maybeResume() {
    if (!alive() || hidden() || !state.ready || state.recovering || !state.autoplay) return;
    if (modeJob || mutationJob || autoJob) return;
    const current = trip();
    if (!current || current.state !== "active" || current.step === "blocked" || current.actor === "owner") return;
    if (state.snapshot?.autonomy?.stop) {
      if (!state.notice) {
        state.notice = state.snapshot.autonomy.reason ?? "这一段已经走完，等你决定下一步。";
        emit();
      }
      return;
    }
    if (state.snapshot?.autonomy?.enabled && state.autoAuthorized) return;
    void setMode(true);
  }
  async function refresh({ initial = false } = {}) {
    if (!alive() || state.loading && !initial || mutationJob || modeJob) return;
    invalidate();
    const version = ++requestVersion;
    state.loading = true;
    state.error = "";
    state.reason = "";
    emit();
    try {
      const snapshot = await call("status");
      if (!alive() || version !== requestVersion) return;
      apply(snapshot);
      if (snapshot.autonomy.enabled) await pause("已读取真实进度。自主游玩已暂停，继续前请明确开启。");
      maybeResume();
    } catch (error) {
      if (alive() && version === requestVersion) {
        state.error = description(error);
        state.ready = false;
      }
    } finally {
      if (alive() && version === requestVersion || alive() && !state.autoAuthorized) {
        state.loading = false;
        emit();
      }
    }
  }
  async function recover(error) {
    invalidate();
    state.recovering = true;
    state.ready = false;
    state.error = `操作未获确认：${description(error)} 不会自动重试，正在核对实际进度。`;
    emit();
    await pause("", true);
    if (!alive()) return;
    const version = ++requestVersion;
    try {
      const snapshot = await call("status");
      if (!alive() || version !== requestVersion) return;
      apply(snapshot);
      if (snapshot.autonomy.enabled) await pause("自主游玩已暂停，请核对最新记录后再操作。");
      state.notice = "已重新读取实际进度；请核对发生过的事件，再决定下一步。";
    } catch (statusError) {
      if (alive()) state.error += ` 读取失败：${description(statusError)}`;
    } finally {
      state.recovering = false;
      emit();
    }
  }
  async function runAuto() {
    if (autoJob || !alive() || hidden() || !state.autoAuthorized) return;
    const epoch = generation;
    const job = (async () => {
      let steps = 0;
      while (alive() && !hidden() && state.autoAuthorized && generation === epoch) {
        const autonomy = state.snapshot?.autonomy;
        if (steps >= Math.min(60, Math.max(4, Number(autonomy?.limit?.steps) || 24))) {
          await pause("已到达本窗口的安全步数上限，请查看进度后继续。");
          break;
        }
        const current = trip();
        if (!current || current.state !== "active" || !autonomy?.enabled || !autonomy.token) break;
        if (autonomy.stop) {
          await pause(autonomy.reason ?? "这一段的额度用完了，接下来可以亲自继续。");
          break;
        }
        if (current.step === "blocked" || current.blocked) {
          await pause("当前行程暂时受阻，请查看提示后亲自处理。");
          break;
        }
        const identity = { generation, id: current.id, stamp: current.stamp, token: autonomy.token };
        state.autoRunning = true;
        state.busy = "鱼正在看一看";
        emit();
        try {
          let snapshot;
          if (current.step === "say") {
            state.busy = "鱼正在想一想";
            emit();
            const line2 = await call("improvise", { tripId: identity.id, stamp: identity.stamp, token: identity.token });
            if (!same(identity)) break;
            if (typeof line2.say !== "string" || !line2.say || typeof line2.ticket !== "string") throw new Error("没有收到可核验的台词凭证。");
            state.reason = typeof line2.reason === "string" ? line2.reason : "";
            emit();
            state.busy = "正在确认这一句";
            emit();
            snapshot = await call("say", {
              tripId: identity.id,
              stamp: identity.stamp,
              say: line2.say,
              auto: true,
              token: identity.token,
              ticket: line2.ticket
            });
          } else {
            let ticket;
            if (current.step === "choose") {
              state.busy = "鱼正在想一想";
              emit();
              const decision = await call("decide", { ...identityPayload(), token: identity.token });
              if (!same(identity)) break;
              if (decision.trip?.id !== identity.id || decision.trip?.stamp !== identity.stamp || decision.autonomy?.token !== identity.token || !decision.autonomy.enabled) {
                throw new Error("作决定期间实际进度或游玩模式已改变。");
              }
              if (!Object.hasOwn(decision, "ticket") || decision.ticket == null) throw new Error("没有收到可核验的决定凭证。");
              ticket = decision.ticket;
              state.reason = typeof decision.reason === "string" ? decision.reason : "";
              emit();
            }
            if (!same(identity)) break;
            state.busy = "正在确认这一步";
            emit();
            snapshot = await call("auto", {
              tripId: identity.id,
              stamp: identity.stamp,
              token: identity.token,
              ...ticket === void 0 ? {} : { ticket }
            });
          }
          if (!alive()) break;
          if (!same(identity)) {
            await recover("模式已改变，正在确认已提交动作的结果。");
            break;
          }
          apply(snapshot);
          steps += 1;
          emit();
          const next = trip();
          if (next?.actor === "owner") {
            invalidate();
            state.notice = "轮到你选择；选完鱼会接着走。";
            break;
          }
          if (next && next.id === identity.id && next.stamp === identity.stamp && state.snapshot.autonomy.enabled) {
            throw new Error("操作后行程版本没有变化，已停止继续推进。");
          }
          if (!next || next.state !== "active") {
            invalidate();
            state.notice = "这一趟已收好，可以去回忆里翻看。";
            break;
          }
          state.busy = "";
          state.autoRunning = false;
          emit();
          await pace();
          if (!alive() || hidden() || !state.autoAuthorized || generation !== epoch) break;
        } catch (error) {
          if (alive() && generation === identity.generation) await recover(error);
          break;
        } finally {
          state.autoRunning = false;
          if (!mutationJob && !modeJob) state.busy = "";
          emit();
        }
      }
    })();
    autoJob = job;
    try {
      await job;
    } finally {
      if (autoJob === job) autoJob = null;
      emit();
    }
  }
  function canBatch() {
    const current = trip();
    const autonomy = state.snapshot?.autonomy;
    return alive() && !hidden() && state.ready && !state.loading && !state.recovering && !state.busy && !mutationJob && !modeJob && !pauseJob && state.autoplay && autonomy?.enabled && autonomy.token && autonomy.driver !== "main-chat" && !autonomy.stop && current?.state === "active" && current.actor !== "owner" && !(current.pending?.actor === "joint" && current.actor !== "fish") && !current.blocked && !["close", "blocked", "resume"].includes(current.step) && !state.snapshot?.dm?.pending && !state.snapshot?.dm?.proposal;
  }
  function prepareBatch() {
    if (!canBatch() || !state.autoAuthorized) return;
    invalidate();
    state.notice = "正在选择本次批量步数，逐步游玩已暂停；点批量自演继续。";
  }
  async function runBatch(batch) {
    if (!canBatch() || !Number.isSafeInteger(batch) || batch < 1 || batch > 10) return;
    const payload = { ...identityPayload(), token: token(), batch };
    invalidate();
    const epoch = generation;
    const previousAuto = autoJob;
    state.busy = "正在批量自演";
    state.error = "";
    state.batch = null;
    const job = (async () => {
      try {
        if (previousAuto) await previousAuto;
        if (!alive() || hidden() || generation !== epoch) return;
        const snapshot = await call("auto", payload);
        if (!alive()) return;
        state.batch = snapshot.batch ?? null;
        if (generation !== epoch || hidden()) {
          await recover("模式已改变，请核对批量结果。");
          return;
        }
        apply(snapshot);
        if (!snapshot.ok) state.error = snapshot.error || snapshot.batch?.reason || "批量自演未完成。";
        state.notice = "本次批量已停下；可再次批量推进，或重新打开开关继续逐步游玩。";
      } catch (error) {
        if (alive()) await recover(error);
      } finally {
        if (mutationJob === job) mutationJob = null;
        state.busy = "";
        emit();
      }
    })();
    mutationJob = job;
    emit();
    await job;
  }
  async function setMode(enabled) {
    if (!enabled) {
      invalidate();
      state.autoRunning = false;
    }
    if (!alive() || modeJob || mutationJob || !state.ready || state.recovering) {
      if (!enabled && mutationJob) {
        const pending = mutationJob;
        await pause("已暂停本次推进，请核对实际进度。");
        await pending;
        if (alive()) await setMode(false);
      }
      emit();
      return;
    }
    const current = trip();
    if (!current || current.state !== "active") return;
    if (enabled && state.snapshot?.autonomy?.stop) {
      state.notice = state.snapshot.autonomy.reason ?? "这一段的额度用完了，可以先「再来一段」。";
      emit();
      return;
    }
    if (enabled && (!state.snapshot.autonomy.available || hidden() || autoJob)) return;
    const requestedGeneration = ++generation;
    state.autoAuthorized = false;
    state.error = "";
    state.notice = enabled ? "" : "已接管，未提交的自动决定已作废。";
    state.busy = enabled ? "正在开启自主游玩" : "正在关闭自主游玩";
    const job = (async () => {
      try {
        const snapshot = await call("mode", {
          ...identityPayload(),
          enabled,
          ...token() ? { token: token() } : {}
        });
        if (!alive() || generation !== requestedGeneration || hidden()) {
          if (snapshot.autonomy?.token && snapshot.trip) {
            await call("pause", { tripId: snapshot.trip.id, token: snapshot.autonomy.token }, { keepalive: true });
          }
          return;
        }
        ++requestVersion;
        apply(snapshot);
        state.autoAuthorized = enabled && snapshot.autonomy.enabled === true && snapshot.autonomy.driver !== "main-chat";
        if (enabled && snapshot.autonomy.driver === "main-chat") state.notice = "已唤醒 Coo 主对话，她会自己推进；你随时可以关掉接管。";
        if (enabled && !state.autoAuthorized && snapshot.autonomy.driver !== "main-chat") state.notice = snapshot.autonomy.reason ?? "自主游玩没有开启。";
      } catch (error) {
        if (alive()) await recover(error);
      } finally {
        if (modeJob === job) modeJob = null;
        state.busy = "";
        emit();
      }
    })();
    modeJob = job;
    emit();
    await job;
    if (state.autoAuthorized) void runAuto();
  }
  async function continueSegment() {
    if (!alive() || hidden() || !state.ready || state.recovering || state.busy || mutationJob || modeJob) return;
    const autonomy = state.snapshot?.autonomy;
    const free = trip()?.free;
    if (!autonomy?.canContinue && !free?.canContinue) return;
    invalidate();
    const operationGeneration = generation;
    state.error = "";
    state.notice = "";
    state.busy = "正在开新的一段";
    emit();
    const job = (async () => {
      try {
        const snapshot = await call("segment", { ...identityPayload(), confirm: true });
        if (!alive()) return;
        if (operationGeneration !== generation) {
          await recover("窗口状态已改变。");
          return;
        }
        ++requestVersion;
        apply(snapshot);
        const freeSegment = snapshot.trip?.free?.segment;
        state.notice = Number.isInteger(freeSegment) ? `第 ${freeSegment} 段：这一段又有 ${snapshot.trip?.free?.maxTurns} 回合。` : snapshot.autonomy?.segment ? `第 ${snapshot.autonomy.segment} 段：步数和决定次数都重新计。` : "已开新的一段。";
      } catch (error) {
        if (alive()) await recover(error);
      } finally {
        if (mutationJob === job) mutationJob = null;
        state.busy = "";
        emit();
      }
    })();
    mutationJob = job;
    emit();
    await job;
    if (state.autoplay && !state.recovering && state.snapshot?.autonomy?.driver !== "main-chat") await setMode(true);
  }
  async function substitute(optionId) {
    const current = trip();
    if (!current?.pending || current.step !== "choose" || !state.snapshot?.autonomy?.canSubstitute) return;
    return mutate("choose", { choiceId: current.pending.id, optionId, substitute: true, confirm: true });
  }
  async function fork(memoryId, checkpointId) {
    if (!alive() || !state.ready || trip() || state.busy || state.recovering || !memoryId || !checkpointId) return false;
    const forkToken = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`;
    state.error = "";
    state.notice = "";
    state.busy = "正在从检查点创建隔离分支";
    emit();
    try {
      const snapshot = await call("fork", { memoryId, checkpointId, forkToken });
      if (!alive()) return false;
      apply(snapshot);
      state.notice = "已从已验证检查点创建新 runId。源回忆与预算保留；此分支不写入正史探索、心愿或收藏。";
      return Boolean(snapshot?.trip);
    } catch (error) {
      if (alive()) state.error = description(error);
      return false;
    } finally {
      state.busy = "";
      emit();
    }
  }
  async function mutate(method, extra = {}) {
    if (!alive() || !state.ready || hidden() || state.loading || state.recovering || mutationJob || modeJob || state.autoAuthorized) return;
    invalidate();
    const operationGeneration = generation;
    state.error = "";
    state.notice = "";
    state.reason = "";
    state.busy = "正在保存";
    const job = (async () => {
      try {
        let payload = extra;
        if (["move", "resume", "close", "choose", "say", "rewind", "setAuthorNote"].includes(method)) payload = { ...identityPayload(), ...extra };
        if (method === "start") payload = { ...extra, startStamp: state.snapshot.startStamp };
        const snapshot = await call(method, payload);
        if (!alive()) return;
        if (operationGeneration !== generation) {
          await recover("窗口状态已改变。");
          return;
        }
        ++requestVersion;
        apply(snapshot);
        state.notice = method === "close" ? "这趟经历已收进回忆。" : snapshot.lastSay?.note ?? "";
        maybeResume();
      } catch (error) {
        if (alive()) await recover(error);
      } finally {
        if (mutationJob === job) mutationJob = null;
        state.busy = "";
        emit();
      }
    })();
    mutationJob = job;
    emit();
    return job;
  }
  let dmGeneration = 0;
  async function cancelDM(quiet = false) {
    ++dmGeneration;
    const current = trip();
    const version = requestVersion;
    const wasBusy = state.dmBusy;
    state.dmBusy = false;
    emit();
    if (!current || !wasBusy && !state.snapshot?.dm?.pending && !state.snapshot?.dm?.proposal && !quiet) return;
    try {
      const snapshot = await call("dmCancel", {}, { keepalive: true });
      if (alive() && version === requestVersion && trip()?.stamp === current.stamp) apply(snapshot);
    } catch (error) {
      if (alive() && !quiet) state.error = description(error);
    }
    emit();
  }
  async function proposeDM() {
    const current = trip();
    if (!alive() || hidden() || !state.ready || state.dmBusy || state.busy || state.autoAuthorized || state.snapshot?.autonomy?.enabled || !state.snapshot?.dm?.enabled || !state.snapshot?.dm?.available || current?.state !== "active" || current.step !== "choose") return;
    const identity = { ...identityPayload(), epoch: generation, dmEpoch: ++dmGeneration };
    const requestId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}-${Math.random().toString(36).slice(2, 8)}`;
    state.dmBusy = true;
    state.error = "";
    emit();
    try {
      const snapshot = await call("dmPropose", { tripId: identity.tripId, stamp: identity.stamp, requestId });
      if (!alive() || hidden() || identity.epoch !== generation || identity.dmEpoch !== dmGeneration || trip()?.id !== identity.tripId || trip()?.stamp !== identity.stamp) return;
      apply(snapshot);
    } catch (error) {
      if (alive() && identity.epoch === generation && identity.dmEpoch === dmGeneration) state.error = description(error);
    } finally {
      if (identity.dmEpoch === dmGeneration) state.dmBusy = false;
      emit();
    }
  }
  async function applyDM() {
    const current = trip();
    const proposal = state.snapshot?.dm?.proposal;
    if (!proposal || proposal.stamp !== current?.stamp || current.actor === "fish") return;
    return mutate("choose", { choiceId: current.pending.id, optionId: proposal.optionId, dmProposalId: proposal.id });
  }
  const onHide = () => {
    if (hidden()) {
      void cancelDM(true);
      void pause("窗口已隐藏，自主游玩已暂停。");
    }
  };
  const onPageHide = () => {
    void cancelDM(true);
    void pause("窗口已离开，自主游玩已暂停。");
  };
  const onVisible = () => {
    if (!hidden() && alive()) void refresh();
  };
  function dispose() {
    if (!mounted) return;
    void cancelDM(true);
    void pause("", true);
    mounted = false;
    ++requestVersion;
    doc?.removeEventListener("visibilitychange", onHide);
    doc?.removeEventListener("visibilitychange", onVisible);
    win?.removeEventListener("pagehide", onPageHide);
    ctx.signal?.removeEventListener("abort", dispose);
  }
  doc?.addEventListener("visibilitychange", onHide);
  doc?.addEventListener("visibilitychange", onVisible);
  win?.addEventListener("pagehide", onPageHide);
  ctx.signal?.addEventListener("abort", dispose, { once: true });
  void refresh({ initial: true });
  return { state, refresh, mutate, setMode, pause, canBatch, prepareBatch, runBatch, fork, continueSegment, substitute, proposeDM, cancelDM, applyDM, dispose };
}

// webui/story/resources.js
var RESOURCE_SLOTS = Object.freeze([
  { id: "home-day", title: "鱼的家", description: "家景 · 建议 16:9 横图" },
  { id: "creek-evening", title: "傍晚溪边", description: "地点与入场场景 · 建议 16:9 横图" },
  { id: "creek-letter-ending", title: "蓝绳与便笺", description: "样章结尾插画 · 建议 16:9 横图" }
]);
var MAX_IMAGE_BYTES = 2 * 1024 * 1024;
var MAX_IMAGE_PIXELS = 16 * 1024 * 1024;
var TYPES = /* @__PURE__ */ new Set(["image/png", "image/jpeg", "image/webp"]);
var PREFIX = "story-artwork-v1:";
function validateImageBytes(type, buffer) {
  if (!TYPES.has(type)) throw new Error("只接受 PNG、JPEG、WebP 图片，不支持 SVG 或 GIF。");
  if (!buffer || !buffer.byteLength || buffer.byteLength > MAX_IMAGE_BYTES) throw new Error("每张图片须大于 0 且不超过 2 MB。");
  const bytes2 = new Uint8Array(buffer);
  const match = type === "image/png" ? [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes2[index] === value) : type === "image/jpeg" ? bytes2[0] === 255 && bytes2[1] === 216 && bytes2[2] === 255 : String.fromCharCode(...bytes2.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes2.slice(8, 12)) === "WEBP";
  if (!match) throw new Error("图片内容与文件类型不一致，请重新选择原始图片。");
  return true;
}
function createArtworkStore(ctx, onChange = () => {
}) {
  const memory = /* @__PURE__ */ new Map();
  const invalid = /* @__PURE__ */ new Set();
  for (const slot of RESOURCE_SLOTS) {
    try {
      const saved = ctx.memo?.get(PREFIX + slot.id, null);
      if (typeof saved === "string" && saved.length <= MAX_IMAGE_BYTES * 1.4 + 100 && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(saved)) memory.set(slot.id, saved);
    } catch {
    }
  }
  const validSlot = (id) => RESOURCE_SLOTS.some((slot) => slot.id === id);
  return {
    get(id) {
      return !invalid.has(id) ? memory.get(id) ?? null : null;
    },
    markFailed(id) {
      invalid.add(id);
    },
    clear(id) {
      if (!validSlot(id)) return;
      memory.delete(id);
      invalid.delete(id);
      try {
        ctx.memo?.set(PREFIX + id, null);
      } catch {
      }
      onChange();
    },
    async import(id, file) {
      if (!validSlot(id)) throw new Error("未知的资源槽位。");
      if (!file || !TYPES.has(file.type)) throw new Error("请选择 PNG、JPEG 或 WebP 图片。");
      if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) throw new Error("每张图片须大于 0 且不超过 2 MB。");
      const buffer = await file.arrayBuffer();
      validateImageBytes(file.type, buffer);
      if (ctx.signal?.aborted) return;
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        const abort = () => {
          reader.abort();
          reject(new Error("面板已关闭，已取消导入。"));
        };
        ctx.signal?.addEventListener("abort", abort, { once: true });
        reader.onload = () => {
          ctx.signal?.removeEventListener("abort", abort);
          resolve(reader.result);
        };
        reader.onerror = () => {
          ctx.signal?.removeEventListener("abort", abort);
          reject(new Error("无法读取这张图片。"));
        };
        reader.onabort = () => {
          ctx.signal?.removeEventListener("abort", abort);
          reject(new Error("图片读取已取消。"));
        };
        reader.readAsDataURL(file);
      });
      const dimensions = await new Promise((resolve, reject) => {
        const image = new Image();
        const abort = () => {
          image.src = "";
          reject(new Error("面板已关闭，已取消导入。"));
        };
        const cleanup = () => {
          image.onload = null;
          image.onerror = null;
          ctx.signal?.removeEventListener("abort", abort);
        };
        ctx.signal?.addEventListener("abort", abort, { once: true });
        image.onload = () => {
          const size = { width: image.naturalWidth, height: image.naturalHeight };
          cleanup();
          resolve(size);
        };
        image.onerror = () => {
          cleanup();
          reject(new Error("无法解码这张图片，请更换文件。"));
        };
        image.src = dataUrl;
      });
      if (ctx.signal?.aborted) return;
      if (!dimensions.width || !dimensions.height || dimensions.width * dimensions.height > MAX_IMAGE_PIXELS) throw new Error("图片像素过大，请缩小到 1600 万像素以内。");
      memory.set(id, dataUrl);
      invalid.delete(id);
      let persistent = Boolean(ctx.memo);
      try {
        ctx.memo?.set(PREFIX + id, dataUrl);
      } catch {
        persistent = false;
      }
      onChange();
      return { persistent };
    }
  };
}

// webui/story/artwork.js
var PATHS = {
  fish: '<path d="M16 7c-5-5-10-2-13 3 3 5 8 8 13 3l5 4V3z"/><circle cx="7.5" cy="9" r=".6" fill="currentColor"/>',
  home: '<path d="m3 10 9-7 9 7M5 9v12h14V9M9 21v-7h6v7"/>',
  leaf: '<path d="M20 3C7 2 2 9 6 15s13 4 14-12ZM4 21 16 9"/>',
  book: '<path d="M3 4h6a4 4 0 0 1 3 2 4 4 0 0 1 3-2h6v15h-6a4 4 0 0 0-3 2 4 4 0 0 0-3-2H3ZM12 6v15"/>',
  settings: '<path d="m14 3 1 3 3 1 3-1 1 4-2 2 1 3-2 3-3-1-2 2-4-1-1-3-3-1-1-4 2-2V5l4-1z"/><circle cx="12" cy="11" r="3"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5M6 6a8 8 0 0 1 13 3M5 15a8 8 0 0 0 13 3"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="m5 12 4 4L20 5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 10v7m0-11v1"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 7"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  spark: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>'
};
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.5");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = PATHS[name] ?? PATHS.leaf;
  return svg;
}
var serial = 0;
function illustration(kind = "home") {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const id = `sw-art-${++serial}`;
  svg.setAttribute("class", "sw-illustration");
  svg.setAttribute("viewBox", "0 0 800 400");
  svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
  svg.setAttribute("aria-hidden", "true");
  if (kind === "home") svg.innerHTML = `
    <defs><linearGradient id="${id}-sky" x2="0" y2="1"><stop stop-color="#dce8dc"/><stop offset="1" stop-color="#c8d8c7"/></linearGradient><linearGradient id="${id}-floor" x2="0" y2="1"><stop stop-color="#b8c9b1"/><stop offset="1" stop-color="#8da991"/></linearGradient></defs>
    <path fill="#e6eadd" d="M0 0h800v400H0z"/><path fill="#dce3d2" d="M0 0h219v275H0z"/>
    <path fill="url(#${id}-floor)" d="M0 273h800v127H0z"/><path fill="#aabb9e" opacity=".35" d="m442 272 241 128h117V274z"/>
    <rect x="260" y="28" width="262" height="211" rx="2" fill="#9cb09c"/><rect x="268" y="35" width="246" height="195" fill="url(#${id}-sky)"/>
    <circle cx="445" cy="83" r="29" fill="#f7f0ce"/><path d="M268 162q45-65 90-21t79-5 77 9v85H268" fill="#93b29a" opacity=".6"/><path d="M268 196q56-38 108-4t138-20v58H268" fill="#739d89" opacity=".45"/>
    <path d="M390 35v195M268 130h246" fill="none" stroke="#e6ebdc" stroke-width="9"/><path fill="#cbd7bd" d="M243 15h38v240h-40q24-100 2-240m267 0h35v240h-35q-18-120 0-240"/><path d="M238 17h313" stroke="#899d81" stroke-width="5"/>
    <rect x="47" y="179" width="153" height="109" rx="5" fill="#aebf9f"/><rect x="56" y="193" width="135" height="42" fill="#ced7bb"/><path d="M98 193v42m48-42v42M56 246h135" stroke="#8fa27e" stroke-width="3"/><path d="M66 194v37m8-39v39m9-35v35m28-38v38m8-39v39m9-34v34m29-38 8 38m4-36 8 36" stroke="#8a9d7b" stroke-width="6"/>
    <rect x="72" y="70" width="81" height="73" fill="#bccbad"/><rect x="79" y="77" width="67" height="59" fill="#edf0df"/><path d="m90 123 13-31 12 31m-4-8 13-27 13 35" stroke="#96ad8e" stroke-width="3" fill="none"/>
    <ellipse cx="462" cy="344" rx="181" ry="40" fill="#a4b89b" opacity=".75"/><path d="M554 191h119v89H554z" fill="#819f89"/><rect x="495" y="214" width="186" height="85" rx="18" fill="#94ad91"/><rect x="484" y="231" width="33" height="70" rx="12" fill="#789b82"/><rect x="661" y="231" width="30" height="70" rx="12" fill="#789b82"/><path d="M517 258h143" stroke="#658b73" stroke-width="2"/><rect x="537" y="220" width="48" height="35" rx="7" fill="#cbd6b4" transform="rotate(-8 537 220)"/><path d="M506 300v12m163-12v12" stroke="#65836b" stroke-width="6"/>
    <ellipse cx="432" cy="291" rx="67" ry="17" fill="#b6c4a0"/><path d="M379 292v44m105-44v44" stroke="#819674" stroke-width="6"/><path d="M420 286h24v-8h-24z" fill="#e6e4c7"/><path d="M442 279q12-1 8 8h-8" stroke="#e6e4c7" fill="none" stroke-width="3"/><path d="m392 285 13-10 17 6-13 10z" fill="#d4d8b7"/>
    <path d="M733 275v-86m0 40q-31-31-27-44 28 3 27 35m0-14q10-37 29-39 7 24-29 46m-1-7q-22-24-16-42 21 7 17 36" stroke="#6a926f" stroke-width="4" fill="#86a17a"/><path d="M714 260h39l-7 38h-25z" fill="#a8b28b"/>
    <path d="M0 274h800" stroke="#78946f" stroke-opacity=".25"/><path d="m92 322 42 78m162-127 12 127m300-127-39 127" stroke="#668d72" stroke-opacity=".13"/>`;
  else svg.innerHTML = `
    <defs><linearGradient id="${id}-sky" x2="0" y2="1"><stop stop-color="#e7e0bf"/><stop offset="1" stop-color="#c1d4bc"/></linearGradient><linearGradient id="${id}-river" x2="0" y2="1"><stop stop-color="#9dbfb4"/><stop offset="1" stop-color="#719e94"/></linearGradient></defs>
    <path fill="url(#${id}-sky)" d="M0 0h800v400H0z"/><circle cx="584" cy="91" r="39" fill="#faf0c6"/>
    <path d="M0 159Q115 55 237 144T478 136 800 133v267H0" fill="#adc2a5"/><path d="M0 214Q128 127 268 192t261-12 271 31v189H0" fill="#86a98e"/>
    <path d="M407 202q-98 60-46 89t-89 109h331q-69-57-126-89t15-109" fill="url(#${id}-river)"/>
    <path d="M0 272q129-71 361-6-106 45-89 134H0" fill="#698f76"/><path d="M490 243q139-38 310 12v145H603q-30-56-122-97-52-20 9-60" fill="#75987a"/>
    <path d="m229 268 309-17 4 21-315 19z" fill="#9eaa86"/><path d="m237 264 299-17" stroke="#c5c7a0" stroke-width="7"/><path d="m252 258-2-49m85 44v-48m89 43-1-48m93 44-1-48m-269 28 273-17" stroke="#6e8065" fill="none" stroke-width="7"/><path d="m259 285-1 40m251-54 4 36" stroke="#6a7e62" stroke-width="11"/>
    <path d="m394 326 38-1m-60 15 81-2m-116 31 111-2m-59 16 76-2m17-86 28-1" stroke="#d8e2c4" stroke-width="2" stroke-linecap="round" opacity=".55"/>
    <g stroke="#4c7961" stroke-width="3" fill="none"><path d="m78 338 3-101m-4 54-24-31m29 14 23-36m-5 103 16-79m-2 29 22-17m-2 87 14-110m-3 47-17-18m508 84-5-93m4 51 26-33m-5 83 14-119m-7 52 28-28m4 91 2-71m-1 33 23-17"/></g>
    <g fill="#acc0a0"><ellipse cx="79" cy="234" rx="4" ry="12"/><ellipse cx="106" cy="237" rx="4" ry="12" transform="rotate(35 106 237)"/><ellipse cx="147" cy="248" rx="4" ry="12"/><ellipse cx="673" cy="238" rx="4" ry="13"/></g>
    ${kind === "ending" ? '<path d="m564 306 68-8 5 42-68 8z" fill="#e8e4c5"/><path d="m576 317 42-5m-41 13 32-4" stroke="#9ca68c" stroke-width="2"/><path d="M566 327q-23-12-15-33t-6-24" stroke="#557fa1" stroke-width="5" fill="none"/>' : '<path d="m326 298 14-5 9 25-14 5z" fill="#c7ddd2" stroke="#83ab9a" stroke-width="2" transform="rotate(18 336 308)"/><path d="m332 302 8-2 3 12-8 3z" fill="#e5e3c7"/>'}
    <path d="M0 383q141-15 229 17H0m628 0q113-46 172-26v26" fill="#507d65" opacity=".65"/>`;
  return svg;
}

// webui/story/styles.js
var STYLES = SHARED_CSS + `
.sw{--sw-ink:var(--foreground,#243b38);--sw-muted:var(--muted-foreground,#6a7c76);--sw-line:var(--border,#dfe6df);--sw-paper:var(--surface,#fffefa);--sw-base:var(--background,#f6f7f0);--sw-green:var(--accent,#397568);--sw-green-strong:color-mix(in srgb,var(--sw-green) 58%,var(--sw-ink));--sw-soft:color-mix(in srgb,var(--sw-green) 7%,var(--sw-paper));--sw-warm:#b1844b;--sw-warm-strong:color-mix(in srgb,#8a581f 45%,var(--sw-ink));--sw-error:#b34a45;container-type:inline-size;color:var(--sw-ink);font:14px/1.7 var(--sans,-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif);max-width:1320px;margin:0 auto;padding:12px 10px 28px;isolation:isolate}
.sw *{box-sizing:border-box}.sw [hidden]{display:none!important}.sw h1,.sw h2,.sw h3,.sw h4,.sw p{margin:0}.sw h2{font-size:20px;font-weight:650;letter-spacing:.02em;line-height:1.5}.sw h3{font-size:16px;font-weight:650}.sw h4{font-size:14px}.sw p{overflow-wrap:anywhere}.sw button,.sw input{font:inherit}.sw button{cursor:pointer}.sw button:disabled{cursor:default;opacity:.5}.sw button:focus-visible,.sw input:focus-visible,.sw summary:focus-visible{outline:3px solid color-mix(in srgb,var(--sw-green) 65%,white);outline-offset:3px}.sw small{font-size:12px}.sw svg{display:block;width:20px;height:20px;flex:none}.sw-muted{color:var(--sw-muted)}.sw-kicker{font-size:11px;font-weight:650;letter-spacing:.16em;color:var(--sw-muted)}.sw-top{display:flex;justify-content:space-between;gap:12px;align-items:center;margin:4px 0 19px}.sw-brand{display:flex;gap:10px;align-items:center}.sw-logo{width:36px;height:36px;background:var(--sw-soft);border:1px solid var(--sw-line);border-radius:12px;display:grid;place-items:center;color:var(--sw-green)}.sw-brand strong{display:block;font-size:16px;letter-spacing:.04em;line-height:1.5}.sw-brand small{display:block;color:var(--sw-muted);font-size:11px}.sw-top-actions{display:flex;align-items:center;gap:10px}.sw-dot{display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--sw-green);margin-right:6px}.sw-tabs{display:flex;border-bottom:1px solid var(--sw-line);margin-bottom:22px;gap:22px;overflow:auto;scrollbar-width:none}.sw-tab{border:0;border-bottom:2px solid transparent;background:none;color:var(--sw-muted);display:flex;gap:6px;align-items:center;padding:7px 1px 12px;white-space:nowrap;font-size:13px}.sw-tab svg{width:16px;height:16px}.sw-tab[aria-current=page]{border-bottom-color:var(--sw-green);color:var(--sw-ink);font-weight:650}.sw-count{background:var(--sw-soft);color:var(--sw-muted);border-radius:5px;padding:0 5px;font-size:10px;margin-left:1px}
.sw-btn{border:1px solid var(--sw-line);color:var(--sw-ink);background:var(--sw-paper);border-radius:9px;min-height:39px;padding:7px 13px;display:inline-flex;justify-content:center;align-items:center;gap:7px;font-size:12px;font-weight:550;transition:border-color .15s,background .15s;white-space:normal;text-align:center}.sw-btn svg{width:16px;height:16px}.sw-btn:hover:not(:disabled){border-color:var(--sw-green);background:var(--sw-soft)}.sw-btn-primary{background:var(--sw-green);border-color:var(--sw-green);color:var(--accent-foreground,#fff)}.sw-btn-primary:hover:not(:disabled){background:color-mix(in srgb,var(--sw-green) 88%,black);color:var(--accent-foreground,#fff)}.sw-btn-quiet{background:transparent;border-color:transparent;color:var(--sw-muted)}.sw-btn-small{font-size:11px;padding:4px 9px;min-height:30px}.sw-btn-danger{color:var(--sw-error)}.sw-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.sw-text-link{color:var(--sw-green);background:none;border:0;padding:0;font:inherit;font-size:12px;cursor:pointer}.sw-badge{display:inline-flex;align-items:center;gap:5px;max-width:100%;border-radius:5px;padding:2px 7px;font-size:11px;letter-spacing:.02em;line-height:1.7;background:var(--sw-soft);color:var(--sw-green-strong);border:1px solid color-mix(in srgb,var(--sw-green) 14%,var(--sw-line));overflow-wrap:anywhere}.sw-badge-warm{background:color-mix(in srgb,var(--sw-warm) 9%,var(--sw-paper));color:var(--sw-warm-strong);border-color:color-mix(in srgb,var(--sw-warm-strong) 38%,var(--sw-line))}.sw-section-head{display:flex;justify-content:space-between;gap:12px;align-items:baseline;margin-bottom:12px}.sw-section-head h3{font-size:14px}.sw-section-head p{font-size:11px;color:var(--sw-muted)}.sw-lead{margin:0 0 20px}.sw-lead p{font-size:12px;color:var(--sw-muted);margin-top:4px}.sw-grid{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:20px}.sw-stack{display:flex;flex-direction:column;gap:20px;min-width:0}.sw-card{background:var(--sw-paper);border:1px solid var(--sw-line);border-radius:13px;overflow:hidden;min-width:0}.sw-card-pad{padding:18px}.sw-card p+p{margin-top:8px}.sw-card-note{font-size:12px;color:var(--sw-muted);line-height:1.8}.sw-card-title{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}.sw-card-title svg{color:var(--sw-green)}.sw-divider{border:0;border-top:1px solid var(--sw-line);margin:15px 0}.sw-empty{padding:30px 18px;text-align:center;border:1px dashed var(--sw-line);border-radius:12px;background:var(--sw-soft);color:var(--sw-muted)}.sw-empty svg{margin:0 auto 10px;width:29px;height:29px;opacity:.7}.sw-empty strong{display:block;color:var(--sw-ink);font-size:14px;margin-bottom:5px}.sw-empty p{font-size:12px}.sw-empty .sw-actions{justify-content:center;margin-top:13px}
.sw-scene{container:fun-scene/inline-size;position:relative;width:100%;max-width:100%;min-width:0;min-height:0;aspect-ratio:2.5/1;overflow:hidden;background:color-mix(in srgb,var(--sw-soft) 82%,var(--sw-paper));color:var(--sw-ink)}.sw-scene svg.sw-illustration{position:absolute;inset:0;width:100%;height:100%;opacity:.9}.sw-scene>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.sw-scene:after{content:'';position:absolute;inset:35% 0 0;background:linear-gradient(transparent,rgba(23,51,44,.55));pointer-events:none}.sw-scene-label{position:absolute;z-index:1;bottom:20px;left:22px;right:22px;color:#fff}.sw-scene-label .sw-kicker{color:rgba(255,255,255,.78);font-size:10px}.sw-scene-label h2{font-size:27px;letter-spacing:.09em;margin:3px 0}.sw-scene-label p{font-size:12px;max-width:440px;color:rgba(255,255,255,.92)}.sw-scene-tag{position:absolute;top:15px;left:17px;z-index:1;backdrop-filter:blur(8px);background:color-mix(in srgb,var(--sw-paper) 78%,transparent);border:1px solid color-mix(in srgb,var(--sw-paper) 60%,var(--sw-line));padding:3px 9px;border-radius:99px;font-size:10px;color:var(--sw-ink)}.sw-scene-tag:before{content:'';display:inline-block;background:var(--sw-green);width:5px;height:5px;border-radius:50%;margin-right:5px}.sw-scene-art-note{position:absolute;z-index:1;right:13px;top:15px;color:var(--sw-ink);background:color-mix(in srgb,var(--sw-paper) 65%,transparent);border-radius:4px;padding:2px 6px;font-size:9px}.sw-home-caption{padding:17px 21px;display:flex;justify-content:space-between;align-items:center;gap:15px}.sw-home-caption strong{display:block;font-size:14px;margin-bottom:3px}.sw-home-caption p{font-size:12px;color:var(--sw-muted)}.sw-quotation{padding:17px 20px;background:var(--sw-soft);border-left:2px solid color-mix(in srgb,var(--sw-green) 40%,transparent);font-size:13px;line-height:1.9;color:var(--sw-ink)}.sw-quotation:before{content:'“';font:32px Georgia,serif;display:block;height:22px;color:var(--sw-green);opacity:.55}.sw-quotation small{display:block;margin-top:9px;font-size:10px;letter-spacing:.05em;color:var(--sw-muted)}.sw-stat-row{display:grid;grid-template-columns:1fr 1fr;gap:16px;padding-top:3px}.sw-stat-row strong{display:block;font-size:23px;font-weight:500;font-variant-numeric:tabular-nums;line-height:1.3}.sw-stat-row span{font-size:11px;color:var(--sw-muted)}.sw-side-title{display:flex;align-items:center;gap:7px;font-size:12px;font-weight:650;margin-bottom:11px}.sw-side-title svg{width:15px;height:15px;color:var(--sw-green)}.sw-status{font-size:11px;color:var(--sw-muted);display:flex;align-items:center;gap:4px}.sw-status svg{width:13px;height:13px}.sw-story-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:15px}.sw-story-card .sw-scene{aspect-ratio:2.5/1;min-height:150px}.sw-story-card .sw-scene-label{bottom:15px;left:17px}.sw-story-card .sw-scene-label h2{font-size:20px}.sw-story-info{padding:18px}.sw-story-info h3{font-size:17px;margin:6px 0 7px}.sw-story-info>p{font-size:12px;color:var(--sw-muted);min-height:42px}.sw-story-meta{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0}.sw-story-footer{padding-top:14px;border-top:1px solid var(--sw-line);display:flex;align-items:center;justify-content:space-between;gap:10px}.sw-story-footer small{color:var(--sw-muted);font-size:10px}.sw-preset{display:flex;align-items:flex-start;gap:8px;font-size:12px;color:var(--sw-muted);margin-top:14px;cursor:pointer}.sw-preset input{accent-color:var(--sw-green);margin-top:5px}.sw-details>summary{cursor:pointer;font-size:12px;color:var(--sw-muted);padding:9px 0}.sw-details[open]>summary{margin-bottom:6px}.sw-note{font-size:11px;color:var(--sw-muted);margin-top:9px;line-height:1.8}.sw-notice{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--sw-line);background:var(--sw-soft);border-radius:10px;padding:11px 13px;margin-bottom:15px;font-size:12px}.sw-notice svg{width:16px;height:16px;margin-top:3px;color:var(--sw-green)}.sw-notice p{flex:1;white-space:pre-wrap}.sw-notice-error{background:color-mix(in srgb,var(--sw-error) 5%,var(--sw-paper));border-color:color-mix(in srgb,var(--sw-error) 28%,var(--sw-line));color:var(--sw-error)}.sw-notice-error svg{color:var(--sw-error)}.sw-notice .sw-btn{flex:none}.sw-loader{height:4px;border-radius:5px;background:linear-gradient(90deg,var(--sw-soft),var(--sw-green),var(--sw-soft));background-size:200% 100%;animation:sw-loading 1.7s linear infinite;margin-bottom:18px;opacity:.55}@keyframes sw-loading{to{background-position:-200% 0}}
.sw-play-head{padding:19px 22px 16px;display:flex;justify-content:space-between;gap:12px;align-items:flex-start}.sw-play-head h2{font-size:20px;margin-top:4px}.sw-story-card>.sw-scene{height:clamp(120px,36vw,150px);aspect-ratio:auto}.sw-play-scene{border-radius:0;min-height:200px;aspect-ratio:2.65/1}.sw-reading{padding:24px}.sw-reading .sw-kicker{margin-bottom:9px}.sw-reading h3{font-size:18px;margin-bottom:12px}.sw-prose{font-size:14px;line-height:2;white-space:pre-wrap;overflow-wrap:anywhere;max-width:70ch}.sw-event-history{padding:0;list-style:none;margin:0}.sw-event-history li+li{border-top:1px dashed var(--sw-line);padding-top:14px;margin-top:14px}.sw-prompt{padding-top:17px;margin-top:17px;border-top:1px solid var(--sw-line)}.sw-choices{display:grid;gap:9px;margin-top:17px}.sw-choice{width:100%;border:1px solid var(--sw-line);border-radius:10px;background:var(--sw-paper);color:var(--sw-ink);padding:13px 15px;display:flex;align-items:center;gap:12px;text-align:left;line-height:1.7;transition:border-color .15s,background .15s}.sw-choice:hover:not(:disabled){background:var(--sw-soft);border-color:var(--sw-green)}.sw-choice-index{width:24px;height:24px;border:1px solid var(--sw-line);border-radius:7px;display:grid;place-items:center;font:11px Georgia,serif;color:var(--sw-muted);flex:none}.sw-choice>span:nth-child(2){flex:1;overflow-wrap:anywhere}.sw-choice svg{width:15px;height:15px;color:var(--sw-muted)}.sw-play-foot{padding:16px 23px;border-top:1px solid var(--sw-line);background:var(--sw-soft);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.sw-mode{display:flex;justify-content:space-between;gap:12px;align-items:center}.sw-mode strong{font-size:13px;display:block}.sw-mode small{font-size:10px;color:var(--sw-muted);display:block;margin-top:2px}.sw-switch{flex:none;position:relative;width:38px;height:22px;border:1px solid var(--sw-line);border-radius:99px;background:color-mix(in srgb,var(--sw-muted) 20%,var(--sw-paper));padding:0;transition:background .15s}.sw-switch:after{content:'';position:absolute;width:16px;height:16px;top:2px;left:3px;background:white;border-radius:50%;box-shadow:0 1px 3px #0002;transition:transform .15s}.sw-switch[aria-checked=true]{background:var(--sw-green);border-color:var(--sw-green)}.sw-switch[aria-checked=true]:after{transform:translateX(15px)}.sw-budget{display:flex;justify-content:space-between;font-size:11px;color:var(--sw-muted);border-top:1px solid var(--sw-line);padding-top:11px;margin-top:12px}.sw-budget b{font-weight:550;color:var(--sw-ink)}.sw-reason{font-size:12px;line-height:1.9;margin-top:13px;padding:11px 12px;border-radius:8px;background:var(--sw-soft)}.sw-route{list-style:none;padding:0;margin:13px 0 0}.sw-route li{position:relative;border-left:1px solid var(--sw-line);padding:0 0 16px 17px;font-size:12px;line-height:1.7;overflow-wrap:anywhere}.sw-route li:last-child{padding-bottom:0;border-left-color:transparent}.sw-route li:before{content:'';position:absolute;left:-4px;top:6px;width:7px;height:7px;border:1px solid color-mix(in srgb,var(--sw-green) 60%,var(--sw-line));border-radius:50%;background:var(--sw-paper)}.sw-route li:last-child:before{background:var(--sw-green);border-color:var(--sw-green)}.sw-route small{display:block;color:var(--sw-muted);font-size:10px;margin-bottom:2px}.sw-route p{white-space:pre-wrap}.sw-choice-record{border-radius:8px;background:var(--sw-soft);padding:12px;margin-top:10px;font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere}.sw-choice-record strong{font-size:12px}.sw-choice-record small{display:block;color:var(--sw-muted);font-size:10px;margin-top:5px}.sw-memory-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(285px,100%),1fr));gap:15px;align-items:start}.sw-memory{position:relative;overflow:hidden}.sw-memory:before{content:'';display:block;height:4px;background:color-mix(in srgb,var(--sw-green) 50%,var(--sw-paper))}.sw-memory>.sw-card-pad{padding:18px 19px}.sw-memory h3{font-size:16px;margin:9px 0 5px}.sw-memory-date{font-size:10px;color:var(--sw-muted);letter-spacing:.02em;margin-top:10px}.sw-memory-place{font-size:11px;color:var(--sw-muted)}.sw-memory-preview{font-size:12px;color:var(--sw-muted);margin:11px 0!important;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.sw-memory-details{margin-top:11px;border-top:1px dashed var(--sw-line);padding-top:4px}.sw-memory-details>summary{display:flex;gap:7px;align-items:center;list-style:none;color:var(--sw-green)}.sw-memory-details>summary::-webkit-details-marker{display:none}.sw-memory-details>summary svg{width:13px;height:13px;transition:transform .15s}.sw-memory-details[open]>summary svg{transform:rotate(90deg)}.sw-memory-details .sw-route{margin-top:7px}.sw-memory-details .sw-route li{font-size:12px}.sw-filter{display:flex;gap:6px;margin-bottom:17px;flex-wrap:wrap}.sw-filter button{border-radius:99px;font-size:11px;min-height:31px;padding:4px 12px}.sw-filter button[aria-pressed=true]{background:var(--sw-soft);border-color:var(--sw-green);color:var(--sw-green)}.sw-settings-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr));gap:14px}.sw-resource .sw-scene{min-height:130px;aspect-ratio:2/1}.sw-resource .sw-scene-label{left:15px;bottom:12px}.sw-resource .sw-scene-label h2{font-size:17px}.sw-resource .sw-kicker{font-size:9px}.sw-resource .sw-card-pad{padding:15px}.sw-resource code{font:10px ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:.01em;color:var(--sw-muted);overflow-wrap:anywhere}.sw-resource .sw-actions{margin-top:12px}.sw-resource p{font-size:11px;color:var(--sw-muted);margin-top:5px}.sw-bottom-note{text-align:center;font-size:10px;color:var(--sw-muted);margin-top:24px;padding-top:15px;border-top:1px solid var(--sw-line);letter-spacing:.04em}.sw-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}.sw-main{min-width:0}.sw [aria-busy=true]{cursor:progress}
@container (max-width:820px){.sw-grid{grid-template-columns:minmax(0,1fr) 215px;gap:14px}.sw-reading{padding:20px}.sw-card-pad{padding:15px}.sw-scene{min-height:0}}
@container (max-width:650px){.sw-grid{grid-template-columns:minmax(0,1fr)}.sw-stack.sw-aside{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(245px,100%),1fr));gap:14px}.sw-scene{min-height:0}.sw-top{margin-bottom:15px}.sw-tabs{gap:19px;margin-bottom:18px}.sw-top-actions .sw-status{display:none}.sw-play-head{padding:16px 18px}.sw-reading{padding:19px}.sw-play-foot{padding:14px 18px}.sw-home-caption{padding:15px 17px}.sw-side-secondary{display:none}}
@container (max-width:400px){.sw-tabs{gap:0;justify-content:space-between}.sw-tab{font-size:12px;padding-bottom:10px;gap:4px}.sw-tab svg{width:14px;height:14px}.sw-brand strong{font-size:14px}.sw-brand small{font-size:10px}.sw-logo{width:32px;height:32px}.sw-top-actions{gap:1px}.sw-top-actions .sw-btn{padding:4px 7px}.sw-home-caption{align-items:flex-start;flex-direction:column}.sw-home-caption .sw-btn{width:100%}.sw-scene{min-height:0}.sw-scene-label{left:18px;right:18px}.sw-scene-label h2{font-size:24px}.sw-scene-label p{font-size:11px}.sw-notice{flex-wrap:wrap}.sw-notice .sw-btn{margin-left:25px}.sw-story-footer{align-items:flex-start}.sw-memory>.sw-card-pad{padding:16px}.sw-play-head .sw-badge{font-size:9px}.sw-reading{padding:17px}.sw-play-foot .sw-actions{width:100%}.sw-play-foot .sw-actions .sw-btn{flex:1}}
@container fun-scene (max-width:320px){.sw-scene-label{bottom:10px;left:14px;right:14px}.sw-scene-label h2{font-size:20px;line-height:1.3;letter-spacing:.03em;margin:2px 0}.sw-scene-label p{font-size:11px;line-height:1.45}.sw-scene-tag{top:8px;left:10px}.sw-scene-art-note{top:8px;right:10px}}
.sw-private-settings{min-width:0}.sw-settings-stack{display:flex;flex-direction:column;gap:16px;min-width:0}.sw-private-settings-card,.sw-settings-image-card{min-width:0}.sw-private-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr));gap:12px}.sw-setting-field{display:flex;flex-direction:column;gap:5px;min-width:0;font-size:12px;margin:10px 0}.sw-setting-field input,.sw-delegation{display:block;min-width:0;width:100%;max-width:100%;padding:8px 10px;border:1px solid var(--sw-line);border-radius:8px;background:var(--sw-paper);color:var(--sw-ink);font:inherit}.sw-private-settings-card .sw-actions{margin-top:12px}.sw-private-settings h3{margin-top:20px}.sw-settings-error{color:var(--sw-error);font-size:12px;overflow-wrap:anywhere}.sw-generated-image{display:block;max-width:100%;height:auto;border-radius:10px;margin-top:12px}.sw-delegation{font:12px/1.6 ui-monospace,Consolas,monospace;resize:vertical;margin-top:10px}.sw-authoring-view{min-width:0;width:100%}.sw-main{min-width:0}.sw-tab{flex-shrink:0}.sw-image-result{min-width:0}.sw-tabs{max-width:100%}.sw-settings-card-head,.sw-settings-subhead{display:flex;justify-content:space-between;align-items:center;gap:12px;min-width:0;padding-bottom:12px;border-bottom:1px solid var(--sw-line);margin-bottom:14px}.sw-settings-card-title{display:flex;align-items:center;gap:10px;min-width:0}.sw-settings-card-title>svg{color:var(--sw-green)}.sw-settings-card-title h3,.sw-settings-subhead h3{font-size:15px;line-height:1.4}.sw-card-summary{color:var(--sw-muted);font-size:12px;line-height:1.55;margin-top:3px}.sw-settings-subhead{margin-top:20px;padding-bottom:8px;margin-bottom:10px}.sw-settings-help{margin:8px 0 12px;border:1px solid color-mix(in srgb,var(--sw-line) 80%,transparent);border-radius:9px;background:var(--sw-soft);overflow:hidden}.sw-settings-help>summary{cursor:pointer;list-style:none;padding:7px 10px;color:var(--sw-green);font-size:11.5px;font-weight:600}.sw-settings-help>summary::-webkit-details-marker{display:none}.sw-settings-help>summary:before{content:'ⓘ';margin-right:7px}.sw-settings-help[open]>.sw-note{margin:0;padding:0 10px 10px;line-height:1.65}.sw-settings-actions{padding:9px;border:1px solid var(--sw-line);border-radius:10px;background:var(--sw-soft)}.sw-settings-actions .sw-actions{margin:0}.sw-private-settings .sw-setting-field{margin:7px 0}.sw-private-settings .sw-setting-field input{height:36px;padding:7px 10px;border-radius:8px}.sw-settings-error{padding:8px 10px;border-radius:8px;background:color-mix(in srgb,var(--sw-error) 8%,var(--sw-paper))}.sw-settings-card-head .sw-badge{white-space:nowrap}@media(max-width:520px){.sw-settings-card-head,.sw-settings-subhead{align-items:flex-start}.sw-settings-card-head{gap:8px}.sw-settings-card-title{align-items:flex-start}.sw-settings-actions{padding:7px}.sw-settings-actions .sw-actions{gap:6px}.sw-settings-actions .sw-btn{flex:1;min-width:0;padding-inline:7px;font-size:11px}.sw-private-grid{gap:6px}}
.sw-settings-state{flex:none}.sw-settings-state-on{color:var(--sw-green)}
@media (prefers-reduced-motion:reduce){.sw *{animation:none!important;transition:none!important}.sw-loader{background:var(--sw-soft)}}
.sw-trash{margin-top:18px}.sw-trash>summary{cursor:pointer;font-size:12px;color:var(--sw-muted);padding:9px 0;list-style:none}.sw-trash>summary::-webkit-details-marker{display:none}.sw-trash>summary:before{content:'›';display:inline-block;margin-right:6px;transition:transform .15s}.sw-trash[open]>summary:before{transform:rotate(90deg)}.sw-trash-body{margin-top:8px}.sw-trash-list{display:flex;flex-direction:column;gap:10px;margin:10px 0}.sw-trash-row{display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;border-top:1px dashed var(--sw-line);padding-top:10px}.sw-trash-row:first-child{border-top:0;padding-top:0}.sw-trash-meta{display:flex;flex-direction:column;gap:3px;min-width:0}.sw-trash-meta small{color:var(--sw-muted);font-size:10px}.sw-trash-meta .sw-badge{align-self:flex-start}
.sw-free-log{list-style:none;padding:0;margin:0}.sw-free-log li+li{border-top:1px dashed var(--sw-line);padding-top:14px;margin-top:14px}.sw-free-log small{display:block;color:var(--sw-muted);font-size:10px;margin-bottom:5px}.sw-free-say{font-size:13px;color:var(--sw-green);margin-bottom:6px;overflow-wrap:anywhere}.sw-free-state .sw-story-meta{margin-top:6px}.sw-free-input{width:100%;min-height:76px;resize:vertical;font:inherit;font-size:13px;line-height:1.7;padding:10px 12px;border:1px solid var(--sw-line);border-radius:9px;background:var(--sw-paper);color:var(--sw-ink)}.sw-free-compose{align-items:flex-start}.sw-free-compose .sw-stack{flex:1;min-width:min(100%,260px)}
.sw-play{--sw-play-h:min(74vh,780px)}
.sw-play>article.sw-card{display:flex;flex-direction:column;min-height:var(--sw-play-h);height:auto;overflow:visible}
.sw-play .sw-play-head{flex:none}
.sw-play .sw-play-context{flex:none;display:flex;gap:7px;align-items:center;padding:0 22px 10px;color:var(--sw-muted);font-size:11px}
.sw-dot-sep{opacity:.5}
.sw-play .sw-play-strip{flex:none;height:84px;min-height:84px;aspect-ratio:auto;border-radius:0}
.sw-play .sw-play-strip .sw-scene-label{bottom:12px;left:18px;right:18px}
.sw-play .sw-play-strip .sw-scene-label h2{font-size:16px;margin:0}
.sw-play .sw-reading{flex:1 1 0;min-height:clamp(220px,34vh,380px);overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;padding-bottom:10px}
.sw-play .sw-play-action{flex:none;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;display:flex;flex-direction:column;gap:7px;padding:10px 22px;border-top:1px solid var(--sw-line);background:color-mix(in srgb,var(--sw-green) 4%,var(--sw-paper))}
.sw-play .sw-free-mode{flex:none;gap:6px;padding-bottom:8px}
.sw-play .sw-free-mode .sw-mode{padding:7px 11px}
.sw-play .sw-free-compose .sw-quick-replies{margin-bottom:0}
@media (max-height:860px){.sw-play .sw-play-strip{height:48px;min-height:48px}.sw-play .sw-play-context{display:flex}}
.sw-play .sw-play-action .sw-choices{margin-top:0}
.sw-play .sw-play-action .sw-prose{font-size:13px;line-height:1.8;max-width:none}
.sw-play .sw-play-foot{flex:none}
.sw-btn-block{width:100%}
.sw-play>.sw-aside{position:sticky;top:12px;align-self:start;max-height:var(--sw-play-h);overflow-y:auto;overscroll-behavior:contain;padding-right:2px}
/* 沉浸：一屏一幕，历史收进「回看」 */
.sw-imm{position:relative;display:flex;flex-direction:column;gap:14px}
.sw-imm .sw-scene{min-height:240px;max-height:min(46vh,430px);aspect-ratio:2.4/1;border-radius:16px}
.sw-imm-body{display:flex;flex-direction:column;gap:6px;padding:0 6px}
.sw-imm-lead{font-size:17px;line-height:1.95;max-width:80ch}
.sw-imm-ask{font-size:14px;line-height:1.8;color:var(--sw-muted);max-width:80ch}
.sw-imm-choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:12px}
.sw-imm-choices .sw-choice{padding:15px 16px;font-size:14px;align-items:flex-start}
.sw-imm-choices .sw-choice>span:nth-child(2){font-weight:600}
.sw-imm-solo .sw-btn{min-height:46px}
.sw-imm-compose{display:flex;flex-direction:column;gap:9px}
.sw-imm-bar{position:sticky;bottom:6px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding:9px 12px;border:1px solid var(--sw-line);border-radius:12px;background:color-mix(in srgb,var(--sw-paper) 93%,transparent);backdrop-filter:blur(10px)}
.sw-imm-bar-mode{display:flex;gap:8px;align-items:center;color:var(--sw-muted);font-size:11px}
.sw-imm-bar-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.sw-drawer{position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;min-height:0;border:1px solid var(--sw-line);border-radius:16px;background:var(--sw-paper);box-shadow:0 24px 60px color-mix(in srgb,var(--sw-ink) 22%,transparent)}
.sw-drawer-head{flex:none;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--sw-line)}
.sw-drawer-body{flex:1 1 auto;min-height:0;overflow-y:auto;padding:14px 18px 18px}
@container (max-width:650px){.sw-play{--sw-play-h:min(72vh,680px)}.sw-play>.sw-aside{position:static;max-height:none;overflow:visible}.sw-imm .sw-scene{min-height:220px}.sw-imm-lead{font-size:15px}}
@media (prefers-contrast:more){.sw{--sw-muted:var(--sw-ink)}.sw-badge,.sw-btn,.sw-card{border-width:2px}}
/* 自定义工作流：折叠区 + 等宽 textarea */
.sw-settings-workflow{margin:12px 0 0;border:1px solid var(--sw-line);border-radius:10px;padding:11px 13px;background:var(--sw-soft)}
.sw-settings-workflow>summary{cursor:pointer;font-weight:650;font-size:13px;display:flex;align-items:center;gap:8px;list-style:none}
.sw-settings-workflow>summary::-webkit-details-marker{display:none}
.sw-settings-workflow>summary .sw-badge{margin-left:auto;font-weight:500}
.sw-settings-workflow[open]>summary{margin-bottom:8px}
.sw-workflow-json{margin-top:6px;width:100%;min-height:150px;border:1px solid var(--sw-line);border-radius:8px;background:var(--sw-paper);color:inherit;font:12px/1.55 ui-monospace,Consolas,monospace;padding:8px 10px;resize:vertical}
.sw-workflow-json:focus-visible{outline:3px solid color-mix(in srgb,var(--sw-green) 65%,white);outline-offset:2px}
.sw-settings-image-card .sw-setting-field{margin-bottom:0}
/* 共同决定：两席各一票，票面摆在选项上方，谁还没投一眼看得见 */
.sw-votes{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:14px 0 4px}
.sw-vote{border:1px dashed var(--sw-line);border-radius:9px;padding:8px 11px;background:var(--sw-paper);min-width:0}
.sw-vote small{display:block;font-size:10px;letter-spacing:.04em;color:var(--sw-muted)}
.sw-vote strong{display:block;font-size:12px;margin-top:2px;overflow-wrap:anywhere}
.sw-vote-done{border-style:solid;border-color:color-mix(in srgb,var(--sw-green) 38%,var(--sw-line));background:var(--sw-soft)}
.sw-imm .sw-votes{grid-template-columns:1fr 1fr;max-width:520px;margin:12px auto 0}
/* 设置页的分区：一节只讲一件事，标题是名词，副句说人话 */
.sw-settings-part{display:flex;flex-direction:column;gap:12px;min-width:0}
.sw-settings-part-head h3{font-size:15px;letter-spacing:.01em}
.sw-settings-part-head p{font-size:11.5px;line-height:1.7;color:var(--sw-muted);margin-top:4px;max-width:64ch}
.sw-settings-part+.sw-settings-part{padding-top:20px;border-top:1px solid color-mix(in srgb,var(--sw-line) 70%,transparent)}
/* 自由模式的自演条：与选项式的「鱼自己游玩」是同一个开关，只是这里没有选项可点 */
.sw-free-mode{display:grid;gap:8px;padding:0 22px 14px}
.sw-free-mode .sw-mode{padding:11px 13px;border:1px solid var(--sw-line);border-radius:10px;background:var(--sw-soft)}
.sw-free-mode .sw-note{margin:0}
.sw{--fun-ui-surface:var(--sw-paper);--fun-ui-foreground:var(--sw-ink);--fun-ui-muted:var(--sw-muted);--fun-ui-border:var(--sw-line);--fun-ui-accent:var(--sw-green);--fun-ui-radius:12px}
.sw .sw-start-guide{padding:18px;background:var(--sw-soft)}
.sw-start-guide .sw-filter{margin:0 0 10px;flex-wrap:wrap}
.sw .sw-start-guide .sw-mode{margin-top:14px;padding-top:14px;border-top:1px solid var(--sw-line)}
.sw .sw-start-guide .sw-mode small{display:block;max-width:58ch}
.sw .sw-start-guide .fun-ui-card-header{flex-wrap:wrap}
.sw .sw-story-card{padding:0;overflow:hidden}
.sw-story-card .sw-story-info{display:flex;flex-direction:column;gap:10px}
.sw-story-card .sw-story-meta{margin:0;gap:6px;flex-wrap:wrap}
.sw-story-card .sw-story-footer{margin-top:auto}
.sw .sw-btn{min-height:36px}
.sw .sw-filter .sw-btn[aria-pressed=true]{border-color:var(--sw-green);background:var(--sw-soft);font-weight:650}
.sw-reading{overscroll-behavior:contain;scrollbar-gutter:stable}
.sw-reading .sw-prose{max-width:68ch;line-height:1.95;white-space:pre-wrap;overflow-wrap:anywhere}
.sw .sw-turn{padding:16px 0;border-bottom:1px solid var(--sw-line)}
.sw-turn-speaker{display:block;margin-bottom:10px;color:var(--sw-muted)}
.sw .sw-free-say{margin:0 0 14px;padding:10px 14px;border-left:3px solid var(--sw-green);border-radius:0 10px 10px 0;background:var(--sw-soft);white-space:pre-wrap}
.sw-free-say strong{font-size:12px;color:var(--sw-green-strong)}
.sw-narration>.sw-kicker{display:block;margin-bottom:6px}
.sw .sw-event-history>li{padding:14px 0;border-bottom:1px solid var(--sw-line)}
.sw .sw-play-action{border-top:2px solid var(--sw-line)}
.sw .sw-choices{gap:10px}
.sw .sw-play-strip{border-block:1px solid var(--sw-line)}
.sw .sw-host-settings{padding:16px;background:var(--sw-soft)}
.sw-host-settings[open]>summary{margin-bottom:14px}
.sw-host-settings>.sw-note{margin-bottom:12px}
.sw-author-note{display:flex;gap:8px;align-items:end;flex-wrap:wrap;padding:12px;border:1px solid var(--sw-line);border-radius:12px;background:var(--sw-paper)}
.sw-author-note label{flex:1;min-width:min(220px,100%);display:grid;gap:5px;font-size:11px;color:var(--sw-muted)}
.sw-author-note-input{width:100%;min-width:0;box-sizing:border-box;border:1px solid var(--sw-line);border-radius:8px;padding:8px 10px;background:var(--sw-soft);color:var(--sw-ink);font:inherit}
.sw-quick-replies{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:10px}
.sw-quick-replies .sw-btn{border-radius:99px;font-size:11px;min-height:32px;padding:5px 11px}
.sw-branch-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;margin:-4px 0 12px;border:1px solid var(--sw-line);border-radius:8px;background:var(--sw-soft)}
.sw-branch-select-wrap{display:flex;align-items:center;gap:7px;min-width:0;color:var(--sw-muted)}
.sw-branch-select{min-width:0;max-width:100%;border:0;border-radius:6px;padding:3px 22px 3px 3px;background:transparent;color:var(--sw-ink);font:inherit;font-size:12px;text-overflow:ellipsis}
.sw-branch-count{flex:0 0 auto;color:var(--sw-muted);font-size:11px;white-space:nowrap}
.sw-branch-node{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 0;font-size:12px}
.sw-author-note-input:focus-visible,.sw-quick-replies .sw-btn:focus-visible,.sw-branch-select:focus-visible{outline:2px solid var(--sw-green);outline-offset:2px}
.sw .sw-trash{margin-top:24px;border-top:1px solid var(--sw-line);padding-top:14px}
@container(max-width:520px){.sw .sw-start-guide{padding:14px}.sw-start-guide .sw-mode{gap:12px}.sw-story-grid{grid-template-columns:minmax(0,1fr)}.sw .sw-free-say{padding:9px 11px}}
.sw-story-selection{padding-top:8px;border-top:1px solid var(--sw-line)}.sw-story-selection>.sw-note{margin:-6px 0 12px;font-size:12px;color:var(--sw-muted)}.sw-search-field{display:flex;flex-direction:column;gap:5px;margin:8px 0 10px;font-size:11px;font-weight:600;color:var(--sw-muted)}.sw-search-input{width:100%;min-height:39px;padding:7px 11px;border:1px solid var(--sw-line);border-radius:9px;background:var(--sw-paper);color:var(--sw-ink);font:inherit;font-size:12px}.sw-pack-library{margin-top:28px;padding-top:22px;border-top:2px solid var(--sw-line)}.sw-pack-library-head{margin-bottom:14px;padding:0 2px}.sw-pack-library-head h2{font-size:17px}.sw-pack-library-head p{margin-top:3px;color:var(--sw-muted);font-size:12px}.sw-choice-actor{display:inline-flex!important;align-items:center;width:max-content;padding:1px 7px;border:1px solid var(--sw-line);border-radius:99px;font-size:10px;font-weight:650;line-height:1.7}.sw-choice-actor-fish{background:color-mix(in srgb,var(--sw-warm) 10%,var(--sw-paper));color:var(--sw-warm-strong);border-color:color-mix(in srgb,var(--sw-warm-strong) 34%,var(--sw-line))}.sw-choice-actor-owner{background:var(--sw-soft);color:var(--sw-green-strong);border-color:color-mix(in srgb,var(--sw-green) 34%,var(--sw-line))}.sw-choice-actor-unknown{background:var(--sw-paper);color:var(--sw-muted)}.sw-return-bottom{position:sticky;top:0;z-index:1;float:right;margin:0 0 8px 10px;box-shadow:0 2px 12px color-mix(in srgb,var(--sw-ink) 10%,transparent)}.sw-reading:after{content:'';display:block;clear:both}
`;

// webui/story/panel.js
function node(tag, attrs, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs ?? {})) {
    if (value === void 0 || value === null || value === false) continue;
    if (name === "class") element.className = value;
    else if (name === "text") element.textContent = String(value);
    else if (name === "disabled" || name === "checked" || name === "open") element[name] = Boolean(value);
    else if (name.startsWith("on")) element.addEventListener(name.slice(2), value);
    else element.setAttribute(name, String(value));
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === void 0 || child === false) continue;
    element.appendChild(typeof child === "string" || typeof child === "number" ? document.createTextNode(String(child)) : child);
  }
  return element;
}
var text = (value, fallback = "") => typeof value === "string" || typeof value === "number" ? String(value) : fallback;
var list = (value) => Array.isArray(value) ? value : [];
var badge = (label2, warm2 = false) => {
  const element = createBadge(label2, warm2 ? "warm" : "accent");
  element.classList.add("sw-badge");
  if (warm2) element.classList.add("sw-badge-warm");
  return element;
};
var actionRow = (...children) => node("div", { class: "sw-actions" }, children);
var note = (message) => node("p", { class: "sw-note" }, message);
var sectionHead = (title, suffix) => node("div", { class: "sw-section-head" }, node("h3", {}, title), suffix);
function button(label2, handler, options = {}) {
  return node(
    "button",
    {
      type: "button",
      class: `fun-ui-button fun-ui-button-${options.danger ? "danger" : options.primary ? "primary" : options.quiet ? "ghost" : "secondary"} sw-btn ${options.primary ? "sw-btn-primary " : ""}${options.quiet ? "sw-btn-quiet " : ""}${options.small ? "sw-btn-small " : ""}${options.danger ? "sw-btn-danger " : ""}${options.block ? "sw-btn-block " : ""}`,
      onclick: handler,
      disabled: options.disabled,
      "data-focus": options.key,
      "aria-label": options.ariaLabel,
      "aria-pressed": options.pressed === void 0 ? void 0 : String(options.pressed)
    },
    options.icon ? icon(options.icon) : null,
    label2
  );
}
var date = (value) => {
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(parsed) : "时间未记录";
};
var actor = (value) => value === "fish" ? "鱼选择" : value === "owner" ? "你选择" : "选择者未标注";
function mountPanel(root, ctx) {
  if (!root?.replaceChildren) throw new Error("故事面板缺少有效的 DOM 根。");
  const t = storyText(ctx.language);
  const sharedAuthor = typeof ctx.authorNode === "function";
  let disposed = false;
  let controller;
  let authorRoot;
  let authorPanel;
  let advancedSettings;
  let imageBusy = false;
  let imageResult;
  let autoImageBusy = false;
  let autoImageNotice = "";
  const imageOutput = node("div", { class: "sw-image-result", role: "status" });
  async function ownCall(method, payload) {
    if (typeof ctx.storyCall === "function") return ctx.storyCall(method, payload, { signal: ctx.signal, timeoutMs: method === "storyImage" ? 65e3 : 2e4 });
    if (typeof ctx.invoke === "function") return ctx.invoke(method, payload === void 0 ? [] : [payload]);
    throw new Error("Story adapter unavailable");
  }
  function authorView() {
    if (!authorRoot) {
      authorRoot = node("div", { class: "sw-authoring-view" });
      authorPanel = mountStories({ ...ctx, root: authorRoot, invoke: (method, args = []) => ownCall(`author${method[0].toUpperCase()}${method.slice(1)}`, args[0]) });
    }
    return authorRoot;
  }
  function openAuthor(expand = false) {
    navigate("author");
    if (!expand) return;
    if (sharedAuthor) ctx.openAuthor?.();
    else authorPanel?.expand();
  }
  let view = "stories";
  let freeNoticeAcknowledged = false;
  let memoryFilter = "all";
  const selectedBranches = /* @__PURE__ */ new Map();
  let noteDraft = { tripId: "", saved: "", value: "" };
  let autoPreset = true;
  let participationFilter = "all";
  let storySearch = "";
  let storyModeFilter = "all";
  let memorySearch = "";
  let memoryBranchFilter = "all";
  let batchSteps = 1;
  let immersive = false;
  let drawerOpen = false;
  let playScroll = { key: "", top: 0, atBottom: true };
  let localNotice = "";
  let localError = "";
  const openDetails = /* @__PURE__ */ new Set(["option-stories"]);
  const shell2 = node("section", { class: "fun-ui sw", "aria-label": "故事工坊" });
  const style = node("style", { text: STYLES });
  const top = node("header", { class: "sw-top" });
  const nav = node("nav", { class: "sw-tabs", "aria-label": "故事世界导航" });
  const feedback3 = node("div", { "aria-live": "polite", "aria-atomic": "true" });
  const main = node("main", { class: "sw-main", id: "story-panel-content" });
  shell2.append(style, top, nav, feedback3, main, node("footer", { class: "sw-bottom-note" }, "在熟悉的日常里，留一点位置给新的故事。"));
  root.replaceChildren(shell2);
  const artwork = createArtworkStore(ctx, () => render());
  const locationCovers = /* @__PURE__ */ new Map();
  function locationCover(art) {
    if (!art?.id || !art.cover || typeof ctx.storyCall !== "function") return null;
    if (!locationCovers.has(art.cover)) {
      if (locationCovers.size >= 8) locationCovers.delete(locationCovers.keys().next().value);
      locationCovers.set(art.cover, Promise.resolve().then(() => ctx.storyCall("locationCover", { id: art.id })).then(({ ok, image }) => ok && image?.cover === art.cover && /^data:image\/(?:png|jpe?g|gif|webp);base64,/.test(image.dataUrl) ? image.dataUrl : null).catch(() => null));
    }
    return locationCovers.get(art.cover);
  }
  function navigate(next) {
    view = next;
    localNotice = "";
    localError = "";
    if (next !== "play") drawerOpen = false;
    render();
  }
  function scene(slot, title, description, options = {}) {
    const home2 = slot === "home-day";
    const element = node("div", { class: `sw-scene ${options.class ?? ""}`, "data-resource-slot": slot });
    element.append(illustration(home2 ? "home" : slot === "creek-letter-ending" ? "ending" : "creek"));
    const source = slot ? artwork.get(slot) : null;
    if (source) {
      const image = node("img", { src: source, alt: `${title}的本地插画`, decoding: "async" });
      image.addEventListener("error", () => {
        image.remove();
        artwork.markFailed(slot);
        const marker = element.querySelector(".sw-scene-art-note");
        if (marker) marker.textContent = "图片未能加载 · 文字场景";
      }, { once: true });
      element.append(image);
    }
    const shared = options.preferSlot && source ? null : locationCover(options.location);
    if (shared) void shared.then((dataUrl) => {
      if (!dataUrl || disposed || ctx.signal?.aborted || !shell2.contains(element)) return;
      const image = node("img", { src: dataUrl, alt: `${title}的地点封面`, decoding: "async" });
      const focus = options.location.coverFocus;
      if (Number.isFinite(focus?.x) && Number.isFinite(focus?.y)) image.style.objectPosition = `${focus.x}% ${focus.y}%`;
      image.addEventListener("error", () => image.remove(), { once: true });
      element.append(image);
    });
    element.append(
      node("span", { class: "sw-scene-tag" }, options.tag ?? (home2 ? "此刻 · 在家" : "故事场景")),
      node("span", { class: "sw-scene-art-note" }, source ? "本地插画" : "文字场景 · 原创示意"),
      node("div", { class: "sw-scene-label" }, node("h2", {}, title), description ? node("p", {}, description) : null)
    );
    return element;
  }
  function trackedDetails(key, summary, ...content) {
    const element = node("details", { class: "sw-details", open: openDetails.has(key), "data-details": key }, summary, content);
    element.open = openDetails.has(key);
    element.addEventListener("toggle", () => {
      if (element.open) openDetails.add(key);
      else openDetails.delete(key);
    });
    return element;
  }
  function conflict(snapshot) {
    return text(snapshot?.conflict);
  }
  function canAct(state) {
    return state.ready && !state.loading && !state.busy && !state.recovering && !state.autoAuthorized && !state.autoRunning;
  }
  async function startStory(story) {
    if (!controller || !canAct(controller.state)) return;
    const wantsAuto = autoPreset && controller.state.snapshot?.autonomy.available;
    await controller.mutate("start", { packId: story.id, revision: story.revision });
    if (disposed || ctx.signal?.aborted) return;
    if (controller.state.snapshot?.trip) {
      view = "play";
      render();
      if (wantsAuto && !controller.state.error && controller.state.snapshot.trip.state === "active") await controller.setMode(true);
    }
  }
  function timeline(items, empty2 = "还没有发生的片段。", memory, state) {
    if (!list(items).length) return note(empty2);
    return node("ol", { class: "sw-route" }, list(items).map((item) => node(
      "li",
      {},
      item.area ? node("small", {}, text(item.area)) : null,
      item.actor === "fish" || item.actor === "owner" ? node("span", { class: `sw-choice-actor ${item.actor === "fish" ? "sw-choice-actor-fish" : "sw-choice-actor-owner"}` }, actor(item.actor)) : null,
      node("p", {}, text(item.text)),
      memory && item.checkpointId ? replayButton(memory, item.checkpointId, state) : null
    )));
  }
  function replayButton(memory, checkpointId, state) {
    return button("从此重演 / 开新分支", () => {
      void controller.fork(memory.id, checkpointId).then((created) => {
        if (created && !disposed) navigate("play");
      });
    }, { small: true, key: `replay-${memory.id}-${checkpointId}`, disabled: !canAct(state) || Boolean(state.snapshot.trip) });
  }
  function branchIcon() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "14");
    svg.setAttribute("height", "14");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="7" r="2"/><path d="M6 7v10M8 5h4a6 6 0 0 1 6 6v-2"/>';
    return svg;
  }
  function branchBar(memory, branches) {
    if (branches.length < 2) return null;
    const selected = selectedBranches.get(memory.packId);
    const selectedId = branches.some((item) => item.id === selected) ? selected : branches[0].id;
    selectedBranches.set(memory.packId, selectedId);
    const select = node(
      "select",
      { class: "sw-branch-select", "aria-label": `${text(memory.title, "故事")} · 切换分支或版本`, "data-focus": `branch-select-${memory.packId}` },
      branches.map((item, index) => node("option", { value: item.id }, `${item.canonical === false ? "分支" : "主线"} ${index + 1} · ${date(item.endedAt)}（${item.complete ? "完整" : "中途"}）`))
    );
    select.value = selectedId;
    select.addEventListener("change", () => {
      selectedBranches.set(memory.packId, select.value);
      render();
    });
    return node(
      "div",
      { class: "sw-branch-bar", role: "group", "aria-label": `${text(memory.title, "故事")}的分支切换` },
      node("div", { class: "sw-branch-select-wrap" }, branchIcon(), select),
      node("span", { class: "sw-branch-count" }, `${branches.length} 个版本`)
    );
  }
  function authorNoteEditor(state, current) {
    const saved = text(current.authorNote);
    if (noteDraft.tripId !== current.id || noteDraft.saved !== saved) noteDraft = { tripId: current.id, saved, value: saved };
    const disabled = !canAct(state) || current.state === "draft";
    const input = node("input", {
      type: "text",
      maxlength: "120",
      class: "sw-author-note-input",
      "aria-label": "导演备注（氛围锚定）",
      "data-focus": "author-note",
      placeholder: "导演备注（氛围锚定）",
      disabled
    });
    input.value = noteDraft.value;
    input.addEventListener("input", () => {
      noteDraft.value = input.value;
    });
    return node(
      "div",
      { class: "sw-author-note" },
      node("label", {}, node("span", {}, "导演备注（氛围锚定）"), input),
      button("保存", () => controller.mutate("setAuthorNote", { authorNote: input.value }), { small: true, key: "author-note-save", disabled }),
      button("清空", () => {
        noteDraft.value = "";
        void controller.mutate("setAuthorNote", { authorNote: "" });
      }, { small: true, quiet: true, key: "author-note-clear", disabled })
    );
  }
  function quickReplies(input, disabled) {
    return node(
      "div",
      { class: "sw-quick-replies", role: "group", "aria-label": "快捷动作" },
      ["继续观察四周", "问她怎么看", "顺势收尾这一段"].map((say, index) => button(say, () => {
        input.value = say;
        input.focus();
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }, { small: true, key: `quick-reply-${index}`, disabled }))
    );
  }
  function choiceRecords(items) {
    return list(items).map((choice) => node(
      "div",
      { class: "sw-choice-record" },
      node("strong", {}, text(choice.label, text(choice.option, "已确认选择"))),
      choice.result ? node("p", {}, text(choice.result)) : null,
      node("span", { class: `sw-choice-actor ${choice.actor === "fish" ? "sw-choice-actor-fish" : choice.actor === "owner" ? "sw-choice-actor-owner" : "sw-choice-actor-unknown"}` }, actor(choice.actor)),
      choice.reason ? node("p", { class: "sw-note" }, `当时的想法：${text(choice.reason)}`) : null
    ));
  }
  function empty(title, message, action) {
    const element = createEmptyState({ icon: icon("book"), title, description: message });
    element.classList.add("sw-empty");
    if (action) element.append(actionRow(action));
    return element;
  }
  function storyCard(story, state, compact = false) {
    const snapshot = state.snapshot;
    const playable = story.available;
    const blockedByTrip = Boolean(snapshot.trip) || Boolean(conflict(snapshot));
    const card = createCard({ className: "sw-card sw-story-card" });
    card.append(scene(null, text(story.placeName, "故事地点"), "", { location: story.locationArt, tag: t.storyEnabled }));
    const info = node(
      "div",
      { class: "sw-story-info" },
      node("h3", {}, text(story.title, "未命名故事")),
      node("p", {}, text(story.description, "从这个地方，开始一段新的经历。"))
    );
    if (!compact && story.placeDescription) info.append(trackedDetails(
      `place-${story.id}`,
      node("summary", {}, "看看这个地方"),
      node("p", { class: "sw-card-note" }, text(story.placeDescription))
    ));
    info.append(node(
      "div",
      { class: "sw-story-meta" },
      badge(text(story.placeName, "地点待配置")),
      story.style ? badge(text(story.style), true) : null,
      badge(story.mode === "free" ? "自由叙事" : "选项式 · 即开即玩"),
      badge(story.participation === "duo" ? "双人 · 两席决定" : story.participation === "group" ? "多人" : "单人"),
      badge(t.storyCustom, true)
    ));
    if (story.metadata) info.append(
      node(
        "p",
        { class: "sw-card-note" },
        `作者：${text(story.metadata.author)} · 版本：${text(story.metadata.release)} · 类型：${text(story.metadata.genre)} · ${story.participation === "duo" ? "双人" : "单人"} · 时长：${story.durationMinutes == null ? "未知" : `${story.durationMinutes} 分钟`}`
      ),
      list(story.metadata.requirements).length ? note(`能力要求：${story.metadata.requirements.join("；")}`) : note("能力要求：无额外要求")
    );
    else info.append(note("作者与类型未标注 · 单人 · 时长未知"));
    if (story.problem) info.append(note(text(story.problem)));
    const primary = button(
      blockedByTrip ? t.storyContinue : t.storyStart,
      () => blockedByTrip ? navigate("play") : startStory(story),
      { icon: "arrow", primary: true, disabled: blockedByTrip ? !snapshot.trip : !playable || !canAct(state), key: `start-${story.id}` }
    );
    info.append(node("div", { class: "sw-story-footer" }, node("small", {}, playable ? t.storyProgress : t.storyBlocked), primary));
    card.append(info);
    return card;
  }
  function home(state) {
    const snapshot = state.snapshot;
    const current = snapshot.trip;
    const memories2 = list(snapshot.memories);
    const left = node("div", { class: "sw-stack" });
    const hero = node(
      "article",
      { class: "sw-card" },
      scene("home-day", snapshot.home?.name || "鱼的家", snapshot.home?.desc || (current ? "有一段旅程，还等着继续。" : "门外有新的故事，家里也有安稳的日常。"), { location: snapshot.home, tag: current ? "住所 · 行程未结束" : "此刻 · 在家" }),
      node(
        "div",
        { class: "sw-home-caption" },
        node(
          "div",
          {},
          node("strong", {}, current ? "上次的故事，还在这里" : "今天，想去哪里走走？"),
          node("p", {}, current ? `${text(current.placeName)} · ${text(current.area, "等待继续")}` : "选一个地方，亲自出发；也可以让鱼自己走一趟。")
        ),
        button(current ? "继续这趟故事" : "看看地点与故事", () => navigate(current ? "play" : "stories"), { primary: true, icon: "arrow", key: "home-primary" })
      )
    );
    left.append(hero);
    const catalog = list(snapshot.catalog);
    const firstStory = catalog.find((story) => story.available === true) ?? catalog[0];
    left.append(firstStory ? node("section", {}, sectionHead(t.storyCatalogTitle), storyCard(firstStory, state, true)) : empty(t.storyEmptyTitle, t.storyEmptyBody, button(t.storyWrite, () => openAuthor(true), { primary: true, icon: "book", key: "home-write" })));
    const right = node("aside", { class: "sw-stack sw-aside", "aria-label": "在家小记" });
    right.append(node(
      "section",
      { class: "sw-card sw-card-pad" },
      node("div", { class: "sw-side-title" }, icon("leaf"), "家里的小记"),
      node("div", { class: "sw-quotation" }, "有些故事不用走很远。沿着溪水，或者坐一会儿，就会遇见。", node("small", {}, "写给下一次出发")),
      node("hr", { class: "sw-divider" }),
      node(
        "div",
        { class: "sw-stat-row" },
        node("div", {}, node("strong", {}, memories2.length), node("span", {}, "趟已留下的回忆")),
        node("div", {}, node("strong", {}, memories2.filter((memory) => memory.complete).length), node("span", {}, "趟完整的故事"))
      )
    ));
    const latest = memories2[0];
    right.append(node(
      "section",
      { class: "sw-card sw-card-pad" },
      node("div", { class: "sw-side-title" }, icon("book"), "最近的回忆"),
      latest ? node(
        "div",
        {},
        node("h4", {}, text(latest.title, latest.placeName)),
        node("p", { class: "sw-card-note" }, text(list(latest.timeline).at(-1)?.text, "这段经历已被妥善收好。")),
        node("p", { class: "sw-memory-date" }, date(latest.endedAt)),
        node("hr", { class: "sw-divider" }),
        button("翻开回忆", () => navigate("memories"), { small: true, icon: "arrow", key: "latest-memory" })
      ) : node("div", {}, node("p", { class: "sw-card-note" }, "第一趟出游结束后，走过的地方、真实发生的事和做过的选择，会留在这里。"))
    ));
    right.append(node(
      "section",
      { class: "sw-card sw-card-pad sw-side-secondary" },
      node("div", { class: "sw-side-title" }, icon("clock"), "关于日程与日常"),
      node("p", { class: "sw-card-note" }, "今天的安排仍在「鱼的每一天」中查看。故事需要你明确出发，不会到了时间自动开始。"),
      note("读书、视频与其他居家活动，继续从对应 World 或会话入口使用。")
    ));
    return node("div", { class: "sw-grid" }, left, right);
  }
  function stories(state) {
    const snapshot = state.snapshot;
    const all = list(snapshot.catalog);
    const query = storySearch.trim().toLocaleLowerCase();
    const matches = all.filter((story) => {
      const isFree = story.mode === "free" || story.formatVersion === 3;
      const matchesParticipation = participationFilter === "all" || (story.participation ?? "solo") === participationFilter;
      const matchesMode = storyModeFilter === "all" || (storyModeFilter === "free" ? isFree : storyModeFilter === "option" ? !isFree : story.available === true);
      const searchable = [story.title, story.description, story.placeName].map((value) => text(value).toLocaleLowerCase()).join("\n");
      return matchesParticipation && matchesMode && (!query || searchable.includes(query));
    });
    const freeStories = matches.filter((story) => story.mode === "free" || story.formatVersion === 3);
    const optionStories = matches.filter((story) => !freeStories.includes(story));
    const intro = node("div", { class: "sw-lead" }, node("h2", {}, "选一篇，就能开演"), node("p", {}, "先选单人或双人，再点故事上的「出发」。第一次推荐选项故事，跟着按钮就能玩。"));
    const preset = createCard({ title: "01 · 选个顺手的玩法", badge: badge("宿主直接带玩"), className: "sw-start-guide", body: [
      node(
        "div",
        { class: "sw-filter", role: "group", "aria-label": "故事参与方式" },
        [["all", "全部故事"], ["solo", "单人"], ["duo", "双人"]].map(([id, label2]) => button(
          label2,
          () => {
            participationFilter = id;
            render();
          },
          { small: true, pressed: participationFilter === id, key: `participation-${id}` }
        ))
      ),
      note("单人：跟着选项走。双人：你和鱼各有一席，共同选择按故事规则推进。"),
      node(
        "div",
        { class: "sw-mode" },
        node(
          "div",
          {},
          node("strong", {}, snapshot.autonomy.driver === "main-chat" ? "鱼自己玩（Coo 主对话）" : "鱼自己玩（宿主接口）"),
          node("small", {}, snapshot.autonomy.driver === "main-chat" ? "打开后由 Coo 主对话替她单独演到结束；你随时可以接管。" : "默认开启；关掉后由你跟着选项玩，开演后也能随时接管。")
        ),
        node("button", {
          type: "button",
          class: "sw-switch",
          role: "switch",
          "aria-label": "出发后开启鱼自己游玩",
          "aria-checked": String(autoPreset && snapshot.autonomy.available),
          disabled: !snapshot.autonomy.available || Boolean(snapshot.trip),
          "data-focus": "auto-preset",
          onclick: () => {
            autoPreset = !autoPreset;
            render();
          }
        })
      ),
      note(snapshot.autonomy.available ? snapshot.autonomy.driver === "main-chat" ? "由 Coo 主对话接着推进，不依赖宿主认知接口；你随时可以接管。" : "无需填写外部主持地址或密钥。关闭窗口、切走页面或遇到错误时会暂停。" : text(snapshot.autonomy.reason, "自主游玩暂不可用，手动玩法不受影响。"))
    ] });
    const freeNotice = snapshot.showFreeDefault && !freeNoticeAcknowledged ? node(
      "div",
      { class: "sw-notice", role: "status" },
      note("自由故事已默认开启，可在高级里关掉。"),
      button("知道了", async () => {
        try {
          const result = await ownCall("ackFreeDefault", {});
          if (!result?.ok) throw new Error(result?.error || "没有保存提示状态。");
          freeNoticeAcknowledged = true;
        } catch (error) {
          localError = error.message;
        }
        render();
      }, { small: true })
    ) : null;
    const freeFold = freeStories.length ? trackedDetails(
      "free-stories",
      node("summary", {}, "自由故事"),
      node("div", { class: "sw-story-grid", "aria-label": "自由故事" }, freeStories.map((story) => storyCard(story, state)))
    ) : null;
    const optionFold = optionStories.length ? trackedDetails(
      "option-stories",
      node("summary", {}, "选项故事"),
      node("div", { class: "sw-story-grid", "aria-label": "选项故事" }, optionStories.map((story) => storyCard(story, state)))
    ) : null;
    const selection = node(
      "section",
      { class: "sw-story-selection", "aria-label": "故事目录" },
      node("div", { class: "sw-section-head" }, node("h3", {}, "02 · 选一篇故事"), badge(`${matches.length} 篇可浏览`)),
      note("下面是可直接出发的故事；已收录故事包在本区块之后单独管理。"),
      node(
        "label",
        { class: "sw-search-field" },
        node("span", {}, "搜索故事"),
        (() => {
          const input = node("input", { type: "search", class: "sw-search-input", "aria-label": "搜索故事标题、简介或地点", "data-focus": "story-search", placeholder: "标题、简介或地点" });
          input.value = storySearch;
          input.addEventListener("input", () => {
            storySearch = input.value;
            render();
          });
          return input;
        })()
      ),
      node(
        "div",
        { class: "sw-filter", role: "group", "aria-label": "故事模式筛选" },
        [["all", "全部模式"], ["option", "选项式"], ["free", "自由叙事"], ["available", "可立即游玩"]].map(([id, label2]) => button(
          label2,
          () => {
            storyModeFilter = id;
            render();
          },
          { small: true, pressed: storyModeFilter === id, key: `story-mode-${id}` }
        ))
      ),
      optionFold,
      freeFold,
      !matches.length ? empty(
        all.length ? participationFilter !== "all" && storyModeFilter === "all" && !query ? "还没有这种参与方式的故事" : "没有符合条件的故事" : t.storyEmptyTitle,
        all.length ? participationFilter !== "all" && storyModeFilter === "all" && !query ? "切回全部故事看看，也可以编写自己的故事。" : "可以放宽搜索条件，或一键清除全部筛选。" : t.storyEmptyBody,
        all.length ? participationFilter !== "all" && storyModeFilter === "all" && !query ? button("查看全部故事", () => {
          participationFilter = "all";
          render();
        }, { key: "participation-reset" }) : button("重置筛选", () => {
          participationFilter = "all";
          storyModeFilter = "all";
          storySearch = "";
          render();
        }, { key: "story-filter-reset" }) : button(t.storyWrite, () => openAuthor(true), { primary: true, icon: "book", key: "stories-empty-write" })
      ) : null
    );
    return node(
      "div",
      { class: "sw-stack" },
      intro,
      snapshot.trip ? button("继续这趟故事", () => navigate("play"), { primary: true, key: "stories-continue" }) : null,
      preset,
      selection,
      freeNotice,
      partyEditor(snapshot),
      trackedDetails(
        "story-host-help",
        node("summary", {}, "高级主持设置"),
        note("宿主直接带玩即可开演。使用自己的外部文本主持时，在独立设置面板填写地址、模型与加密密钥。"),
        button("打开高级主持设置", () => {
          navigate("settings");
          const details = main.querySelector(".sw-host-settings");
          if (details) {
            details.open = true;
            details.querySelector("summary")?.focus();
          }
        }, { small: true, key: "advanced-host" })
      ),
      trackedDetails(
        "story-authoring",
        node("summary", {}, t.storyWrite),
        note(t.storyAuthorHint),
        button(t.storyWrite, () => openAuthor(true), { size: "small", key: "stories-write" })
      )
    );
  }
  function partyEditor(snapshot) {
    const input = node("textarea", { class: "sw-free-input", rows: "4", maxlength: "3000", "aria-label": "常驻小队名单" });
    input.value = list(snapshot.savedParty).map(({ who, tag }) => tag ? who + "｜" + tag : who).join("\n");
    return trackedDetails(
      "story-party",
      node("summary", {}, "常驻小队"),
      note("每行一位：昵称｜人设标签。改名单只影响下一次开局。"),
      input,
      button("保存小队", async () => {
        const party = input.value.split(/\r?\n/).map((line2) => {
          const [who, ...tags] = line2.split("｜");
          return { who: who.trim(), tag: tags.join("｜").trim() };
        }).filter(({ who }) => who);
        try {
          const result = await ownCall("saveParty", { party });
          if (!result?.ok) throw new Error(result?.error || "没有保存小队。");
          localError = "";
          localNotice = "常驻小队已保存。";
          await controller.refresh();
        } catch (error) {
          localError = error.message;
          render();
        }
      }, { key: "save-party", small: true })
    );
  }
  function freeLogEntry(entry) {
    return node(
      "li",
      { class: "sw-turn" },
      node("small", { class: "sw-turn-speaker" }, text(entry.who || entry.from, "这一回合")),
      list(entry.actions).length ? list(entry.actions).map(({ who, say }) => node("blockquote", { class: "sw-free-say" }, node("strong", {}, text(who)), node("p", {}, text(say)))) : entry.say ? node("blockquote", { class: "sw-free-say" }, text(entry.say)) : null,
      node("div", { class: "sw-narration" }, node("span", { class: "sw-kicker" }, "旁白 / 场景"), node("p", { class: "sw-prose" }, text(entry.narration))),
      entry.unstructured ? note("本回合由纯文本接住。") : null
    );
  }
  function freeRedoButton(state, input, free, current) {
    if (!(Number(free.turn) > 0)) return null;
    return button("补充并重跑", async () => {
      const say = input.value.trim();
      if (!say || !canAct(state)) return;
      const confirmed = await askConfirm("补充并重跑？", "主持成功后，这份新输入会替代上一回合。已经花掉的模型调用不退。");
      if (confirmed && !disposed) await controller.mutate("say", { intent: "redo", say });
    }, { small: true, key: "free-redo", disabled: !canAct(state) || current.state === "draft" || Boolean(current.blocked) });
  }
  function play(state) {
    const current = state.snapshot?.trip;
    if (!current) return empty("故事还没有开始", "先选一篇故事，确认后再出发。已结束的行程可以在回忆里翻看。", button("去看看故事", () => navigate("stories"), { primary: true, icon: "arrow", key: "empty-play" }));
    const stage = current.mode === "free" ? immersive ? playFreeImmersive(state, current) : playFree(state, current) : immersive ? playImmersive(state, current) : playChat(state, current);
    return node("div", { class: "sw-stack" }, authorNoteEditor(state, current), stage);
  }
  function pendingPicker(state, current, cls) {
    const pending = current.pending;
    const isDraft = current.state === "draft";
    const manually = canAct(state) && !state.snapshot.autonomy.enabled;
    const joint = pending?.actor === "joint" ? current.joint : null;
    const ownerTurn = manually && (joint ? joint.canVote?.owner === true : current.actor !== "fish");
    const canSubstitute = !joint && !isDraft && current.step === "choose" && !state.autoAuthorized && state.snapshot.autonomy.canSubstitute === true;
    const pick = async (option) => {
      if (!canSubstitute) return controller.mutate("choose", { choiceId: pending.id, optionId: option.id });
      const label2 = text(option.label, option.id);
      const confirmed = ctx.ui?.confirm ? await ctx.ui.confirm({ title: `替鱼选「${label2}」？`, body: "鱼这一步没法自己决定（额度用完，或者两次都没给出有效选项）。选了会记为「由你替选」，进度照常推进。" }) : globalThis.confirm?.(`替鱼选「${label2}」？会记为「由你替选」。`);
      if (confirmed && !disposed) await controller.substitute(option.id);
    };
    const block = node("div", { class: cls }, list(pending.options).map((option, index) => node(
      "button",
      {
        type: "button",
        class: "sw-choice",
        disabled: !(ownerTurn || canSubstitute) || isDraft || current.step !== "choose",
        "data-focus": `option-${option.id}`,
        onclick: () => {
          void pick(option);
        }
      },
      node("span", { class: "sw-choice-index", "aria-hidden": "true" }, String(index + 1).padStart(2, "0")),
      node("span", {}, text(option.label, option.id)),
      icon("arrow")
    )));
    return { block, canSubstitute, ownerTurn, manually, isDraft };
  }
  function optionsHint(state, current, canSubstitute) {
    if (current.state === "draft") return "先继续行程，再选择下一步。";
    if (state.autoAuthorized) return "鱼正在考虑这些有效选项。你可以随时关闭右侧开关接管。";
    if (current.pending?.actor === "joint" && current.joint?.hint) return current.joint.hint;
    if (canSubstitute) return "鱼这一步没法自己决定：你可以替她选一个，点下去会先问你确认；也可以先收尾，或者点右侧「再来一段」。";
    return "选一条你想走的路。点击后会等待保存确认。";
  }
  function jointBoard(joint) {
    const seats = list(joint?.seats);
    return node("div", { class: "sw-votes", "aria-label": "共同决定的两席票" }, seats.map((seat) => node(
      "div",
      { class: `sw-vote${seat.voted ? " sw-vote-done" : ""}` },
      node("small", {}, seat.name),
      node("strong", {}, seat.label || "还没投")
    )));
  }
  function advanceButton(state, current, opts = {}) {
    const manually = canAct(state) && !state.snapshot.autonomy.enabled;
    const ownerTurn = manually && current.actor !== "fish";
    if (current.state === "draft" || current.step === "resume") return button("继续这趟行程", () => controller.mutate("resume"), { primary: true, icon: "arrow", disabled: !manually, key: "resume", block: opts.block });
    if (current.step === "move") return button(current.nextArea ? `前往${text(current.nextArea)}` : "向前走一走", () => controller.mutate("move"), { primary: true, icon: "arrow", disabled: !ownerTurn, key: "move", block: opts.block });
    if (current.step === "close") return button("回家，收好这段回忆", () => controller.mutate("close"), { primary: true, icon: "home", disabled: !manually, key: "close-complete", block: opts.block });
    return null;
  }
  function closeEarlyButton(state, opts = {}) {
    const manually = canAct(state) && !state.snapshot.autonomy.enabled;
    return button("先回家", async () => {
      const confirmed = ctx.ui?.confirm ? await ctx.ui.confirm({ title: "现在先回家吗？", body: "按已经发生的片段结束这一趟。未走到的结局不会记入回忆。" }) : globalThis.confirm?.("按已经发生的片段结束这一趟？未走到的结局不会记入回忆。");
      if (confirmed && !disposed) await controller.mutate("close");
    }, { quiet: opts.quiet ?? true, small: opts.small, disabled: !manually, key: "close-early" });
  }
  function batchControls(state) {
    const disabled = !controller?.canBatch();
    const input = node("input", {
      type: "number",
      min: "1",
      max: "10",
      step: "1",
      value: batchSteps,
      class: "sw-free-input",
      "aria-label": "这次走几步",
      "data-focus": "auto-batch-steps",
      disabled,
      onfocus: () => controller.prepareBatch()
    });
    const submit = button(
      `批量自演 ${batchSteps} 步`,
      () => controller.runBatch(batchSteps),
      { small: true, key: "auto-batch", ariaLabel: "批量自演所选步数", disabled }
    );
    input.addEventListener("input", () => {
      batchSteps = Number(input.value);
      submit.disabled = disabled || !Number.isSafeInteger(batchSteps) || batchSteps < 1 || batchSteps > 10;
      submit.textContent = `批量自演 ${input.value || "N"} 步`;
    });
    const receipt = state.batch;
    return node(
      "div",
      { class: "sw-stack" },
      actionRow(node("label", {}, "这次走 ", input, " 步"), submit),
      note("仅在鱼自己玩已开启、鱼回合且当前动作完成后可用；一次最多 10 步 / 90 秒，提交后停下供你查看。"),
      receipt ? node(
        "div",
        { class: "sw-notice", role: "status", "aria-live": "polite" },
        note(`已完成 ${receipt.completed} 步，剩下 ${receipt.remaining} 步；停下原因：${receipt.reason || receipt.stop}`),
        list(receipt.summaries).map((summary) => note(`${summary.step}. ${text(summary.report)}`))
      ) : null
    );
  }
  function autoplaySwitch(state, mode = "choice") {
    const checked = state.autoplay === true;
    const busy = state.busy === "正在开启自主游玩" || state.busy === "正在关闭自主游玩";
    const trip = state.snapshot?.trip;
    const label2 = mode === "free" ? "鱼自己玩（自由）" : "鱼自己玩（选项）";
    return node("button", {
      type: "button",
      class: "sw-switch",
      role: "switch",
      "aria-label": label2,
      "aria-checked": String(checked),
      disabled: busy || !checked && (!state.snapshot.autonomy.available || trip?.state === "draft" || !state.ready || state.loading || state.recovering || Boolean(state.busy)),
      "data-focus": "trip-mode",
      onclick: () => controller.setMode(!checked)
    });
  }
  function freeAutoplayBar(state, current, free, capped) {
    const autonomy = state.snapshot?.autonomy ?? {};
    const checked = state.autoplay === true;
    const running = state.autoAuthorized === true;
    const subtitle = free.ended ? "这一段已经收尾" : capped ? "这一段的回合说完了" : autonomy.available !== true ? "角色接口不可用，这一趟只能你来" : autonomy.driver === "main-chat" ? checked ? "已唤醒 Coo 主对话，她正在自己演；随时可关掉接管" : "打开后由 Coo 主对话替她单独演到结束；你随时可以接管" : running ? "她正在自己往下走" : checked ? "她自己往下走；你打一句，就接过来了" : "关着：每一回合等你说";
    const bar = node(
      "div",
      { class: "sw-free-mode" },
      node("div", { class: "sw-mode" }, node("div", {}, node("strong", {}, "鱼自己玩（自由）"), node("small", {}, subtitle)), autoplaySwitch(state, "free"))
    );
    return bar;
  }
  function autoImageSwitch(snapshot) {
    const images = snapshot?.images ?? {};
    const masterOn = images.masterOn === true;
    const hasTrip = Boolean(snapshot?.trip);
    const allowed = masterOn && hasTrip;
    const checked = allowed && images.auto === true;
    const reason = !masterOn ? t.settingsAutoImageMasterOff : !hasTrip ? t.settingsAutoImageNoTrip : t.settingsAutoImageHint;
    const noteText = allowed ? autoImageNotice : reason;
    return node(
      "div",
      { class: "sw-top-switch-wrap" },
      node("span", { class: "sw-top-switch-label" }, t.settingsAutoImage),
      node("button", {
        type: "button",
        class: "sw-switch sw-top-switch",
        role: "switch",
        "aria-checked": String(checked),
        "aria-label": t.settingsAutoImage,
        title: reason,
        "data-focus": "auto-images",
        disabled: autoImageBusy || !allowed,
        onclick: () => void toggleAutoImages(!images.auto)
      }),
      node("span", { class: "sw-top-switch-note", role: "status", "aria-live": "polite" }, noteText)
    );
  }
  async function toggleAutoImages(next) {
    const state = controller?.state;
    const images = state?.snapshot?.images;
    if (autoImageBusy || !images || images.masterOn !== true || !state?.snapshot?.trip) return;
    const previous = images.auto === true;
    autoImageBusy = true;
    autoImageNotice = "";
    images.auto = next;
    render();
    try {
      const result = await ownCall("saveStoryAutoImages", { auto: next });
      if (disposed || ctx.signal?.aborted) return;
      if (!result?.ok) throw new Error(result?.error || "");
      autoImageNotice = result.autoImages ? t.settingsAutoImageOn : t.settingsAutoImageOff;
      await controller.refresh();
    } catch {
      images.auto = previous;
      autoImageNotice = t.settingsAutoImageFailed;
    } finally {
      autoImageBusy = false;
      if (!disposed) render();
    }
  }
  function historyDrawer(state, current) {
    const body = node("div", { class: "sw-drawer-body" });
    const events = list(current.events);
    const choices = list(current.choices);
    if (events.length) body.append(node("ul", { class: "sw-event-history" }, events.map((event) => node("li", {}, node("p", { class: "sw-prose" }, text(event))))));
    else body.append(note("还没有发生的片段。"));
    if (choices.length) body.append(...choiceRecords(choices));
    for (const reference of list(current.references)) body.append(note(reference));
    return node(
      "div",
      { class: "sw-drawer", role: "dialog", "aria-label": "这一趟的回看" },
      node(
        "div",
        { class: "sw-drawer-head" },
        node("div", {}, node("div", { class: "sw-kicker" }, "这一趟"), node("strong", {}, `回看 · ${events.length} 个片段 · ${choices.length} 次选择`)),
        button("回到此刻", () => {
          drawerOpen = false;
          render();
        }, { small: true, key: "imm-drawer-close" })
      ),
      body
    );
  }
  function immersiveBar(state, current, ...primary) {
    const events = list(current.events);
    return node(
      "div",
      { class: "sw-imm-bar" },
      button(`回看 ${events.length}`, () => {
        drawerOpen = !drawerOpen;
        render();
      }, { small: true, key: "imm-history", pressed: drawerOpen }),
      node("div", { class: "sw-imm-bar-mode" }, node("small", {}, "鱼自己玩（选项）"), autoplaySwitch(state), batchControls(state)),
      node("div", { class: "sw-imm-bar-actions" }, ...primary, current.step === "close" ? null : closeEarlyButton(state, { small: true }))
    );
  }
  function playFree(state, current) {
    const isDraft = current.state === "draft";
    const free = current.free ?? { turn: 0, maxTurns: 0, log: [], summary: "", facts: {}, flags: {}, counters: {}, ended: null };
    const turnsLeft = Number.isInteger(free.turnsLeft) ? free.turnsLeft : Math.max(0, Number(free.maxTurns) - Number(free.turn));
    const capped = !free.ended && turnsLeft === 0;
    const left = node("article", { class: "sw-card sw-play-main" });
    left.append(node(
      "div",
      { class: "sw-play-head" },
      node(
        "div",
        {},
        node("div", { class: "sw-kicker" }, isDraft ? "等待继续" : "自由模式 · 场景包"),
        node("h2", {}, text(current.title, text(current.placeName, "自由故事")))
      ),
      badge(free.ended ? "已收尾" : capped ? `第 ${text(free.segment, 1)} 段 · 这段说完了` : `第 ${text(free.segment, 1)} 段 · 还剩 ${turnsLeft} 回合`, !free.ended)
    ));
    left.append(node(
      "div",
      { class: "sw-play-context" },
      `此刻 · ${text(current.areaName, text(current.placeName))}`,
      node("span", { class: "sw-dot-sep", "aria-hidden": "true" }, "·"),
      `第 ${text(free.turn, 0)} / ${text(free.limit, free.maxTurns)} 回合`
    ));
    left.append(freeAutoplayBar(state, current, free, capped));
    left.append(scene(null, text(current.placeName), "", { location: current.locationArt, class: "sw-play-scene sw-play-strip", tag: "场景包" }));
    const reading = node("div", { class: "sw-reading", "data-focus": "play-reading" });
    if (free.summary) reading.append(note(`到目前为止：${free.summary}`));
    const log = list(free.log);
    if (!log.length) reading.append(node("p", { class: "sw-prose" }, text(current.opening, "开场已经在那里了。说一句想做的事，故事就会往下走。")));
    else {
      const earlier = log.slice(0, -6);
      if (earlier.length) reading.append(trackedDetails(
        "free-earlier",
        node("summary", {}, `更早的 ${earlier.length} 回合`),
        node("ol", { class: "sw-free-log" }, earlier.map(freeLogEntry))
      ));
      reading.append(node("ol", { class: "sw-free-log" }, log.slice(-6).map(freeLogEntry)));
    }
    const chips = node("div", { class: "sw-story-meta" });
    for (const [id, value] of Object.entries(free.facts ?? {})) chips.append(badge(`${id} · ${text(value)}`, true));
    for (const [id, value] of Object.entries(free.flags ?? {})) if (value) chips.append(badge(id, true));
    for (const [id, value] of Object.entries(free.counters ?? {})) chips.append(badge(`${id} ${text(value)}`, true));
    if (chips.childNodes.length) reading.append(node("div", { class: "sw-free-state" }, node("div", { class: "sw-kicker" }, "正在起作用的状态"), chips));
    if (list(current.blocked).length || current.blocked) reading.append(node("div", { class: "sw-notice sw-notice-error" }, icon("info"), node("p", {}, text(current.blocked))));
    left.append(reading);
    const input = node("textarea", { class: "sw-free-input", rows: "2", maxlength: "1500", placeholder: capped ? "这段有点长了，要不要收进回忆？" : state.autoplay ? "她正在自己走；你打一句，就接过来了。" : "这一回合你想做什么？", "aria-label": "这一回合做什么", disabled: isDraft || Boolean(current.blocked) });
    const send = button("说这一句", async () => {
      const say = input.value.trim();
      if (!say || !canAct(state)) return;
      await controller.mutate("say", { say });
    }, { primary: true, key: "free-say", disabled: !canAct(state) || isDraft || Boolean(free.ended) || capped });
    left.append(node(
      "div",
      { class: "sw-play-action sw-free-compose" },
      quickReplies(input, !canAct(state) || isDraft || Boolean(free.ended) || capped || Boolean(current.blocked)),
      input,
      actionRow(send, freeRedoButton(state, input, free, current), free.canContinue ? button(
        `再来一段（自由）· 还能 ${text(free.segmentsLeft, 0)} 段`,
        () => controller.continueSegment(),
        { primary: true, icon: "arrow", key: "free-segment", disabled: !canAct(state) || state.loading || state.recovering || Boolean(state.busy) }
      ) : null)
    ));
    left.append(node(
      "div",
      { class: "sw-play-foot" },
      node("div", { class: "sw-status", role: "status" }, icon(state.busy ? "clock" : "check"), state.busy || "实际进度已同步"),
      actionRow(
        free.ended ? button("收起这一段", () => controller.mutate("close"), { primary: true, icon: "home", disabled: !canAct(state), key: "free-close" }) : null,
        !free.ended ? button("先收起", () => controller.mutate("close"), { quiet: true, disabled: !canAct(state), key: "free-close-early" }) : null,
        Number(free.turn) > 0 ? button("退回上一回合", async () => {
          const question = "退回上一回合？这一回合发生的事会撤回，已经花掉的模型调用不退。";
          const confirmed = ctx.ui?.confirm ? await ctx.ui.confirm({ title: "退回上一回合？", body: question }) : globalThis.confirm?.(question);
          if (confirmed && !disposed) await controller.mutate("rewind");
        }, { quiet: true, disabled: !canAct(state), key: "free-rewind" }) : null
      )
    ));
    const right = node("aside", { class: "sw-stack sw-aside", "aria-label": "自由模式说明" });
    if (list(current.party).length) right.append(node(
      "section",
      { class: "sw-card sw-card-pad" },
      node("strong", {}, "本局小队"),
      node("ul", {}, current.party.map(({ who, tag }) => node("li", {}, tag ? who + " · " + tag : who)))
    ));
    const batchDetails = trackedDetails("free-batch", node("summary", {}, "批量自演与预算"), batchControls(state));
    batchDetails.classList.add("sw-card", "sw-card-pad");
    right.append(batchDetails);
    right.append(node(
      "section",
      { class: "sw-card sw-card-pad" },
      node("div", { class: "sw-side-title" }, icon("book"), "这一段怎么走"),
      note("作者只定下大方向和不能改的事实；每一回合怎么演，交给主持。你随时可以停。"),
      free.ended ? note("这一段已经收尾：收起后会按实际发生的内容存进回忆。") : capped ? note(`这一段的 ${free.maxTurns} 回合说完了。可以「再来一段」接着走（这一趟最多三段，已经走到第 ${text(free.segment, 1)} 段），也可以收起进回忆。`) : note(`这一段的第 ${text(free.segment, 1)} 段，还剩 ${turnsLeft} 回合。`)
    ));
    if (list(current.ends).length) right.append(node(
      "section",
      { class: "sw-card sw-card-pad sw-side-secondary" },
      node("div", { class: "sw-side-title" }, icon("pin"), "可能的收尾"),
      node("ul", { class: "sw-route" }, list(current.ends).map((end) => node("li", {}, node("p", {}, text(end.text)))))
    ));
    right.append(node(
      "section",
      { class: "sw-card sw-card-pad sw-side-secondary" },
      node("div", { class: "sw-side-title" }, icon("clock"), "和选项式故事的区别"),
      node("p", { class: "sw-card-note" }, "选项式故事由作者写好分支，你从选项里挑；自由模式只写设定与收尾条件，每一步由你用自己的话说。")
    ));
    return node("div", { class: "sw-grid sw-play" }, left, right);
  }
  function playChat(state) {
    const snapshot = state.snapshot;
    const current = snapshot.trip;
    const isDraft = current.state === "draft";
    const pending = current.pending;
    const manually = canAct(state) && !snapshot.autonomy.enabled;
    const joint = pending?.actor === "joint" ? current.joint : null;
    const ownerTurn = manually && (joint ? joint.canVote?.owner === true : current.actor !== "fish");
    const left = node("article", { class: "sw-card sw-play-main" });
    left.append(node("div", { class: "sw-play-head" }, node(
      "div",
      {},
      node("div", { class: "sw-kicker" }, isDraft ? "等待继续" : "当前行程"),
      node("h2", {}, text(current.title, text(current.placeName, "正在出游")))
    ), badge(isDraft ? "等待继续" : current.step === "blocked" ? "暂时受阻" : state.autoAuthorized ? "鱼自己游玩中" : current.actor === "fish" ? "等鱼提交" : "由你亲自选择", isDraft || current.step === "blocked")));
    const events = list(current.events);
    const choices = list(current.choices);
    left.append(node(
      "div",
      { class: "sw-play-context" },
      `此刻 · ${text(current.area, current.placeName)}`,
      node("span", { class: "sw-dot-sep", "aria-hidden": "true" }, "·"),
      `${events.length} 个片段 · ${choices.length} 次选择`
    ));
    left.append(scene(null, text(current.area, current.placeName), "", { location: current.locationArt, class: "sw-play-scene sw-play-strip", tag: text(current.placeName, "当前地点") }));
    const returnToBottom = button("回到底部", () => {
      const scroller = main.querySelector('[data-focus="play-reading"]');
      if (!scroller) return;
      scroller.scrollTop = Number(scroller.scrollHeight) || 0;
      playScroll = { key: playKey(current), top: Number(scroller.scrollTop) || 0, atBottom: true };
      render();
    }, { small: true, key: "play-return-bottom" });
    returnToBottom.hidden = playScroll.atBottom;
    const reading = node("div", { class: "sw-reading", "data-focus": "play-reading" });
    reading.addEventListener("scroll", () => {
      const top2 = Number(reading.scrollTop) || 0;
      const atBottom = top2 + (Number(reading.clientHeight) || 0) >= (Number(reading.scrollHeight) || 0) - 24;
      playScroll = { key: playKey(current), top: top2, atBottom };
      returnToBottom.hidden = atBottom;
    });
    reading.append(returnToBottom);
    reading.append(node("div", { class: "sw-kicker" }, "已经发生的片段"));
    if (choices.length) reading.append(trackedDetails("play-choices", node("summary", {}, `这趟的 ${choices.length} 次选择`), ...choiceRecords(choices)));
    if (events.length) {
      const earlier = events.slice(0, -3);
      if (earlier.length) reading.append(trackedDetails(
        "play-earlier",
        node("summary", {}, `更早的 ${earlier.length} 条片段`),
        node("ul", { class: "sw-event-history" }, earlier.map((event) => node("li", {}, node("p", { class: "sw-prose" }, text(event)))))
      ));
      reading.append(node("ul", { class: "sw-event-history" }, events.slice(-3).map((event) => node("li", {}, node("p", { class: "sw-prose" }, text(event))))));
    } else reading.append(node("p", { class: "sw-prose" }, current.step === "move" ? "路就在眼前。走近一点，看看会遇见什么。" : "这一趟的故事，将随着真实的行动在这里展开。"));
    if (current.actor) {
      const who = (joint?.seat ?? current.actor) === "fish" ? "鱼" : "你";
      const jointLine = joint ? ` · 共同决定：${joint.resolutionNote}${joint.seatsText ? ` · ${joint.seatsText}` : ""}` : "";
      reading.append(note(`当前行动者：${who}${jointLine}。等待不会当作同意。`));
    }
    for (const reference of list(current.references)) reading.append(note(reference));
    if (current.blocked) reading.append(node("div", { class: "sw-notice sw-notice-error" }, icon("info"), node("p", {}, text(current.blocked, "当前无法推进，请核对场所与故事条件。"))));
    if (current.complete) reading.append(node("div", { class: "sw-reason" }, "这一段故事已经走到结尾。确认回家后，会按实际发生的内容收进回忆。"));
    left.append(reading);
    const action = node("div", { class: "sw-play-action", "aria-label": "当前这一步" });
    if (pending) {
      const { block, canSubstitute } = pendingPicker(state, current, "sw-choices");
      action.append(node("div", { class: "sw-kicker" }, joint ? joint.headline : "现在轮到你了"));
      if (pending.prompt) action.append(node("p", { class: "sw-prose" }, text(pending.prompt)));
      if (joint) action.append(jointBoard(joint));
      action.append(block, note(optionsHint(state, current, canSubstitute)));
      if (joint?.seat === "fish" && canAct(state)) {
        action.append(actionRow(button(
          "刷新，看鱼投了没",
          () => {
            void controller.refresh();
          },
          { small: true, quiet: true, key: "joint-refresh", disabled: Boolean(state.busy) }
        )));
      }
    } else {
      const advance = advanceButton(state, current, { block: true });
      action.append(node("div", { class: "sw-kicker" }, isDraft || current.step === "resume" ? "下一步" : current.step === "close" ? "收尾" : "下一处"));
      if (advance) action.append(advance);
      if (current.step === "blocked" && !current.blocked) action.append(note("这一步暂时没有可用的动作。"));
    }
    left.append(action);
    left.append(node(
      "div",
      { class: "sw-play-foot" },
      node("div", { class: "sw-status", role: "status" }, icon(state.busy ? "clock" : "check"), state.busy || (state.autoAuthorized ? "正在逐步继续这趟旅程" : "实际进度已同步")),
      actionRow(current.step !== "close" ? closeEarlyButton(state, { quiet: true }) : null)
    ));
    const right = node("aside", { class: "sw-stack sw-aside", "aria-label": "行程控制" });
    const modeCard = node("section", { class: "sw-card sw-card-pad" });
    const checked = state.autoplay === true;
    const running = state.autoAuthorized === true;
    const stopped = Boolean(snapshot.autonomy.stop);
    const modeSubtitle = stopped ? snapshot.autonomy.canContinue ? "这一段走完了，可以再来一段" : "这一段走完了，等你收尾" : snapshot.autonomy.driver === "main-chat" ? checked ? "已唤醒 Coo 主对话，她正在自己演；随时可关掉接管" : "打开后由 Coo 主对话替她单独演到结束；你随时可以接管" : running ? "这一趟，由鱼自己决定" : checked ? (joint?.seat ?? current.actor) === "owner" ? "轮到你选择；选完鱼会接着走" : "鱼会接着往下走" : (joint?.seat ?? current.actor) === "fish" ? "这一步等鱼提交，可以去聊天里让她说" : "下一步，等你来选择";
    modeCard.append(node(
      "div",
      { class: "sw-mode" },
      node("div", {}, node("strong", {}, "鱼自己玩（选项）"), node("small", {}, modeSubtitle)),
      autoplaySwitch(state)
    ));
    modeCard.append(batchControls(state));
    modeCard.append(note(checked ? snapshot.autonomy.driver === "main-chat" ? "已唤醒 Coo 主对话，她正在自己演；随时可关掉接管。" : "这是一次持久偏好：轮到你时会暂停，你选完鱼会接着走；切走页面只暂停当下。关掉开关即可接管。" : snapshot.autonomy.driver === "main-chat" ? "打开后由 Coo 主对话替她单独演到结束；你随时可以接管。" : "打开后鱼会自己往下走；轮到你时暂停，随时可以接管。"));
    if (snapshot.autonomy.reason && snapshot.autonomy.available) modeCard.append(note(snapshot.autonomy.reason));
    if (snapshot.autonomy.remaining !== void 0) modeCard.append(node("div", { class: "sw-budget" }, node("span", {}, "本趟剩余预算"), node("b", {}, `${text(snapshot.autonomy.remaining)} 步${Number.isInteger(snapshot.autonomy.remainingCalls) ? ` · ${snapshot.autonomy.remainingCalls} 次决定` : ""}${Number.isInteger(snapshot.autonomy.segment) ? ` · 第 ${snapshot.autonomy.segment} 段` : ""}`)));
    if (snapshot.autonomy.canContinue) {
      modeCard.append(button(
        `再来一段（选项）· 还能 ${snapshot.autonomy.segmentsLeft} 段`,
        () => controller.continueSegment(),
        { small: true, primary: true, key: "segment", disabled: !snapshot.autonomy.available || !canAct(state) || state.loading || state.recovering || Boolean(state.busy) }
      ));
      modeCard.append(note("再来一段会把这一段的步数和决定次数都归零，已经发生的事和回忆不动；一趟最多三段，要你亲手点。"));
    }
    if (state.reason) modeCard.append(node("div", { class: "sw-reason" }, node("div", { class: "sw-kicker" }, "鱼此刻的想法"), node("p", {}, state.reason)));
    right.append(modeCard);
    const dm = snapshot.dm;
    if (dm) {
      const dmCard = node(
        "section",
        { class: "sw-card sw-card-pad" },
        node("div", { class: "sw-side-title" }, icon("book"), "可选文本主持"),
        note(dm.message),
        note("主持文字是待确认的提议。鱼的偏好与用户选择各自提交；自由聊天不改变进度。")
      );
      if (dm.enabled) {
        dmCard.append(
          node("div", { class: "sw-budget" }, node("span", {}, "本趟主持额度"), node("b", {}, `${dm.remainingCalls} 次剩余`)),
          note(`已发起 ${dm.budget?.calls ?? 0} 次 · 已报告 ${dm.budget?.totalTokens ?? 0} token · ${dm.budget?.unknownUsageCalls ?? 0} 次用量未知`),
          actionRow(
            button(
              state.dmBusy ? "主持正在提议…" : "请主持提议",
              () => controller.proposeDM(),
              { small: true, disabled: !canAct(state) || !dm.available || isDraft || current.step !== "choose" || state.dmBusy || snapshot.autonomy.enabled || dm.remainingCalls <= 0, key: "dm-propose" }
            ),
            state.dmBusy || dm.pending || dm.proposal ? button("取消主持提议", () => controller.cancelDM(), { small: true, quiet: true, key: "dm-cancel" }) : null
          )
        );
        if (dm.proposal) {
          const label2 = pending?.options.find((option) => option.id === dm.proposal.optionId)?.label ?? dm.proposal.optionId;
          dmCard.append(
            node(
              "div",
              { class: "sw-reason" },
              node("div", { class: "sw-kicker" }, "主持提议 · 尚未发生"),
              node("p", {}, dm.proposal.narration),
              node("p", {}, `建议选项：${label2}`)
            ),
            dm.proposal.receipt?.message ? node("p", { class: "sw-note sw-dm-receipt", role: "status" }, dm.proposal.receipt.message) : null,
            button("明确采用这个选项", () => controller.applyDM(), { small: true, primary: true, disabled: !ownerTurn || isDraft || state.dmBusy || current.step !== "choose", key: "dm-apply" })
          );
        }
      }
      right.append(dmCard);
    }
    right.append(node(
      "section",
      { class: "sw-card sw-card-pad" },
      node("div", { class: "sw-side-title" }, icon("pin"), "这一趟的足迹"),
      timeline(current.timeline),
      note("这里只记录已经发生的片段。")
    ));
    return node("div", { class: "sw-grid sw-play" }, left, right);
  }
  function playImmersive(state, current) {
    const isDraft = current.state === "draft";
    const pending = current.pending;
    const joint = pending?.actor === "joint" ? current.joint : null;
    const events = list(current.events);
    const wrap = node("div", { class: "sw-imm" });
    wrap.append(scene(null, text(current.area, current.placeName), "", { location: current.locationArt, class: "sw-imm-scene", tag: text(current.placeName, "当前地点") }));
    wrap.append(node(
      "div",
      { class: "sw-imm-body" },
      node("div", { class: "sw-kicker" }, isDraft ? "等待继续" : `此刻 · ${text(current.area, current.placeName)}`),
      node("p", { class: "sw-imm-lead" }, text(events.at(-1), current.step === "move" ? "路就在眼前。走近一点，看看会遇见什么。" : "这一趟的故事，将随着真实的行动在这里展开。")),
      pending?.prompt ? node("p", { class: "sw-imm-ask" }, text(pending.prompt)) : null,
      joint ? note(joint.note) : null
    ));
    if (pending) {
      const { block, canSubstitute } = pendingPicker(state, current, "sw-imm-choices");
      if (joint) wrap.append(jointBoard(joint));
      wrap.append(block, note(optionsHint(state, current, canSubstitute)));
    } else {
      const advance = advanceButton(state, current, { block: true });
      if (advance) wrap.append(node("div", { class: "sw-imm-solo" }, advance));
    }
    wrap.append(immersiveBar(state, current));
    if (drawerOpen) wrap.append(historyDrawer(state, current));
    return wrap;
  }
  function playFreeImmersive(state, current) {
    const free = current.free ?? { turn: 0, maxTurns: 0, log: [], summary: "", ended: null };
    const turnsLeft = Number.isInteger(free.turnsLeft) ? free.turnsLeft : Math.max(0, Number(free.maxTurns) - Number(free.turn));
    const capped = !free.ended && turnsLeft === 0;
    const isDraft = current.state === "draft";
    const log = list(free.log);
    const last = log.at(-1);
    const wrap = node("div", { class: "sw-imm" });
    wrap.append(scene(null, text(current.placeName), "", { location: current.locationArt, class: "sw-imm-scene", tag: "场景包" }));
    wrap.append(node(
      "div",
      { class: "sw-imm-body" },
      node("div", { class: "sw-kicker" }, free.ended ? "已收尾" : `第 ${text(free.segment, 1)} 段 · 还剩 ${turnsLeft} 回合`),
      node("p", { class: "sw-imm-lead" }, text(last?.narration || current.opening, "开场已经在那里了。说一句想做的事，故事就会往下走。")),
      last?.unstructured ? note("本回合由纯文本接住。") : null,
      last?.say ? node("p", { class: "sw-imm-ask" }, last.from === "鱼" ? `她说：「${text(last.say)}」` : `你刚才说：「${text(last.say)}」`) : null,
      free.summary ? note(`到目前为止：${free.summary}`) : null
    ));
    const input = node("textarea", { class: "sw-free-input", rows: "2", placeholder: capped ? "这一段说完了，可以再来一段。" : state.autoplay ? "她正在自己走；你打一句，就接过来了。" : "这一回合你想做什么？", "aria-label": "这一回合做什么", disabled: isDraft || Boolean(free.ended) || capped });
    const send = button("说这一句", async () => {
      const say = input.value.trim();
      if (!say || !canAct(state)) return;
      await controller.mutate("say", { say });
    }, { primary: true, key: "free-say", disabled: !canAct(state) || isDraft || Boolean(free.ended) || capped });
    wrap.append(node(
      "div",
      { class: "sw-imm-compose" },
      quickReplies(input, !canAct(state) || isDraft || Boolean(free.ended) || capped || Boolean(current.blocked)),
      input,
      actionRow(send, free.canContinue ? button(
        `再来一段（自由）· 还能 ${text(free.segmentsLeft, 0)} 段`,
        () => controller.continueSegment(),
        { primary: true, icon: "arrow", key: "free-segment", disabled: !canAct(state) || state.loading || state.recovering || Boolean(state.busy) }
      ) : null)
    ));
    wrap.append(node(
      "div",
      { class: "sw-imm-bar" },
      button(`回看 ${log.length}`, () => {
        drawerOpen = !drawerOpen;
        render();
      }, { small: true, key: "imm-history", pressed: drawerOpen }),
      node("div", { class: "sw-imm-bar-mode" }, node("small", {}, "鱼自己玩（自由）"), autoplaySwitch(state, "free")),
      node(
        "div",
        { class: "sw-imm-bar-actions" },
        free.ended ? button("收起这一段", () => controller.mutate("close"), { primary: true, icon: "home", disabled: !canAct(state), key: "free-close" }) : button("先收起", () => controller.mutate("close"), { small: true, quiet: true, disabled: !canAct(state), key: "free-close-early" })
      )
    ));
    if (drawerOpen) {
      const body = node("div", { class: "sw-drawer-body" });
      if (log.length) body.append(node("ol", { class: "sw-free-log" }, log.map(freeLogEntry)));
      else body.append(note("还没有发生的回合。"));
      wrap.append(node(
        "div",
        { class: "sw-drawer", role: "dialog", "aria-label": "这一段的回看" },
        node(
          "div",
          { class: "sw-drawer-head" },
          node("div", {}, node("div", { class: "sw-kicker" }, "这一段"), node("strong", {}, `回看 · ${log.length} 回合`)),
          button("回到此刻", () => {
            drawerOpen = false;
            render();
          }, { small: true, key: "imm-drawer-close" })
        ),
        body
      ));
    }
    return wrap;
  }
  async function askConfirm(title, body) {
    if (ctx.ui?.confirm) return Boolean(await ctx.ui.confirm({ title, body }));
    if (typeof globalThis.confirm === "function") return Boolean(globalThis.confirm(body));
    return true;
  }
  async function removeMemory(memory) {
    if (!await askConfirm("移到回收站？", `把《${text(memory.title, "这条回忆")}》移到回收站？这趟行程会从回忆和纪念册里消失，可以在回收站恢复。`)) return;
    try {
      await ownCall("deleteMemory", { memoryId: memory.id });
      localNotice = "已移到回收站，可以在那里恢复。";
      localError = "";
      await controller.refresh({ initial: true });
    } catch (error) {
      localError = error?.message ?? "删除失败，请重试。";
      localNotice = "";
      render();
    }
  }
  async function restoreTrash(entry) {
    try {
      await ownCall("restoreMemory", { trashId: entry.id });
      localNotice = "这条回忆已经放回纪念册。";
      localError = "";
      await controller.refresh({ initial: true });
    } catch (error) {
      localError = error?.message ?? "恢复失败，请重试。";
      localNotice = "";
      render();
    }
  }
  async function purgeTrash(entry) {
    if (!await askConfirm("彻底删除？", `《${text(entry.title, "这条回忆")}》会从回收站里彻底删掉，不能恢复。`)) return;
    try {
      await ownCall("purgeMemory", { trashId: entry.id });
      localNotice = "已彻底删除。";
      localError = "";
      await controller.refresh({ initial: true });
    } catch (error) {
      localError = error?.message ?? "删除失败，请重试。";
      localNotice = "";
      render();
    }
  }
  async function emptyTrash() {
    if (!await askConfirm("清空回收站？", "回收站里的回忆会全部彻底删除，不能恢复。")) return;
    try {
      await ownCall("emptyTrash");
      localNotice = "回收站已清空。";
      localError = "";
      await controller.refresh({ initial: true });
    } catch (error) {
      localError = error?.message ?? "清空失败，请重试。";
      localNotice = "";
      render();
    }
  }
  function trashSection(trash) {
    const rows = trash.length ? trash.map((entry) => node(
      "div",
      { class: "sw-trash-row" },
      node(
        "div",
        { class: "sw-trash-meta" },
        node("strong", {}, text(entry.title, "一条回忆")),
        node("small", {}, `${text(entry.placeName)} · 删除于 ${date(entry.deletedAt)}`),
        entry.complete ? badge("当时已完结") : null
      ),
      actionRow(
        button("恢复", () => void restoreTrash(entry), { small: true, key: `restore-${entry.id}` }),
        button("彻底删除", () => void purgeTrash(entry), { small: true, quiet: true, danger: true, key: `purge-${entry.id}` })
      )
    )) : [note("回收站是空的。")];
    const container = trackedDetails(
      "memory-trash",
      node("summary", {}, `回收站（${trash.length}）`),
      node(
        "div",
        { class: "sw-card sw-card-pad sw-trash-body" },
        node("p", { class: "sw-card-note" }, "删掉的回忆先放这里；可以恢复，也可以彻底删除。纪念品架是独立账本，不跟着这一趟消失。"),
        node("div", { class: "sw-trash-list" }, rows),
        trash.length ? actionRow(button("清空回收站", () => void emptyTrash(), { small: true, quiet: true, danger: true, key: "empty-trash" })) : null
      )
    );
    container.classList.add("sw-trash");
    return container;
  }
  function memories(state) {
    const items = list(state.snapshot.memories);
    const trash = list(state.snapshot.trash);
    const query = memorySearch.trim().toLocaleLowerCase();
    const candidates = items.filter((item) => {
      const matchesCompletion = memoryFilter === "all" || (memoryFilter === "complete" ? item.complete : !item.complete);
      const matchesBranch = memoryBranchFilter === "all" || item.canonical === true;
      const searchable = [item.title, item.placeName, item.summary].map((value) => text(value).toLocaleLowerCase()).join("\n");
      return matchesCompletion && matchesBranch && (!query || searchable.includes(query));
    });
    const branchesByPack = /* @__PURE__ */ new Map();
    for (const memory of candidates) {
      if (!memory.packId) continue;
      if (!branchesByPack.has(memory.packId)) branchesByPack.set(memory.packId, []);
      branchesByPack.get(memory.packId).push(memory);
    }
    const filtered = candidates.filter((item) => {
      const branches = branchesByPack.get(item.packId) ?? [];
      if (branches.length < 2) return true;
      const selected = selectedBranches.get(item.packId);
      return item.id === (branches.some((memory) => memory.id === selected) ? selected : branches[0].id);
    });
    const fragment = node(
      "div",
      {},
      node("div", { class: "sw-lead" }, node("h2", {}, "走过的路，都有回声"), node("p", {}, "只收录真实发生的片段。每次出发，都会留下自己的一页。")),
      node(
        "label",
        { class: "sw-search-field", "aria-label": "搜索故事标题、地点或事实摘要" },
        node("span", {}, "搜索足迹"),
        (() => {
          const input = node("input", { type: "search", class: "sw-search-input", "aria-label": "搜索故事标题、地点或事实摘要", "data-focus": "memory-search", placeholder: "故事、地点或事实摘要" });
          input.value = memorySearch;
          input.addEventListener("input", () => {
            memorySearch = input.value;
            render();
          });
          return input;
        })()
      ),
      node(
        "div",
        { class: "sw-filter", role: "group", "aria-label": "筛选回忆" },
        [["all", `全部 ${items.length}`], ["complete", "完整故事"], ["partial", "中途回家"]].map(([id, title]) => button(title, () => {
          memoryFilter = id;
          render();
        }, { small: true, pressed: memoryFilter === id, key: `filter-${id}` })),
        [["all", "全部记录"], ["canonical", "仅正史"]].map(([id, title]) => button(
          title,
          () => {
            memoryBranchFilter = id;
            render();
          },
          { small: true, pressed: memoryBranchFilter === id, key: `memory-branch-${id}` }
        ))
      )
    );
    if (!filtered.length) {
      const hasFilters = Boolean(query) || memoryFilter !== "all" || memoryBranchFilter !== "all";
      fragment.append(empty(
        items.length ? "这里暂时没有这样的回忆" : "纪念册的第一页，留给下一次出发",
        items.length ? "换一个筛选条件看看。" : "完成一趟短短的旅程，或中途回家，已经发生的片段都会留在这里。",
        hasFilters ? button("重置筛选", () => {
          memorySearch = "";
          memoryFilter = "all";
          memoryBranchFilter = "all";
          render();
        }, { key: "memory-filter-reset" }) : button("看看故事", () => navigate("stories"), { icon: "arrow", primary: true, key: "memories-start" })
      ));
      fragment.append(trashSection(trash));
      return fragment;
    }
    fragment.append(node("div", { class: "sw-memory-grid" }, filtered.map((memory) => {
      const details = trackedDetails(
        `memory-${memory.id}`,
        node("summary", {}, icon("chevron"), "翻开这一页"),
        timeline(memory.timeline, "这趟没有记录到事件片段。", memory, state),
        choiceRecords(memory.choices),
        list(memory.checkpoints).filter((checkpoint) => checkpoint.resumable && !list(memory.timeline).some((item) => item.checkpointId === checkpoint.id)).map((checkpoint) => node("div", { class: "sw-branch-node" }, node("span", {}, text(checkpoint.nodeId, "已发生的节点")), replayButton(memory, checkpoint.id, state)))
      );
      details.classList.add("sw-memory-details");
      const actions = [];
      if (memory.summary) actions.push(button("复制事实摘要", async () => {
        try {
          const clipboard = root.ownerDocument?.defaultView?.navigator?.clipboard;
          if (!clipboard?.writeText) throw new Error("剪贴板不可用");
          await clipboard.writeText(memory.summary);
          localNotice = "已复制事实摘要；没有写入日程或长期记忆。";
          localError = "";
          render();
        } catch {
          localNotice = "复制不可用。事实摘要可从下方文本中手动复制；没有写入日程或长期记忆。";
          localError = "";
          render();
        }
      }, { small: true, key: `copy-recap-${memory.id}` }));
      const forkable = (memory.checkpoints ?? []).filter((checkpoint) => checkpoint.resumable === true);
      if (forkable.length && !state.snapshot.trip) actions.push(button("从最近可继续检查点开分支", () => {
        const checkpoint = forkable.at(-1);
        if (!checkpoint) return;
        void controller.fork(memory.id, checkpoint.id).then((created) => {
          if (created && !disposed) navigate("play");
        });
      }, { small: true, key: `fork-${memory.id}` }));
      actions.push(button("移到回收站", () => void removeMemory(memory), { small: true, quiet: true, danger: true, key: `delete-${memory.id}` }));
      return node("article", { class: "sw-card sw-memory" }, node(
        "div",
        { class: "sw-card-pad" },
        branchBar(memory, branchesByPack.get(memory.packId) ?? []),
        badge(memory.complete ? "故事完成" : "中途回家", !memory.complete),
        node("h3", {}, text(memory.title, "这一趟的回忆")),
        node("div", { class: "sw-memory-place" }, text(memory.placeName)),
        node("p", { class: "sw-memory-preview" }, text(memory.summary, list(memory.timeline).at(-1)?.text ?? "按实际发生的经历收好，未发生的结局不会补写。")),
        memory.sourceRunId ? note(`分支来源 runId：${memory.sourceRunId} · ${memory.canonical ? "正史" : "隔离分支"}`) : null,
        node("div", { class: "sw-memory-date" }, date(memory.endedAt)),
        actionRow(...actions),
        details
      ));
    })));
    fragment.append(trashSection(trash));
    return fragment;
  }
  function buildAdvancedSettings() {
    const mask = "••••••••";
    const model = {
      saved: false,
      supported: true,
      loaded: false,
      busy: "",
      revision: 0,
      workflow: "",
      workflowTouched: false,
      imagesEnabled: false,
      dmEnabled: false,
      dmUrl: "",
      dmModel: "",
      imageMode: "delegate",
      imageUrl: "",
      dmModeTouched: false,
      dmUrlTouched: false,
      dmModelTouched: false,
      imageModeTouched: false,
      imageUrlTouched: false,
      apiKey: { value: "", touched: false, revision: 0 }
    };
    const status = node("p", { class: "sw-note", role: "status", "aria-live": "polite" });
    const error = node("p", { class: "sw-settings-error", role: "alert" });
    const support = note("");
    const saved = node("span", { class: "sw-badge", "data-settings-saved": "" });
    const imageBadge = node("span", { class: "sw-badge sw-settings-state", "data-settings-image-state": "" });
    const dmMode = node(
      "select",
      { "data-focus": "settings-dmMode", "aria-label": t.settingsDmMode },
      node("option", { value: "host" }, t.settingsDmHost),
      node("option", { value: "external" }, t.settingsDmExternal)
    );
    dmMode.addEventListener("change", () => {
      model.dmEnabled = dmMode.value === "external";
      model.dmModeTouched = true;
      ++model.revision;
      paint();
    });
    const dmUrl = node("input", {
      type: "url",
      autocomplete: "off",
      spellcheck: "false",
      "data-focus": "settings-apiUrl",
      "aria-label": t.settingsDmUrl
    });
    dmUrl.addEventListener("input", () => {
      model.dmUrl = dmUrl.value;
      model.dmUrlTouched = true;
      ++model.revision;
      paint();
    });
    const dmModel = node("input", {
      type: "text",
      autocomplete: "off",
      spellcheck: "false",
      "data-focus": "settings-model",
      "aria-label": t.settingsDmModel
    });
    dmModel.addEventListener("input", () => {
      model.dmModel = dmModel.value;
      model.dmModelTouched = true;
      ++model.revision;
      paint();
    });
    const imageMode = node(
      "select",
      { "data-focus": "settings-imageMode", "aria-label": t.settingsImageMode },
      node("option", { value: "off" }, t.settingsImageSourceOff),
      node("option", { value: "delegate" }, t.settingsImageSourceDelegate),
      node("option", { value: "comfyui" }, t.settingsImageSourceDirect)
    );
    imageMode.addEventListener("change", () => {
      model.imageMode = imageMode.value;
      model.imageModeTouched = true;
      model.imagesEnabled = model.imageMode !== "off";
      if (model.imageMode === "comfyui" && !model.imageUrl.trim()) {
        model.imageUrl = "http://127.0.0.1:8188";
        imageUrl.value = model.imageUrl;
        model.imageUrlTouched = true;
      }
      ++model.revision;
      paint();
    });
    const imageUrl = node("input", {
      type: "url",
      autocomplete: "off",
      spellcheck: "false",
      "data-focus": "settings-imageUrl",
      "aria-label": t.settingsImageUrl
    });
    imageUrl.addEventListener("input", () => {
      model.imageUrl = imageUrl.value;
      model.imageUrlTouched = true;
      ++model.revision;
      paint();
    });
    const keyInput = node("input", {
      type: "password",
      autocomplete: "new-password",
      spellcheck: "false",
      "data-focus": "settings-apiKey",
      "aria-label": t.storyDmApiKey,
      "data-private-setting": "apiKey"
    });
    const repaintKey = () => {
      keyInput.value = model.apiKey.value || model.saved ? mask : "";
    };
    keyInput.addEventListener("input", () => {
      model.apiKey.value = keyInput.value;
      model.apiKey.touched = true;
      ++model.apiKey.revision;
      ++model.revision;
      paint();
    });
    keyInput.addEventListener("focus", () => {
      if (keyInput.value === mask) keyInput.value = "";
    });
    keyInput.addEventListener("blur", repaintKey);
    const workflow = node("textarea", {
      rows: "6",
      spellcheck: "false",
      class: "sw-workflow-json",
      "data-focus": "settings-workflow",
      "aria-label": t.storyImageWorkflowLabel,
      placeholder: t.storyImageWorkflowPlaceholder
    });
    workflow.addEventListener("input", () => {
      model.workflow = workflow.value;
      model.workflowTouched = true;
      paint();
    });
    const workflowBadge = node("span", { class: "sw-badge sw-settings-state", "data-settings-workflow-state": "" });
    const workflowBox = node(
      "details",
      { class: "sw-settings-workflow" },
      node("summary", {}, node("span", {}, t.storyImageWorkflowTitle), workflowBadge),
      node("p", { class: "sw-card-note" }, t.storyImageWorkflowSummary),
      node("label", { class: "sw-setting-field" }, t.storyImageWorkflowLabel, workflow),
      note(t.storyImageWorkflowHint)
    );
    const manualButton = button(t.storyImageManual, () => void requestImage(), { key: "story-image" });
    const save = button(t.settingsSave, async () => {
      if (model.busy) return;
      const args = {};
      if (model.dmModeTouched) args.dmEnabled = model.dmEnabled;
      if (model.dmUrlTouched) args.apiUrl = model.dmUrl.trim();
      if (model.dmModelTouched) args.model = model.dmModel.trim();
      if (model.imageModeTouched) args.imageMode = model.imageMode;
      if (model.imageUrlTouched || model.imageModeTouched && model.imageMode === "comfyui") args.imageSource = model.imageUrl.trim();
      if (model.apiKey.touched) args.apiKey = model.apiKey.value.trim();
      if (model.workflowTouched) {
        args.workflow = model.workflow.trim();
        if (args.workflow) {
          try {
            JSON.parse(args.workflow);
          } catch {
            error.textContent = t.storyImageWorkflowInvalid;
            return;
          }
          if (!args.workflow.includes("{{prompt}}")) {
            error.textContent = t.storyImageWorkflowNoPrompt;
            return;
          }
          if (args.workflow.length > 32 * 1024) {
            error.textContent = t.storyImageWorkflowInvalid;
            return;
          }
        }
      }
      const revision = model.revision;
      const keyRevision = model.apiKey.revision;
      model.busy = "save";
      status.textContent = t.settingsSaving;
      error.textContent = "";
      paint();
      repaintKey();
      try {
        const result = await ownCall("saveStorySettings", args);
        if (disposed || ctx.signal?.aborted) return;
        if (!result?.ok) {
          if (result) applySafeView(result);
          if (result?.partial === "dm") {
            clearPrivate();
            model.apiKey.touched = false;
          }
          error.textContent = result?.partial === "dm" ? t.settingsPartialDm : result?.error || t.settingsFailure;
          return;
        }
        applySafeView(result);
        if (model.apiKey.revision === keyRevision) {
          model.apiKey.value = "";
          model.apiKey.touched = false;
        }
        if (Object.hasOwn(args, "workflow") && model.workflow.trim() === args.workflow) {
          model.workflowTouched = false;
          workflow.value = model.workflow = savedWorkflow;
        }
        model.dmModeTouched = model.dmUrlTouched = model.dmModelTouched = false;
        model.imageModeTouched = model.imageUrlTouched = false;
        status.textContent = t.settingsSaved;
        if (revision === model.revision) error.textContent = "";
      } catch {
        if (!disposed) error.textContent = t.settingsFailure;
      } finally {
        if (!disposed) {
          model.busy = "";
          paint();
          repaintKey();
        }
      }
    }, { primary: true, key: "settings-save" });
    const cancel = button(t.settingsCancel, () => {
      clearPrivate();
      model.workflowTouched = false;
      workflow.value = model.workflow = savedWorkflow;
      model.dmEnabled = savedSettings.dmEnabled;
      model.dmUrl = savedSettings.dmUrl;
      model.dmModel = savedSettings.dmModel;
      model.imageMode = savedSettings.imageMode;
      model.imageUrl = savedSettings.imageUrl;
      model.imagesEnabled = model.imageMode !== "off";
      model.dmModeTouched = model.dmUrlTouched = model.dmModelTouched = false;
      model.imageModeTouched = model.imageUrlTouched = false;
      dmMode.value = model.dmEnabled ? "external" : "host";
      dmUrl.value = model.dmUrl;
      dmModel.value = model.dmModel;
      imageMode.value = model.imageMode;
      imageUrl.value = model.imageUrl;
      ++model.revision;
      error.textContent = "";
      status.textContent = t.settingsCancelled;
      paint();
    }, { quiet: true, key: "settings-cancel" });
    const clear = button(t.storyDmApiClear, async () => {
      if (model.busy) return;
      clearPrivate();
      ++model.revision;
      model.busy = "clear";
      error.textContent = "";
      status.textContent = t.settingsClearing;
      paint();
      try {
        const result = await ownCall("clearStoryKey");
        if (disposed || ctx.signal?.aborted) return;
        if (!result?.ok) throw new Error();
        applySafeView(result);
        model.saved = false;
        clearPrivate();
        status.textContent = t.settingsCleared;
      } catch {
        if (!disposed) error.textContent = t.settingsClearFailure;
      } finally {
        if (!disposed) {
          model.busy = "";
          paint();
          repaintKey();
        }
      }
    }, { danger: true, key: "settings-clear" });
    const reload = button(t.settingsReload, () => void load(), { quiet: true, key: "settings-reload" });
    const testDm = button(t.settingsDmTest, async () => {
      if (model.busy || !model.dmEnabled || model.dmModeTouched || model.dmUrlTouched || model.dmModelTouched || model.apiKey.touched) return;
      model.busy = "test";
      status.textContent = t.settingsDmTesting;
      error.textContent = "";
      paint();
      try {
        const result = await ownCall("testStoryDm");
        if (disposed || ctx.signal?.aborted) return;
        status.textContent = result?.ok ? result.message || t.settingsDmTestSuccess : result?.error || t.settingsDmTestFailure;
      } catch {
        if (!disposed) status.textContent = t.settingsDmTestFailure;
      } finally {
        if (!disposed) {
          model.busy = "";
          paint();
        }
      }
    }, { quiet: true, key: "settings-test-dm" });
    let savedWorkflow = "";
    const savedSettings = { dmEnabled: false, dmUrl: "", dmModel: "", imageMode: "delegate", imageUrl: "" };
    function applySafeView(result) {
      if (typeof result.dm?.saved === "boolean") model.saved = result.dm.saved;
      if (typeof result.dm?.supported === "boolean") model.supported = result.dm.supported;
      if (typeof result.dmEnabled === "boolean") {
        savedSettings.dmEnabled = result.dmEnabled;
        if (!model.dmModeTouched) {
          model.dmEnabled = result.dmEnabled;
          dmMode.value = result.dmEnabled ? "external" : "host";
        }
      }
      if (typeof result.dmUrl === "string") {
        savedSettings.dmUrl = result.dmUrl;
        if (!model.dmUrlTouched) {
          model.dmUrl = result.dmUrl;
          dmUrl.value = result.dmUrl;
        }
      }
      if (typeof result.dmModel === "string") {
        savedSettings.dmModel = result.dmModel;
        if (!model.dmModelTouched) {
          model.dmModel = result.dmModel;
          dmModel.value = result.dmModel;
        }
      }
      if (typeof result.imageWorkflow === "string") {
        savedWorkflow = result.imageWorkflow;
        if (!model.workflowTouched) workflow.value = model.workflow = savedWorkflow;
      }
      let isLoopback = false;
      try {
        const parsed = new URL(result.imageSource);
        isLoopback = /^https?:$/.test(parsed.protocol) && (parsed.hostname === "localhost" || parsed.hostname === "[::1]" || /^127\./.test(parsed.hostname)) && parsed.pathname === "/" && !parsed.username && !parsed.password && !parsed.search && !parsed.hash;
      } catch {
      }
      const inferredMode = result.imageMode ?? (result.imagesEnabled === false ? "off" : isLoopback ? "comfyui" : "delegate");
      if (["off", "delegate", "comfyui"].includes(inferredMode)) {
        savedSettings.imageMode = inferredMode;
        if (!model.imageModeTouched) {
          model.imageMode = inferredMode;
          imageMode.value = inferredMode;
        }
      }
      const resolvedImageUrl = typeof result.imageUrl === "string" ? result.imageUrl : isLoopback ? result.imageSource : "";
      if (resolvedImageUrl) {
        savedSettings.imageUrl = resolvedImageUrl;
        if (!model.imageUrlTouched) {
          model.imageUrl = resolvedImageUrl;
          imageUrl.value = resolvedImageUrl;
        }
      }
      if (typeof result.imagesEnabled === "boolean") model.imagesEnabled = result.imagesEnabled;
      else model.imagesEnabled = model.imageMode !== "off";
    }
    function clearPrivate() {
      model.apiKey.value = "";
      model.apiKey.touched = false;
      repaintKey();
    }
    function paint() {
      const dirty = model.dmModeTouched || model.dmUrlTouched || model.dmModelTouched || model.imageModeTouched || model.imageUrlTouched || model.apiKey.touched || model.workflowTouched;
      saved.textContent = dirty ? t.storyDmApiPending : model.saved ? t.storyDmApiSaved : t.storyDmApiUnset;
      support.textContent = model.supported ? "" : t.storyDmApiUnsupported;
      save.disabled = Boolean(model.busy) || !model.loaded || !dirty;
      clear.disabled = Boolean(model.busy) || !model.loaded || !model.saved;
      cancel.disabled = Boolean(model.busy) || !dirty;
      reload.disabled = Boolean(model.busy);
      keyInput.disabled = !model.supported;
      testDm.disabled = Boolean(model.busy) || !model.loaded || !model.dmEnabled || model.dmModeTouched || model.dmUrlTouched || model.dmModelTouched || model.apiKey.touched;
      const hasWorkflow = Boolean(model.workflow.trim());
      workflowBadge.textContent = hasWorkflow ? t.storyImageWorkflowOn : t.storyImageWorkflowOff;
      workflowBadge.className = hasWorkflow ? "sw-badge sw-settings-state sw-settings-state-on" : "sw-badge sw-settings-state";
      imageBadge.textContent = model.imagesEnabled ? t.storyImageOn : t.storyImageOff;
      imageBadge.className = model.imagesEnabled ? "sw-badge sw-settings-state sw-settings-state-on" : "sw-badge sw-settings-state";
      manualButton.disabled = Boolean(model.busy) || imageBusy || !model.imagesEnabled;
      manualButton.textContent = imageBusy ? t.storyImagePending : t.storyImageManual;
      if (dmFieldsMounted !== model.dmEnabled) {
        dmFieldsMount.replaceChildren(...model.dmEnabled ? [dmFields] : []);
        dmFieldsMounted = model.dmEnabled;
      }
      const directImages = model.imageMode === "comfyui";
      if (imageFieldsMounted !== directImages) {
        imageFieldsMount.replaceChildren(...directImages ? [imageDirectCard] : []);
        imageFieldsMounted = directImages;
      }
      container.setAttribute("aria-busy", String(Boolean(model.busy)));
    }
    function setImageState({ enabled, direct } = {}) {
      if (typeof enabled === "boolean") model.imagesEnabled = enabled;
      if (typeof direct === "boolean" && !model.imageModeTouched) model.imageMode = direct ? "comfyui" : model.imagesEnabled ? "delegate" : "off";
      imageMode.value = model.imageMode;
      paint();
    }
    async function load() {
      if (model.busy) return;
      model.busy = "read";
      status.textContent = t.settingsLoading;
      error.textContent = "";
      paint();
      try {
        const result = await ownCall("storySettings");
        if (disposed || ctx.signal?.aborted) return;
        if (!result?.ok) throw new Error();
        applySafeView(result);
        model.loaded = true;
        status.textContent = "";
        repaintKey();
      } catch {
        if (!disposed) error.textContent = t.settingsLoadFailure;
      } finally {
        if (!disposed) {
          model.busy = "";
          paint();
        }
      }
    }
    const dmFieldsMount = node("div", { class: "sw-settings-dm-fields" });
    let dmFieldsMounted = false;
    const imageFieldsMount = node("div", { class: "sw-settings-image-fields" });
    let imageFieldsMounted = false;
    const dmFields = node(
      "section",
      { class: "sw-card sw-card-pad sw-private-settings-card" },
      node(
        "div",
        { class: "sw-settings-card-head" },
        node("div", { class: "sw-settings-card-title" }, icon("settings"), node("div", {}, node("h3", {}, t.settingsKeyTitle), node("p", { class: "sw-card-summary" }, t.settingsKeySummary))),
        saved
      ),
      node("label", { class: "sw-setting-field" }, t.settingsDmUrl, dmUrl),
      node("label", { class: "sw-setting-field" }, t.settingsDmModel, dmModel),
      node("label", { class: "sw-setting-field" }, t.storyDmApiKey, keyInput),
      note(t.settingsKeyHint),
      support,
      node("details", { class: "sw-settings-help" }, node("summary", {}, t.storyDmHelpSummary), note(t.storyDmApiHint)),
      node("div", { class: "sw-settings-actions" }, actionRow(testDm, clear))
    );
    const imageUrlField = node("label", { class: "sw-setting-field" }, t.settingsImageUrl, imageUrl);
    const imageDirectCard = node(
      "section",
      { class: "sw-card sw-card-pad sw-settings-manual" },
      node("div", { class: "sw-settings-subhead" }, node("div", {}, node("h3", {}, t.settingsImageManualTitle), node("p", { class: "sw-card-summary" }, t.settingsImageManualSummary)), imageBadge),
      node("p", { class: "sw-card-note" }, t.settingsImageManualHint),
      imageUrlField,
      node("div", { class: "sw-settings-actions" }, actionRow(manualButton)),
      imageOutput,
      workflowBox
    );
    const dmModeCard = node(
      "details",
      { class: "sw-details sw-host-settings", "data-focus": "advanced-host-settings" },
      node("summary", {}, "高级主持设置"),
      note("默认使用宿主主持。外部文本主持的密钥仅通过独立面板加密保存（Windows DPAPI），已保存的密钥不会回显。"),
      node("label", { class: "sw-setting-field" }, t.settingsDmMode, dmMode),
      dmFieldsMount
    );
    const imageModeCard = node(
      "section",
      { class: "sw-card sw-card-pad" },
      node("label", { class: "sw-setting-field" }, t.settingsImageMode, imageMode),
      imageFieldsMount
    );
    const saveBar = node("div", { class: "sw-settings-actions" }, actionRow(save, cancel, reload));
    const container = node("div", { class: "sw-settings-stack sw-private-settings" }, dmModeCard, imageModeCard, saveBar, status, error);
    paint();
    return { node: container, load, clear: clearPrivate, setImageState };
  }
  async function requestImage() {
    if (imageBusy) return;
    const previousImage = imageOutput.querySelector(".sw-generated-image");
    const previousDelegation = imageOutput.querySelector(".sw-delegation");
    const show = (message) => imageOutput.replaceChildren(note(message), ...[previousDelegation, previousImage].filter(Boolean));
    imageBusy = true;
    show(t.storyImagePending);
    render();
    try {
      const result = await ownCall("storyImage");
      if (disposed || ctx.signal?.aborted) return;
      if (!result?.ok || !result.image) throw new Error();
      imageResult = result.image;
      const image = imageResult;
      show(image.status === "delegated" ? t.storyImageDelegated : image.status === "ready" ? t.storyImageDirect : t.storyImageUnavailable);
      if (image.message) imageOutput.append(note(text(image.message)));
      if (image.status === "delegated") {
        const output = node("textarea", { class: "sw-delegation", rows: "7", readonly: "", "aria-label": t.storyImageParams });
        output.value = JSON.stringify({ source: image.source, scene: image.scene, outfits: image.outfits, prompt: image.prompt }, null, 2);
        previousDelegation?.remove();
        imageOutput.append(output);
      }
      if (image.status === "ready" && image.imageId) {
        const read = await ownCall("storyImageRead", { id: image.imageId });
        if (disposed || ctx.signal?.aborted) return;
        if (!read?.ok || !/^data:image\/(?:png|jpe?g|webp);base64,[A-Za-z\d+/]+=*$/.test(read.image?.dataUrl ?? "")) throw new Error();
        const picture = node("img", { class: "sw-generated-image", src: read.image.dataUrl, alt: t.storyImageAlt });
        picture.addEventListener("error", () => {
          picture.remove();
          show(t.storyImageFailed);
        }, { once: true });
        previousImage?.remove();
        imageOutput.append(picture);
      }
    } catch {
      if (!disposed) show(t.storyImageFailed);
    } finally {
      imageBusy = false;
      if (!disposed) render();
    }
  }
  function settings(state) {
    if (!advancedSettings) {
      advancedSettings = buildAdvancedSettings();
      void advancedSettings.load();
    }
    const images = state?.snapshot?.images ?? {};
    advancedSettings.setImageState({ enabled: images.enabled === true, direct: images.sourceKind === "comfyui" });
    return node(
      "div",
      { class: "sw-stack" },
      node("div", { class: "sw-lead" }, node("h2", {}, t.settingsTitle), node("p", {}, t.settingsIntro)),
      advancedSettings.node,
      node(
        "section",
        { class: "sw-settings-part" },
        node("div", { class: "sw-settings-part-head" }, node("h3", {}, t.settingsPartElsewhere)),
        node(
          "section",
          { class: "sw-card sw-card-pad" },
          node("div", { class: "sw-side-title" }, icon("settings"), t.settingsElsewhereTitle),
          node(
            "ul",
            { class: "sw-where-list" },
            node("li", {}, t.settingsWhereLength),
            node("li", {}, t.settingsWhereArtwork)
          ),
          node("p", { class: "sw-card-note" }, t.settingsElsewhereNote)
        )
      )
    );
  }
  const playKey = (current) => current ? `${current.id}:${text(current.stamp)}:${list(current.events).length}:${list(current.free?.log).length}` : "";
  function render() {
    if (disposed || ctx.signal?.aborted) return;
    const state = controller?.state;
    const snapshot = state?.snapshot;
    const focused = root.ownerDocument?.activeElement;
    const focusKey = shell2.contains(focused) ? focused?.getAttribute?.("data-focus") : null;
    for (const detail of main.querySelectorAll("details[data-details]")) {
      if (detail.open) openDetails.add(detail.getAttribute("data-details"));
      else openDetails.delete(detail.getAttribute("data-details"));
    }
    const scroller = main.querySelector('[data-focus="play-reading"]');
    if (scroller) {
      const top2 = Number(scroller.scrollTop) || 0;
      const height = Number(scroller.clientHeight) || 0;
      const total = Number(scroller.scrollHeight) || 0;
      playScroll = { key: playKey(snapshot?.trip), top: top2, atBottom: top2 + height >= total - 24 };
    } else if (view !== "play") {
      playScroll = { key: "", top: 0, atBottom: true };
    }
    top.replaceChildren(
      node("div", { class: "sw-brand" }, node("span", { class: "sw-logo" }, icon("fish")), node("div", {}, node("strong", {}, t.storyTitle), node("small", {}, "把日常，慢慢过成故事"))),
      node(
        "div",
        { class: "sw-top-actions" },
        node("span", { class: "sw-status" }, node("span", { class: "sw-dot" }), snapshot?.trip ? "旅途进行中" : "欢迎回家"),
        autoImageSwitch(snapshot),
        view === "play" ? button(
          immersive ? "沉浸中" : "沉浸",
          () => {
            immersive = !immersive;
            drawerOpen = false;
            render();
          },
          { quiet: !immersive, primary: immersive, small: true, icon: immersive ? "book" : "image", key: "immersive", pressed: immersive, ariaLabel: immersive ? "退出沉浸模式，回到对话式" : "切换沉浸模式：一屏一幕" }
        ) : null,
        button("刷新", () => controller?.refresh(), { quiet: true, small: true, icon: "refresh", disabled: !state || state.loading || Boolean(state.busy) || state.recovering, key: "refresh" })
      )
    );
    const tabDefs = [["home", "故事首页", "home"], ["stories", "作品库", "leaf"], ["play", "出游", "pin"], ["memories", "故事足迹", "book"], ["settings", t.settingsTab, "image"], ["author", t.storyWrite, "book"]];
    nav.replaceChildren(...tabDefs.map(([id, title, glyph]) => node(
      "button",
      { type: "button", class: "sw-tab", "aria-current": view === id ? "page" : void 0, "aria-controls": "story-panel-content", "data-focus": `nav-${id}`, onclick: () => navigate(id) },
      icon(glyph),
      title,
      id === "memories" && list(snapshot?.memories).length ? node("span", { class: "sw-count" }, list(snapshot.memories).length) : null
    )));
    const notices = [];
    if (state?.loading || state?.recovering) notices.push(node("div", { class: "sw-loader", role: "progressbar", "aria-label": state.recovering ? "正在核对实际进度" : "正在读取故事状态" }));
    for (const [message, error] of [[state?.error, true], [localError, true], [conflict(snapshot), true], [localNotice || state?.notice, false]]) {
      if (!message) continue;
      notices.push(node(
        "div",
        { class: `sw-notice${error ? " sw-notice-error" : ""}`, role: error ? "alert" : "status" },
        icon("info"),
        node("p", {}, message),
        error ? button("读取最新进度", () => controller?.refresh(), { small: true, disabled: state?.loading || Boolean(state?.busy) || state?.recovering, key: "retry-status" }) : null
      ));
    }
    feedback3.replaceChildren(...notices);
    if (view === "author") main.replaceChildren(sharedAuthor ? ctx.authorNode() : authorView());
    else if (view === "settings") main.replaceChildren(settings(state));
    else {
      const content = !snapshot ? empty(state?.loading ? "正在打开故事世界" : "暂时没有读到故事状态", state?.loading ? "从实际记录中，找回这一刻。" : "请检查故事调用适配器或服务连接，再读取最新进度。") : ({ home, stories, play, memories }[view] ?? home)(state);
      const packs = view === "stories" && sharedAuthor && typeof ctx.packNode === "function" ? ctx.packNode() : null;
      main.replaceChildren(...packs ? [content, node(
        "section",
        { class: "sw-pack-library", "aria-label": "已收录故事包" },
        node("div", { class: "sw-pack-library-head" }, node("h2", {}, "已收录故事包"), node("p", {}, "这里管理已经收录的故事包，与上方的可出发故事目录分开展示。")),
        packs
      )] : [content]);
    }
    main.setAttribute("aria-busy", String(Boolean(state?.loading || state?.recovering)));
    const nextScroller = main.querySelector('[data-focus="play-reading"]');
    if (nextScroller) {
      const key = playKey(snapshot?.trip);
      const fresh = key !== playScroll.key;
      if (fresh || playScroll.atBottom) nextScroller.scrollTop = Number(nextScroller.scrollHeight) || 0;
      else nextScroller.scrollTop = playScroll.top;
      playScroll = { key, top: Number(nextScroller.scrollTop) || 0, atBottom: fresh || playScroll.atBottom };
    }
    if (focusKey) for (const candidate of shell2.querySelectorAll("[data-focus]")) {
      if (candidate.getAttribute("data-focus") === focusKey && !candidate.disabled) {
        candidate.focus({ preventScroll: true });
        break;
      }
    }
  }
  controller = createStoryController(ctx, render);
  render();
  function dispose() {
    if (disposed) return;
    advancedSettings?.clear();
    controller.dispose();
    disposed = true;
    ctx.signal?.removeEventListener("abort", dispose);
    if (shell2.parentNode === root) shell2.remove();
  }
  ctx.signal?.addEventListener("abort", dispose, { once: true });
  return { dispose, refresh: () => controller.refresh(), goAuthor: () => navigate("author") };
}

// webui/story-mount.js
var PAUSE_PATH = "/api/webui/providers/world%3Afun/panels/story/pause";
function mountFishStory(ctx) {
  async function storyCall(method, payload, options = {}) {
    const args = payload === void 0 ? [] : [payload];
    if (method === "pause" && options.keepalive) {
      const response = await fetch(PAUSE_PATH, {
        method: "POST",
        keepalive: true,
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ args })
      });
      if (!response.ok) throw new Error(`暂停请求失败（HTTP ${response.status}）`);
      return response.json();
    }
    let timer;
    try {
      return await Promise.race([
        ctx.invoke(method, args),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("宿主请求超时，请重新读取进度。")), options.timeoutMs ?? 2e4);
        })
      ]);
    } finally {
      clearTimeout(timer);
    }
  }
  return mountPanel(ctx.root, { ...ctx, storyCall });
}

// webui/places/helpers.js
var list2 = (value) => Array.isArray(value) ? value : [];
var PLACE_LIMITS = { name: 40, desc: 400, style: 160, scene: 40, kind: 40, aliases: 40, tags: 24, note: 80 };
var DIRECTION_PATTERN = /路线|导航|坐标|左转|右转|距离|路程|公里|千米|几分钟|[\d一二三四五六七八九十百几]+\s*(?:米|分钟|小时)|(?:向|往|朝|正)[东西南北]|[东西南北](?:侧|面|边|方)|(?:左|右)(?:侧|边|面)|\b(?:routes?|navigation|coordinates?|distance|east|west|north|south)\b/i;
function placeTextIssues(value, key) {
  const text2 = String(value ?? "").replace(/\s+/gu, " ").trim();
  const issues = [];
  if (PLACE_LIMITS[key] && Array.from(text2).length > PLACE_LIMITS[key]) issues.push(`超过 ${PLACE_LIMITS[key]} 字上限`);
  if (DIRECTION_PATTERN.test(text2)) issues.push("含方向或路线词，请改为空间与陈设描写");
  return issues;
}
function placePreviewIssues(place) {
  const issues = [];
  const visit = (value, path, key) => {
    if (typeof value === "string") issues.push(...placeTextIssues(value, key).map((issue) => `${path}：${issue}`));
    else if (Array.isArray(value)) value.forEach((item, index) => visit(item, `${path}[${index + 1}]`, key));
    else if (value && typeof value === "object") {
      for (const [child, entry] of Object.entries(value)) visit(entry, path ? `${path}.${child}` : child, child);
    }
  };
  visit(place, "", "");
  return issues;
}
function placeOpenNow(place, now = /* @__PURE__ */ new Date()) {
  const minutes = (value) => {
    if (typeof value !== "string" || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
    const [hour, minute] = value.split(":").map(Number);
    return hour * 60 + minute;
  };
  const open = minutes(place.hours?.open);
  const close = minutes(place.hours?.close);
  if (open === null || close === null) return true;
  const current = now.getHours() * 60 + now.getMinutes();
  return close <= open ? current >= open || current < close : current >= open && current < close;
}
function dom(document2) {
  function node2(tag, attributes, ...children) {
    const element = document2.createElement(tag);
    for (const [name, value] of Object.entries(attributes ?? {})) {
      if (value == null) continue;
      if (name === "class") element.className = value;
      else if (["checked", "disabled", "required", "selected"].includes(name)) element[name] = Boolean(value);
      else if (name.startsWith("on")) element.addEventListener(name.slice(2), value);
      else element.setAttribute(name, String(value));
    }
    for (const child of children.flat(Infinity)) {
      if (child != null && child !== false) element.append(typeof child === "object" ? child : String(child));
    }
    return element;
  }
  const row = (...children) => node2("div", { class: "fpl-row" }, children);
  const note2 = (content) => node2("p", { class: "fpl-muted fpl-wrap" }, content);
  const button2 = (text2, callback, attrs = {}) => node2("button", { type: "button", onclick: callback, ...attrs }, text2);
  const field = (label2, control, hint) => node2("label", { class: "fpl-field" }, label2, control, hint ? note2(hint) : null);
  const option = (value, label2) => node2("option", { value }, label2);
  const chip = (text2) => node2("span", { class: "fpl-chip" }, text2);
  return { node: node2, row, note: note2, button: button2, field, option, chip };
}
function styleDescription(place) {
  if (place.styleSource === "place" || place.style?.trim()) return "地点画风";
  if (place.styleSource === "source-default") return "补录的旧世界默认画风";
  if (place.effectiveStyle) return "从0开始的肥鱼大冒险默认画风";
  return "未设置";
}
function hasSafeImage(dataUrl) {
  return typeof dataUrl === "string" && /^data:image\/(?:png|jpeg|jpg|gif|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(dataUrl);
}
function selectedMappings(items, decisions) {
  const usedTargets = /* @__PURE__ */ new Set();
  return items.map((item) => {
    const choice = decisions.get(item.sourceId);
    if (!choice || !["new", "bind", "skip"].includes(choice.action)) throw new Error(`请选择「${item.name}」的迁入方式。`);
    if (choice.action !== "bind") return { sourceId: item.sourceId, action: choice.action };
    if (!choice.targetId) throw new Error(`请为「${item.name}」选择接收地点。`);
    if (usedTargets.has(choice.targetId)) throw new Error("同一个本地地点只能接收一条来源记录。");
    usedTargets.add(choice.targetId);
    return { sourceId: item.sourceId, action: choice.action, targetId: choice.targetId, policy: choice.policy === "overwrite" ? "overwrite" : "keep" };
  });
}
function pictureData(file, maxBytes, FileReaderClass = globalThis.FileReader) {
  const supported = /^(?:image\/(?:png|jpeg|jpg|gif|webp))$/;
  if (!file || !file.size || file.size > maxBytes) throw new Error(`请选择大小在 ${maxBytes / (1024 * 1024)} MiB 以内的图片。`);
  if (file.type && !supported.test(file.type)) throw new Error("请选择 PNG、JPEG、GIF 或 WebP 图片。");
  return new Promise((resolve, reject) => {
    const reader = new FileReaderClass();
    reader.onload = () => {
      let result = reader.result;
      if (typeof result === "string" && result.startsWith("data:application/octet-stream;base64,")) {
        const mime = { png: "png", jpg: "jpeg", jpeg: "jpeg", gif: "gif", webp: "webp" }[file.name?.toLowerCase().split(".").at(-1)];
        if (mime) result = result.replace("application/octet-stream", `image/${mime}`);
      }
      if (hasSafeImage(result)) resolve(result);
      else reject(new Error("没有读到受支持的图片。"));
    };
    reader.onerror = () => reject(new Error("无法读取这张图片。"));
    reader.onabort = () => reject(new Error("图片读取已取消。"));
    reader.readAsDataURL(file);
  });
}

// webui/home/room-art.js
var COZY_BACKGROUND_WIDE = "data:image/webp;base64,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";
var COZY_BACKGROUND_NARROW = "data:image/webp;base64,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";

// webui/home/layout.js
var HOME_LAYOUT = Object.freeze({
  idle: { x: 0.52, y: 0.93, scale: 0.4 },
  reading: { x: 0.4, y: 0.92, scale: 0.3 },
  watching: { x: 0.6, y: 0.93, scale: 0.3 },
  cards: { x: 0.34, y: 0.93, scale: 0.3 },
  gaming: { x: 0.5, y: 0.955, scale: 0.28 },
  chatting: { x: 0.62, y: 0.93, scale: 0.32 },
  cooking: { x: 0.13, y: 0.93, scale: 0.4 },
  painting: { x: 0.3, y: 0.93, scale: 0.36 },
  looking_outside: { x: 0.21, y: 0.93, scale: 0.4 },
  sleeping: { x: 0.45, y: 0.94, scale: 0.26 }
});
var HOME_FALLBACK = Object.freeze({ x: 0.52, y: 0.93, scale: 0.4 });
var COZY_LAYOUT = Object.freeze({
  idle: { x: 0.52, y: 0.84, scale: 0.56 },
  reading: { x: 0.49, y: 0.86, scale: 0.62 },
  watching: { x: 0.53, y: 0.86, scale: 0.5 },
  cards: { x: 0.49, y: 0.86, scale: 0.52 },
  gaming: { x: 0.52, y: 0.86, scale: 0.44 },
  chatting: { x: 0.52, y: 0.84, scale: 0.55 },
  cooking: { x: 0.46, y: 0.84, scale: 0.56 },
  painting: { x: 0.46, y: 0.85, scale: 0.54 },
  looking_outside: { x: 0.34, y: 0.82, scale: 0.56 },
  sleeping: { x: 0.51, y: 0.87, scale: 0.42 }
});
var COZY_NARROW_LAYOUT = Object.freeze({
  idle: { x: 0.48, y: 0.86, scale: 0.52 },
  reading: { x: 0.48, y: 0.87, scale: 0.58 },
  watching: { x: 0.48, y: 0.87, scale: 0.48 },
  cards: { x: 0.48, y: 0.87, scale: 0.48 },
  gaming: { x: 0.48, y: 0.87, scale: 0.43 },
  chatting: { x: 0.48, y: 0.86, scale: 0.5 },
  cooking: { x: 0.46, y: 0.86, scale: 0.52 },
  painting: { x: 0.45, y: 0.86, scale: 0.5 },
  looking_outside: { x: 0.38, y: 0.84, scale: 0.52 },
  sleeping: { x: 0.48, y: 0.88, scale: 0.38 }
});
function positionOf(activity, scene = "custom", size = "wide") {
  if (scene !== "cozy") return HOME_LAYOUT[activity] ?? HOME_FALLBACK;
  const layout = size === "narrow" ? COZY_NARROW_LAYOUT : COZY_LAYOUT;
  return layout[activity] ?? layout.idle;
}

// webui/home/styles.js
var HOME_STYLES = `
/* 自己的主题 token：家是第一块页签，宿主可能只挂载这一块，
   不能指望别的面板先把 .fun 那层样式注进来。 */
.fhm{--f-line:var(--border,#e3e4e3);--f-ink:var(--foreground,#1b1a1e);--f-dim:var(--muted-foreground,#5c5c60);
  --f-card:var(--surface,#fbfbfb);--f-soft:color-mix(in srgb,var(--surface,#fbfbfb) 92%,var(--foreground,#1b1a1e));
  --f-accent:var(--accent,#00a870);--f-warm:#e0862f;--f-mint:#00a870;--f-status-open:color-mix(in srgb,var(--f-accent) 68%,var(--f-ink));--f-status-out:color-mix(in srgb,#a45d1b 45%,var(--f-ink));
  font:13px/1.6 var(--sans,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif);
  color:var(--f-ink,#1b1a1e);max-width:1040px;margin:0 auto;padding:4px 2px 22px}
.fhm *{box-sizing:border-box}
.fhm{min-width:0;container:fhm/inline-size}
.fhm-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 2px 18px}
.fhm-kicker{margin:0;font-size:10.5px;letter-spacing:.08em;color:var(--f-dim,#6b6b70)}
.fhm-title{margin:3px 0 0;font-size:21px;line-height:1.25;font-weight:650;letter-spacing:.01em}
.fhm-sub{margin:5px 0 0;font-size:12.5px;line-height:1.6;color:var(--f-dim,#6b6b70)}
.fhm-feedback{font-size:12px;line-height:1.5;margin:2px 2px 8px;color:var(--f-dim,#6b6b70)}
.fhm-feedback:empty,.fhm-feedback[hidden]{display:none}
.fhm-feedback[data-tone="error"]{color:var(--f-status-out,#8c4f1f)}
.fhm-feedback[data-tone="ok"]{color:var(--f-status-open,#126947)}
.fhm-readonly-note{margin:8px 2px;padding:9px 11px;border:1px solid color-mix(in srgb,var(--f-status-out) 46%,var(--f-line));border-radius:10px;background:color-mix(in srgb,var(--f-status-out) 9%,var(--f-card));color:var(--f-ink);font-size:12px;line-height:1.6}
.fhm-refresh-hint{margin:0 2px 6px;font-size:10.5px;line-height:1.45;color:var(--f-dim,#6b6b70)}
.fhm-error-state{display:grid;place-items:center;min-height:220px;padding:18px 8px}
.fhm-error-card{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;width:min(100%,460px);padding:18px;border:1px solid color-mix(in srgb,var(--f-status-out) 55%,var(--f-line));border-radius:14px;background:color-mix(in srgb,var(--f-status-out) 7%,var(--f-card));color:var(--f-ink);text-align:center}
.fhm-error-card p{margin:0;max-width:34ch}
.fhm-error-card button{font:inherit;padding:5px 12px;border-radius:999px;border:1px solid var(--f-status-out);background:var(--f-card);color:var(--f-ink);cursor:pointer}
.fhm-error-icon{font-size:18px;color:var(--f-status-out)}
.fhm-art-fallback-note{margin:6px 2px 0;padding:5px 9px;border-radius:8px;background:var(--f-card);color:var(--f-dim);font-size:10.5px;text-align:center}
.fhm-char-fallback{position:absolute;z-index:2;left:50%;bottom:22%;width:12%;aspect-ratio:1;border-radius:50% 50% 42% 42%;transform:translateX(-50%);background:color-mix(in srgb,var(--f-accent) 46%,var(--f-card));border:2px solid color-mix(in srgb,var(--f-ink) 30%,transparent);box-shadow:inset 0 -18px 0 color-mix(in srgb,var(--f-ink) 10%,transparent)}
.fhm-char-fallback:after{content:'🐟';position:absolute;inset:0;display:grid;place-items:center;font-size:clamp(18px,4vw,34px);filter:grayscale(.35)}

.fhm-stage-wrap{min-width:0}
.fhm-stage{position:relative;aspect-ratio:16/9;max-height:680px;min-height:320px;border:1px solid var(--f-line,#e3e4e3);border-radius:20px;overflow:hidden;background:var(--f-soft,#f3efe9);isolation:isolate;box-shadow:0 12px 36px color-mix(in srgb,var(--f-ink) 8%,transparent)}
.fhm-stage:focus-visible{outline:2px solid var(--f-accent,#00a870);outline-offset:2px}
.fhm-default-art{position:absolute;inset:0;z-index:0;display:block;pointer-events:none}
.fhm-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;z-index:0;display:block}
.fhm-room{position:absolute;inset:0;z-index:0;
  background:
    linear-gradient(180deg,color-mix(in srgb,var(--f-warm,#e0862f) 10%,var(--f-soft,#f3efe9)) 0%,var(--f-soft,#f3efe9) 62%),
    linear-gradient(180deg,transparent 61%,color-mix(in srgb,var(--f-warm,#e0862f) 18%,var(--f-card,#fbfbfb)) 62%,color-mix(in srgb,var(--f-warm,#e0862f) 10%,var(--f-card,#fbfbfb)) 100%)}
.fhm-window{position:absolute;left:6%;top:14%;width:22%;height:42%;border-radius:8px 8px 4px 4px;
  background:linear-gradient(160deg,color-mix(in srgb,#cfe6f3 60%,var(--f-card,#fbfbfb)),color-mix(in srgb,#eaf4f8 45%,var(--f-card,#fbfbfb)) 60%,color-mix(in srgb,#f6fbfd 35%,var(--f-card,#fbfbfb)));
  border:3px solid color-mix(in srgb,var(--f-line,#e3e4e3) 80%,transparent);
  box-shadow:inset 0 0 22px color-mix(in srgb,#ffeebe 45%,transparent)}
.fhm-window::after{content:"";position:absolute;left:50%;top:0;bottom:0;width:3px;transform:translateX(-50%);background:color-mix(in srgb,var(--f-line,#e3e4e3) 85%,transparent)}
.fhm-sofa{position:absolute;right:9%;bottom:22%;width:30%;height:22%;border-radius:12px 12px 8px 8px;
  background:linear-gradient(180deg,color-mix(in srgb,var(--f-warm,#e0862f) 22%,var(--f-card,#fbfbfb)),color-mix(in srgb,var(--f-warm,#e0862f) 30%,var(--f-card,#fbfbfb)))}
.fhm-sofa::before{content:"";position:absolute;left:4%;right:4%;top:-30%;height:34%;border-radius:12px 12px 4px 4px;background:color-mix(in srgb,var(--f-warm,#e0862f) 18%,var(--f-card,#fbfbfb))}
.fhm-sofa::after{content:"";position:absolute;left:50%;top:8%;bottom:10%;width:1px;transform:translateX(-50%);
  background:color-mix(in srgb,var(--f-warm,#e0862f) 26%,transparent)}
.fhm-baseboard{position:absolute;left:0;right:0;bottom:22%;height:2px;background:color-mix(in srgb,var(--f-line,#e3e4e3) 70%,transparent)}
.fhm-rug{position:absolute;left:28%;bottom:6%;width:34%;height:16%;border-radius:50%;
  background:color-mix(in srgb,var(--f-warm,#e0862f) 14%,var(--f-card,#fbfbfb));border:1px dashed color-mix(in srgb,var(--f-line,#e3e4e3) 90%,transparent)}
.fhm-room-note{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);margin:0;font-size:11.5px;color:var(--f-dim,#6b6b70);text-align:center;line-height:1.7;z-index:1;pointer-events:none;width:80%}
.fhm-room-note b{display:block;font-weight:600;color:var(--f-ink,#1b1a1e);font-size:12.5px;margin-bottom:3px}

.fhm-light{position:absolute;inset:0;z-index:1;pointer-events:none;transition:background 240ms ease,opacity 240ms ease}
.fhm-light[data-phase="morning"]{background:linear-gradient(160deg,rgba(255,214,150,.15),rgba(255,236,205,.04));opacity:.7}
.fhm-light[data-phase="day"]{background:linear-gradient(160deg,rgba(255,246,224,.08),transparent 60%);opacity:.5}
.fhm-light[data-phase="dusk"]{background:linear-gradient(180deg,rgba(224,134,47,.16),rgba(120,60,90,.09));opacity:.7}
.fhm-light[data-phase="night"]{background:linear-gradient(180deg,rgba(38,52,92,.22),rgba(20,28,52,.16));opacity:.8}
.fhm-foreground{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:3;pointer-events:none}
.fhm-painting{position:absolute;z-index:1;left:34%;top:37%;width:12%;max-height:30%;object-fit:contain;
  transform:translateX(-50%);border-radius:2px;box-shadow:0 2px 6px rgba(24,24,30,.18)}
.fhm-stage[data-scene="cozy"] .fhm-painting{left:40%;top:11%;width:12%;height:12%;max-height:12%;padding:3px;box-sizing:border-box;
  border:2px solid color-mix(in srgb,var(--f-warm) 55%,var(--f-line));background:var(--f-card);box-shadow:0 3px 9px color-mix(in srgb,var(--f-ink) 18%,transparent)}
.fhm-stage[data-scene="cozy"][data-room-size="narrow"] .fhm-painting{left:49%;top:14%;width:16%}
.fhm-away-note{margin:12px 0 0;background:var(--f-card);color:var(--f-dim);font-size:12px;line-height:1.6;overflow-wrap:anywhere}
.fhm-away-note .fun-ui-banner{background:var(--f-card);color:var(--f-ink);border-radius:12px}

.fhm-char{position:absolute;z-index:2;max-width:46%;object-fit:contain;object-position:bottom center;transform:translateX(-50%);transform-origin:50% 100%;
  filter:none;transition:none;animation:fhm-char-in 180ms ease-out both,fhm-char-breathe 5.2s ease-in-out 180ms infinite}
.fhm-char-shadow{position:absolute;z-index:1;height:4%;min-height:10px;transform:translate(-50%,50%);
  border-radius:50%;pointer-events:none;
  background:radial-gradient(ellipse at center,rgba(77,58,70,.20),rgba(77,58,70,.08) 42%,transparent 72%);
  filter:blur(2.5px)}
@keyframes fhm-char-in{from{opacity:.2}to{opacity:1}}
@keyframes fhm-char-breathe{0%,100%{transform:translateX(-50%) scaleY(1)}50%{transform:translateX(-50%) scaleY(1.005)}}
.fhm-stage[data-editing="1"] .fhm-char{animation:none;cursor:grab;touch-action:none}
.fhm-char-hint{position:absolute;left:50%;bottom:7%;transform:translateX(-50%);margin:0;font-size:11px;color:var(--f-dim,#6b6b70);z-index:3;white-space:nowrap}

.fhm-status{position:absolute;left:16px;top:16px;margin:0;z-index:3;max-width:64%;padding:7px 13px;border-radius:13px;font-size:15px;line-height:1.45;font-weight:600;overflow-wrap:anywhere;
  background:color-mix(in srgb,var(--f-card,#fbfbfb) 88%,transparent);color:var(--f-ink,#1b1a1e);backdrop-filter:blur(4px)}
.fhm-place{position:absolute;right:16px;top:18px;margin:0;z-index:3;padding:5px 10px;border-radius:999px;font-size:11.5px;
  background:color-mix(in srgb,var(--f-card,#fbfbfb) 86%,transparent);color:var(--f-dim,#6b6b70);max-width:29%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fhm-place[data-out="1"]{background:var(--f-card,#fbfbfb);color:var(--f-status-out,#8c4f1f);white-space:normal;overflow-wrap:anywhere;border-radius:12px;border:1px solid currentColor;box-shadow:0 4px 12px #0002;font-weight:650}
.fhm-note{position:absolute;left:16px;bottom:14px;max-width:calc(100% - 32px);width:fit-content;margin:0;z-index:3;padding:5px 10px;border-radius:10px;font-size:12px;line-height:1.5;overflow-wrap:anywhere;
  background:color-mix(in srgb,var(--f-card,#fbfbfb) 86%,transparent);color:var(--f-ink,#1b1a1e)}
.fhm-spot{position:absolute;z-index:4;width:26px;height:26px;border-radius:50%;transform:translate(-50%,-50%);
  border:1px solid color-mix(in srgb,var(--f-accent,#00a870) 60%,transparent);
  background:color-mix(in srgb,var(--f-accent,#00a870) 20%,var(--f-card,#fbfbfb));
  color:var(--f-accent,#00a870);font:inherit;font-size:18px;line-height:1;padding:0;cursor:pointer}
.fhm-spot:hover{border-color:var(--f-accent,#00a870);background:color-mix(in srgb,var(--f-accent,#00a870) 30%,var(--f-card,#fbfbfb))}
.fhm-spot:focus-visible{outline:2px solid var(--f-accent,#00a870);outline-offset:2px}
.fhm-spot-bubble{position:absolute;z-index:6;transform:translate(-50%,-130%);max-width:74%;padding:4px 8px;border-radius:8px;
  font-size:11px;line-height:1.5;color:var(--f-ink,#1b1a1e);background:color-mix(in srgb,var(--f-card,#fbfbfb) 94%,transparent);
  border:1px solid var(--f-line,#e3e4e3);white-space:normal;pointer-events:none}
.fhm-spot-bubble[hidden]{display:none}

.fhm-keepsake{position:absolute;z-index:1;transform:translate(-50%,-50%);width:30px;height:30px;border-radius:50%;
  border:1px solid color-mix(in srgb,var(--f-line,#e3e4e3) 80%,transparent);cursor:pointer;font-size:15px;line-height:1;
  background:color-mix(in srgb,var(--f-card,#fbfbfb) 78%,transparent);padding:0}
.fhm-keepsake:hover{border-color:var(--f-accent,#00a870)}
.fhm-keepsake:focus-visible{outline:2px solid var(--f-accent,#00a870);outline-offset:2px}
.fhm-keepsake-bubble{position:absolute;z-index:5;transform:translate(-50%,-120%);max-width:74%;padding:4px 8px;border-radius:8px;
  font-size:11px;line-height:1.5;color:var(--f-ink,#1b1a1e);background:color-mix(in srgb,var(--f-card,#fbfbfb) 94%,transparent);
  border:1px solid var(--f-line,#e3e4e3);white-space:normal;pointer-events:none}
.fhm-keepsake-bubble[hidden]{display:none}
.fhm-draft{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 2px 0;padding:8px 11px;border-radius:12px;
  border:1px dashed color-mix(in srgb,var(--f-warm,#e0862f) 55%,var(--f-line,#e3e4e3));
  background:color-mix(in srgb,var(--f-warm,#e0862f) 7%,var(--f-card,#fbfbfb))}
.fhm-draft-text{margin:0;font-size:12px;color:var(--f-ink,#1b1a1e)}
.fhm-draft button{font:inherit;font-size:11.5px;padding:3px 11px;border-radius:999px;cursor:pointer;border:1px solid var(--f-accent,#00a870);
  background:var(--f-accent,#00a870);color:#fff}
.fhm-draft button:disabled{opacity:.55;cursor:default}
.fhm-wish{margin:8px 2px 0;font-size:11.5px;line-height:1.6;color:var(--f-dim,#6b6b70)}
.fhm-plan{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 2px 0}
.fhm-plan-label{font-size:12px;color:var(--f-ink,#1b1a1e)}
.fhm-plan textarea{flex:1 1 240px;min-width:0;min-height:30px;resize:vertical;font:inherit;font-size:12px;line-height:1.5;
  padding:5px 9px;border:1px solid var(--f-line,#e3e4e3);border-radius:10px;background:var(--f-soft,#f3efe9);color:var(--f-ink,#1b1a1e)}
.fhm-plan textarea:focus{border-color:var(--f-accent,#00a870);outline:none}
.fhm-plan button{font:inherit;font-size:12px;padding:4px 12px;border-radius:999px;cursor:pointer;border:1px solid var(--f-line,#e3e4e3);
  background:var(--f-card,#fbfbfb);color:var(--f-ink,#1b1a1e)}
.fhm-plan button:hover{border-color:var(--f-accent,#00a870)}
.fhm-plan .fhm-fine{margin-left:0}

.fhm-snaps{margin:10px 2px 0;border-top:1px dashed var(--f-line,#e3e4e3);padding-top:8px}
.fhm-snaps-head{display:flex;align-items:center;gap:8px}
.fhm-snaps-head button,.fhm-snap-row button{font:inherit;font-size:11px;padding:3px 9px;border-radius:999px;cursor:pointer;
  border:1px solid var(--f-line,#e3e4e3);background:var(--f-card,#fbfbfb);color:var(--f-ink,#1b1a1e)}
.fhm-snaps-head button:hover,.fhm-snap-row button:hover{border-color:var(--f-accent,#00a870)}
.fhm-snap-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:3px 0;font-size:11.5px;color:var(--f-ink,#1b1a1e)}
.fhm-snap-main{flex:1 1 220px;min-width:0;word-break:break-word}
.fhm-snap-missing{font-size:10.5px;color:#c0453c}
.fhm-deps-empty{font-size:11px;color:var(--f-dim,#6b6b70);margin:3px 0}
.fhm-import{display:inline-flex;align-items:center;gap:6px;font-size:11px;color:var(--f-dim,#6b6b70);cursor:pointer}
.fhm-import input{font-size:10.5px;max-width:150px}
.fhm-backup textarea{width:100%;box-sizing:border-box;margin-top:6px;font:inherit;font-size:11px;padding:5px 8px;border-radius:8px;
  border:1px solid var(--f-line,#e3e4e3);background:var(--f-soft,#f3efe9);color:var(--f-ink,#1b1a1e)}

.fhm-pending{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 2px 0;padding:7px 10px;border-radius:10px;
  border:1px solid var(--f-line,#e3e4e3);background:color-mix(in srgb,var(--f-card,#fbfbfb) 88%,var(--f-soft,#f3efe9))}
.fhm-pending-label{font-size:11px;letter-spacing:.04em;color:var(--f-dim,#6b6b70)}
.fhm-pending-text{flex:1 1 260px;min-width:0;font-size:12px;line-height:1.5;color:var(--f-ink,#1b1a1e);word-break:break-word}
.fhm-pending button{font:inherit;font-size:11.5px;padding:3px 10px;border-radius:999px;cursor:pointer;
  border:1px solid var(--f-line,#e3e4e3);background:var(--f-card,#fbfbfb);color:var(--f-ink,#1b1a1e)}
.fhm-pending button:hover{border-color:var(--f-accent,#00a870)}
.fhm-pending textarea{flex:1 1 100%;min-height:30px;font:inherit;font-size:12px;padding:4px 8px;border-radius:8px;
  border:1px solid var(--f-line,#e3e4e3);background:var(--f-soft,#f3efe9);color:var(--f-ink,#1b1a1e);resize:vertical}

.fhm-chips{display:flex;gap:7px;flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;min-width:0;max-width:100%;padding:12px 12px 10px;scrollbar-width:thin;scrollbar-color:var(--f-line) transparent;overscroll-behavior-x:contain;
  mask-image:linear-gradient(to right,transparent,var(--f-ink) 10px,var(--f-ink) calc(100% - 10px),transparent)}
.fhm-chip{flex:none;font-size:12px;line-height:1.5;padding:5px 12px;border-radius:999px;cursor:pointer;white-space:nowrap;
  border:1px solid var(--f-line,#e3e4e3);background:var(--f-card,#fbfbfb);color:var(--f-dim,#6b6b70);font:inherit;font-size:12px}
.fhm-chip:hover{border-color:var(--f-accent,#00a870);color:var(--f-ink,#1b1a1e)}
.fhm-chip[aria-pressed="true"]{color:var(--f-ink,#1b1a1e);border-color:var(--f-accent,#00a870);
  background:color-mix(in srgb,var(--f-accent,#00a870) 12%,var(--f-card,#fbfbfb))}
.fhm-chip:disabled{opacity:.5;cursor:default}
.fhm-chip:focus-visible{outline:2px solid var(--f-accent,#00a870);outline-offset:2px}

.fhm-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:6px 2px 0}
.fhm-actions button{font:inherit;font-size:12px;padding:4px 11px;border-radius:999px;cursor:pointer;
  border:1px solid var(--f-line,#e3e4e3);background:var(--f-card,#fbfbfb);color:var(--f-ink,#1b1a1e)}
.fhm-actions button:hover{border-color:var(--f-accent,#00a870)}
.fhm-actions button:focus-visible{outline:2px solid var(--f-accent,#00a870);outline-offset:2px}
.fhm-tools{min-width:0;margin:14px 0 0;padding:0 16px;border:1px solid var(--f-line,#e3e4e3);border-radius:var(--fun-ui-radius,12px);background:var(--f-card)}
.fhm-tools-summary{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 1px;list-style:none;cursor:pointer;color:var(--f-dim,#6b6b70);font-size:12px}
.fhm-tools-summary::-webkit-details-marker{display:none}
.fhm-tools-summary::after{content:'+';font-size:17px;font-weight:400;line-height:1}
.fhm-tools[open]>.fhm-tools-summary::after{content:'−'}
.fhm-tools-summary:focus-visible{outline:2px solid var(--f-accent,#00a870);outline-offset:2px;border-radius:6px}
.fhm-tools[open]{padding-bottom:10px}
.fhm-tools .fhm-actions{padding-top:0}
.fhm-tools .fhm-plan{margin-top:15px}
.fhm-tools .fhm-snaps{margin-top:15px;padding-top:12px}
.fhm-tools .fhm-pending{margin-top:14px}
.fhm-fine{margin-left:auto;font-size:11px;color:var(--f-dim,#6b6b70);line-height:1.5}
.fhm-foot{margin:8px 2px 0;font-size:10.5px;color:var(--f-dim,#6b6b70);line-height:1.6}

.fhm-dress{margin-top:10px;border:1px solid var(--f-line,#e3e4e3);border-radius:14px;padding:12px 13px;background:var(--f-card,#fbfbfb);max-width:760px}
.fhm-dress[hidden]{display:none}
.fhm-dress h3{margin:0 0 4px;font-size:14px;font-weight:600}
.fhm-dress-note{margin:0 0 10px;font-size:11.5px;line-height:1.6;color:var(--f-dim,#6b6b70)}
.fhm-dress-section{margin-top:12px;padding-top:10px;border-top:1px dashed var(--f-line,#e3e4e3)}
.fhm-dress-section h4{margin:0 0 4px;font-size:13px;font-weight:600}
.fhm-dress-section>summary{padding:4px 0;cursor:pointer;font-size:13px;font-weight:600;color:var(--f-ink)}
.fhm-dress-section>summary:focus-visible{outline:2px solid var(--f-accent);outline-offset:2px;border-radius:4px}
.fhm-hotspot-row,.fhm-place-row{display:grid;grid-template-columns:84px minmax(0,1fr) 60px;gap:6px;align-items:center;padding:4px 0}
.fhm-hotspot-row{grid-template-columns:minmax(0,1fr) minmax(0,1.4fr) 54px}
.fhm-place-row{grid-template-columns:64px 70px 70px 78px 54px}
.fhm-hotspot-row input,.fhm-place-row input{font:inherit;font-size:11.5px;min-width:0;padding:3px 7px;border-radius:8px;
  border:1px solid var(--f-line,#e3e4e3);background:var(--f-soft,#f3efe9);color:var(--f-ink,#1b1a1e)}
.fhm-hotspot-row button,.fhm-place-row button,.fhm-row-actions button{font:inherit;font-size:11px;padding:3px 9px;border-radius:999px;cursor:pointer;
  border:1px solid var(--f-line,#e3e4e3);background:var(--f-soft,#f3efe9);color:var(--f-ink,#1b1a1e)}
.fhm-hotspot-row button:hover,.fhm-place-row button:hover,.fhm-row-actions button:hover{border-color:var(--f-accent,#00a870)}
.fhm-row-actions{display:flex;gap:6px;flex-wrap:wrap;padding-top:6px}
.fhm-row{display:grid;grid-template-columns:84px minmax(0,1fr) 54px 54px;gap:8px;align-items:center;padding:5px 0;border-top:1px dashed var(--f-line,#e3e4e3)}
.fhm-row:first-of-type{border-top:none}
.fhm-row.fhm-batch{grid-template-columns:84px minmax(0,1fr)}
.fhm-batch-result{margin:2px 0 6px;font-size:11px;line-height:1.6;color:var(--f-dim,#6b6b70);word-break:break-word}
.fhm-row-name{font-size:12px;color:var(--f-ink,#1b1a1e)}
.fhm-row input[type=file]{font:inherit;font-size:11px;min-width:0;color:var(--f-dim,#6b6b70)}
.fhm-row button{font:inherit;font-size:11.5px;padding:3px 9px;border-radius:999px;cursor:pointer;border:1px solid var(--f-line,#e3e4e3);background:var(--f-soft,#f3efe9);color:var(--f-ink,#1b1a1e)}
.fhm-row button:hover{border-color:var(--f-accent,#00a870)}
.fhm-row button:disabled{opacity:.45;cursor:default}
.fhm-note-form{display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap;margin-top:4px;padding-top:10px;border-top:1px dashed var(--f-line,#e3e4e3)}
.fhm-note-form textarea{flex:1;min-width:180px;min-height:52px;resize:vertical;font:inherit;font-size:12px;line-height:1.55;padding:6px 9px;
  border:1px solid var(--f-line,#e3e4e3);border-radius:10px;background:var(--f-soft,#f3efe9);color:var(--f-ink,#1b1a1e)}
.fhm-note-form textarea:focus{border-color:var(--f-accent,#00a870);outline:none}
.fhm-note-form button{font:inherit;font-size:12px;padding:5px 12px;border-radius:999px;cursor:pointer;border:1px solid var(--f-accent,#00a870);background:var(--f-accent,#00a870);color:#fff}
.fhm-note-form button:disabled{opacity:.55;cursor:default}

.fhm-stage[data-room-size="narrow"]{aspect-ratio:auto;height:min(64svh,480px);min-height:440px;max-height:none;border-radius:18px}
.fhm-stage[data-room-size="narrow"] .fhm-status{left:12px;top:12px;padding:6px 10px;font-size:13px;max-width:64%}
.fhm-stage[data-room-size="narrow"] .fhm-place{right:12px;top:14px;padding:4px 8px;font-size:10.5px;max-width:27%}
.fhm-stage[data-room-size="narrow"] .fhm-note{left:12px;bottom:12px;max-width:calc(100% - 24px);font-size:11px}
.fhm-stage[data-room-size="narrow"] .fhm-char{max-width:66%}
.fhm-stage[data-room-size="narrow"] .fhm-char-fallback{width:18%}

@container fhm (max-width:560px){
  .fhm-title{font-size:19px}
  .fhm-head{padding-bottom:11px}
  .fhm-kicker{font-size:10px;letter-spacing:.03em}
  .fhm-chips{padding-top:10px;padding-bottom:10px}
  .fhm-chip{padding:5px 11px}
  .fhm-fine{margin-left:0;flex-basis:100%}
  .fhm-row{grid-template-columns:1fr;gap:4px}
  .fhm-row button{justify-self:start}
  .fhm-dress{padding:11px 10px}
  .fhm-place-row{grid-template-columns:48px repeat(3,minmax(0,1fr)) 48px;gap:4px}
  .fhm-hotspot-row{grid-template-columns:minmax(0,1fr) minmax(0,1.4fr) 48px;gap:4px}
  .fhm-hotspot-row button,.fhm-place-row button{padding:3px 6px}
  .fhm-note-form textarea{min-width:0;flex-basis:100%}
}
@media (prefers-reduced-motion:reduce){
  .fhm *{transition:none !important;animation:none !important}
}
.fhm-head{display:none}
.fhm-stage-wrap{position:relative}
.fhm-stage{aspect-ratio:16/9;overflow:hidden}
.fhm-hud{position:absolute;z-index:12;left:14px;right:14px;top:12px;display:flex;align-items:center;gap:10px;padding:7px 11px;border:1px solid #ffffff70;border-radius:14px;background:#fff9;backdrop-filter:blur(12px);color:#413b38;font-size:12px}
.fhm-hud strong{font-size:13px;flex-shrink:0}.fhm-stage .fhm-hud .fhm-status,.fhm-stage .fhm-hud .fhm-place{position:static;margin:0;padding:0;border:0;background:none;max-width:24%;font-size:inherit;box-shadow:none}
.fhm-hud .fhm-status,.fhm-hud .fhm-place,.fhm-hud .fhm-residence{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fhm-hud .fhm-residence{flex:1 1 40%;color:inherit;text-decoration:underline;text-decoration-color:#8b684880;text-underline-offset:3px;border-radius:3px}
.fhm-hud .fhm-residence:hover{color:#79572e;text-decoration-color:currentColor}.fhm-hud .fhm-residence:focus-visible{outline:2px solid #ba8b44;outline-offset:2px}
.fhm-hud .fhm-place{margin-left:auto}.fhm-away-note{position:absolute;z-index:13;top:58px;right:16px;padding:8px 12px;border-radius:8px;background:#8b6848d9;color:white;box-shadow:0 4px 12px #35251933;font-size:12px}
.fhm-light[data-lamp="1"]{background:radial-gradient(ellipse at 50% 80%,#ffd76b55,transparent 58%),linear-gradient(#ffcf6b18,#ffb83b1f)!important}
.fhm-sleep{position:absolute;z-index:14;left:58%;top:26%;font-weight:700;color:#7784b9;animation:fhm-float 2.4s ease-in-out infinite}
.fhm-dialogue{position:absolute;z-index:20;left:50%;top:34%;transform:translateX(-50%);padding:9px 14px;border-radius:18px;background:#fffef0eF;color:#554b43;box-shadow:0 4px 18px #40322330;animation:fhm-pop .25s ease-out}
.fhm-bounce{animation:fhm-bounce .35s ease-out}
.fhm-wish-sticker{position:absolute;z-index:15;top:60px;right:16px;max-width:30%;padding:9px 12px;border:0;border-radius:3px;background:#fff2a9;color:#554b35;box-shadow:0 4px 10px #3333;transform:rotate(-3deg);font:inherit;font-size:12px;cursor:pointer}
.fhm-wish-wrap{position:absolute;z-index:30;left:50%;top:50%;transform:translate(-50%,-50%);width:min(340px,calc(100% - 24px));box-sizing:border-box;padding:10px;border-radius:14px;background:#fffdf4ed;backdrop-filter:blur(12px);box-shadow:0 8px 28px #30251c30}
.fhm-dock{position:absolute;z-index:22;left:50%;bottom:12px;transform:translateX(-50%);display:flex;align-items:center;justify-content:center;gap:6px;max-width:calc(100% - 24px);padding:7px;border:1px solid #ffffff80;border-radius:18px;background:#fff9;box-shadow:0 6px 24px #30251c25;backdrop-filter:blur(16px)}
.fhm-dock>button{font:inherit;font-size:11px;white-space:nowrap;padding:7px 10px;border:1px solid #e7dfd4;border-radius:14px;background:#fffdf8;color:#4f463c;cursor:pointer}
.fhm-pose-pop{position:absolute;bottom:calc(100% + 9px);left:0;display:grid;grid-template-columns:repeat(5,minmax(52px,1fr));gap:5px;max-width:min(390px,90vw);padding:9px;border-radius:16px;background:#fffdf2ed;box-shadow:0 6px 24px #30251c30;backdrop-filter:blur(14px)}
.fhm-pose-pop[hidden]{display:none}.fhm-pose-pop .fhm-chip{font-size:11px;padding:6px 4px}
.fhm-dialog{position:fixed!important;z-index:1000;inset:50% auto auto 50%;transform:translate(-50%,-50%);width:min(880px,calc(100vw - 28px));max-height:86vh;overflow:auto;padding:18px;background:#fffdf4f5!important;backdrop-filter:blur(22px);box-shadow:0 18px 70px #1f17105c}
.fhm-dialog-head{display:flex;align-items:center;justify-content:space-between}.fhm-dialog-head h3{margin:0 0 12px}.fhm-dialog-tabs{display:flex;gap:7px;margin:0 0 12px;overflow:auto}.fhm-dialog-tabs button{padding:7px 11px;border:1px solid #e4dacd;border-radius:99px;background:#fff;color:#51483e;white-space:nowrap}.fhm-dialog-tabs [aria-selected="true"]{background:#f5e6c6;border-color:#cfad72}
.fhm-dock button:focus-visible,.fhm-wish-sticker:focus-visible,.fhm-dialog button:focus-visible{outline:2px solid #ba8b44;outline-offset:2px}
@keyframes fhm-float{50%{transform:translateY(-8px);opacity:.65}}@keyframes fhm-pop{from{opacity:0;transform:translate(-50%,8px) scale(.9)}to{opacity:1;transform:translate(-50%,0) scale(1)}}@keyframes fhm-bounce{40%{transform:translateY(-9px)}70%{transform:translateY(2px)}}
@container fhm (max-width:560px){.fhm-stage[data-room-size="narrow"]{aspect-ratio:4/5;height:auto;min-height:0;max-height:none}.fhm-stage[data-room-size="narrow"] .fhm-char{max-width:68%}.fhm-dock{bottom:8px;gap:3px;padding:5px}.fhm-dock>button{font-size:10px;padding:6px 7px}.fhm-wish-sticker{top:48px;right:8px;max-width:42%;font-size:10px}.fhm-hud{left:8px;right:8px;top:8px;gap:6px;padding:6px 8px;font-size:10px}.fhm-away-note{top:48px;right:8px;font-size:10px}}
@media (prefers-reduced-motion:reduce){.fhm-sleep,.fhm-dialogue,.fhm-bounce{animation:none!important}}
`;

// webui/home/webui.js
var MAX_IMAGE_BYTES2 = 8 * 1024 * 1024;
var NARROW_ROOM_WIDTH = 560;
var NARROW_ROOM_MEDIA = `(max-width: ${NARROW_ROOM_WIDTH}px)`;
var ACCEPT = "image/png,image/jpeg,image/gif,image/webp,.png,.jpg,.jpeg,.gif,.webp";
var PICKER_EXTENSIONS = [".png", ".jpg", ".jpeg", ".gif", ".webp"];
var artCache = /* @__PURE__ */ new Map();
var HOME_SLOTS = [
  { id: "windowsill", label: "窗台", left: 16, top: 58, icon: "🪴" },
  { id: "desk", label: "书桌", left: 50, top: 40, icon: "🎫" },
  { id: "cabinet", label: "矮柜", left: 84, top: 58, icon: "🧸" }
];
function monthDay(day) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day ?? ""));
  return match ? `${Number(match[2])} 月 ${Number(match[3])} 日` : "";
}
function classifyHomeFile(name) {
  const base = String(name ?? "").toLowerCase().replace(/\.[a-z0-9]+$/, "");
  if (!base) return null;
  if (base.startsWith("bg-")) return { kind: "background" };
  if (base.startsWith("ch-idle")) return { kind: "character", activity: "idle" };
  if (!base.startsWith("act-")) return null;
  const rest = base.slice(4);
  const ids = Object.keys(HOME_LAYOUT).filter((id) => id !== "idle").sort((a, b) => b.length - a.length);
  for (const id of ids) {
    if (rest === id || rest.startsWith(`${id}-`) || rest.startsWith(`${id}_`)) {
      return { kind: "character", activity: id };
    }
  }
  if (rest === "outside" || rest.startsWith("outside-") || rest.startsWith("outside_")) {
    return { kind: "character", activity: "looking_outside" };
  }
  return null;
}
var el2 = elIn;
function relativeTime(minutes) {
  if (minutes === null || minutes === void 0) return "";
  if (minutes < 1) return "刚开始";
  if (minutes < 60) return `${minutes} 分钟`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} 小时 ${rest} 分` : `${hours} 小时`;
}
function statusOf(snapshot) {
  const trip = snapshot.trip ?? { mode: "home" };
  if (trip.mode === "out") {
    const walked = trip.total ? `（逛了 ${trip.visited}/${trip.total}）` : "";
    return `出门中 · ${trip.placeName}${walked}`;
  }
  if (trip.mode === "draft") return `还没逛完 · ${trip.placeName}`;
  const label2 = snapshot.room?.label ?? "发呆";
  const time = relativeTime(snapshot.room?.elapsedMinutes);
  return time ? `${label2} · ${time}` : label2;
}
function placeOf(snapshot) {
  if (snapshot.trip?.mode === "out") return { text: `去${snapshot.trip.placeName}逛着了`, out: true };
  return { text: "在家", out: false };
}
function mountHome(ctx) {
  const root = ctx.root;
  const document2 = root.ownerDocument ?? globalThis.document;
  const section = el2(document2, "section", { class: "fun fhm", "aria-label": "鱼的家" });
  const style = el2(document2, "style");
  style.textContent = SHARED_CSS + HOME_STYLES;
  section.append(style);
  root.replaceChildren(section);
  let disposed = false;
  let busy = false;
  let snapshot = null;
  let loadError = null;
  let refreshHint = "";
  let ticker = null;
  const view = {
    editing: false,
    dragging: false,
    roomSize: null,
    noteDraft: null,
    planDraft: null,
    feedback: "",
    tone: "",
    batch: null,
    copyFallback: "",
    placements: null,
    hotspots: null,
    snapshots: [],
    exportText: "",
    posesOpen: false,
    placementsOpen: false,
    posesMenu: false,
    lightOn: false,
    wishOpen: false,
    memoOpen: false,
    decorateTab: "摆件与心愿"
  };
  const transientTimers = /* @__PURE__ */ new Set();
  const live = () => !disposed && !ctx.signal?.aborted;
  const readOnly = () => Boolean(snapshot?.damaged);
  const readOnlyMessage = () => "房间数据需要修复，当前为只读；可以继续查看、用「记一笔」复制文本。仅房间档案完好时可导出备份；修复 fun/ 房间数据后再回来。";
  function explainReadOnly(container) {
    if (!readOnly()) return;
    for (const control of container.querySelectorAll("input,button,textarea,select")) {
      if (!control.disabled) continue;
      control.setAttribute("aria-describedby", "fhm-readonly-note");
      control.setAttribute("title", readOnlyMessage());
    }
  }
  function call(method, payload) {
    return ctx.invoke(method, payload === void 0 ? [] : [payload]);
  }
  function accept(result) {
    if (result?.ok === false) throw new Error(result.error || "房间状态读取失败。");
    if (result && Array.isArray(result.activities) && result.room) {
      snapshot = result;
      return true;
    }
    return false;
  }
  function tell(text2, tone = "") {
    view.feedback = text2;
    view.tone = tone;
  }
  async function loadArt(slot, activity) {
    const key = slot === "background" ? snapshot?.art?.background : slot === "foreground" ? snapshot?.art?.foreground : slot === "painting" ? snapshot?.art?.painting : snapshot?.art?.characters?.[activity] ?? snapshot?.art?.characters?.idle;
    const builtin = snapshot?.art?.builtin ?? [];
    const useBuiltin = slot === "character" && !key && (builtin.includes(activity) || builtin.includes("idle"));
    if (!key && !useBuiltin) return null;
    const cacheKey = key || `builtin:${activity}`;
    if (artCache.has(cacheKey)) return artCache.get(cacheKey);
    try {
      const result = await call("art", { slot, activity });
      const image = result?.image?.dataUrl ?? null;
      if (image) artCache.set(cacheKey, image);
      return image;
    } catch {
      return null;
    }
  }
  async function loadSnapshots() {
    try {
      const result = await call("snapshotList");
      if (result?.ok === true && Array.isArray(result.items)) view.snapshots = result.items;
    } catch {
    }
  }
  async function refresh() {
    if (disposed) return;
    try {
      const result = await call("state");
      if (!accept(result)) throw new Error("房间状态返回不完整。");
      loadError = null;
      refreshHint = "";
      tell("");
      await loadSnapshots();
    } catch (error) {
      if (snapshot) {
        refreshHint = "刚才没能刷新，仍显示上次读到的房间。";
      } else {
        loadError = error;
      }
    }
    render();
  }
  async function write(method, payload, okText = "") {
    if (busy || !live()) return null;
    if (readOnly()) {
      tell(readOnlyMessage(), "error");
      render();
      return null;
    }
    busy = true;
    section.setAttribute("aria-busy", "true");
    try {
      const result = await call(method, payload);
      if (result?.ok === false) throw new Error(result.error || "宿主拒绝了这次修改。");
      if (result?.ok !== true) throw new Error("宿主没有返回结果。");
      if (accept(result)) refreshHint = "";
      tell(okText, okText ? "ok" : "");
      return result;
    } catch (error) {
      tell(error?.message ?? "这次修改没成功。", "error");
      return null;
    } finally {
      busy = false;
      section.setAttribute("aria-busy", "false");
      if (!view.editing) render();
      else render({ keepFocus: true });
    }
  }
  async function tick() {
    if (!live() || busy || view.editing) return;
    const hadSnapshot = Boolean(snapshot);
    const wasReadOnly = readOnly();
    const previousTrip = `${snapshot?.trip?.mode}:${snapshot?.trip?.placeName}`;
    const previousResidence = snapshot?.place?.name;
    try {
      const result = await call("state");
      if (!accept(result)) throw new Error("房间状态返回不完整。");
      loadError = null;
      const hadRefreshHint = Boolean(refreshHint);
      refreshHint = "";
      if (!hadSnapshot || wasReadOnly !== readOnly() || hadRefreshHint || previousResidence !== snapshot.place?.name || previousTrip !== `${snapshot.trip?.mode}:${snapshot.trip?.placeName}`) {
        render();
        return;
      }
      if (refs.status) refs.status.textContent = statusOf(snapshot);
      if (refs.place) {
        const place = placeOf(snapshot);
        refs.place.textContent = place.text;
        refs.place.setAttribute("data-out", place.out ? "1" : "0");
      }
    } catch (error) {
      if (snapshot) refreshHint = "刚才没能刷新，仍显示上次读到的房间。";
      else loadError = error;
      render();
    }
  }
  const refs = {};
  const clamp01 = (value) => Math.min(1, Math.max(0, value));
  const round3 = (value) => Math.round(value * 1e3) / 1e3;
  const roomSize = () => view.roomSize ?? (document2.defaultView?.matchMedia?.(NARROW_ROOM_MEDIA)?.matches ? "narrow" : "wide");
  const baseSpot = (activity) => positionOf(activity, snapshot.art?.background ? "custom" : "cozy", roomSize());
  const placementOverride = (activity) => (view.placements ?? snapshot.placements ?? {})[activity];
  function syncRoomWidth(width) {
    if (!live() || !(width > 0)) return;
    const next = width <= NARROW_ROOM_WIDTH ? "narrow" : "wide";
    if (view.roomSize === next) return;
    view.roomSize = next;
    refs.syncStageSize?.();
    refs.syncPlacementInputs?.();
  }
  function effectiveSpot(activity) {
    const base = baseSpot(activity);
    const override = placementOverride(activity);
    return override ? { ...base, ...override } : base;
  }
  function placementDraft() {
    return { ...view.placements ?? snapshot.placements ?? {} };
  }
  function setPlacement(activity, next) {
    const base = baseSpot(activity);
    const draft = placementDraft();
    const same = Math.abs(next.x - base.x) < 5e-4 && Math.abs(next.y - base.y) < 5e-4 && Math.abs(next.scale - base.scale) < 5e-4;
    if (same) delete draft[activity];
    else draft[activity] = { x: round3(next.x), y: round3(next.y), scale: round3(next.scale) };
    view.placements = draft;
  }
  function savePlacementsDraft() {
    if (readOnly()) return;
    void write("savePlacements", { placements: placementDraft(), revision: snapshot.revision }, "位置存好了。");
  }
  function hotspotDraft() {
    return (view.hotspots ?? snapshot.art?.hotspots ?? []).map((item) => ({ ...item }));
  }
  function saveHotspotsDraft() {
    if (readOnly()) return;
    void write("saveHotspots", { hotspots: hotspotDraft(), revision: snapshot.revision }, "热点存好了。");
  }
  function stagePoint(stage, event) {
    const rect2 = stage?.getBoundingClientRect?.();
    if (!rect2?.width || !rect2?.height) return null;
    return { x: clamp01((event.clientX - rect2.left) / rect2.width), y: clamp01((event.clientY - rect2.top) / rect2.height) };
  }
  function attachCharacterDrag(img, activity, moveCharacter) {
    let drag = null;
    img.addEventListener("pointerdown", (event) => {
      if (!view.dragging || busy || readOnly()) return;
      drag = { rect: img.parentNode?.getBoundingClientRect?.() ?? null };
      event.preventDefault?.();
    });
    const move = (event) => {
      if (!drag) return;
      const rect2 = drag.rect;
      if (!rect2?.width || !rect2?.height) return;
      const x = clamp01((event.clientX - rect2.left) / rect2.width);
      const y = clamp01((event.clientY - rect2.top) / rect2.height);
      const next = { x, y, scale: effectiveSpot(activity).scale };
      setPlacement(activity, next);
      moveCharacter(next);
    };
    const up = () => {
      if (!drag) return;
      drag = null;
      savePlacementsDraft();
    };
    img.addEventListener("pointermove", move);
    img.addEventListener("pointerup", up);
    img.addEventListener("pointercancel", up);
  }
  function attachHotspotDrag(node2, id, stage) {
    let drag = null;
    node2.addEventListener("pointerdown", (event) => {
      if (!view.dragging || busy || readOnly()) return;
      drag = true;
      event.preventDefault?.();
    });
    const move = (event) => {
      if (!drag) return;
      const point = stagePoint(stage, event);
      if (!point) return;
      view.hotspots = hotspotDraft().map((item) => item.id === id ? { ...item, x: round3(point.x), y: round3(point.y) } : item);
      node2.style.left = `${(point.x * 100).toFixed(2)}%`;
      node2.style.top = `${(point.y * 100).toFixed(2)}%`;
    };
    const up = () => {
      if (!drag) return;
      drag = null;
      saveHotspotsDraft();
    };
    node2.addEventListener("pointermove", move);
    node2.addEventListener("pointerup", up);
    node2.addEventListener("pointercancel", up);
  }
  function cssRoom() {
    return el2(
      document2,
      "div",
      { class: "fhm-room" },
      el2(document2, "div", { class: "fhm-window" }),
      el2(document2, "div", { class: "fhm-baseboard" }),
      el2(document2, "div", { class: "fhm-sofa" }),
      el2(document2, "div", { class: "fhm-rug" })
    );
  }
  function renderStage() {
    const bgRef = snapshot.art?.background;
    const away = snapshot.trip?.mode === "out";
    const stage = el2(document2, "div", {
      class: "fhm-stage",
      tabindex: "0",
      role: "group",
      "aria-label": away ? `鱼的家，她去${snapshot.trip.placeName}逛着了，屋里这会儿空着` : `鱼的家，正在${snapshot.room.label}`,
      "data-scene": bgRef ? "custom" : "cozy",
      "data-editing": view.dragging && !readOnly() ? "1" : "0"
    });
    const liveStage = () => live() && stage.isConnected !== false;
    const artNotes = /* @__PURE__ */ new Set();
    const artNoteNode = el2(document2, "p", { class: "fhm-art-fallback-note", role: "status", hidden: true });
    const addArtNote = (text2) => {
      artNotes.add(text2);
      artNoteNode.textContent = [...artNotes].join(" ");
      artNoteNode.hidden = false;
    };
    const fallbackBackground = (art) => {
      if (!liveStage()) return;
      art.remove?.();
      stage.setAttribute("data-scene", "fallback");
      if (!stage.querySelector(".fhm-room")) stage.insertBefore(cssRoom(), stage.firstChild);
      addArtNote("背景图暂时读不出来，先用房间示意。");
    };
    let narrowSource;
    if (bgRef) {
      const img = el2(document2, "img", { class: "fhm-bg", alt: "", decoding: "async" });
      img.addEventListener("error", () => fallbackBackground(img), { once: true });
      stage.append(img);
      loadArt("background").then((src) => {
        if (src && liveStage()) img.setAttribute("src", src);
        else fallbackBackground(img);
      });
    } else {
      narrowSource = el2(document2, "source", { srcset: COZY_BACKGROUND_NARROW });
      const img = el2(document2, "img", { class: "fhm-bg", alt: "", decoding: "async" });
      const picture = el2(document2, "picture", { class: "fhm-default-art" }, narrowSource, img);
      img.addEventListener("error", () => fallbackBackground(picture), { once: true });
      stage.append(picture);
      img.setAttribute("src", COZY_BACKGROUND_WIDE);
    }
    const status = el2(document2, "p", { class: "fhm-status", text: statusOf(snapshot) });
    const place = placeOf(snapshot);
    const placeNode = el2(document2, "p", { class: "fhm-place", "data-out": place.out ? "1" : "0", text: place.text });
    refs.status = status;
    refs.place = placeNode;
    const residenceText = snapshot.place?.name ? `住所：${snapshot.place.name}` : "去选一处住所";
    const residence = el2(document2, "a", {
      class: "fhm-residence",
      href: `#/provider/${encodeURIComponent(ctx.pageId || "world:fun")}/outing`,
      text: residenceText,
      title: `${residenceText} · 前往出游 / 地点册`,
      "aria-label": `${residenceText}，前往出游 / 地点册`
    });
    stage.append(el2(document2, "div", { class: "fhm-hud" }, el2(document2, "strong", { text: "鱼的家" }), status, residence, placeNode));
    stage.append(el2(document2, "div", {
      class: "fhm-light",
      "data-phase": snapshot.phase ?? "day",
      "data-lamp": view.lightOn ? "1" : "0",
      "aria-hidden": "true"
    }));
    if (snapshot.room.activity === "sleeping" && !away) stage.append(el2(document2, "span", { class: "fhm-sleep", "aria-hidden": "true", text: "zZz" }));
    if (away) stage.append(el2(document2, "div", { class: "fhm-away-note", role: "status", text: `外出中 · 去${snapshot.trip.placeName}逛着了` }));
    if (snapshot.art?.painting) {
      const frame = el2(document2, "img", { class: "fhm-painting", alt: "画架上的画", decoding: "async" });
      const fallbackPainting = () => {
        frame.remove?.();
        addArtNote("画架图片暂时读不出来。");
      };
      frame.addEventListener("error", fallbackPainting, { once: true });
      stage.append(frame);
      loadArt("painting").then((src) => {
        if (src && live()) frame.setAttribute("src", src);
        else if (live()) fallbackPainting();
      });
    }
    const builtin = snapshot.art?.builtin ?? [];
    const hasCharacter = Boolean(snapshot.art?.characters?.[snapshot.room.activity] ?? snapshot.art?.characters?.idle) || builtin.includes(snapshot.room.activity) || builtin.includes("idle");
    const characterActivity = snapshot.room.activity;
    const characterLabel = snapshot.room.label;
    const placeSprite = (node2, spot, extent = "") => {
      node2.setAttribute("style", `left:${(spot.x * 100).toFixed(2)}%;bottom:${((1 - spot.y) * 100).toFixed(2)}%${extent}`);
    };
    let silhouette;
    let moveCharacter;
    const showSilhouette = () => {
      if (silhouette) return;
      silhouette = el2(document2, "div", {
        class: "fhm-char-fallback",
        role: "img",
        "aria-label": `鱼在家的样子：${characterLabel}`
      });
      placeSprite(silhouette, effectiveSpot(characterActivity));
      stage.append(silhouette);
    };
    if (!away && hasCharacter) {
      const shadow = el2(document2, "div", {
        class: "fhm-char-shadow",
        "aria-hidden": "true"
      });
      const char = el2(document2, "img", {
        class: "fhm-char",
        alt: `鱼在家的样子：${characterLabel}`,
        decoding: "async"
      });
      moveCharacter = (spot) => {
        placeSprite(char, spot, `;height:${(spot.scale * 100).toFixed(2)}%`);
        placeSprite(shadow, spot, `;width:${(spot.scale * 62).toFixed(2)}%`);
      };
      const fallbackCharacter = () => {
        if (!liveStage()) return;
        char.remove?.();
        shadow.remove?.();
        moveCharacter = null;
        showSilhouette();
        addArtNote("角色插画暂时读不出来，先显示剪影。");
      };
      char.addEventListener("load", () => {
        if (!liveStage() || char.parentNode !== stage) return;
        stage.insertBefore(shadow, char);
        attachCharacterDrag(char, characterActivity, moveCharacter);
      }, { once: true });
      char.addEventListener("error", fallbackCharacter, { once: true });
      stage.append(char);
      loadArt("character", characterActivity).then((src) => {
        if (src && liveStage()) char.setAttribute("src", src);
        else fallbackCharacter();
      });
    } else if (!away) {
      showSilhouette();
    }
    if (snapshot.art?.foreground) {
      const front = el2(document2, "img", { class: "fhm-foreground", alt: "", decoding: "async" });
      const fallbackForeground = () => {
        front.remove?.();
        addArtNote("前景图片暂时读不出来。");
      };
      front.addEventListener("error", fallbackForeground, { once: true });
      stage.append(front);
      loadArt("foreground").then((src) => {
        if (src && live()) front.setAttribute("src", src);
        else if (live()) fallbackForeground();
      });
    }
    const spotBubbles = [];
    for (const item of snapshot.art?.hotspots ?? []) {
      const bubble = el2(document2, "span", {
        class: "fhm-spot-bubble",
        hidden: true,
        text: `${item.label || item.id}${item.note ? `：${item.note}` : ""}`,
        style: `left:${(item.x * 100).toFixed(2)}%;top:${(item.y * 100).toFixed(2)}%`
      });
      spotBubbles.push(bubble);
      const dot = el2(document2, "button", {
        type: "button",
        class: "fhm-spot",
        "aria-label": `房间热点：${item.label || item.id}`,
        title: item.label || item.id,
        text: "·",
        style: `left:${(item.x * 100).toFixed(2)}%;top:${(item.y * 100).toFixed(2)}%`,
        onclick: () => {
          if (view.dragging && !readOnly()) return;
          const open = bubble.hidden;
          for (const other of spotBubbles) other.hidden = true;
          bubble.hidden = !open;
        }
      });
      stage.append(dot, bubble);
      attachHotspotDrag(dot, item.id, stage);
    }
    if (snapshot.room.note) stage.append(el2(document2, "p", { class: "fhm-note", text: snapshot.room.note }));
    const bubbles = [];
    for (const slot of HOME_SLOTS) {
      const item = snapshot.keepsakeSlots?.[slot.id];
      if (!item) continue;
      const left = slot.left;
      const top = slot.top;
      const bubble = el2(document2, "span", {
        class: "fhm-keepsake-bubble",
        hidden: true,
        text: `${slot.label}：${item.name} · 来自${item.placeName}${monthDay(item.day) ? ` · ${monthDay(item.day)}` : ""}`,
        style: `left:${left}%;top:${top}%`
      });
      bubbles.push(bubble);
      stage.append(el2(document2, "button", {
        type: "button",
        class: "fhm-keepsake",
        "aria-label": `${slot.label}：${item.name}，来自${item.placeName}`,
        title: `${item.name} · 来自${item.placeName}`,
        text: slot.icon,
        style: `left:${left}%;top:${top}%`,
        onclick: () => {
          const open = bubble.hidden;
          for (const other of bubbles) other.hidden = true;
          bubble.hidden = !open;
        }
      }), bubble);
    }
    stage.append(renderWishSticker());
    refs.stage = stage;
    stage.addEventListener("click", (event) => {
      if (view.editing || away || ["fhm-spot", "fhm-keepsake"].includes(event.target?.className)) return;
      const lines = { idle: ["今天慢慢来呀。", "这里好舒服。"], reading: ["这页写得真好。", "陪我看一会儿嘛。"], sleeping: ["呼……再睡五分钟。", "梦里也有你。"], painting: ["要不要看看我画的？", "颜色刚刚好。"] };
      const choices = lines[snapshot.room.activity] ?? ["你来啦。", "陪我坐一会儿吧。"];
      const bubble = el2(document2, "span", { class: "fhm-dialogue", role: "status", text: choices[Math.floor(Math.random() * choices.length)] });
      stage.querySelector(".fhm-dialogue")?.remove();
      stage.append(bubble);
      const timer = setTimeout(() => {
        transientTimers.delete(timer);
        bubble.remove();
      }, 3200);
      transientTimers.add(timer);
    });
    refs.syncStageSize = () => {
      const size = roomSize();
      stage.setAttribute("data-room-size", size);
      narrowSource?.setAttribute("media", view.roomSize === null ? NARROW_ROOM_MEDIA : size === "narrow" ? "all" : "not all");
      const spot = effectiveSpot(characterActivity);
      moveCharacter?.(spot);
      if (silhouette) placeSprite(silhouette, spot);
    };
    refs.syncStageSize();
    return el2(
      document2,
      "div",
      { class: "fhm-stage-wrap" },
      stage,
      away ? el2(document2, "div", { class: "fhm-away-note" }, createBanner(
        `她去「${snapshot.trip.placeName}」逛着了，屋里这会儿空着；去「自己去逛」看看`,
        "warm",
        document2
      )) : null,
      artNoteNode
    );
  }
  function renderActions() {
    const row = el2(
      document2,
      "div",
      { class: "fhm-actions", role: "group", "aria-label": "房间布置工具" },
      el2(document2, "button", {
        type: "button",
        text: view.dragging ? "结束拖动微调" : "拖动微调模式",
        disabled: busy || readOnly(),
        "aria-pressed": view.dragging ? "true" : "false",
        onclick: () => {
          if (readOnly()) return;
          view.dragging = !view.dragging;
          view.editing = false;
          render();
        }
      }),
      el2(document2, "span", { class: "fhm-fine", text: "背景 · 画架 · 姿势素材" })
    );
    return row;
  }
  function renderDock() {
    const dock = el2(document2, "nav", { class: "fhm-dock", "aria-label": "房间快捷操作" });
    const poses = el2(document2, "div", { class: "fhm-pose-pop", hidden: !view.posesMenu, role: "group", "aria-label": "选择姿势" });
    for (const activity of snapshot.activities) poses.append(el2(document2, "button", {
      type: "button",
      class: "fhm-chip",
      "aria-pressed": activity.id === snapshot.room.activity ? "true" : "false",
      disabled: readOnly() || busy,
      onclick: () => {
        view.posesMenu = false;
        if (activity.id !== snapshot.room.activity) void write("setActivity", { activity: activity.id, revision: snapshot.revision }, `换成「${activity.label}」了。`);
        else render();
      }
    }, activity.label));
    refs.chips = poses;
    dock.append(
      poses,
      el2(document2, "button", { type: "button", class: "fhm-dock-pose", disabled: readOnly() || busy, "aria-expanded": view.posesMenu ? "true" : "false", onclick: () => {
        view.posesMenu = !view.posesMenu;
        render();
      } }, `姿势 · ${snapshot.room.label}`),
      el2(document2, "button", { type: "button", "aria-pressed": view.lightOn ? "true" : "false", onclick: () => {
        view.lightOn = !view.lightOn;
        render();
      } }, view.lightOn ? "留盏暖灯" : "自然时段光"),
      el2(document2, "button", { type: "button", onclick: () => {
        view.memoOpen = !view.memoOpen;
        render();
      } }, "记一笔"),
      el2(document2, "button", { type: "button", disabled: busy, "aria-haspopup": "dialog", "aria-expanded": view.editing ? "true" : "false", "aria-controls": "fhm-decorate", onclick: () => {
        view.editing = true;
        view.noteDraft ??= snapshot.room.note;
        view.placements ??= { ...snapshot.placements ?? {} };
        view.hotspots ??= (snapshot.art?.hotspots ?? []).map((item) => ({ ...item }));
        render();
        refs.tools?.querySelector("button")?.focus();
      } }, "装修房间")
    );
    return dock;
  }
  async function upload(kind, activity, input) {
    if (readOnly()) return;
    const file = input?.files?.[0];
    if (!file) return;
    input.value = "";
    try {
      const dataUrl = await pictureData(file, MAX_IMAGE_BYTES2, document2.defaultView?.FileReader ?? globalThis.FileReader);
      if (kind === "background") await write("setBackground", { dataUrl, revision: snapshot.revision }, "背景换好了。");
      else if (kind === "foreground") await write("setForeground", { dataUrl, revision: snapshot.revision }, "前景换好了。");
      else await write("setCharacter", { activity, dataUrl, revision: snapshot.revision }, "这张图换好了。");
    } catch (error) {
      tell(error?.message ?? "这张图没读出来。", "error");
      render();
    }
  }
  async function importMany(input) {
    if (readOnly()) return;
    const files = [...input?.files ?? []];
    input.value = "";
    if (!files.length) return;
    const placed = [];
    const unused = [];
    const failed = [];
    for (const file of files) {
      const slot = classifyHomeFile(file.name);
      if (!slot) {
        unused.push(file.name);
        continue;
      }
      try {
        const dataUrl = await pictureData(file, MAX_IMAGE_BYTES2, document2.defaultView?.FileReader ?? globalThis.FileReader);
        const result = slot.kind === "background" ? await write("setBackground", { dataUrl, revision: snapshot.revision }, "") : await write("setCharacter", { activity: slot.activity, dataUrl, revision: snapshot.revision }, "");
        if (result) placed.push(file.name);
        else failed.push(file.name);
      } catch {
        failed.push(file.name);
      }
    }
    view.batch = { placed, unused, failed };
    const bits = [`批量导入 ${files.length} 张：${placed.length} 张已就位`];
    if (unused.length) bits.push(`${unused.length} 张未使用（${unused.join("、")}）`);
    if (failed.length) bits.push(`${failed.length} 张失败（${failed.join("、")}）`);
    tell(bits.join("；") + "。", failed.length ? "error" : "ok");
    render();
  }
  async function choosePainting() {
    if (readOnly()) return;
    if (typeof ctx.pickPath !== "function") {
      tell("这个宿主不支持选本地图片。", "error");
      render();
      return;
    }
    try {
      const picked = await ctx.pickPath({ kind: "file", title: "选一张图挂到画架", extensions: PICKER_EXTENSIONS });
      const path = typeof picked === "string" ? picked : picked?.path ?? picked?.filePath ?? "";
      if (!path) return;
      await write("setPainting", { path, revision: snapshot.revision }, "挂到画架上了。");
    } catch (error) {
      tell(error?.message ?? "这张图没选成。", "error");
      render();
    }
  }
  async function saveSnapshotNow() {
    if (readOnly()) return;
    const result = await write("snapshotSave", {}, "快照存好了。");
    if (result) await loadSnapshots();
    render();
  }
  async function removeSnapshotNow(id) {
    if (readOnly()) return;
    const result = await write("snapshotRemove", { id }, "快照删掉了。");
    if (result) await loadSnapshots();
    render();
  }
  function downloadJson(data) {
    const text2 = JSON.stringify(data, null, 2);
    try {
      const blob = new Blob([text2], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document2.createElement("a");
      link.href = url;
      link.download = "fish-home-export.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL?.(url), 0);
      tell("备份已导出；换设备时需要重新导入图片。", "ok");
    } catch {
      view.exportText = text2;
      tell("浏览器不给下载，备份内容放进下面的文本框了。", "");
    }
    render();
  }
  async function exportBackup() {
    try {
      const result = await call("exportRoom");
      if (result?.ok !== true) throw new Error(result?.error ?? "导出失败。");
      downloadJson(result);
    } catch (error) {
      tell(error?.message ?? "导出失败。", "error");
      render();
    }
  }
  async function importBackup(input) {
    if (readOnly() || busy || !live()) return;
    const file = input?.files?.[0];
    if (!file) return;
    input.value = "";
    try {
      const text2 = await new Promise((resolve, reject) => {
        const Reader = document2.defaultView?.FileReader ?? globalThis.FileReader;
        if (!Reader) {
          reject(new Error("这个环境读不了文件。"));
          return;
        }
        const reader = new Reader();
        reader.onload = () => resolve(String(reader.result ?? ""));
        reader.onerror = () => reject(reader.error ?? new Error("读不了这个文件。"));
        reader.readAsText(file);
      });
      let data;
      try {
        data = JSON.parse(text2);
      } catch {
        throw new Error("这不是一份备份 JSON。");
      }
      if (readOnly() || busy || !live()) return;
      const occupied = snapshot.revision > 0 || snapshot.room?.note || snapshot.room?.plan || snapshot.art?.background || snapshot.art?.foreground || snapshot.art?.painting || Object.values(snapshot.art?.characters ?? {}).some(Boolean) || snapshot.art?.hotspots?.length || Object.keys(snapshot.placements ?? {}).length || view.snapshots.length;
      if (occupied) {
        const confirm = document2.defaultView?.confirm ?? globalThis.confirm;
        if (typeof confirm !== "function") throw new Error("这个环境无法确认覆盖，请在支持确认弹窗的宿主中导入备份。");
        if (!confirm.call(document2.defaultView, "导入备份会覆盖当前房间布局、备注与画架引用（已保存快照也会按备份替换），确定继续？")) return;
      }
      const result = await write("importRoom", { data, replace: true }, "导入完成。");
      if (result) {
        view.noteDraft = null;
        view.planDraft = null;
        view.placements = null;
        view.hotspots = null;
        if (!accept(result)) accept(await call("state"));
        await loadSnapshots();
        render();
      }
    } catch (error) {
      tell(error?.message ?? "导入失败。", "error");
      render();
    }
  }
  function snapshotWhen(at) {
    if (!Number.isFinite(at)) return "";
    const date2 = new Date(at);
    const pad = (value) => String(value).padStart(2, "0");
    return `${date2.getMonth() + 1} 月 ${date2.getDate()} 日 ${pad(date2.getHours())}:${pad(date2.getMinutes())}`;
  }
  function renderSnapshots() {
    const box = el2(
      document2,
      "div",
      { class: "fhm-snaps" },
      el2(
        document2,
        "div",
        { class: "fhm-snaps-head" },
        el2(document2, "span", { class: "fhm-plan-label", text: "快照" }),
        el2(document2, "button", { type: "button", text: "存快照", disabled: readOnly() || busy, onclick: () => {
          void saveSnapshotNow();
        } })
      ),
      el2(document2, "p", { class: "fhm-fine", text: "只记这一刻的房间配置；换设备需重新导入图片，删快照不影响当前房间。" })
    );
    if (!view.snapshots.length) {
      box.append(el2(document2, "p", { class: "fhm-deps-empty", text: "还没有快照。" }));
    } else {
      for (const item of view.snapshots) {
        box.append(el2(
          document2,
          "div",
          { class: "fhm-snap-row" },
          el2(document2, "span", { class: "fhm-snap-main", text: `${snapshotWhen(item.at)} · ${item.label || "发呆"}${item.note ? ` · ${item.note}` : ""}` }),
          item.missing ? el2(document2, "span", { class: "fhm-snap-missing", text: "这张图不在了" }) : null,
          el2(document2, "button", {
            type: "button",
            text: "删除",
            disabled: readOnly() || busy,
            "aria-label": `删除快照 ${item.id}`,
            onclick: () => {
              void removeSnapshotNow(item.id);
            }
          })
        ));
      }
    }
    return box;
  }
  function renderBackup() {
    const box = el2(
      document2,
      "div",
      { class: "fhm-dress-section fhm-backup" },
      el2(document2, "h4", { text: "房间备份" }),
      el2(document2, "p", { class: "fhm-dress-note", text: "备份保存房间配置与快照；换设备需重新导入图片。" })
    );
    box.append(el2(
      document2,
      "div",
      { class: "fhm-row-actions" },
      el2(document2, "button", { type: "button", text: "导出备份", onclick: () => {
        void exportBackup();
      } }),
      el2(
        document2,
        "label",
        { class: "fhm-import" },
        "导入备份",
        el2(document2, "input", {
          type: "file",
          accept: ".json,application/json",
          "aria-label": "导入房间备份",
          disabled: readOnly() || busy,
          onchange: (event) => {
            void importBackup(event.target);
          }
        })
      )
    ));
    if (view.exportText) {
      const out = el2(document2, "textarea", { readonly: "", rows: "3", "aria-label": "导出内容" });
      out.value = view.exportText;
      box.append(out);
    }
    return box;
  }
  function renderDress() {
    if (!view.editing) return null;
    const box = el2(
      document2,
      "div",
      { class: "fhm-dress", id: "fhm-dress", "aria-disabled": readOnly() ? "true" : null },
      el2(document2, "h3", { text: "布置房间" }),
      el2(document2, "p", {
        class: "fhm-dress-note",
        text: "不上传就用内置房间和十张 Q 版立绘。自传背景推荐 1920×1080；角色图建议同一画布、底边对齐。单张不超过 8 MiB，支持 PNG / JPG / WebP / GIF。批量导入：bg-* 是背景、ch-idle* 是待机、act-<活动>* 是对应姿势；chibi-* 已内置，无需导入。"
      })
    );
    const bgRow = el2(
      document2,
      "div",
      { class: "fhm-row" },
      el2(document2, "span", { class: "fhm-row-name", text: "房间背景" }),
      el2(document2, "input", { type: "file", accept: ACCEPT, "aria-label": "选择房间背景", onchange: (event) => {
        void upload("background", "", event.target);
      } }),
      el2(document2, "span", { class: "fhm-row-name", text: snapshot.art?.background ? "已设置" : "内置房间" }),
      el2(document2, "button", {
        type: "button",
        text: "清空",
        disabled: !snapshot.art?.background || busy,
        "aria-label": "清空房间背景",
        onclick: () => {
          void write("clearBackground", { revision: snapshot.revision }, "已换回内置房间。");
        }
      })
    );
    box.append(bgRow);
    box.append(el2(
      document2,
      "div",
      { class: "fhm-row" },
      el2(document2, "span", { class: "fhm-row-name", text: "前景层（可选）" }),
      el2(document2, "input", {
        type: "file",
        accept: ACCEPT,
        "aria-label": "选择前景层图片",
        onchange: (event) => {
          void upload("foreground", "", event.target);
        }
      }),
      el2(document2, "span", { class: "fhm-row-name", text: snapshot.art?.foreground ? "已设置" : "未设置" }),
      el2(document2, "button", {
        type: "button",
        text: "清空",
        disabled: !snapshot.art?.foreground || busy,
        "aria-label": "清空前景层图片",
        onclick: () => {
          void write("clearForeground", { revision: snapshot.revision }, "前景清掉了。");
        }
      })
    ));
    box.append(el2(
      document2,
      "div",
      { class: "fhm-row" },
      el2(document2, "span", { class: "fhm-row-name", text: "画架 / 相框" }),
      el2(document2, "button", {
        type: "button",
        text: "选一张本地图",
        "aria-label": "选一张本地图挂到画架",
        onclick: () => {
          void choosePainting();
        }
      }),
      el2(document2, "span", { class: "fhm-row-name", text: snapshot.art?.painting ? "已设置" : "未设置" }),
      el2(document2, "button", {
        type: "button",
        text: "清空",
        disabled: !snapshot.art?.painting || busy,
        "aria-label": "清空画架图片",
        onclick: () => {
          void write("clearPainting", { revision: snapshot.revision }, "画架清空了。");
        }
      })
    ));
    box.append(el2(
      document2,
      "div",
      { class: "fhm-row fhm-batch" },
      el2(document2, "span", { class: "fhm-row-name", text: "批量导入" }),
      el2(document2, "input", {
        type: "file",
        multiple: "",
        accept: ACCEPT,
        "aria-label": "批量导入房间素材",
        onchange: (event) => {
          void importMany(event.target);
        }
      })
    ));
    if (view.batch) {
      const bits = [`已就位 ${view.batch.placed.length} 张`];
      if (view.batch.unused.length) bits.push(`未使用：${view.batch.unused.join("、")}`);
      if (view.batch.failed.length) bits.push(`失败：${view.batch.failed.join("、")}`);
      box.append(el2(document2, "p", { class: "fhm-batch-result", text: bits.join("；") }));
    }
    const poses = el2(
      document2,
      "details",
      { class: "fhm-dress-section fhm-poses" },
      el2(document2, "summary", { text: "10 个姿势上传" })
    );
    poses.open = view.posesOpen;
    refs.poses = poses;
    for (const activity of snapshot.activities) {
      const has = Boolean(snapshot.art?.characters?.[activity.id]);
      const usingBuiltin = !has && ((snapshot.art?.builtin ?? []).includes(activity.id) || (snapshot.art?.builtin ?? []).includes("idle"));
      poses.append(el2(
        document2,
        "div",
        { class: "fhm-row" },
        el2(document2, "span", { class: "fhm-row-name", text: activity.label }),
        el2(document2, "input", {
          type: "file",
          accept: ACCEPT,
          "aria-label": `选择「${activity.label}」的角色图`,
          onchange: (event) => {
            void upload("character", activity.id, event.target);
          }
        }),
        el2(document2, "span", { class: "fhm-row-name", text: has ? "已设置" : usingBuiltin ? "内置 Q 版" : "未设置" }),
        el2(document2, "button", {
          type: "button",
          text: "清空",
          disabled: !has || busy,
          "aria-label": `清空「${activity.label}」的角色图`,
          onclick: () => {
            void write("clearCharacter", { activity: activity.id, revision: snapshot.revision }, "这张图清掉了。");
          }
        })
      ));
    }
    box.append(poses);
    return box;
  }
  function renderPositions() {
    const box = el2(document2, "div", { class: "fhm-position-tools" }, renderActions());
    const hotspotList = view.hotspots ?? snapshot.art?.hotspots ?? [];
    const spotRows = hotspotList.map((item) => {
      const label2 = el2(document2, "input", { type: "text", maxlength: "24", "aria-label": "热点名称" });
      label2.value = item.label ?? "";
      label2.addEventListener("input", () => {
        item.label = label2.value;
      });
      const noteInput = el2(document2, "input", { type: "text", maxlength: "60", "aria-label": "热点那句话" });
      noteInput.value = item.note ?? "";
      noteInput.addEventListener("input", () => {
        item.note = noteInput.value;
      });
      return el2(
        document2,
        "div",
        { class: "fhm-hotspot-row" },
        label2,
        noteInput,
        el2(document2, "button", {
          type: "button",
          text: "删除",
          disabled: readOnly() || busy,
          "aria-label": `删除热点 ${item.label || item.id}`,
          onclick: () => {
            view.hotspots = hotspotList.filter((row) => row.id !== item.id);
            render();
          }
        })
      );
    });
    const spotSection = el2(
      document2,
      "div",
      { class: "fhm-dress-section" },
      el2(document2, "h4", { text: "热点" }),
      el2(document2, "p", { class: "fhm-dress-note", text: "家具名 + 一句说明；点画面上的圆点能看，布置时能拖；最多 12 个。" }),
      ...spotRows,
      el2(
        document2,
        "div",
        { class: "fhm-row-actions" },
        el2(document2, "button", {
          type: "button",
          text: "添加热点",
          disabled: hotspotList.length >= 12 || busy,
          onclick: () => {
            const list3 = hotspotList;
            let n = 1;
            const ids = new Set(list3.map((row) => row.id));
            while (ids.has(`spot-${n}`)) n += 1;
            view.hotspots = [...list3, { id: `spot-${n}`, x: 0.5, y: 0.5, label: "新热点", note: "" }];
            render();
          }
        }),
        el2(document2, "button", {
          type: "button",
          text: "保存热点",
          disabled: readOnly() || busy,
          onclick: () => {
            saveHotspotsDraft();
          }
        })
      )
    );
    box.append(spotSection);
    const syncInputs = [];
    const placementRows = snapshot.activities.map((activity) => {
      const current = effectiveSpot(activity.id);
      const makeNumber = (key, value, min, max, step) => {
        const input = el2(document2, "input", {
          type: "number",
          min: String(min),
          max: String(max),
          step: String(step),
          "aria-label": `「${activity.label}」${key}`
        });
        input.value = String(value);
        return input;
      };
      const x = makeNumber("x", current.x, 0, 1, 1e-3);
      const y = makeNumber("y", current.y, 0, 1, 1e-3);
      const scale = makeNumber("scale", current.scale, 0.1, 2, 1e-3);
      syncInputs.push(() => {
        if (placementOverride(activity.id)) return;
        const next = baseSpot(activity.id);
        x.value = String(next.x);
        y.value = String(next.y);
        scale.value = String(next.scale);
      });
      const update = () => {
        const next = { x: Number(x.value), y: Number(y.value), scale: Number(scale.value) };
        if (!Number.isFinite(next.x) || !Number.isFinite(next.y) || !Number.isFinite(next.scale)) return;
        setPlacement(activity.id, next);
      };
      x.addEventListener("input", update);
      y.addEventListener("input", update);
      scale.addEventListener("input", update);
      return el2(
        document2,
        "div",
        { class: "fhm-place-row" },
        el2(document2, "span", { class: "fhm-row-name", text: activity.label }),
        x,
        y,
        scale,
        el2(document2, "button", {
          type: "button",
          text: "还原",
          "aria-label": `还原「${activity.label}」的位置`,
          onclick: () => {
            const draft = placementDraft();
            delete draft[activity.id];
            view.placements = draft;
            render();
          }
        })
      );
    });
    refs.syncPlacementInputs = () => syncInputs.forEach((sync) => sync());
    const placeSection = el2(
      document2,
      "details",
      { class: "fhm-dress-section fhm-placements" },
      el2(document2, "summary", { text: "位置微调" }),
      el2(document2, "p", { class: "fhm-dress-note", text: "x / y / 缩放（x、y 是 0–1，缩放 0.1–2）。也可以直接在画面上拖角色。只保存和默认站位不同的。" }),
      ...placementRows,
      el2(
        document2,
        "div",
        { class: "fhm-row-actions" },
        el2(document2, "button", {
          type: "button",
          text: "全部还原",
          onclick: () => {
            view.placements = {};
            render();
          }
        }),
        el2(document2, "button", {
          type: "button",
          text: "保存位置",
          disabled: readOnly() || busy,
          onclick: () => {
            savePlacementsDraft();
          }
        })
      )
    );
    placeSection.open = view.placementsOpen;
    refs.placements = placeSection;
    box.append(placeSection);
    return box;
  }
  function renderNote() {
    const note2 = el2(document2, "textarea", {
      maxlength: "120",
      placeholder: "一句房间里的备注，比如「在沙发上翻一本旧书」",
      "aria-label": "房间备注"
    });
    note2.value = view.noteDraft ?? snapshot.room.note;
    note2.addEventListener("input", () => {
      view.noteDraft = note2.value;
    });
    return el2(
      document2,
      "div",
      { class: "fhm-note-form" },
      note2,
      el2(document2, "button", {
        type: "button",
        text: "保存备注",
        disabled: readOnly() || busy,
        onclick: () => {
          void write("setNote", { note: note2.value, revision: snapshot.revision }, "备注记下了。").then(() => {
            view.noteDraft = null;
          });
        }
      })
    );
  }
  function renderReset() {
    return el2(document2, "button", {
      type: "button",
      text: "恢复默认",
      disabled: readOnly() || busy,
      onclick: () => {
        if (typeof globalThis.confirm === "function" && !globalThis.confirm("把活动、备注、热点和位置恢复默认？活动会改回「随时段变」，已上传的图片会保留。")) return;
        void write("resetRoom", { revision: snapshot.revision }, "已恢复默认。");
      }
    });
  }
  async function copyPending() {
    const text2 = snapshot.pendingLine;
    if (!text2) return;
    try {
      const clipboard = document2.defaultView?.navigator?.clipboard ?? globalThis.navigator?.clipboard;
      if (!clipboard?.writeText) throw new Error("no clipboard");
      await clipboard.writeText(text2);
      view.copyFallback = "";
      tell("已复制「待记一条」。", "ok");
    } catch {
      view.copyFallback = text2;
      tell("剪贴板用不了，这行可以直接选中复制。", "");
    }
    render();
  }
  function renderPending() {
    if (!snapshot.pendingLine) return null;
    const row = el2(
      document2,
      "div",
      { class: "fhm-pending" },
      el2(document2, "span", { class: "fhm-pending-label", text: "待记一条" }),
      el2(document2, "span", { class: "fhm-pending-text", text: snapshot.pendingLine }),
      el2(document2, "button", { type: "button", text: "记一笔", onclick: () => {
        void copyPending();
      } }),
      el2(document2, "span", { class: "fhm-fine", text: "只复制文本，不会自动记录" })
    );
    if (view.copyFallback) {
      const box = el2(document2, "textarea", { readonly: "", rows: "1", "aria-label": "待记一条文本" });
      box.value = view.copyFallback;
      row.append(box);
    }
    return row;
  }
  function renderEntry() {
    const nodes = [];
    if (snapshot.resume) {
      const r = snapshot.resume;
      nodes.push(el2(
        document2,
        "div",
        { class: "fhm-draft" },
        el2(document2, "p", {
          class: "fhm-draft-text",
          text: `还留着一趟 · ${r.placeName}（逛了 ${r.visited}/${r.total}）`
        }),
        el2(document2, "button", {
          type: "button",
          text: "继续",
          disabled: readOnly() || busy,
          onclick: () => {
            void write("resume", { id: r.id }, "接着逛这趟。");
          }
        }),
        el2(document2, "span", { class: "fhm-fine", text: "只接着逛；回不回家由你决定" })
      ));
    }
    return nodes;
  }
  function renderPlan() {
    const plan = el2(document2, "textarea", {
      maxlength: "60",
      rows: "1",
      placeholder: "今天想做什么？写一句，比如「想读半小时书」",
      "aria-label": "今天想做什么",
      disabled: readOnly() || busy
    });
    plan.value = view.planDraft ?? snapshot.room.plan ?? "";
    plan.addEventListener("input", () => {
      view.planDraft = plan.value;
    });
    return el2(
      document2,
      "div",
      { class: "fhm-plan" },
      el2(document2, "span", { class: "fhm-plan-label", text: "今天想做什么" }),
      plan,
      el2(document2, "button", {
        type: "button",
        text: "保存",
        disabled: readOnly() || busy,
        onclick: () => {
          void write("setPlan", { plan: plan.value, revision: snapshot.revision }).then((result) => {
            if (result) {
              view.planDraft = null;
              render();
            }
          });
        }
      }),
      el2(document2, "span", { class: "fhm-fine", text: "只显示你写的，不会自动变成她做过的事" })
    );
  }
  function renderKeepsakes() {
    const items = snapshot.keepsakes ?? [];
    const controls = HOME_SLOTS.map((slot) => {
      const current = snapshot.keepsakeSlots?.[slot.id];
      const selected = current ? items.findIndex((item) => item.name === current.name && item.placeName === current.placeName && item.day === current.day) : -1;
      const select = el2(document2, "select", { "aria-label": `${slot.label}纪念品`, disabled: readOnly() || busy });
      select.append(el2(document2, "option", { value: "", text: "先不摆" }));
      items.forEach((item, index) => select.append(el2(document2, "option", {
        value: String(index),
        text: `${item.name} · ${item.placeName}`,
        selected: index === selected
      })));
      return { slot, select };
    });
    return el2(
      document2,
      "div",
      { class: "fhm-plan" },
      el2(document2, "span", { class: "fhm-plan-label", text: "纪念品摆件（最多 3 件）" }),
      ...controls.map(({ slot, select }) => el2(document2, "label", {}, `${slot.label} `, select)),
      el2(document2, "button", {
        type: "button",
        text: "保存摆放",
        disabled: readOnly() || busy,
        onclick: () => {
          const slots = {};
          for (const { slot, select } of controls) {
            if (select.value !== "") {
              const item = items[Number(select.value)];
              if (item) slots[slot.id] = { name: item.name, placeName: item.placeName, day: item.day ?? "" };
            }
          }
          void write("setKeepsakeSlots", { slots, revision: snapshot.revision }, "摆件放好了。");
        }
      }),
      el2(document2, "span", { class: "fhm-fine", text: "固定窗台、书桌、矮柜；可随时清空，不支持拖动。" })
    );
  }
  function renderWish({ closeOnSave = false } = {}) {
    const input = el2(document2, "textarea", {
      maxlength: "40",
      rows: "1",
      placeholder: "写一条小心愿（最多 40 字）",
      "aria-label": "当前小心愿",
      disabled: readOnly() || busy
    });
    input.value = view.wishDraft ?? snapshot.wish ?? "";
    input.addEventListener("input", () => {
      view.wishDraft = input.value;
    });
    return el2(
      document2,
      "div",
      { class: "fhm-plan" },
      input,
      el2(document2, "button", {
        type: "button",
        text: "保存心愿",
        disabled: readOnly() || busy,
        onclick: () => void write("setWish", { wish: input.value, revision: snapshot.revision }, "小心愿记下了。").then((result) => {
          if (result) {
            view.wishDraft = null;
            if (closeOnSave) view.wishOpen = false;
            render();
            if (closeOnSave) refs.wishSticker?.focus?.();
          }
        })
      }),
      el2(document2, "button", {
        type: "button",
        text: "清除",
        disabled: readOnly() || busy || !snapshot.wish,
        onclick: () => void write("setWish", { wish: "", revision: snapshot.revision }, "小心愿清除了。").then((result) => {
          if (result) {
            view.wishDraft = null;
            render();
          }
        })
      })
    );
  }
  function renderWishSticker() {
    const wish = snapshot.wish || "";
    refs.wishSticker = null;
    if (!view.wishOpen) {
      refs.wishSticker = el2(document2, "button", {
        type: "button",
        class: "fhm-wish-sticker",
        "aria-label": wish ? `小心愿：${wish}，点击编辑` : "写一条小心愿",
        disabled: readOnly(),
        onclick: () => {
          view.wishDraft = null;
          view.wishOpen = true;
          render();
        }
      }, wish || "写一条小心愿…");
      return refs.wishSticker;
    }
    const close = () => {
      view.wishDraft = null;
      view.wishOpen = false;
      render();
      refs.wishSticker?.focus?.();
    };
    return el2(document2, "div", {
      class: "fhm-wish-wrap",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "编辑小心愿"
    }, renderWish({ closeOnSave: true }), el2(document2, "button", { type: "button", text: "取消", onclick: close }));
  }
  function renderDecorate() {
    const tools = el2(document2, "section", { id: "fhm-decorate", class: "fhm-tools fhm-dialog", role: "dialog", "aria-modal": "true", "aria-label": "装修房间", hidden: !view.editing });
    refs.tools = tools;
    if (!view.editing) return tools;
    const close = () => {
      view.editing = false;
      render();
      refs.decorateButton?.focus();
    };
    tools.append(el2(
      document2,
      "div",
      { class: "fhm-dialog-head" },
      el2(document2, "h3", { text: "装修房间" }),
      el2(document2, "button", { type: "button", text: "关闭装修", onclick: close })
    ));
    const labels = ["摆件与心愿", "换装与位置", "快照与备份"];
    const tabs = el2(document2, "div", { class: "fhm-dialog-tabs", role: "tablist", "aria-label": "装修分类" });
    labels.forEach((label2, index) => {
      const select = () => {
        view.decorateTab = label2;
        render();
        Array.from(refs.tools.querySelectorAll("button")).find((button2) => button2.getAttribute("role") === "tab" && button2.textContent === label2)?.focus();
      };
      tabs.append(el2(document2, "button", {
        type: "button",
        id: `fhm-decorate-tab-${index}`,
        role: "tab",
        text: label2,
        "aria-selected": view.decorateTab === label2 ? "true" : "false",
        "aria-controls": "fhm-decorate-panel",
        tabindex: view.decorateTab === label2 ? "0" : "-1",
        onclick: select,
        onkeydown: (event) => {
          const next = event.key === "Home" ? 0 : event.key === "End" ? 2 : event.key === "ArrowRight" ? (index + 1) % 3 : event.key === "ArrowLeft" ? (index + 2) % 3 : null;
          if (next === null) return;
          event.preventDefault();
          view.decorateTab = labels[next];
          render();
          Array.from(refs.tools.querySelectorAll("button")).find((button2) => button2.getAttribute("role") === "tab" && button2.textContent === labels[next])?.focus();
        }
      }));
    });
    const panel = el2(document2, "div", { id: "fhm-decorate-panel", role: "tabpanel", "aria-labelledby": `fhm-decorate-tab-${labels.indexOf(view.decorateTab)}` });
    if (view.decorateTab === labels[0]) panel.append(...[renderKeepsakes(), renderWish(), renderNote(), renderPlan(), renderPending()].filter(Boolean));
    else if (view.decorateTab === labels[1]) panel.append(renderDress(), renderPositions());
    else panel.append(renderSnapshots(), renderBackup(), renderReset());
    if (readOnly()) {
      for (const control of panel.querySelectorAll("input,button,textarea,select")) {
        if (control.textContent === "导出备份" || control.textContent === "记一笔" || control.getAttribute("readonly") !== null) continue;
        control.disabled = true;
        control.setAttribute("disabled", "true");
      }
    }
    tools.append(tabs, panel);
    tools.addEventListener("keydown", (event) => {
      if (event.key === "Escape") close();
    });
    return tools;
  }
  function render() {
    if (disposed) return;
    const head = el2(
      document2,
      "header",
      { class: "fhm-head" },
      el2(
        document2,
        "div",
        {},
        el2(document2, "h2", { class: "fhm-title", text: "鱼的家" }),
        el2(document2, "p", { class: "fhm-sub", text: "留一盏灯，陪她慢慢过今天。" })
      ),
      snapshot ? createBadge(snapshot.trip?.mode === "out" ? "出门逛逛" : "此刻的房间", "neutral", document2) : null
    );
    if (!snapshot) {
      const message = loadError?.message ?? "房间暂时读不出来。";
      const errorCard2 = el2(
        document2,
        "div",
        { class: "fhm-error-card", role: "alert" },
        el2(document2, "span", { class: "fhm-error-icon", "aria-hidden": "true", text: "!" }),
        el2(document2, "p", { text: message }),
        el2(document2, "button", { type: "button", text: "重试", disabled: busy, onclick: () => {
          void refresh();
        } })
      );
      const errorState = el2(document2, "div", { class: "fhm-error-state" }, errorCard2);
      section.replaceChildren(style, head, errorState);
      section.setAttribute("aria-busy", busy ? "true" : "false");
      return;
    }
    if (refs.poses) view.posesOpen = refs.poses.open;
    if (refs.placements) view.placementsOpen = refs.placements.open;
    const focused = section.getRootNode?.().activeElement ?? document2.activeElement;
    const chipFocus = Array.from(refs.chips?.querySelectorAll("button") ?? []).indexOf(focused);
    const chipScroll = refs.chips?.scrollLeft ?? 0;
    const feedback3 = el2(document2, "div", {
      class: "fhm-feedback",
      role: view.tone === "error" ? "alert" : "status",
      "data-tone": view.tone,
      text: snapshot.warning || view.feedback
    });
    const nodes = [head, feedback3];
    if (refreshHint) nodes.push(el2(document2, "p", { class: "fhm-refresh-hint", role: "status", text: refreshHint }));
    if (readOnly()) nodes.push(el2(document2, "p", { class: "fhm-readonly-note", id: "fhm-readonly-note", role: "status", text: readOnlyMessage() }));
    refs.syncPlacementInputs = null;
    const tools = renderDecorate();
    const dock = renderDock();
    refs.decorateButton = Array.from(dock.querySelectorAll("button")).find((button2) => button2.textContent === "装修房间");
    nodes.push(
      renderStage(),
      dock,
      ...view.memoOpen ? [renderPending(), ...renderEntry()].filter(Boolean) : [],
      tools,
      el2(document2, "p", { class: "fhm-foot", text: "出门在『自己去逛』，故事在『故事手账』" }),
      el2(document2, "p", { class: "fhm-foot", text: "这里显示的是房间里的样子，不是记录" })
    );
    section.replaceChildren(style, ...nodes);
    syncRoomWidth(refs.stage?.getBoundingClientRect?.().width);
    refs.chips.scrollLeft = chipScroll;
    refs.chips.querySelectorAll("button")[chipFocus]?.focus?.({ preventScroll: true });
    explainReadOnly(section);
    section.setAttribute("aria-busy", busy ? "true" : "false");
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const timer of transientTimers) clearTimeout(timer);
    transientTimers.clear();
    if (typeof ticker === "function") ticker();
    sizeObserver?.disconnect();
    ctx.signal?.removeEventListener("abort", dispose);
  }
  const ResizeObserver = document2.defaultView?.ResizeObserver ?? globalThis.ResizeObserver;
  const sizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(([entry]) => syncRoomWidth(entry?.contentRect.width)) : null;
  sizeObserver?.observe(section);
  ctx.signal?.addEventListener("abort", dispose, { once: true });
  if (typeof ctx.interval === "function") {
    const handle = ctx.interval(tick, 6e4);
    if (typeof handle === "function") ticker = handle;
    else if (handle && typeof handle.dispose === "function") ticker = () => handle.dispose();
  }
  const ready = refresh();
  return { refresh, dispose, ready };
}

// webui/places/migration.js
var BACKUP_LIMIT = 64 * 1024 * 1024;
var actionNames = { new: "新建地点", bind: "绑定已有地点", skip: "跳过" };
var coverNames = { ready: "可迁入", valid: "可迁入", present: "可迁入", missing: "缺少图片", none: "无封面", invalid: "图片无效" };
var issueNames = { id: "ID 冲突", name: "同名", mapped: "已建立映射", sameId: "ID 冲突", sameName: "同名" };
var bytes = (size) => size >= 1024 ? `${(size / 1024).toLocaleString("zh-CN", { maximumFractionDigits: 1 })} KiB` : `${size ?? 0} B`;
var sourceIdentity = /^[^\u0000-\u001f\u007f/\\]{1,120}$/u;
function createMigrationView({ document: document2, places, snapshot, run, call, tell, render: redraw, refreshSnapshot, live }) {
  const { node: node2, row, note: note2, button: button2, field, option } = dom(document2);
  let file;
  let sourceId = "";
  let bundle;
  let preview;
  let review;
  let receipt;
  let useHome = false;
  let defaultStyle = "";
  let showRecovery = false;
  let recoveryRevision;
  const decisions = /* @__PURE__ */ new Map();
  function resetPreview() {
    bundle = void 0;
    preview = void 0;
    review = void 0;
    receipt = void 0;
    defaultStyle = "";
    useHome = false;
    decisions.clear();
  }
  function clearFile() {
    file = void 0;
    resetPreview();
    redraw();
  }
  function currentInputs() {
    return { bundle, sourceId: sourceId.trim(), ...defaultStyle.trim() ? { defaultStyle: defaultStyle.trim() } : {} };
  }
  async function inspect() {
    if (!file) {
      tell("请选择小世界导出的 JSON 文件。", true);
      return;
    }
    if (!sourceIdentity.test(sourceId.trim())) {
      tell("请为这个旧世界输入来源标识，例如「鱼的旧家」。", true);
      return;
    }
    await run(async () => {
      if (!file.size || file.size > BACKUP_LIMIT) throw new Error("请选择非空的小世界备份，最大 64 MiB。");
      let parsed;
      try {
        parsed = JSON.parse(await file.text());
      } catch {
        throw new Error("无法读取该文件，请选择小世界导出的 JSON 备份。");
      }
      if (parsed?.format !== "little-world" || parsed.version !== 1) throw new Error("请选择 little-world v1 导出文件。");
      if (!live()) return;
      const result = await call("previewImport", { bundle: parsed, sourceId: sourceId.trim() });
      if (!live()) return;
      resetPreview();
      bundle = parsed;
      preview = result;
      showRecovery = false;
      redraw();
      documentFocus("fpl-plan-heading");
    });
  }
  let focusTarget;
  function documentFocus(key) {
    if (focusTarget?.id === key) focusTarget.focus();
  }
  function sourceForm() {
    const picked = node2("input", { type: "file", accept: "application/json,.json", onchange: (event) => {
      file = event.currentTarget.files?.[0];
      resetPreview();
      redraw();
    } });
    const origin = node2("input", {
      value: sourceId,
      required: true,
      maxlength: 120,
      placeholder: "例如：鱼的旧家",
      oninput: (event) => {
        sourceId = event.currentTarget.value;
      }
    });
    return node2(
      "form",
      { class: "fpl-card fpl-stack", onsubmit: (event) => {
        event.preventDefault();
        void inspect();
      } },
      node2("h4", {}, "1. 选择旧备份"),
      field("小世界导出的 JSON", picked),
      file ? note2(`已选 ${file.name} · ${bytes(file.size)}`) : null,
      field("来源标识", origin, "同一个旧世界重复迁入时，填写同一个标识。不同旧世界分别命名，不填写文件路径。"),
      row(node2("button", { type: "submit", class: "fpl-primary" }, "检查备份并预览"), file ? button2("清除文件", clearFile) : null)
    );
  }
  function impactBlock(data) {
    const impact = data.impact;
    const messages = list2(impact).filter((item) => typeof item === "string");
    if (typeof impact === "string") messages.push(impact);
    if (impact && typeof impact === "object" && !Array.isArray(impact)) {
      const names = { activeTrip: "进行中行程", storyBindings: "故事绑定", memories: "回忆", references: "现有引用" };
      for (const [key, value] of Object.entries(impact)) {
        if (typeof value === "string" && value) messages.push(names[key] ? `${names[key]}：${value}` : value);
      }
    }
    return node2(
      "div",
      { class: "fpl-stack" },
      note2("已有故事引用、行程和回忆继续使用本地 ID。绑定并覆盖会更新地点基础内容，供之后的浏览和新行程使用。"),
      messages.length ? node2("ul", {}, messages.map((line2) => node2("li", {}, line2))) : null,
      list2(data.warnings).length ? node2("div", {}, node2("h4", {}, "校验提示"), node2("ul", {}, data.warnings.map((line2) => node2("li", {}, typeof line2 === "string" ? line2 : line2?.message || "请检查该条记录。")))) : null
    );
  }
  function recordFacts(item) {
    const primary = item.place ?? item;
    return node2(
      "div",
      { class: "fpl-stack" },
      note2([`源 ID：${item.sourceId}`, `封面：${coverNames[item.coverStatus] || item.coverStatus || "无封面"}${item.coverBytes ? `（${bytes(item.coverBytes)}）` : ""}`].join(" · ")),
      item.desc || primary.desc ? node2("p", { class: "fpl-wrap" }, item.desc || primary.desc) : null,
      note2(`有效画风：${item.effectiveStyle || primary.effectiveStyle || item.style || primary.style || "未设置"}（${styleDescription({ ...primary, style: item.style ?? primary.style, effectiveStyle: item.effectiveStyle ?? primary.effectiveStyle })}）`),
      item.legacyFunVenue ? note2(`旧 funVenue 提示：${item.legacyFunVenue}。请自行判断是否为同一地点。`) : null,
      item.existingTargetId ? note2(`已记录的本地映射：${places().find((p) => p.id === item.existingTargetId)?.name ?? item.existingTargetId}`) : null,
      list2(item.missingRelations).length ? note2(`关联目标缺失：${item.missingRelations.map((relation) => typeof relation === "string" ? relation : relation?.placeId ?? relation?.targetId).filter(Boolean).join("、")}`) : null,
      list2(item.conflicts).length ? node2("ul", {}, item.conflicts.map((conflict) => node2(
        "li",
        {},
        typeof conflict === "string" ? conflict : `${issueNames[conflict.type] || conflict.type || "冲突"}：${conflict.name || conflict.targetId || "请核对候选地点"}`
      ))) : null
    );
  }
  function decisionRow(item) {
    const saved = decisions.get(item.sourceId) ?? {};
    const action = node2("select", {}, option("", "选择处理方式"), ...Object.entries(actionNames).map(([key, label2]) => option(key, label2)));
    action.value = saved.action || "";
    const target = node2("select", {}, option("", "选择已有地点"), places().map((p) => option(p.id, `${p.name} (${p.id})`)));
    const policy = node2("select", {}, option("keep", "保留本地内容"), option("overwrite", "用旧备份覆盖基础内容"));
    const targetFields = node2("div", { class: "fpl-grid" }, field("接收地点", target), field("绑定处理", policy));
    if (saved.targetId) target.value = saved.targetId;
    policy.value = saved.policy || "keep";
    const update = () => {
      targetFields.hidden = action.value !== "bind";
      target.disabled = policy.disabled = targetFields.hidden;
      decisions.set(item.sourceId, { action: action.value, targetId: target.value, policy: policy.value });
    };
    [action, target, policy].forEach((control) => control.addEventListener("change", update));
    update();
    return node2("article", { class: "fpl-import-row fpl-stack" }, node2("h4", {}, item.name), recordFacts(item), field("处理方式", action), targetFields);
  }
  async function reviewPlan() {
    await run(async () => {
      const mappings = selectedMappings(list2(preview.items), decisions);
      const importedHome = mappings.find((entry) => entry.sourceId === preview.sourceHomeId);
      if (useHome && (!importedHome || importedHome.action === "skip" && !list2(preview.items).find((item) => item.sourceId === preview.sourceHomeId)?.existingTargetId)) {
        throw new Error("要迁入旧住所，请为这处地点选择新建、绑定或保留既有映射。");
      }
      if (!useHome && mappings.every((entry) => entry.action === "skip")) throw new Error("请至少选择一处要迁入的地点或选用可映射的旧住所。");
      const updated = await call("previewImport", { ...currentInputs(), mappings, useImportedHome: useHome });
      if (!live()) return;
      if (!updated.previewId) throw new Error("宿主未返回可确认的迁入预览。");
      review = { data: updated, mappings, useHome };
      redraw();
      documentFocus("fpl-review-heading");
    });
  }
  function choices() {
    const home = list2(preview.items).find((item) => item.sourceId === preview.sourceHomeId);
    const style = node2("textarea", { rows: 2, maxlength: 160, oninput: (event) => {
      defaultStyle = event.currentTarget.value;
    } }, defaultStyle);
    const homeChoice = node2("input", { type: "checkbox", checked: useHome, disabled: !home, onchange: (event) => {
      useHome = event.currentTarget.checked;
    } });
    focusTarget = node2("h4", { id: "fpl-plan-heading", tabindex: -1 }, "2. 逐项选择");
    return node2(
      "section",
      { class: "fpl-card fpl-stack" },
      focusTarget,
      note2(`little-world v1 · 来源 ${preview.sourceId || sourceId.trim()} · ${preview.placeCount ?? list2(preview.items).length} 处地点 · ${preview.coverCount ?? 0} 张封面（${bytes(preview.coverBytes)}）`),
      note2(`旧住所：${home?.name || "无可迁入的住所"}。本地住所：${places().find((place) => place.id === snapshot()?.homeId)?.name || "未设置"}。`),
      preview.alreadyImported ? note2("此来源已迁入过。请核对既有映射后选择处理方式。") : null,
      impactBlock(preview),
      list2(preview.items).map(decisionRow),
      node2("label", { class: "fpl-check" }, homeChoice, home ? `将「${home.name}」设为本地住所` : "此备份没有可选的住所"),
      field("从旧世界补录默认画风（可选）", style, "旧导出不包含全局画风。补录只用于所选旧地点的空白画风，不会更改从0开始的肥鱼大冒险的全局画风。"),
      row(button2("查看迁入结果预览", reviewPlan, { class: "fpl-primary" }), button2("更换备份", clearFile))
    );
  }
  async function commit() {
    const confirmed = review;
    if (!confirmed) return;
    await run(async () => {
      const result = await call("commitImport", { previewId: confirmed.data.previewId, mappings: confirmed.mappings, useImportedHome: confirmed.useHome });
      if (!live()) return;
      resetPreview();
      file = void 0;
      receipt = result;
      redraw();
      try {
        await refreshSnapshot();
      } catch {
        if (live()) tell("已收到迁入回执。刷新可重新读取地点和恢复点。", true);
        return;
      }
      if (live()) redraw();
    }, { write: true, onError: () => {
      review = void 0;
      redraw();
    } });
  }
  function describeChange(field2, value) {
    if (value == null || value === "" || Array.isArray(value) && !value.length) return "空";
    if (field2 === "cover") return "有封面";
    if (field2 === "coverFocus") return `${value.x}% × ${value.y}%`;
    if (Array.isArray(value)) return value.map((item) => typeof item === "string" ? item : `${places().find((place) => place.id === item.placeId)?.name ?? item.placeId}：${item.note}`).join("；");
    return String(value);
  }
  function fieldChanges(change) {
    const labels = { name: "名称", aliases: "别名", tags: "标签", kind: "分类", desc: "描写", style: "画风", scene: "场景名", relations: "关联", cover: "封面", coverFocus: "封面焦点" };
    const displayed = list2(change?.fields).filter((entry) => entry.changed || entry.authoritative && entry.incoming && JSON.stringify(entry.local) !== JSON.stringify(entry.incoming));
    return displayed.length ? node2("ul", {}, displayed.map((entry) => node2(
      "li",
      { class: "fpl-wrap" },
      `${labels[entry.field] || entry.field}：${describeChange(entry.field, entry.local)} → ${describeChange(entry.field, entry.result)}${entry.authoritative ? "（以娱乐场所为准）" : ""}`
    ))) : note2("基础内容保持原样。");
  }
  function reviewPanel() {
    const { data, mappings } = review;
    const proposed = data.proposed;
    const results = list2(proposed?.mappings);
    const resultFor = (mapping) => results.find((item) => item.sourceId === mapping.sourceId) ?? { ...mapping, result: mapping.action };
    const homeId = proposed?.homeId;
    const homeSource = list2(data.items).find((item) => item.sourceId === results.find((item2) => item2.targetId === homeId)?.sourceId);
    const approvedHome = places().find((place) => place.id === homeId)?.name ?? homeSource?.name ?? homeId;
    focusTarget = node2("h4", { id: "fpl-review-heading", tabindex: -1 }, "3. 核对并确认");
    const approve = node2("input", { type: "checkbox", onchange: (event) => {
      commitButton.disabled = !event.currentTarget.checked;
    } });
    const commitButton = button2("确认迁入", commit, { class: "fpl-primary", disabled: true });
    const counts = (kind) => mappings.filter((item) => resultFor(item).result === kind).length;
    return node2(
      "section",
      { class: "fpl-card fpl-stack" },
      focusTarget,
      node2("p", {}, `来源 ${data.sourceId || sourceId} · ${counts("new")} 处新建 · ${counts("bind")} 处绑定 · ${counts("skip")} 处跳过 · ${counts("existing")} 处沿用既有映射`),
      proposed?.duplicate ? note2("此方案与已处理的迁入一致。") : null,
      node2("ul", {}, mappings.map((mapping) => {
        const result = resultFor(mapping);
        const item = list2(data.items).find((entry) => entry.sourceId === mapping.sourceId);
        const change = list2(proposed?.changes).find((entry) => entry.sourceId === mapping.sourceId);
        const target = places().find((p) => p.id === result.targetId)?.name || result.targetId;
        const decision = result.result === "existing" ? `沿用已有映射「${target}」` : result.result === "bind" ? `${actionNames.bind}「${target}」 · ${mapping.policy === "overwrite" ? "覆盖可迁入的基础内容" : "保留本地值，仅补空白项"}` : actionNames[result.result];
        return node2("li", {}, `${item?.name ?? mapping.sourceId}：${decision}`, fieldChanges(change));
      })),
      note2(review.useHome ? `住所将设为「${approvedHome ?? preview.sourceHomeId}」。` : "保留本地住所。"),
      note2(defaultStyle.trim() ? `用「${defaultStyle.trim()}」补充所选旧地点的空白画风；保留本地全局画风设置。` : "未提供旧默认画风；保留本地全局画风设置。"),
      impactBlock({ ...data, warnings: proposed?.warnings ?? data.warnings }),
      node2("label", { class: "fpl-check" }, approve, "我已核对地点选择、住所和画风，确认写入从0开始的肥鱼大冒险。"),
      row(commitButton, button2("返回修改选择", () => {
        review = void 0;
        redraw();
        documentFocus("fpl-plan-heading");
      }))
    );
  }
  function recovery() {
    const current = snapshot();
    const pendingRead = receipt && Number.isSafeInteger(receipt.revision) && receipt.revision > (current?.revision ?? -1);
    const recoveryId = pendingRead ? receipt.recoveryId : current?.recoveryId;
    if (!recoveryId) return receipt?.recoveryId ? note2("该迁入恢复点已不可用，后续地点编辑不会被覆盖。") : null;
    async function restore() {
      await run(async () => {
        await call("restoreImport", { recoveryId, revision: recoveryRevision });
        if (!live()) return;
        receipt = void 0;
        showRecovery = false;
        resetPreview();
        await refreshSnapshot();
        if (live()) {
          redraw();
          tell("已恢复到迁入前的地点状态。");
        }
      }, { write: true, onError: () => {
        showRecovery = false;
        redraw();
      } });
    }
    return node2(
      "section",
      { class: "fpl-card fpl-stack" },
      node2("h4", {}, "迁入恢复点"),
      note2("可以恢复到该次迁入前的地点状态。若之后编辑过地点，宿主会阻止恢复以保留新编辑。"),
      showRecovery ? row(button2("确认恢复", restore, { class: "fpl-primary" }), button2("取消", () => {
        showRecovery = false;
        redraw();
      })) : row(button2("恢复到迁入前", () => {
        recoveryRevision = snapshot()?.revision;
        showRecovery = true;
        redraw();
      }))
    );
  }
  function migrationReceipt() {
    if (!receipt) return null;
    const records = list2(receipt.mappings);
    return node2(
      "section",
      { class: "fpl-card fpl-stack" },
      node2("h4", {}, receipt.duplicate ? "这份迁入已处理" : "迁入完成"),
      note2(records.length ? `已处理 ${records.length} 条地点映射。` : "状态已由从0开始的肥鱼大冒险保存。"),
      records.length ? node2("ul", {}, records.map((entry) => node2("li", {}, `${entry.sourceId}${entry.targetId ? ` → ${places().find((p) => p.id === entry.targetId)?.name ?? entry.targetId}` : ` · ${actionNames[entry.action] || "已处理"}`}`))) : null,
      list2(receipt.warnings).map((warning) => note2(typeof warning === "string" ? warning : warning?.message))
    );
  }
  function render() {
    focusTarget = void 0;
    return node2(
      "section",
      { class: "fpl-stack" },
      node2("h3", { tabindex: -1 }, "从鱼的小世界迁入"),
      note2("使用鱼的小世界导出的 little-world v1 文件。地点和封面会写入从0开始的肥鱼大冒险，旧世界仍保留原样。草稿、视图偏好和历史图片归档不在这份迁入范围内。"),
      migrationReceipt(),
      review ? reviewPanel() : preview ? choices() : sourceForm(),
      recovery()
    );
  }
  return { render };
}

// webui/places/styles.js
var STYLES2 = `
.fpl {
  --fpl-ink: var(--foreground, #211e24);
  --fpl-muted: var(--muted-foreground, #615c65);
  --fpl-card: var(--surface, #fbfbfb);
  --fpl-line: var(--border, #dedbe0);
  --fpl-accent: var(--accent, #087f5b);
  --fpl-strong: color-mix(in srgb, var(--fpl-ink) 58%, var(--fpl-accent));
  --fpl-primary: color-mix(in srgb, var(--fpl-accent) 60%, #000);
  --fpl-primary-ink: #fff;
  --fpl-soft: color-mix(in srgb, var(--fpl-accent) 7%, var(--fpl-card));
  --fpl-round: var(--fun-ui-radius, 12px);
  color: var(--fpl-ink);
  font: 14px/1.6 var(--sans, system-ui, "PingFang SC", "Microsoft YaHei", sans-serif);
  padding: 8px 4px 24px;
  overflow-wrap: anywhere;
}
.fpl * { box-sizing: border-box; }
.fpl h2, .fpl h3, .fpl h4, .fpl p { margin: 0; }
.fpl h2 { font-size: 20px; }
.fpl h3 { font-size: 17px; }
.fpl h4 { font-size: 14px; }
.fpl-header { border-bottom: 1px solid var(--fpl-line); padding-bottom: 12px; margin-bottom: 12px; }
.fpl-kicker { margin: 0 0 6px; font-size: 11px; letter-spacing: .14em; color: var(--fpl-muted); }
.fpl-header h2 { font-size: 30px; line-height: 1.35; letter-spacing: .05em; margin-bottom: 7px; }
.fpl-nav { margin-bottom: 14px; }
.fpl-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.fpl-stack { display: grid; gap: 12px; min-width: 0; }
.fpl-grid { display: grid; gap: 10px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr)); }
.fpl-card, .fpl-empty, .fpl-feedback:not(:empty) { border: 1px solid var(--fpl-line); border-radius: var(--fpl-round); padding: 13px; }
.fpl-card { background: var(--fpl-card); min-width: 0; }
.fpl-empty { border-style: dashed; background: var(--fpl-soft); }
.fpl-feedback:not(:empty) { margin-bottom: 12px; background: var(--fpl-soft); }
.fpl-feedback[role=alert] { border-color: var(--destructive, #ae4141); }
.fpl-muted { color: var(--fpl-muted); font-size: 12px; }
.fpl-wrap { white-space: pre-wrap; }
.fpl label.fpl-field { display: grid; gap: 4px; align-content: start; min-width: 0; font-weight: 600; }
.fpl .fpl-check { display: flex; align-items: start; gap: 7px; }
.fpl button, .fpl input:not([type=checkbox]), .fpl textarea, .fpl select {
  min-height: 34px;
  padding: 5px 9px;
  border: 1px solid var(--fpl-line);
  border-radius: var(--radius-sm, 6px);
  background: var(--fpl-card);
  color: var(--fpl-ink);
  font: inherit;
}
.fpl input:not([type=checkbox]), .fpl textarea, .fpl select { width: 100%; }
.fpl input[type=range], .fpl input[type=checkbox] { accent-color: var(--fpl-accent); }
.fpl textarea { resize: vertical; }
.fpl-paste textarea { min-height: 180px; font-family: ui-monospace, monospace; font-size: 13px; }
.fpl-tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--fpl-line); padding-bottom: 6px; }
.fpl .fpl-tabs [aria-selected=true] { background: var(--fpl-soft); border-color: var(--fpl-accent); font-weight: 600; }
.fpl-counter { justify-self: end; color: var(--fpl-muted); font-size: 12px; font-weight: 400; font-variant-numeric: tabular-nums; }
.fpl [aria-invalid=true] { border-color: var(--destructive, #ae4141); }
.fpl-field .fpl-error { font-size: 12px; font-weight: 400; }
.fpl-diff { border: 1px solid var(--fpl-line); border-radius: 8px; overflow: hidden; }
.fpl-diff summary, .fpl-diff h4 { padding: 8px 12px; background: var(--fpl-soft); }
.fpl-diff-field { border-top: 1px solid var(--fpl-line); }
.fpl-diff pre { margin: 0; padding: 8px 12px; white-space: pre-wrap; overflow-wrap: anywhere; font: 12px/1.7 ui-monospace, monospace; }
.fpl-diff-before { background: #ffebe9; color: #82071e; }
.fpl-diff-after { background: #dafbe1; color: #116329; }
.fpl .fpl-home-check { align-items: center; cursor: pointer; }
.fpl-home-check input { width: 18px; height: 18px; margin: 0; }
.fpl button { cursor: pointer; }
.fpl button:hover:not(:disabled), .fpl button[aria-current=page] { border-color: var(--fpl-accent); background: var(--fpl-soft); }
.fpl button.fpl-primary { background: var(--fpl-primary); border-color: var(--fpl-primary); color: var(--fpl-primary-ink); font-weight: 600; }
.fpl button.fpl-primary:hover:not(:disabled) { background: var(--fpl-primary); filter: brightness(1.08); }
.fpl button:disabled { opacity: .58; cursor: default; }
.fpl :is(button, input, select, textarea, a, summary):focus-visible { outline: 2px solid var(--fpl-accent); outline-offset: 2px; }
.fpl fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
.fpl legend { padding: 0; margin: 0 0 8px; font-weight: 650; }
.fpl .fpl-tile { width: 100%; height: 100%; padding: 13px; display: grid; align-content: start; gap: 6px; text-align: start; border-radius: var(--fpl-round); }
.fpl-tile .fpl-thumb { width: 100%; aspect-ratio: 16 / 9; margin-bottom: 6px; }
.fpl-create { max-width: 780px; }
.fpl-more { border: 1px solid var(--fpl-line); border-radius: var(--fpl-round); background: var(--fpl-card); }
.fpl-more>summary { padding: 14px 16px; color: var(--fpl-ink); font-weight: 600; }
.fpl-more[open] { display: grid; gap: 12px; padding-bottom: 12px; }
.fpl-more .fpl-formgroup { margin: 0 12px; background: var(--fpl-soft); }
.fpl-tile strong { font-size: 15px; }
.fpl-tile p { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.fpl-chip { border: 1px solid var(--fpl-line); background: var(--fpl-soft); border-radius: 999px; padding: 0 8px; font-size: 12px; }
.fpl-filters { display: flex; flex-wrap: wrap; gap: 6px; }
.fpl button.fpl-chip-toggle { min-height: 0; padding: 3px 11px; border-radius: 999px; font-size: 12px; line-height: 1.6; }
.fpl button.fpl-chip-toggle[aria-pressed="true"] { background: var(--fpl-accent); border-color: var(--fpl-accent); color: var(--accent-foreground, #fff); font-weight: 600; }
.fpl-cover { display: grid; place-items: center; overflow: hidden; border: 1px solid var(--fpl-line); border-radius: 8px; aspect-ratio: 16 / 7; background: var(--fpl-soft); }
.fpl-cover > img { width: 100%; height: 100%; min-width: 0; min-height: 0; object-fit: cover; }
.fpl-original { display: block; max-width: 100%; max-height: 60vh; object-fit: contain; margin: 8px auto 0; }
.fpl summary { cursor: pointer; color: var(--fpl-accent); }
.fpl ul { padding-left: 1.3em; margin: 0; }
.fpl .fpl-relation + .fpl-relation, .fpl .fpl-import-row + .fpl-import-row { border-top: 1px solid var(--fpl-line); padding-top: 12px; }
.fpl-artwork-grid { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); }
.fpl-artwork-card { display: grid; gap: 9px; align-content: start; }
.fpl-artwork-preview { display: grid; place-items: center; overflow: hidden; border: 1px solid var(--fpl-line); border-radius: 8px; aspect-ratio: 16 / 9; background: var(--fpl-soft); }
.fpl-artwork-preview > img { width: 100%; height: 100%; min-width: 0; min-height: 0; object-fit: cover; }
.fpl-artwork-card code { font-size: 11px; color: var(--fpl-muted); }
.fpl-notice { border: 1px solid var(--fpl-line); border-radius: 8px; padding: 8px 10px; background: var(--fpl-soft); }
.fpl-error { color: var(--destructive, #ae4141); }
@media (max-width: 420px) {
  .fpl { padding-inline: 0; }
  .fpl-card { padding: 10px; }
  .fpl-grid { grid-template-columns: 1fr; }
}

/* ── 地点册版式：左栏「我的地点册 / 整理与设置」+ 右侧封面列表 ── */
.fpl-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin: 4px 0 7px; }
.fpl-heading h2 { margin: 0; }
.fpl-shell { display: grid; grid-template-columns: 224px minmax(0, 1fr); gap: 26px; align-items: start; min-width: 0; }
.fpl-rail { min-width: 0; border-right: 1px solid var(--fpl-line); padding-right: 22px; }
.fpl-rail-group + .fpl-rail-group { border-top: 1px solid var(--fpl-line); margin-top: 18px; padding-top: 16px; }
.fpl-rail-title { margin: 0 0 8px; font-size: 10px; letter-spacing: .14em; font-weight: 600; color: var(--fpl-muted); }
.fpl-rail-list { display: grid; gap: 2px; min-width: 0; }
.fpl-rail-item { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; min-height: 34px; padding: 7px 12px; border: 1px solid transparent; border-radius: 7px; background: none; color: var(--fpl-ink); font-size: 12.5px; text-align: start; position: relative; }
.fpl button.fpl-rail-item { border-color: transparent; background: none; }
.fpl-rail-item:hover:not(:disabled) { background: var(--fpl-soft); }
.fpl-rail-item.on { background: var(--fpl-soft); color: var(--fpl-accent); font-weight: 600; }
.fpl-rail-item.on::before { content: ""; position: absolute; left: 0; top: 9px; bottom: 9px; width: 2px; border-radius: 2px; background: var(--fpl-accent); }
.fpl-rail-count { font-size: 11.5px; font-weight: 500; color: var(--fpl-muted); font-variant-numeric: tabular-nums; }
.fpl-rail-item.on .fpl-rail-count { color: var(--fpl-strong); }
.fpl-rail-label, .fpl-rail-count { color: var(--fpl-strong); }
.fpl-rail-set { display: block; width: 100%; min-height: 34px; padding: 7px 12px; border: 1px solid transparent; border-radius: 7px; background: none; color: var(--fpl-strong); font-size: 12px; text-align: start; }
.fpl button.fpl-rail-set { border-color: transparent; background: none; }
.fpl-rail-set:hover:not(:disabled) { background: var(--fpl-soft); color: var(--fpl-accent); }
.fpl-rail-set.on { background: var(--fpl-soft); color: var(--fpl-accent); font-weight: 600; }
.fpl-rail-refresh { margin-top: 8px; border-top: 1px dashed var(--fpl-line); border-radius: 0; padding-top: 10px; }
.fpl-pane { min-width: 0; }

.fpl-toolbar { display: flex; gap: 10px; margin-bottom: 14px; }
.fpl-search { display: flex; align-items: center; flex: 1; min-width: 0; }
.fpl-search input { width: 100%; min-width: 0; padding: 10px 12px; border: 1px solid var(--fpl-line); border-radius: 9px; background: var(--fpl-card); }
.fpl-toolbar select { flex: none; width: 132px; max-width: 100%; padding: 9px 10px; border: 1px solid var(--fpl-line); border-radius: 9px; background: var(--fpl-card); }
.fpl-panehead { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; margin-bottom: 10px; }
.fpl-pane-count { margin: 0; font-size: 11px; color: var(--fpl-muted); }
.fpl-viewtoggle { min-height: 0; padding: 4px 8px; border: 1px solid transparent; border-radius: 7px; background: none; color: var(--fpl-muted); font-size: 11.5px; }
.fpl button.fpl-viewtoggle { border-color: transparent; background: none; }
.fpl-viewtoggle:hover:not(:disabled) { border-color: var(--fpl-line); color: var(--fpl-accent); }
.fpl-viewtoggle[aria-pressed="true"] { border-color: color-mix(in srgb, var(--fpl-accent) 30%, var(--fpl-line)); background: var(--fpl-soft); color: var(--fpl-accent); }

.fpl-row-list { display: grid; border: 1px solid var(--fpl-line); border-radius: var(--fpl-round); overflow: hidden; background: var(--fpl-card); }
.fpl-listrow { display: grid; grid-template-columns: 112px minmax(0, 1fr) auto; gap: 16px; align-items: center; padding: 12px 16px; border-top: 1px solid var(--fpl-line); min-width: 0; }
.fpl-listrow:first-child { border-top: 0; }
.fpl-thumb { width: 112px; aspect-ratio: 5 / 3; border-radius: 8px; overflow: hidden; background: var(--fpl-soft); display: grid; place-items: center; }
.fpl-thumb img { width: 100%; height: 100%; min-width: 0; min-height: 0; object-fit: cover; }
.fpl-thumb-empty { font-size: 10px; color: var(--fpl-muted); }
.fpl-listrow-main { min-width: 0; display: grid; gap: 4px; }
.fpl-listrow-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.fpl-name { min-height: 0; padding: 0; border: 0; background: none; color: var(--fpl-ink); font-size: 14.5px; font-weight: 600; letter-spacing: .02em; text-align: start; border-radius: 4px; }
.fpl button.fpl-name { border-color: transparent; background: none; padding: 0; }
.fpl-name:hover:not(:disabled) { background: none; color: var(--fpl-accent); text-decoration: underline; }
.fpl-badge { display: inline-flex; align-items: center; padding: 2px 7px; border: 1px solid var(--fpl-line); border-radius: 5px; font-size: 10px; line-height: 1.6; white-space: nowrap; color: var(--fpl-muted); }
.fpl-badge.warm { border-color: color-mix(in srgb, #b4762f 30%, var(--fpl-line)); background: color-mix(in srgb, #b4762f 8%, var(--fpl-card)); color: color-mix(in srgb, #b4762f 70%, var(--fpl-ink)); }
.fpl-listrow-desc { margin: 0; font-size: 12px; line-height: 1.7; color: var(--fpl-muted); overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.fpl-listrow-meta { display: flex; gap: 12px; flex-wrap: wrap; font-size: 11px; color: var(--fpl-muted); }
.fpl-edit { align-self: center; white-space: nowrap; padding: 8px 14px; border: 1px solid var(--fpl-line); border-radius: 9px; background: var(--fpl-card); color: var(--fpl-ink); font-size: 12px; }
.fpl-edit:hover:not(:disabled) { border-color: var(--fpl-accent); background: var(--fpl-soft); color: var(--fpl-accent); }
.fpl-pane-hint { margin: 14px 0 0; font-size: 11px; color: var(--fpl-muted); }
.fpl [hidden] { display: none !important; }
.fpl-tile:hover { border-color: var(--fpl-accent); background: var(--fpl-soft); }

/* 编辑器：这些规则原先只在共享主题层里，地点册单独挂载时吃不到，挪到这里。 */
.fpl-editor { display: grid; gap: 20px; min-width: 0; }
@media (min-width: 900px) { .fpl-editor { grid-template-columns: 200px minmax(0, 1fr); align-items: start; } }
.fpl-editnav { display: grid; gap: 4px; align-content: start; min-width: 0; }
.fpl-editnav .fpl-editnav-cover { margin-bottom: 12px; }
.fpl-editnav button { text-align: start; width: 100%; border: 1px solid transparent; background: transparent; min-height: 38px; padding: 9px 12px; font-size: 12.5px; border-radius: var(--fpl-round); }
.fpl-editnav button[aria-current=page] { background: var(--fpl-soft); border-color: color-mix(in srgb, var(--fpl-accent) 30%, var(--fpl-line)); font-weight: 650; }
.fpl-editnav .fpl-step { color: var(--fpl-muted); margin-right: 10px; font-variant-numeric: tabular-nums; }
.fpl-savebar { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 18px; padding: 12px 16px; border: 1px solid var(--fpl-line); border-radius: var(--fpl-round); background: var(--fpl-card); }
.fpl-savebar-status { font-size: 11.5px; color: var(--fpl-muted); display: flex; align-items: center; gap: 7px; min-width: 0; }
.fpl-savebar-status[data-dirty=true] { color: var(--fpl-accent); font-weight: 600; }
.fpl-dirty-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; flex: none; }
.fpl-formgroup { border: 1px solid var(--fpl-line); border-radius: var(--fpl-round); padding: 16px; background: var(--fpl-card); min-width: 0; }
.fpl-grouphead { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; margin-bottom: 12px; }
.fpl-grouphead h4 { font-size: 14px; margin: 0; }
.fpl-grouphead small { font-size: 11px; color: var(--fpl-muted); }

@media (max-width: 760px) {
  .fpl-shell { display: block; }
  .fpl-rail { border: 0; padding: 0; margin: 0 0 14px; }
  .fpl-rail-group + .fpl-rail-group { border-top: 0; margin-top: 10px; padding-top: 0; }
  .fpl-rail-title { margin: 0 0 6px 2px; }
  .fpl-rail-list { display: flex; gap: 6px; flex-wrap: wrap; overflow: visible; padding: 0 0 3px; }
  .fpl-rail-filters { max-width: 100%; }
  .fpl-rail-item { flex: none; width: auto; min-height: 30px; gap: 6px; padding: 4px 11px; border: 1px solid var(--fpl-line); border-radius: 999px; background: var(--fpl-card); font-size: 12px; }
  .fpl-rail-item.on { border-color: color-mix(in srgb, var(--fpl-accent) 40%, var(--fpl-line)); }
  .fpl-rail-item.on::before { display: none; }
  .fpl-rail-set { flex: none; width: auto; min-height: 30px; padding: 4px 11px; border: 1px solid var(--fpl-line); border-radius: 999px; font-size: 11.5px; }
  .fpl-rail-refresh { margin: 0; border-top: 0; padding-top: 4px; }
  .fpl-toolbar { flex-wrap: wrap; margin-bottom: 12px; }
  .fpl-search { flex: 1 1 100%; }
  .fpl-toolbar select { width: 100%; }
  .fpl-editor { display: block; }
  .fpl-editnav { display: flex; gap: 6px; overflow-x: auto; margin-bottom: 16px; padding-bottom: 4px; scrollbar-width: none; }
  .fpl-editnav::-webkit-scrollbar { display: none; }
  .fpl-editnav button { width: auto; flex: none; white-space: nowrap; border-color: var(--fpl-line); }
  .fpl-editnav .fpl-editnav-cover, .fpl-editnav .fpl-editnav-meta { display: none; }
  .fpl-formgroup { padding: 14px; }
  .fpl-listrow { grid-template-columns: 84px minmax(0, 1fr); gap: 6px 12px; padding: 13px 14px; align-items: start; }
  .fpl-thumb { width: 84px; grid-row: 1 / span 3; }
  .fpl-edit { grid-column: 2; justify-self: start; padding: 6px 11px; font-size: 11.5px; }
  .fpl-header h2 { font-size: 22px; }
}
`;

// webui/places/webui.js
var split = (value) => [...new Set(value.split(/[\n，、,；;]+/u).map((item) => item.trim()).filter(Boolean))];
var MAX_IMAGE_BYTES3 = 8 * 1024 * 1024;
var placeBundle = (place) => ({ format: "little-world", version: 1, state: { version: 1, places: [place], homeId: null }, covers: {} });
function parsePlace(text2) {
  let parsed;
  try {
    parsed = JSON.parse(String(text2).replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("JSON 格式无效，请检查引号、逗号和括号。");
  }
  const imported = parsed?.format === "little-world" ? parsed.state?.places?.[0] : parsed?.place ?? parsed;
  if (!imported || typeof imported !== "object" || Array.isArray(imported) || typeof imported.name !== "string" || !imported.name.trim()) throw new Error("地点草稿缺少有效的地点名称（name）。");
  for (const key of ["desc", "scene", "kind", "crowd", "recommendedOutfit", "style"]) {
    if (imported[key] != null && typeof imported[key] !== "string") throw new Error(`地点字段 ${key} 必须是文本。`);
  }
  for (const key of ["aliases", "tags", "areas", "souvenirs", "photoSpots", "randomEvents"]) {
    if (imported[key] != null && (!Array.isArray(imported[key]) || imported[key].some((item) => typeof item !== "string"))) {
      throw new Error(`地点字段 ${key} 必须是文本数组。`);
    }
  }
  if (imported.food != null && (typeof imported.food !== "object" || Array.isArray(imported.food) || !["吃", "喝"].includes(imported.food.verb) || !Array.isArray(imported.food.items) || imported.food.items.some((item) => typeof item !== "string"))) throw new Error("地点字段 food 必须包含餐饮类型（吃 / 喝）与文本数组 items。");
  const fields = [
    "name",
    "aliases",
    "tags",
    "kind",
    "desc",
    "style",
    "scene",
    "relations",
    "hours",
    "crowd",
    "recommendedOutfit",
    "areas",
    "souvenirs",
    "photoSpots",
    "randomEvents",
    "food",
    "playable"
  ];
  return { ...Object.fromEntries(Object.entries(imported).filter(([key]) => fields.includes(key))), name: imported.name.trim() };
}
var kinds = { home: "家", around: "附近", frequent: "常去", travel: "旅行", venue: "娱乐场所", place: "普通地点" };
var kindLabel = (place) => place.kindLabel || kinds[place.kind] || place.kind || (place.playable ? "自填场所" : "普通地点");
var CATEGORY_GROUPS = [
  ["玩乐与热闹", ["amusement", "arcade", "ktv", "cinema", "con", "templefair", "market", "bathhouse", "thrift", "venue"]],
  ["自然与户外", ["zoo", "park", "nature"]],
  ["文化与展馆", ["aquarium", "museum", "library"]],
  ["吃喝与休息", ["food", "catcafe"]],
  ["故事地点", ["story"]],
  ["其他地点", ["__none__", "home", "around", "frequent", "travel", "place"]]
];
var categoryValue = (place) => place.kind || "__none__";
var RAIL_FILTERS = [
  ["", "全部地点"],
  ["playable", "可玩场所"],
  ["plain", "只是地点"],
  ["story", "故事地点"],
  ["mine", "我的地点"],
  ["home", "住所"]
];
var RAIL_SETTINGS = [
  ["settings", "住所与默认画风"],
  ["artwork", "本地插画"],
  ["migration", "从小世界迁入"]
];
var BROWSE_VIEWS = ["browse", "detail", "edit", "create", "cover"];
var PLACE_TEMPLATES = [
  ["居家小屋", {
    name: "我的小屋",
    kind: "home",
    desc: "暖灯照着木桌，柔软的沙发和书架让小屋安静舒适。",
    areas: ["客厅", "阅读角"],
    photoSpots: ["花瓶与书架"],
    souvenirs: ["手绘相片"],
    style: "温暖水彩"
  }],
  ["街角小店", {
    name: "我的小店",
    kind: "food",
    desc: "木质柜台摆着杯碟，玻璃花瓶映着柔和的光。",
    areas: ["咖啡吧", "手作展示区"],
    photoSpots: ["花饰橱窗"],
    souvenirs: ["手作杯垫"],
    food: { verb: "喝", items: ["咖啡", "茶"] },
    style: "清新水彩"
  }],
  ["户外去处", {
    name: "我的花园",
    kind: "park",
    desc: "草坪铺满阳光，花丛与树荫围着石凳。",
    areas: ["花圃", "草坪"],
    photoSpots: ["开花的树"],
    souvenirs: ["植物明信片"],
    style: "自然水彩"
  }]
];
var FILTER_CHIPS = [["open", "此刻营业中"], ["food", "能吃喝"], ["souvenirs", "有纪念品"], ["mine", "我的地点"]];
var chipMatch = (place, key, now) => {
  if (key === "open") return placeOpenNow(place, now);
  if (key === "food") return list2(place.food?.items).length > 0;
  if (key === "souvenirs") return list2(place.souvenirs).length > 0;
  return place.userPlace === true;
};
var quickMatch = (place, quick) => {
  switch (quick) {
    case "story":
      return place.storyBound === true;
    case "playable":
      return place.playable === true;
    case "plain":
      return place.playable !== true;
    case "mine":
      return place.userPlace === true;
    case "home":
      return place.isHome === true;
    default:
      return true;
  }
};
function mountPlaces(ctx) {
  const root = ctx.root;
  const document2 = root.ownerDocument;
  const { node: node2, row, note: note2, button: button2, field, option, chip } = dom(document2);
  const downloadBytes = (bytes2, filename, type = "application/octet-stream") => {
    if (typeof Blob !== "function" || !document2?.createElement) return false;
    const href = globalThis.URL?.createObjectURL?.(new Blob([bytes2], { type }));
    if (!href) return false;
    const link = document2.createElement("a");
    link.href = href;
    link.download = filename;
    link.click?.();
    globalThis.URL.revokeObjectURL?.(href);
    return true;
  };
  const placeCardBytes = (place) => {
    const bundle = placeBundle(place);
    return encodePngTextChunk(
      createCoverPng({ title: place.name, subtitle: "从0开始的肥鱼大冒险 · 地点卡" }),
      "cortico-fun-place",
      bytesToBase64(new TextEncoder().encode(JSON.stringify(bundle)))
    );
  };
  const section = node2("section", { class: "fpl", "aria-label": "地点册" });
  const feedback3 = node2("div", { class: "fpl-feedback", role: "status" });
  const railFilters = node2("div", { class: "fpl-rail-list fpl-rail-filters", role: "group", "aria-label": "地点筛选" });
  const railSettings = node2("div", { class: "fpl-rail-list" });
  const rail = node2(
    "aside",
    { class: "fpl-rail", "aria-label": "我的地点册" },
    node2("section", { class: "fpl-rail-group" }, node2("p", { class: "fpl-rail-title" }, "我的地点册"), railFilters),
    node2("section", { class: "fpl-rail-group" }, node2("p", { class: "fpl-rail-title" }, "整理与设置"), railSettings)
  );
  const main = node2("div", { class: "fpl-pane" });
  const shell2 = node2("div", { class: "fpl-shell" }, rail, main);
  const addPlace = button2("添加地点", () => {
    tell();
    go("create");
  }, { class: "fpl-primary" });
  const heading2 = node2("div", { class: "fpl-heading" }, node2("h2", {}, "把喜欢的地方，记在这里。"), addPlace);
  section.append(
    node2("style", {}, SHARED_CSS + STYLES2),
    node2(
      "header",
      { class: "fpl-header" },
      node2("p", { class: "fpl-kicker" }, "从0开始的肥鱼大冒险 · 把喜欢的地方，记在这里。"),
      heading2,
      note2("管理地点、游玩内容、封面与关联。")
    ),
    feedback3,
    shell2
  );
  root.replaceChildren(section);
  let snapshot;
  let view = "browse";
  let busy = false;
  let disposed = false;
  let focusAfterRender = false;
  let browseFilter = { text: "", kind: "", quick: "", chips: [] };
  let browseMode = ctx.memo?.get("fpl-browse-view", "list") === "grid" ? "grid" : "list";
  const coverCache = /* @__PURE__ */ new Map();
  let detailId;
  let detail;
  let editRevision;
  let createDraft;
  let image;
  let imageError;
  let confirmAction;
  let artworkBusy = "";
  let artworkNotice = "";
  let artworkError = "";
  const artworkFailed = /* @__PURE__ */ new Set();
  const artwork = createArtworkStore(ctx, () => {
    if (live() && view === "artwork") render();
  });
  const live = () => !disposed && !ctx.signal?.aborted;
  const places = () => list2(snapshot?.places);
  const find = (id) => places().find((place) => place.id === id);
  const isHome = (place) => Boolean(place && (place.isHome || snapshot?.homeId === place.id));
  const tell = (message = "", error = false) => {
    feedback3.setAttribute("role", error ? "alert" : "status");
    feedback3.textContent = message;
  };
  async function call(method, payload) {
    const response = await ctx.invoke(method, payload === void 0 ? [] : [payload]);
    if (response?.ok === false) throw new Error(response.error || "宿主拒绝了请求。");
    if (response?.ok !== true) throw new Error("宿主未返回有效结果。");
    return response;
  }
  function accept(result) {
    const next = result.snapshot ?? result;
    if (Array.isArray(next.places)) {
      snapshot = next;
      coverCache.clear();
    }
  }
  async function refreshSnapshot() {
    const result = await call("list");
    if (!Array.isArray((result.snapshot ?? result).places)) throw new Error("没有收到地点列表。");
    accept(result);
  }
  function lock(value) {
    busy = value;
    section.setAttribute("aria-busy", String(value));
    const controls = section.querySelectorAll("button, input, select, textarea");
    for (const control of controls) {
      if (value && !control.disabled) {
        control.disabled = true;
        control.dataset.fplLocked = "true";
      } else if (!value && control.dataset.fplLocked) {
        control.disabled = false;
        delete control.dataset.fplLocked;
      }
    }
  }
  async function run(operation, { write = false, onError } = {}) {
    if (busy || !live()) return;
    tell();
    lock(true);
    try {
      await operation();
    } catch (error) {
      if (!live()) return;
      if (write) {
        try {
          await refreshSnapshot();
        } catch {
        }
      }
      if (!live()) return;
      onError?.();
      tell(`${error?.message || "操作失败。"}${write ? " 请核对当前地点与恢复点，系统不会自动重试写入。" : ""}`, true);
    } finally {
      if (live()) lock(false);
    }
  }
  async function readDetail(id) {
    const result = await call("get", { id });
    if (!live()) return;
    detail = result.place;
    if (!detail) throw new Error("这处地点已找不到。");
    image = void 0;
    imageError = "";
    if (detail.cover) {
      try {
        const result2 = await call("cover", { id });
        if (hasSafeImage(result2.image?.dataUrl)) image = result2.image.dataUrl;
        else imageError = "封面文件暂不可用。";
      } catch {
        imageError = "封面暂时无法读取。";
      }
    }
  }
  function open(id) {
    void run(async () => {
      await readDetail(id);
      if (!live()) return;
      detailId = id;
      go("detail");
    });
  }
  async function submit(method, payload, message, onSuccess) {
    await run(async () => {
      const data = typeof payload === "function" ? await payload() : payload;
      if (!live()) return;
      const result = await call(method, { ...data, revision: editRevision ?? snapshot?.revision });
      if (!live()) return;
      accept(result);
      await onSuccess?.(result);
      if (!live()) return;
      tell(message);
    }, { write: true });
  }
  function go(next, draft) {
    if (!live()) return;
    view = next;
    createDraft = next === "create" ? draft : void 0;
    editRevision = ["edit", "create", "cover", "settings"].includes(next) ? snapshot?.revision : void 0;
    confirmAction = void 0;
    focusAfterRender = true;
    render();
  }
  function thumbnail(place) {
    const badges = [place.playable ? "可玩场所" : "只是地点", kindLabel(place)];
    if (isHome(place)) badges.unshift("住所");
    const thumb = node2(
      "div",
      { class: "fpl-thumb", "aria-hidden": "true" },
      node2("span", { class: "fpl-thumb-empty" }, place.cover ? "封面加载中" : "暂无封面")
    );
    const tile = node2(
      "button",
      { type: "button", class: "fpl-tile", onclick: () => open(place.id) },
      thumb,
      node2("strong", {}, place.name),
      row(badges.map((label2) => createBadge(label2, "neutral", document2))),
      place.desc ? note2(place.desc) : note2("还没有地点描写")
    );
    return { place, thumb, rowNode: tile };
  }
  function listRow(place) {
    const badges = [];
    if (isHome(place)) badges.push(["住所", ""]);
    if (place.storyBound) badges.push(["有故事", "warm"]);
    badges.push(place.playable ? ["可玩场所", ""] : ["只是地点", ""]);
    const meta = [
      kindLabel(place),
      `${place.hours?.open || "—"}–${place.hours?.close || "—"}`,
      place.style ? "有地点画风" : snapshot?.defaultStyle ? "使用默认画风" : "未设画风",
      list2(place.relations).length ? `${list2(place.relations).length} 条关联` : null
    ].filter(Boolean);
    const thumb = node2("div", { class: "fpl-thumb", "aria-hidden": "true" });
    thumb.append(node2("span", { class: "fpl-thumb-empty" }, place.cover ? "封面加载中" : "暂无封面"));
    const rowNode = node2(
      "article",
      { class: "fpl-listrow", "data-place-id": place.id },
      thumb,
      node2(
        "div",
        { class: "fpl-listrow-main" },
        node2(
          "div",
          { class: "fpl-listrow-head" },
          button2(place.name, () => open(place.id), { class: "fpl-name" }),
          ...badges.map(([text2, tone]) => createBadge(text2, tone || "neutral", document2))
        ),
        place.desc ? node2("p", { class: "fpl-listrow-desc" }, place.desc) : note2("还没有地点描写"),
        node2("div", { class: "fpl-listrow-meta" }, meta.map((item) => node2("span", {}, item)))
      ),
      button2("编辑地点", () => {
        detail = place;
        detailId = place.id;
        go("edit");
      }, { class: "fpl-edit" })
    );
    return { place, thumb, rowNode };
  }
  function hydrateCovers(rows) {
    const targets = rows.filter((entry) => entry.place.cover);
    if (!targets.length) return;
    const load = async ({ place, thumb }) => {
      let url = coverCache.get(place.id);
      if (url === void 0) {
        try {
          const result = await call("cover", { id: place.id });
          url = hasSafeImage(result.image?.dataUrl) ? result.image.dataUrl : null;
        } catch {
          url = null;
        }
        coverCache.set(place.id, url);
      }
      if (!live()) return;
      if (!url) {
        thumb.replaceChildren(node2("span", { class: "fpl-thumb-empty" }, "暂无封面"));
        return;
      }
      const picture = node2("img", { src: url, alt: `${place.name}的封面`, decoding: "async", loading: "lazy" });
      picture.addEventListener("error", () => {
        coverCache.delete(place.id);
        thumb.replaceChildren(node2("span", { class: "fpl-thumb-empty" }, "暂无封面"));
      }, { once: true });
      thumb.replaceChildren(picture);
    };
    for (const entry of targets.slice(0, 12)) void load(entry);
    const lazy = targets.slice(12);
    if (!lazy.length) return;
    const Observer = document2.defaultView?.IntersectionObserver;
    if (typeof Observer !== "function") {
      for (const entry of lazy) void load(entry);
      return;
    }
    const observer = new Observer((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        const found = lazy.find((item) => item.thumb === entry.target);
        if (found) void load(found);
      }
    });
    for (const entry of lazy) observer.observe(entry.thumb);
  }
  function browse() {
    const search = node2("input", { type: "search", value: browseFilter.text, placeholder: "搜索名称、别名或标签", "aria-label": "搜索地点" });
    const present2 = [...new Set(places().map(categoryValue))];
    const labelFor = (key) => {
      const place = places().find((item) => categoryValue(item) === key);
      return place ? kindLabel(place) : key === "__none__" ? "普通地点" : key;
    };
    const used = /* @__PURE__ */ new Set();
    const groups = [];
    for (const [label2, keys] of CATEGORY_GROUPS) {
      const entries = keys.filter((key) => present2.includes(key));
      if (!entries.length) continue;
      for (const key of entries) used.add(key);
      groups.push(node2("optgroup", { label: label2 }, entries.map((key) => option(key, labelFor(key)))));
    }
    const rest = present2.filter((key) => !used.has(key)).sort();
    if (rest.length) groups.push(node2("optgroup", { label: "其他地点" }, rest.map((key) => option(key, labelFor(key)))));
    const category = node2("select", { "aria-label": "按分类筛选" }, option("", "所有分类"), groups);
    category.value = browseFilter.kind;
    const listResults = node2("div", { class: "fpl-row-list" });
    const tileResults = node2("div", { class: "fpl-grid" });
    const count = node2("p", { class: "fpl-pane-count", role: "status" });
    const viewToggle = button2("列表视图", () => {
      browseMode = browseMode === "list" ? "grid" : "list";
      try {
        ctx.memo?.set("fpl-browse-view", browseMode);
      } catch {
      }
      display();
    }, { class: "fpl-viewtoggle", "aria-pressed": "false" });
    const importFile = node2("input", { type: "file", accept: ".json,.png,application/json,image/png", hidden: true, "aria-label": "导入地点 JSON 或 PNG 地点卡" });
    const importButton = button2("导入地点卡", () => importFile.click(), { class: "fpl-import" });
    const importPlace = async (input) => {
      const result = await call("create", { input, revision: snapshot?.revision });
      if (!live()) return;
      accept(result);
      tell(`已导入地点「${input.name}」。`);
      render();
    };
    const pasteText = node2("textarea", { rows: 8, "aria-label": "地点 JSON 或地点草稿", placeholder: '{ "name": "河畔书店", "desc": "窗边总有阳光。", "areas": ["阅读区"] }', spellcheck: "false" });
    const pasteEdit = node2(
      "div",
      { role: "tabpanel", id: "fpl-paste-edit", "aria-labelledby": "fpl-tab-edit" },
      field("地点 JSON 或地点草稿", pasteText, '支持 little-world 地点卡（取第一个地点）、单个地点对象或 { "place": { … } }。')
    );
    const pastePreview = node2("div", { class: "fpl-stack", role: "tabpanel", id: "fpl-paste-preview", "aria-labelledby": "fpl-tab-preview", "aria-live": "polite" });
    const showPasteTab = (preview) => {
      pasteEdit.hidden = preview;
      pastePreview.hidden = !preview;
      for (const [tab, selected] of [[editTab, !preview], [previewTab, preview]]) {
        tab.setAttribute("aria-selected", String(selected));
        tab.setAttribute("tabindex", selected ? "0" : "-1");
      }
      if (!preview) return;
      try {
        const draft = parsePlace(pasteText.value);
        const issues = placePreviewIssues(draft);
        pastePreview.replaceChildren(node2(
          "article",
          { class: "fpl-card fpl-stack" },
          node2("h4", {}, draft.name),
          note2(`分类：${kindLabel(draft)} · 可逛项目：${list2(draft.areas).length} 项`),
          note2(`餐饮项：${list2(draft.food?.items).join("、") || "无"}`),
          draft.desc ? note2(draft.desc) : null,
          issues.length ? node2(
            "div",
            { class: "fpl-error", role: "alert" },
            node2("p", {}, "校验提示："),
            node2("ul", {}, issues.map((issue) => node2("li", {}, issue)))
          ) : note2("未发现超长或方向词；保存时仍由后端最终校验。")
        ));
      } catch (error) {
        pastePreview.replaceChildren(node2("p", { class: "fpl-error", role: "alert" }, error.message));
      }
    };
    const editTab = button2("编辑", () => showPasteTab(false), { role: "tab", id: "fpl-tab-edit", "aria-controls": "fpl-paste-edit" });
    const previewTab = button2("预览", () => showPasteTab(true), { role: "tab", id: "fpl-tab-preview", "aria-controls": "fpl-paste-preview" });
    const pasteTabs = node2("div", { class: "fpl-tabs", role: "tablist", "aria-label": "粘贴导入模式" }, editTab, previewTab);
    pasteTabs.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const preview = event.key === "End" || event.key !== "Home" && previewTab.getAttribute("aria-selected") !== "true";
      showPasteTab(preview);
      (preview ? previewTab : editTab).focus();
    });
    showPasteTab(false);
    const pastePanel = node2(
      "section",
      { class: "fpl-card fpl-stack fpl-paste", "aria-label": "粘贴导入地点" },
      pasteTabs,
      pasteEdit,
      pastePreview,
      row(
        button2("直接导入", () => void run(() => importPlace(parsePlace(pasteText.value)), { write: true }), { class: "fpl-primary" }),
        button2("填入新建表单", () => void run(async () => {
          const draft = parsePlace(pasteText.value);
          go("create", draft);
          tell("已填入新建表单，微调后点击「添加地点」保存。");
        })),
        button2("取消粘贴", () => {
          pastePanel.hidden = true;
          pasteButton.setAttribute("aria-expanded", "false");
          pasteButton.focus();
        })
      )
    );
    pastePanel.hidden = true;
    const pasteButton = button2("粘贴导入", () => {
      pastePanel.hidden = !pastePanel.hidden;
      pasteButton.setAttribute("aria-expanded", String(!pastePanel.hidden));
      if (!pastePanel.hidden) {
        showPasteTab(false);
        pasteText.focus();
      }
    }, { class: "fpl-import", "aria-expanded": "false" });
    importFile.addEventListener("change", () => {
      const file = importFile.files?.[0];
      importFile.value = "";
      if (!file) return;
      void run(async () => {
        let text2;
        try {
          if (String(file.type).toLowerCase() === "image/png" || /\.png$/iu.test(file.name)) {
            const encoded = decodePngTextChunk(new Uint8Array(await file.arrayBuffer()), "cortico-fun-place");
            if (!encoded) throw new Error("这张 PNG 没有地点卡元数据。");
            text2 = new TextDecoder().decode(base64ToBytes(encoded));
          } else text2 = await file.text();
        } catch (error) {
          throw new Error(error?.message || "地点卡文件无法读取。");
        }
        await importPlace(parsePlace(text2));
      }, { write: true });
    });
    const paintView = () => {
      const grid = browseMode === "grid";
      viewToggle.textContent = grid ? "卡片视图" : "列表视图";
      viewToggle.setAttribute("aria-pressed", String(grid));
      listResults.hidden = grid;
      tileResults.hidden = !grid;
    };
    const display = () => {
      const query = browseFilter.text.trim().toLocaleLowerCase();
      const now = /* @__PURE__ */ new Date();
      const matches = places().filter((place) => quickMatch(place, browseFilter.quick) && browseFilter.chips.every((key) => chipMatch(place, key, now)) && (!browseFilter.kind || categoryValue(place) === browseFilter.kind) && (!query || [place.name, place.desc, ...list2(place.aliases), ...list2(place.tags)].some((text2) => String(text2 ?? "").toLocaleLowerCase().includes(query))));
      const filtered = browseFilter.quick || browseFilter.kind || browseFilter.text.trim() || browseFilter.chips.length;
      count.textContent = filtered ? `${matches.length} 处地点（共 ${places().length} 处）` : `${matches.length} 处地点 · 按分类浏览`;
      const empty = () => createEmptyState({
        doc: document2,
        title: "没有符合条件的地点。",
        description: filtered ? "试试清除筛选，或者把喜欢的新地方加进来。" : "从一处喜欢的地方开始，写下名字和一句介绍就好。",
        actionLabel: filtered ? "清除筛选" : "添加地点",
        onAction: () => {
          browseFilter = { text: "", kind: "", quick: "", chips: [] };
          go(filtered ? "browse" : "create");
        }
      });
      const rows = matches.map(browseMode === "grid" ? thumbnail : listRow);
      listResults.replaceChildren(...browseMode === "list" ? rows.length ? rows.map((entry) => entry.rowNode) : [empty()] : []);
      tileResults.replaceChildren(...browseMode === "grid" ? rows.length ? rows.map((entry) => entry.rowNode) : [empty()] : []);
      paintView();
      hydrateCovers(rows);
    };
    search.addEventListener("input", () => {
      browseFilter.text = search.value;
      display();
    });
    category.addEventListener("change", () => {
      browseFilter.kind = category.value;
      display();
    });
    const chips = node2("div", { class: "fpl-filters", role: "group", "aria-label": "快捷筛选" }, FILTER_CHIPS.map(([key, label2]) => {
      const toggle = button2(label2, () => {
        browseFilter.chips = browseFilter.chips.includes(key) ? browseFilter.chips.filter((item) => item !== key) : [...browseFilter.chips, key];
        toggle.setAttribute("aria-pressed", String(browseFilter.chips.includes(key)));
        display();
      }, { class: "fpl-chip-toggle", "aria-pressed": String(browseFilter.chips.includes(key)) });
      return toggle;
    }));
    display();
    return node2(
      "section",
      { class: "fpl-stack" },
      node2("div", { class: "fpl-toolbar" }, node2("label", { class: "fpl-search" }, search), category),
      chips,
      node2("div", { class: "fpl-panehead" }, count, viewToggle, importButton, pasteButton, importFile),
      pastePanel,
      listResults,
      tileResults,
      node2("p", { class: "fpl-pane-hint" }, "有「能逛的」就是可玩场所，留空也能作为地点保留。")
    );
  }
  function confirm(label2, message, action) {
    return button2(label2, () => {
      confirmAction = { label: label2, message, action };
      render();
      main.querySelector("[data-confirm]")?.focus();
    });
  }
  function confirmation() {
    if (!confirmAction) return null;
    const entry = confirmAction;
    return node2(
      "section",
      { class: "fpl-card fpl-stack", "aria-label": entry.label },
      node2("p", {}, entry.message),
      row(
        button2(`确认${entry.label}`, () => {
          confirmAction = void 0;
          render();
          void entry.action();
        }, { class: "fpl-primary", "data-confirm": "" }),
        button2("取消", () => {
          confirmAction = void 0;
          render();
          main.querySelector("h3")?.focus();
        })
      )
    );
  }
  function coverPreview(place) {
    const preview = node2("div", { class: "fpl-cover" });
    if (!image) {
      preview.append(note2(imageError || "没有封面 · 仍可阅读地点描写"));
      return preview;
    }
    const picture = node2("img", { src: image, alt: `${place.name}的封面`, decoding: "async" });
    const original = node2("details", {}, node2("summary", {}, "查看原图"), node2("img", { class: "fpl-original", src: image, loading: "lazy", alt: `${place.name}的完整封面` }));
    picture.style.objectPosition = `${place.coverFocus?.x ?? 50}% ${place.coverFocus?.y ?? 50}%`;
    picture.addEventListener("error", () => {
      preview.replaceChildren(note2("封面无法显示。"));
      original.remove();
    }, { once: true });
    preview.append(picture);
    return node2("div", { class: "fpl-stack" }, preview, original);
  }
  function coverEditor(place) {
    const file = node2("input", { type: "file", accept: "image/png,image/jpeg,image/gif,image/webp,.png,.jpg,.jpeg,.gif,.webp" });
    const focalX = node2("input", { type: "range", min: 0, max: 100, value: place.coverFocus?.x ?? 50 });
    const focalY = node2("input", { type: "range", min: 0, max: 100, value: place.coverFocus?.y ?? 50 });
    const readFocus = () => ({ x: Number(focalX.value), y: Number(focalY.value) });
    const focusStatus = note2("");
    const preview = coverPreview(place);
    const updatePreview = () => {
      const { x, y } = readFocus();
      focusStatus.textContent = `裁切焦点 ${x}% 横向，${y}% 纵向`;
      const cover = preview.querySelector("img");
      if (cover) cover.style.objectPosition = `${x}% ${y}%`;
    };
    focalX.addEventListener("input", updatePreview);
    focalY.addEventListener("input", updatePreview);
    updatePreview();
    const reload = async () => {
      await readDetail(place.id);
      if (live()) {
        editRevision = snapshot?.revision;
        render();
      }
    };
    const upload = button2(place.cover ? "替换封面" : "上传封面", () => {
      const chosen = file.files?.[0];
      if (!chosen) {
        tell("请选择要上传的封面图片。", true);
        return;
      }
      void submit("setCover", async () => ({ id: place.id, dataUrl: await pictureData(chosen, MAX_IMAGE_BYTES3, document2.defaultView?.FileReader), coverFocus: readFocus() }), "已保存封面。", reload);
    });
    return node2(
      "section",
      { class: "fpl-card fpl-stack" },
      node2("h4", {}, "编辑封面"),
      preview,
      field("选择图片", file, "PNG、JPEG、GIF 或 WebP，最大 8 MiB。"),
      node2("div", { class: "fpl-grid" }, field("水平焦点", focalX), field("垂直焦点", focalY)),
      focusStatus,
      row(
        upload,
        place.cover ? button2("保存焦点", () => submit("update", { id: place.id, patch: { coverFocus: readFocus() } }, "已保存封面焦点。", reload)) : null,
        place.coverFocus ? button2("重置焦点", () => submit("update", { id: place.id, patch: { coverFocus: null } }, "封面已恢复默认居中。", reload)) : null,
        place.cover ? confirm("清空封面", `清空「${place.name}」当前展示的封面？`, () => submit("clearCover", { id: place.id }, "已清空封面。", reload)) : null,
        button2("返回地点", () => go("detail"))
      )
    );
  }
  const CROWD_LABEL = { quiet: "人不多", normal: "人不算多", packed: "人很多" };
  function editorValues(place, controls) {
    if (!controls) {
      return {
        name: place?.name ?? "",
        aliases: list2(place?.aliases),
        tags: list2(place?.tags),
        desc: place?.desc ?? "",
        scene: place?.scene ?? "",
        kind: place?.kind ?? "",
        hours: place?.hours ?? null,
        crowd: place?.crowd ?? "normal",
        outfit: place?.recommendedOutfit ?? "",
        areas: list2(place?.areas),
        souvenirs: list2(place?.souvenirs),
        photoSpots: list2(place?.photoSpots),
        randomEvents: list2(place?.randomEvents),
        food: place?.food ?? null,
        style: place?.style ?? "",
        relations: list2(place?.relations)
      };
    }
    const {
      name,
      aliases,
      tags,
      desc,
      scene,
      kind,
      open: open2,
      close,
      crowd,
      outfit,
      areas,
      souvenirs,
      photoSpots,
      randomEvents,
      foodVerb,
      foodItems,
      style,
      relationRows
    } = controls;
    return {
      name: name.value.trim(),
      aliases: split(aliases.value),
      tags: split(tags.value),
      desc: desc.value.trim(),
      scene: scene.value.trim(),
      kind: kind.value.trim(),
      hours: { open: open2.value.trim(), close: close.value.trim() },
      crowd: crowd.value,
      outfit: outfit.value.trim(),
      areas: split(areas.value),
      souvenirs: split(souvenirs.value),
      photoSpots: split(photoSpots.value),
      randomEvents: split(randomEvents.value),
      food: foodVerb.value === "none" ? null : { verb: foodVerb.value, items: split(foodItems.value) },
      style: style.value.trim(),
      relations: relationRows.map(({ target, annotation }) => ({ placeId: target.value, note: annotation.value.trim() }))
    };
  }
  const lines = (value) => list2(value).join("\n");
  const GROUPS = [
    ["基础资料", "先说明这是一处什么样的地方。"],
    ["游玩内容", "开放时间、能逛的地方与收获都在这儿。"],
    ["画风与封面", "这一处看起来是什么样子。"],
    ["地点关联", "记录两处地点之间的联系。"]
  ];
  function detailSection(title, items) {
    return list2(items).length ? node2("div", { class: "fpl-stack" }, node2("h4", {}, title), node2("ul", { class: "fpl-list" }, items.map((item) => node2("li", {}, item)))) : null;
  }
  function describePlace(place) {
    const facts = [
      isHome(place) ? "住所" : "",
      place.playable ? "可玩场所" : "只是地点",
      kindLabel(place),
      place.overridden ? "改过预设" : ""
    ].filter(Boolean);
    const food = place.food && list2(place.food.items).length ? node2(
      "div",
      { class: "fpl-stack" },
      node2("h4", {}, place.food.verb === "喝" ? "能喝的" : "能吃的"),
      row(place.food.items.map(chip))
    ) : null;
    const diffValue = (value) => value == null ? "（未设置）" : typeof value === "string" ? value || "（空）" : JSON.stringify(value, null, 2);
    const diff = place.preset && place.overridden && Array.isArray(place.overrideDiff) && place.overrideDiff.length ? node2(
      "details",
      { class: "fpl-diff" },
      node2("summary", {}, "查看改动（Diff）"),
      place.overrideDiff.filter((entry) => entry && typeof entry === "object").map((entry) => node2(
        "section",
        { class: "fpl-diff-field" },
        node2("h4", {}, entry.label || entry.field || entry.key || "字段"),
        node2("pre", { class: "fpl-diff-before" }, `- 原预设：${diffValue(Object.hasOwn(entry, "before") ? entry.before : entry.original)}`),
        node2("pre", { class: "fpl-diff-after" }, `+ 我的修改：${diffValue(Object.hasOwn(entry, "after") ? entry.after : entry.current)}`)
      ))
    ) : null;
    return node2(
      "section",
      { class: "fpl-card fpl-stack" },
      row(node2("h3", { tabindex: -1 }, place.name), ...facts.map(chip)),
      coverPreview(place),
      node2("p", { class: "fpl-wrap" }, place.desc || "还没有地点描写。"),
      diff,
      node2(
        "div",
        { class: "fpl-stack" },
        note2(`开放时间：${place.hours?.open || "—"}–${place.hours?.close || "—"} · ${CROWD_LABEL[place.crowd] ?? "人不算多"}`),
        place.recommendedOutfit ? note2(`推荐穿搭：${place.recommendedOutfit}`) : null,
        place.scene ? note2(`场景名：${place.scene}`) : null,
        list2(place.aliases).length ? note2(`别名：${place.aliases.join("、")}`) : null,
        list2(place.tags).length ? row(place.tags.map(chip)) : null,
        node2("p", { class: "fpl-wrap" }, `有效画风：${place.effectiveStyle || place.style || "未设置"}`, place.effectiveStyle || place.style ? `（${styleDescription(place)}）` : ""),
        list2(place.relations).length ? node2("div", {}, node2("h4", {}, "地点关联"), node2("ul", {}, place.relations.map((relation) => node2("li", {}, `${find(relation.placeId)?.name ?? relation.placeId} · ${relation.note}`)))) : null,
        node2(
          "div",
          { class: "fpl-grid" },
          detailSection("能逛的", place.areas),
          detailSection("纪念品", place.souvenirs),
          detailSection("拍照点", place.photoSpots),
          detailSection("可能碰上的小事", place.randomEvents),
          food
        ),
        note2(`地点 ID：${place.id}`)
      ),
      row(
        button2("编辑地点", () => go("edit"), { class: "fpl-primary" }),
        button2("编辑封面", () => go("cover")),
        button2("导出地点卡 (PNG)", () => {
          if (!downloadBytes(placeCardBytes(place), `${place.id || "place-card"}.png`, "image/png")) tell("当前环境不支持下载 PNG 地点卡。", true);
        }),
        button2("导出 JSON", () => {
          const bytes2 = new TextEncoder().encode(JSON.stringify(placeBundle(place), null, 2));
          if (!downloadBytes(bytes2, `${place.name}.json`, "application/json;charset=utf-8")) tell("当前环境不支持下载 JSON。", true);
        }),
        isHome(place) ? confirm("取消住所", `取消把「${place.name}」设为住所？`, () => submit("setHome", { id: null }, "已取消住所。", () => {
          detail = find(place.id) ?? detail;
          render();
        })) : confirm("设为住所", `将「${place.name}」设为住所？当前出游位置会保持原样。`, () => submit("setHome", { id: place.id }, "已更新住所。", () => {
          detail = find(place.id) ?? detail;
          render();
        })),
        !place.preset ? confirm("删除这处", `删除「${place.name}」？它会从地点表里移除，历史行程与回忆不受影响。`, () => submit("remove", { id: place.id }, "已删除地点。", () => {
          detail = void 0;
          detailId = void 0;
          go("browse");
        })) : null,
        place.preset && place.overridden ? confirm("恢复预设", `把「${place.name}」恢复成预设？你改过的字段会丢掉。`, () => submit("reset", { id: place.id }, "已恢复预设。", async () => {
          await readDetail(place.id);
          render();
        })) : null,
        button2("返回浏览", () => go("browse"))
      )
    );
  }
  function editor(place, draft) {
    const locked = Boolean(place?.preset);
    const source = place ?? draft;
    const setHome = node2("input", { type: "checkbox", checked: false, "aria-label": "顺便设为住所" });
    const name = node2("input", { value: source?.name || "", required: true });
    const aliases = node2("input", { value: list2(source?.aliases).join("、") });
    const kind = node2("input", { value: source?.kind || "", placeholder: "例如：附近", maxlength: 40, ...locked ? { readonly: "" } : {} });
    const desc = node2("textarea", {
      rows: place ? 4 : 2,
      required: !place,
      placeholder: "例如：一间临河的小书店，窗边总有阳光。"
    }, source?.desc || "");
    const tags = node2("input", { value: list2(source?.tags).join("、") });
    const scene = node2("input", { value: source?.scene || "", maxlength: 40, ...locked ? { readonly: "" } : {} });
    const open2 = node2("input", { value: source?.hours?.open || "09:00", placeholder: "HH:MM", maxlength: 5 });
    const close = node2("input", { value: source?.hours?.close || "21:00", placeholder: "HH:MM", maxlength: 5 });
    const crowd = node2("select", {}, option("quiet", "人不多"), option("normal", "人不算多"), option("packed", "人很多"));
    crowd.value = source?.crowd ?? "normal";
    const outfit = node2("input", { value: source?.recommendedOutfit || "", maxlength: 40, placeholder: "可选，例如「外出外套」" });
    const areas = node2("textarea", { rows: 4, placeholder: "一行一处，至少一处才算能逛的场所" }, lines(source?.areas));
    const souvenirs = node2("textarea", { rows: 2, placeholder: "一行一样" }, lines(source?.souvenirs));
    const photoSpots = node2("textarea", { rows: 2, placeholder: "一行一处" }, lines(source?.photoSpots));
    const randomEvents = node2("textarea", { rows: 2, placeholder: "一行一条，可选" }, lines(source?.randomEvents));
    const foodVerb = node2("select", {}, option("none", "没有"), option("喝", "喝的"), option("吃", "吃的"));
    foodVerb.value = source?.food?.verb === "喝" ? "喝" : source?.food?.verb === "吃" ? "吃" : "none";
    const foodItems = node2("textarea", { rows: 2, placeholder: "品类名，一行一样；别写味道" }, lines(source?.food?.items));
    const style = node2("textarea", { rows: 2 }, source?.style || "");
    const validation = /* @__PURE__ */ new Map();
    const countedField = (label2, control, key, hint) => {
      const counter = node2("span", { class: "fpl-counter", id: `fpl-${key}-count` });
      const message = node2("span", { class: "fpl-error", id: `fpl-${key}-issues`, "aria-live": "polite" });
      control.setAttribute("aria-describedby", `fpl-${key}-count fpl-${key}-issues`);
      validation.set(key, { control, counter, message });
      return field(label2, [control, counter, message], hint);
    };
    const relations = node2("div", { class: "fpl-stack" });
    const relationRows = [];
    const addRelation = (existing) => {
      const target = node2("select", { required: true }, option("", "选择已登记的地点"), places().filter((item) => item.id !== place?.id).map((item) => option(item.id, `${item.name} (${item.id})`)));
      target.value = existing?.placeId ?? "";
      const annotation = node2("input", { value: existing?.note ?? "", required: true });
      const entry = { target, annotation };
      relationRows.push(entry);
      const line2 = node2(
        "div",
        { class: "fpl-relation fpl-stack" },
        node2("div", { class: "fpl-grid" }, field("关联地点", target), field("关联说明", annotation)),
        row(button2("移除这条关联", () => {
          relationRows.splice(relationRows.indexOf(entry), 1);
          line2.remove();
          addButton.focus();
        }))
      );
      relations.append(line2);
      return target;
    };
    const addButton = button2("添加地点关联", () => addRelation()?.focus(), { disabled: !places().some((item) => item.id !== place?.id) });
    for (const existing of list2(source?.relations)) addRelation(existing);
    let group = 0;
    const panels = [];
    const statusText = node2("span", {});
    const statusLine = node2("div", { class: "fpl-savebar-status" }, node2("span", { class: "fpl-dirty-dot" }), statusText);
    const nav = node2("nav", { class: "fpl-editnav", "aria-label": "编辑分组" });
    const headTitle = node2("h4", {});
    const headNote = node2("small", {});
    const body = node2("div", { class: "fpl-stack" }, node2("div", { class: "fpl-grouphead" }, headTitle, headNote));
    const more = node2("details", { class: "fpl-more" }, node2("summary", {}, "更多细节（可选）"));
    const savebar = node2("div", { class: "fpl-savebar" });
    const groupPanel = (index, ...content) => {
      const panel = node2("section", { class: "fpl-formgroup fpl-stack", "data-group": String(index) }, ...content);
      panels.push(panel);
      return panel;
    };
    const controls = () => ({
      name,
      aliases,
      tags,
      desc,
      scene,
      kind,
      open: open2,
      close,
      crowd,
      outfit,
      areas,
      souvenirs,
      photoSpots,
      randomEvents,
      foodVerb,
      foodItems,
      style,
      relationRows
    });
    const initial = JSON.stringify(editorValues(place, controls()));
    const dirty = () => setHome.checked || JSON.stringify(editorValues(place, controls())) !== initial;
    function paint() {
      for (const [index, panel] of panels.entries()) panel.hidden = Boolean(place) && index !== group;
      headTitle.textContent = GROUPS[group][0];
      headNote.textContent = GROUPS[group][1];
      statusText.textContent = dirty() ? "有未保存的修改" : "还没有改动";
      statusLine.setAttribute("data-dirty", String(dirty()));
      for (const [key, { control, counter, message }] of validation) {
        counter.textContent = `${Array.from(control.value).length} / ${PLACE_LIMITS[key]}`;
        const issues = placeTextIssues(control.value, key);
        message.textContent = issues.join("；");
        control.setAttribute("aria-invalid", String(issues.length > 0));
      }
    }
    nav.append(...GROUPS.map(([label2], index) => button2(`${index + 1}. ${label2}`, () => {
      group = index;
      paint();
    }, { "aria-current": group === index ? "page" : null })));
    const form = node2("form", { class: "fpl-stack", onsubmit: (event) => {
      event.preventDefault();
      const relationValues = relationRows.map(({ target, annotation }) => ({ placeId: target.value, note: annotation.value.trim() }));
      if (!name.value.trim() || !place && !desc.value.trim() || relationValues.some((rel) => !rel.note || !rel.placeId)) {
        group = name.value.trim() ? 3 : 0;
        paint();
        if (!place) more.open = true;
        tell("请补全地点名称、一句话介绍和已添加的关联说明。", true);
        return;
      }
      if (new Set(relationValues.map((item) => item.placeId)).size !== relationValues.length) {
        group = 3;
        paint();
        if (!place) more.open = true;
        tell("请为每个关联地点保留一条说明。", true);
        return;
      }
      const venue = {
        name: name.value.trim(),
        aliases: split(aliases.value),
        tags: split(tags.value),
        desc: desc.value.trim(),
        scene: scene.value.trim(),
        hours: { open: open2.value.trim(), close: close.value.trim() },
        crowd: crowd.value,
        recommendedOutfit: outfit.value.trim(),
        areas: split(areas.value),
        souvenirs: split(souvenirs.value),
        photoSpots: split(photoSpots.value),
        randomEvents: split(randomEvents.value),
        food: foodVerb.value === "none" ? null : { verb: foodVerb.value, items: split(foodItems.value) }
      };
      if (!locked) venue.kind = kind.value.trim();
      const values = { venue, style: style.value.trim(), relations: relationValues };
      const makeHome = !place && setHome.checked;
      void submit(
        place ? "update" : "create",
        place ? { id: place.id, patch: values } : { input: { ...venue, style: values.style, relations: values.relations } },
        place ? "已保存地点。" : makeHome ? "已添加地点并设为住所。" : "已添加地点。",
        async (result) => {
          const id = place?.id ?? result.place?.id ?? result.id;
          if (!id) {
            go("browse");
            return;
          }
          let homeError;
          if (makeHome) {
            try {
              accept(await call("setHome", { id, revision: snapshot?.revision }));
            } catch (error) {
              homeError = new Error(`地点已添加，但设为住所失败：${error?.message || "请稍后在详情页重试。"}`);
            }
          }
          await readDetail(id);
          if (live()) {
            detailId = id;
            go("detail");
          }
          if (homeError) throw homeError;
        }
      );
    } });
    body.append(
      groupPanel(
        0,
        node2("div", { class: "fpl-grid" }, place ? countedField("名字", name, "name") : null, field("别名", aliases, "用顿号或逗号分隔。"), field("分类", kind, locked ? "预设分类由内置定义决定。" : null), field("标签", tags, "用顿号或逗号分隔。")),
        place ? countedField("描写", desc, "desc", "只写空间与陈设，别写她在干什么。") : null,
        field("场景名（可选）", scene, locked ? "预设的场景名由内置素材决定。" : "素材库里的正名；不知道就留空。"),
        locked ? note2("这是预设地点：改名、描写、时间、能逛的、纪念品这些会存成覆盖层，预设本身不动；分类和场景名由内置定义决定。") : null
      ),
      groupPanel(
        1,
        node2("div", { class: "fpl-grid" }, field("开门时间", open2, "HH:MM"), field("关门时间", close, "HH:MM"), field("人多不多", crowd), field("推荐穿搭", outfit)),
        field("能逛的", areas, "一行一处。至少一处才算可玩场所；留空就是地图上的一个点。"),
        node2("div", { class: "fpl-grid" }, field("纪念品", souvenirs), field("拍照点", photoSpots)),
        field("可能碰上的小事", randomEvents),
        node2("div", { class: "fpl-grid" }, field("能吃能喝", foodVerb), field("能吃能喝的品类", foodItems, "只写品类名，味道归「鱼的每一天」。"))
      ),
      groupPanel(
        2,
        countedField("地点画风", style, "style", "留空时使用全局默认画风。画风更新后，封面仍使用已保存的图片。"),
        note2("封面在浏览列表里打开一处地点后点「编辑封面」上传；这里只改画风。")
      ),
      groupPanel(
        3,
        note2("以文字记录两处地点的联系，不生成路线或距离。"),
        relations,
        row(addButton)
      )
    );
    if (!place) {
      for (const panel of panels) {
        panel.remove();
        more.append(panel);
      }
      body.replaceChildren(node2(
        "section",
        { class: "fpl-formgroup fpl-stack" },
        countedField("地点名称（必填）", name, "name"),
        countedField("一句话介绍（必填）", desc, "desc", "写写这里的空间与陈设。")
      ), more);
      form.addEventListener("invalid", () => {
        more.open = true;
      }, true);
    }
    for (const control of [name, aliases, tags, desc, scene, kind, open2, close, crowd, outfit, areas, souvenirs, photoSpots, randomEvents, foodVerb, foodItems, style, setHome]) {
      control.addEventListener?.("input", paint);
      control.addEventListener?.("change", paint);
    }
    savebar.append(
      statusLine,
      !place ? node2("label", { class: "fpl-check fpl-home-check" }, setHome, "顺便设为住所") : null,
      row(
        node2("button", { type: "submit", class: "fpl-primary" }, place ? "保存地点" : "添加地点"),
        place?.preset && place.overridden ? button2("恢复预设", () => confirm("恢复预设", `把「${place.name}」恢复成预设？你改过的字段会丢掉。`, () => submit("reset", { id: place.id }, "已恢复预设。", async () => {
          await readDetail(place.id);
          render();
        }))) : null,
        !place?.preset && place ? button2("删除这处", () => confirm("删除这处", `删除「${place.name}」？它会从地点表里移除，历史行程与回忆不受影响。`, () => submit("remove", { id: place.id }, "已删除地点。", () => {
          detail = void 0;
          detailId = void 0;
          go("browse");
        }))) : null,
        button2("取消编辑", () => go(place ? "detail" : "browse"))
      )
    );
    if (!place) {
      const templateConfirm = node2("div", { class: "fpl-notice fpl-stack", role: "status" });
      templateConfirm.hidden = true;
      const applyTemplate = (draft2) => {
        for (const [key, control] of Object.entries({ name, aliases, tags, desc, scene, kind, crowd, areas, souvenirs, photoSpots, randomEvents, style })) {
          const value = draft2[key] ?? (key === "crowd" ? "normal" : "");
          control.value = Array.isArray(value) ? value.join("\n") : value;
        }
        open2.value = "09:00";
        close.value = "21:00";
        outfit.value = "";
        foodVerb.value = draft2.food?.verb ?? "none";
        foodItems.value = lines(draft2.food?.items);
        relationRows.splice(0);
        relations.replaceChildren();
        setHome.checked = false;
        templateConfirm.hidden = true;
        paint();
        name.focus();
      };
      const templates = node2(
        "section",
        { class: "fpl-card fpl-stack", "aria-label": "地点模板" },
        node2("h4", {}, "地点模板"),
        note2("填入可修改的骨架，检查后再保存。"),
        row(PLACE_TEMPLATES.map(([label2, draft2]) => {
          const pick = button2(label2, () => {
            if (!dirty()) {
              applyTemplate(draft2);
              return;
            }
            templateConfirm.hidden = false;
            const apply = button2("确认使用模板", () => applyTemplate(draft2), { class: "fpl-primary" });
            templateConfirm.replaceChildren(
              node2("p", {}, `当前表单有未保存的修改。使用「${label2}」将替换表单内容。`),
              row(apply, button2("保留当前内容", () => {
                templateConfirm.hidden = true;
                pick.focus();
              }))
            );
            apply.focus();
          });
          return pick;
        })),
        templateConfirm
      );
      form.append(templates);
    }
    form.append(body, savebar);
    const wrapper = node2(
      "div",
      { class: place ? "fpl-editor" : "fpl-create fpl-stack" },
      node2(
        "div",
        { class: "fpl-stack" },
        node2(
          "div",
          { class: "fpl-editnav-meta" },
          node2("h3", { tabindex: -1 }, place ? `编辑地点：${place.name}` : "添加地点"),
          note2(place ? `${place.preset ? "预设地点" : "自己的地点"} · ${place.playable ? "可玩场所" : "只是地点"}` : "先记下名字和一句介绍。想带她来逛，再到「更多细节」填写「能逛的」。"),
          place?.preset ? note2("改的是覆盖层：只存你真改过的字段，预设本身不动；分类和场景名由内置定义决定。") : null
        ),
        place ? nav : null
      ),
      form
    );
    paint();
    return wrapper;
  }
  async function importArtwork(slot, input) {
    const picked = input.files?.[0];
    if (!picked || artworkBusy) return;
    artworkBusy = slot.id;
    artworkError = "";
    artworkNotice = "";
    render();
    try {
      const result = await artwork.import(slot.id, picked);
      if (!live()) return;
      artworkFailed.delete(slot.id);
      artworkNotice = result?.persistent ? "插画已应用，并保存在这台浏览器里。" : "插画已应用；这个浏览器不允许长期保存，刷新后会没有。";
    } catch (error) {
      if (!live()) return;
      artworkError = error?.message || "图片导入失败。";
    } finally {
      artworkBusy = "";
      if (live()) render();
    }
  }
  function artworkView() {
    const slots = RESOURCE_SLOTS.filter((slot) => slot.id !== "creek-letter-ending");
    const cards = slots.map((slot) => {
      const saved = artwork.get(slot.id);
      const failed = artworkFailed.has(slot.id);
      const hasArt = Boolean(saved || failed);
      const file = node2("input", { type: "file", accept: "image/png,image/jpeg,image/webp", hidden: true, "aria-label": `导入${slot.title}插画` });
      file.addEventListener("change", () => void importArtwork(slot, file));
      const preview = node2("div", { class: "fpl-artwork-preview" });
      if (saved) {
        const picture = node2("img", { src: saved, alt: `${slot.title}的本地插画`, decoding: "async" });
        picture.addEventListener("error", () => {
          artwork.markFailed(slot.id);
          artworkFailed.add(slot.id);
          artworkError = "这张图没能显示，已回到示意场景。";
          if (live()) render();
        }, { once: true });
        preview.append(picture);
      } else {
        preview.append(node2("p", { class: "fpl-muted" }, failed ? "图片未能加载 · 默认示意场景" : "默认示意场景"));
      }
      return node2(
        "section",
        { class: "fpl-card fpl-artwork-card" },
        node2("div", {}, node2("h4", {}, slot.title), node2("p", { class: "fpl-muted" }, slot.description)),
        preview,
        node2("code", {}, `story-artwork-v1:${slot.id}`),
        row(
          button2(artworkBusy === slot.id ? "正在读取…" : saved ? "换一张本地图" : "选择本地图", () => file.click(), { disabled: Boolean(artworkBusy) }),
          hasArt ? button2("恢复示意", () => {
            artwork.clear(slot.id);
            artworkFailed.delete(slot.id);
            artworkError = "";
            artworkNotice = "已恢复示意场景。";
            render();
          }) : null
        ),
        file
      );
    });
    return node2(
      "section",
      { class: "fpl-stack" },
      node2("h3", { tabindex: -1 }, "本地插画"),
      note2("只存在这台浏览器里，不上传；换浏览器或清缓存会没有。导入后回到这里、或重新进一次出游面板就能看到。"),
      artworkNotice ? node2("p", { class: "fpl-notice", role: "status" }, artworkNotice) : null,
      artworkError ? node2("p", { class: "fpl-error", role: "alert" }, artworkError) : null,
      node2("div", { class: "fpl-artwork-grid" }, cards),
      node2(
        "section",
        { class: "fpl-card fpl-stack" },
        node2("h4", {}, "关于本地插画"),
        node2("p", {}, "仅接受 PNG、JPEG、WebP，每张不超过 2 MB、1600 万像素；会检查文件类型与内容，不接受 SVG。图片不会上传，请只导入你有权使用的素材。"),
        note2("清理浏览器数据可能移除插画；图片加载失败时会回到文字与示意场景，操作入口照常保留。")
      )
    );
  }
  function settings() {
    editRevision = snapshot.revision;
    const style = node2("textarea", { rows: 3 }, snapshot.defaultStyle || "");
    const home = find(snapshot.homeId);
    const overridden = places().filter((place) => place.overridden).length;
    const card = node2(
      "section",
      { class: "fpl-card fpl-stack" },
      node2("h3", { tabindex: -1 }, "住所与画风"),
      node2("p", {}, `当前住所：${home?.name ?? "未设置"}`),
      note2("打开一个地点即可设置住所。故事首页会展示住所，出游位置单独记录。"),
      node2(
        "form",
        { class: "fpl-stack", onsubmit: (event) => {
          event.preventDefault();
          void submit("setDefaultStyle", { style: style.value.trim() }, "已保存默认画风。", render);
        } },
        field("全局默认画风", style, "仅在地点画风留空时使用。清空后保存即可移除默认画风。"),
        row(node2("button", { type: "submit", class: "fpl-primary" }, "保存默认画风"))
      )
    );
    if (!overridden) return card;
    return node2(
      "div",
      { class: "fpl-stack" },
      card,
      node2(
        "section",
        { class: "fpl-card fpl-stack" },
        node2("h4", {}, "预设地点"),
        note2(`有 ${overridden} 处预设被改过。打开那一处可以单独恢复；也可以一次全部恢复。`),
        row(confirm(
          `恢复全部预设（${overridden} 处）`,
          "把所有改过的预设恢复成插件自带的版本？你自己加的地点不受影响。",
          () => submit("resetAll", {}, "已恢复全部预设。", render)
        ))
      )
    );
  }
  const migration = createMigrationView({ document: document2, places, snapshot: () => snapshot, run, call, tell, render, refreshSnapshot, live });
  function railButton(label2, count, active, onclick) {
    return node2(
      "button",
      { type: "button", class: `fpl-rail-item${active ? " on" : ""}`, "aria-current": active ? "true" : null, onclick },
      node2("span", { class: "fpl-rail-label" }, label2),
      node2("b", { class: "fpl-rail-count" }, String(count))
    );
  }
  function renderRail() {
    const browsing = BROWSE_VIEWS.includes(view);
    const counts = new Map(RAIL_FILTERS.map(([key]) => [key, snapshot ? places().filter((place) => quickMatch(place, key)).length : "—"]));
    railFilters.replaceChildren(...RAIL_FILTERS.map(([key, label2]) => railButton(
      label2,
      counts.get(key),
      browsing && browseFilter.quick === key,
      () => {
        tell();
        browseFilter.quick = key;
        go("browse");
      }
    )));
    railSettings.replaceChildren(
      ...RAIL_SETTINGS.map(([id, label2]) => node2("button", {
        type: "button",
        class: `fpl-rail-set${view === id ? " on" : ""}`,
        "aria-current": view === id ? "true" : null,
        onclick: () => {
          tell();
          go(id);
        }
      }, label2)),
      node2("button", { type: "button", class: "fpl-rail-set fpl-rail-refresh", onclick: () => void refresh() }, "刷新")
    );
  }
  function render() {
    if (!live()) return;
    renderRail();
    addPlace.hidden = !BROWSE_VIEWS.includes(view);
    let contents;
    if (!snapshot) contents = node2("p", { class: "fpl-empty" }, "正在读取地点库…");
    else if (view === "settings") contents = settings();
    else if (view === "artwork") contents = artworkView();
    else if (view === "migration") contents = migration.render();
    else if (view === "create") contents = editor(void 0, createDraft);
    else if (view === "edit" && detail) contents = editor(detail);
    else if (view === "cover" && detail) contents = coverEditor(detail);
    else if (view === "detail" && detail) contents = describePlace(detail);
    else contents = browse();
    const pending = confirmation();
    main.replaceChildren(...pending ? [pending, contents] : [contents]);
    if (busy) lock(true);
    if (focusAfterRender) {
      focusAfterRender = false;
      main.querySelector("h3")?.focus();
    }
  }
  async function refresh() {
    await run(async () => {
      await refreshSnapshot();
      if (!live()) return;
      if (detailId && view === "detail") {
        if (find(detailId)) await readDetail(detailId);
        else {
          detail = void 0;
          detailId = void 0;
          view = "browse";
        }
      }
      if (live() && !["create", "edit", "cover"].includes(view)) render();
    }, { onError: () => {
      if (!snapshot) main.replaceChildren(node2("p", { class: "fpl-empty" }, "暂时读不到地点库，请刷新重试。"));
    } });
  }
  function dispose() {
    disposed = true;
    ctx.signal?.removeEventListener("abort", dispose);
    if (section.parentNode === root) section.remove();
  }
  ctx.signal?.addEventListener("abort", dispose, { once: true });
  render();
  void refresh();
  return { refresh, dispose };
}

// webui/webui.js
var CSS2 = `
.fun{--f-line:var(--border,#e3e4e3);--f-ink:var(--foreground,#1b1a1e);--f-dim:var(--muted-foreground,#5c5c60);--f-card:var(--surface,#fbfbfb);--f-soft:color-mix(in srgb,var(--surface,#fbfbfb) 92%,var(--foreground,#1b1a1e));--f-accent:var(--accent,#00a870);--f-warm:#e0862f;--f-mint:#00a870;--f-link:color-mix(in srgb,var(--f-accent) 58%,var(--f-ink));--f-status-open:color-mix(in srgb,var(--f-accent) 68%,var(--f-ink));--f-status-out:color-mix(in srgb,#a45d1b 68%,var(--f-ink));font:13px/1.6 var(--sans,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif);color:var(--f-ink);padding:4px 2px 24px}
.fun *{box-sizing:border-box}
.fun-panel-tabs{display:flex;align-items:center;gap:8px;border-bottom:1px solid var(--border,#e3e4e3);margin:0 0 22px;padding:8px 2px;overflow-x:auto;scrollbar-width:thin}
 .fun-panel-tabs button{flex:0 0 auto;min-height:38px;padding:6px 13px;border:0;border-bottom:3px solid transparent;border-radius:0;background:transparent;color:var(--muted-foreground,#5c5c60);font:600 13px/1.4 var(--sans,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif);cursor:pointer;white-space:nowrap}
 .fun-panel-tabs button:hover{color:var(--foreground,#1b1a1e);background:color-mix(in srgb,var(--accent,#00a870) 8%,transparent)}
 .fun-panel-tabs button[aria-selected="true"]{color:var(--foreground,#1b1a1e);border-bottom-color:var(--accent,#00a870);background:color-mix(in srgb,var(--accent,#00a870) 10%,transparent);font-weight:700}
 .fun-panel-tabs button:focus-visible{outline:2px solid var(--accent,#00a870);outline-offset:-2px}
.fun-onboarding{margin:6px 0 22px;border:1px solid var(--fun-ui-border);border-radius:12px;background:var(--fun-ui-surface)}
.fun-onboarding>summary{padding:12px 16px;cursor:pointer;font-weight:650}
.fun-onboarding>summary:focus-visible{outline:2px solid var(--fun-ui-accent);outline-offset:2px}
.fun-onboarding .fun-ui-card{border:0;background:transparent;padding:0 16px 16px}
.fun-onboarding a{text-decoration:none;min-height:36px}
.fun-onboarding .fun-ui-card-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.fun-outing-controls{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:16px;padding-top:14px;border-top:1px solid var(--f-line)}
.fun-outing-controls .fun-bar{flex:1 1 360px;margin:0}
.fun-outing-controls select{flex:1;min-width:120px;width:auto}
.fun .fun-notify{display:flex;align-items:center;gap:8px;font-size:12px}
.fun .fun-notify input{width:18px;height:18px;min-height:18px;accent-color:var(--f-accent)}
.fun-live-summary{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.fun-live-summary h3{font-size:22px;line-height:1.4}
.fun-live .fun-progress{height:10px;margin:16px 0}
.fun-live .fun-ui-banner{margin-top:12px}
.fun-live .fun-ui-empty-state{background:transparent;border:0;padding:10px 0 18px}
.fun .fun-card-closed{opacity:1}
.fun .fun-card-state{padding:2px 8px;border-radius:999px;border:1px solid currentColor}
 .fun-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
.fun input,.fun select,.fun button{font:inherit;color:inherit;background:var(--f-card);border:1px solid var(--f-line);border-radius:var(--radius-sm,6px);padding:5px 9px;outline:none}
.fun input:focus,.fun select:focus{border-color:var(--f-accent)}
.fun-search{flex:1;min-width:140px}
.fun button{cursor:pointer;transition:background .12s,border-color .12s}
.fun button:hover{border-color:var(--f-accent)}
.fun-btn-primary{background:var(--f-accent);border-color:var(--f-accent);color:#fff;font-weight:600}
.fun-btn-primary:hover{filter:brightness(1.06)}
.fun-btn-primary[disabled]{opacity:.55;cursor:default;filter:none}
.fun-dim{color:var(--f-dim)}
.fun-sec{font-weight:600;margin:14px 0 7px;font-size:12px;letter-spacing:.04em;color:var(--f-dim);text-transform:none}
.fun-sec:first-child{margin-top:2px}

/* 正在逛的那一趟 */
.fun-draft{border:1px solid var(--f-line);border-left:3px solid var(--f-warm);border-radius:var(--radius-sm,6px);padding:12px 14px;margin-bottom:12px;background:var(--f-card)}
.fun-draft h3{margin:0 0 4px;font-size:15px;font-weight:600}
.fun-draft-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}

.fun-live{border:1px solid var(--f-line);border-left:3px solid var(--f-accent);border-radius:var(--radius-sm,6px);padding:9px 12px;margin-bottom:12px;background:var(--f-card)}
.fun-live-idle{border-left-color:var(--f-line)}
.fun-live h3{margin:0 0 3px;font-size:14px;font-weight:600}
.fun-live .fun-meta{font-size:12px;color:var(--f-dim);margin-bottom:6px}
.fun-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.fun-chip{font-size:12px;padding:2px 8px;border-radius:999px;border:1px solid var(--f-line);background:var(--f-soft);color:var(--f-dim)}
.fun-chip-on{color:var(--f-ink);border-color:var(--f-accent);background:color-mix(in srgb,var(--f-accent) 14%,transparent)}
.fun-chip-ate{color:var(--f-ink);border-color:var(--f-warm);background:color-mix(in srgb,var(--f-warm) 14%,transparent)}
.fun-chip-phase{color:var(--f-ink);border-color:var(--f-accent);background:color-mix(in srgb,var(--f-accent) 10%,transparent);font-size:11px}
.fun-phases{display:flex;gap:6px;flex-wrap:wrap;margin-top:2px}
.fun-detail-desc{font-size:12.5px;line-height:1.65;margin:0 0 7px}
.fun-hint{font-size:11.5px;color:var(--f-dim);margin:0 0 9px;line-height:1.55}
.fun-form{border:1px solid var(--f-accent);border-radius:var(--radius-sm,6px);padding:12px 13px;margin-bottom:12px;background:var(--f-soft)}
.fun-form-title{font-weight:600;font-size:14px;margin-bottom:4px}
.fun-form-note{font-size:11.5px;color:var(--f-dim);line-height:1.55;margin-bottom:9px}
.fun-form-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;margin-bottom:8px}
.fun-field{display:flex;flex-direction:column;gap:3px;margin-bottom:7px;min-width:0}
.fun-field-label{font-size:11.5px;color:var(--f-dim);font-weight:600}
.fun input,.fun select,.fun textarea{font:inherit;color:inherit;background:var(--f-card);border:1px solid var(--f-line);border-radius:var(--radius-sm,6px);padding:5px 9px;outline:none;width:100%}
.fun textarea{resize:vertical;line-height:1.5}
.fun input:focus,.fun select:focus,.fun textarea:focus{border-color:var(--f-accent)}
.fun-form-actions{display:flex;gap:8px;align-items:center;margin-top:9px;flex-wrap:wrap}
.fun-form-error{color:#d9534f;font-size:12px;margin-bottom:7px;min-height:1em}
.fun-danger{margin-left:auto;border-color:#d9534f;color:#d9534f}
.fun-detail-actions{display:flex;gap:6px;align-items:center}
.fun-detail-edit{font-size:11.5px;padding:2px 9px;cursor:pointer;background:transparent;border:1px solid var(--f-accent);border-radius:999px;color:var(--f-accent)}
.fun-detail-edit:hover{background:color-mix(in srgb,var(--f-accent) 10%,transparent)}
.fun-note{font-size:11.5px;color:var(--f-dim);margin-top:5px;line-height:1.5}
.fun-stale{color:var(--f-warm)}

/* 场所卡 */
.fun-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(232px,1fr));gap:9px;align-items:start}
.fun-cell{display:flex;flex-direction:column;gap:0;min-width:0}
/* 展开的那一格跨满整行：详情太窄会被挤成一条，读起来比原来更难受。 */
.fun-cell-open{grid-column:1/-1}
.fun-card{border:1px solid var(--f-line);border-radius:var(--radius-sm,6px);padding:9px 11px;background:var(--f-card);cursor:pointer;transition:border-color .12s,background .12s}
.fun-card:hover{border-color:var(--f-accent)}
.fun-card:focus-visible{outline:2px solid var(--f-accent);outline-offset:2px}
.fun-card-closed{opacity:.62}
.fun-card-open{border-left:3px solid var(--f-mint)}
.fun-card-soon{border-left:3px solid var(--f-warm)}
.fun-card-active{border-color:var(--f-accent);border-left-color:var(--f-accent);background:color-mix(in srgb,var(--f-accent) 7%,var(--f-card));border-bottom-left-radius:0;border-bottom-right-radius:0}
.fun-card-active .fun-card-desc{-webkit-line-clamp:2}
.fun-card-head{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
.fun-card-name{font-weight:600;font-size:13.5px}
.fun-card-state{font-size:11.5px;color:var(--f-dim);white-space:nowrap;margin-left:auto}
.fun-card-state-open{color:var(--f-status-open)}
.fun-card-state-soon{color:var(--f-status-out)}
.fun-card-arrow{font-size:11px;color:var(--f-dim);width:11px;text-align:center;flex:none}
.fun-card-active .fun-card-arrow{color:var(--f-accent)}
.fun-card-desc{font-size:12px;color:var(--f-dim);margin-top:4px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.fun-card-foot{display:flex;gap:6px;flex-wrap:wrap;margin-top:7px;font-size:11.5px;color:var(--f-dim)}

/* 详情：紧贴它那张卡、占满整行（不再跑到列表末尾） */
.fun-detail{border:1px solid var(--f-accent);border-top:none;border-radius:0 0 var(--radius-sm,6px) var(--radius-sm,6px);padding:10px 13px 11px;background:var(--f-card)}
.fun-detail-top{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:5px}
.fun-detail h4{margin:0;font-size:14px}
.fun-detail-close{font-size:11.5px;padding:2px 8px;cursor:pointer;background:transparent;border:1px solid var(--f-line);border-radius:999px;color:var(--f-dim)}
.fun-detail-close:hover{border-color:var(--f-accent);color:var(--f-ink)}
.fun-detail p{margin:0 0 6px;font-size:12.5px}
.fun-detail-cols{display:grid;grid-template-columns:minmax(150px,1fr) minmax(150px,1.2fr);gap:14px;align-items:start}
.fun-detail-col{min-width:0}
.fun-detail-cols .fun-sec{margin-top:0}
@media (max-width:560px){.fun-detail-cols{grid-template-columns:1fr;gap:6px}}
.fun-list{margin:5px 0 0;padding-left:17px;font-size:12.5px}
.fun-list li{margin:2px 0}
.fun-scene{font-size:12px;padding:5px 9px;border-radius:var(--radius-sm,6px);background:var(--f-soft);border:1px solid var(--f-line);margin-top:8px}
.fun-scene b{font-weight:600}

/* 纪念册 */
.fun-trip{border:1px solid var(--f-line);border-radius:var(--radius-sm,6px);padding:9px 12px;margin-bottom:8px;background:var(--f-card)}
.fun-trip-head{display:flex;justify-content:space-between;gap:10px;align-items:baseline}
.fun-trip-name{font-weight:600}
.fun-trip-auto{font-size:10.5px;padding:1px 7px;border-radius:999px;color:#7a5a26;
  background:color-mix(in srgb,var(--f-warm,#e0862f) 16%,transparent);border:1px solid color-mix(in srgb,var(--f-warm,#e0862f) 40%,transparent)}
.fun-trip-when{font-size:11.5px;color:var(--f-dim);white-space:nowrap}
.fun-trip-sum{margin-top:3px;font-size:12.5px}
.fun-trip-extras{margin-top:5px;font-size:12px;color:var(--f-dim)}
.fun-trip-actions{display:flex;gap:8px;align-items:center;margin-top:7px}
 .fun-trip-actions{display:flex;gap:6px;align-items:center;margin-top:7px}
 .fun-trip-error{font-size:12px;color:#d9534f}
 .fun-toggle[aria-pressed="true"]{border-color:var(--f-accent);background:color-mix(in srgb,var(--f-accent) 12%,var(--f-card))}
.fun-stats{display:flex;gap:16px;flex-wrap:wrap;margin-bottom:12px;padding:9px 12px;border:1px solid var(--f-line);border-radius:var(--radius-sm,6px);background:var(--f-card)}
.fun-stat b{display:block;font-size:17px;font-weight:600;line-height:1.25}
.fun-stat span{font-size:11.5px;color:var(--f-dim)}
.fun-empty{padding:22px 12px;text-align:center;color:var(--f-dim);font-size:12.5px}
.fun-err{border:1px solid #d9534f;border-radius:var(--radius-sm,6px);padding:10px 12px;color:#a63d38;background:color-mix(in srgb,#d9534f 10%,transparent);font-size:12.5px}.fun-error-state{display:grid;place-items:center;min-height:220px;padding:20px}.fun-error-card{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;width:min(100%,460px);text-align:center;color:var(--f-ink)}.fun-error-icon{font-size:18px}.fun-error-card button{font:inherit;padding:5px 12px;border:1px solid currentColor;border-radius:999px;background:var(--f-card);color:inherit;cursor:pointer}.fun-error-card button:focus-visible{outline:2px solid var(--f-accent);outline-offset:2px}.fun-feedback .fun-error-card[data-retained="true"]{margin:0;padding:6px 10px;border:0;background:transparent;font-size:11.5px}
/* 轻手账：跟随宿主主题，只用少量色彩区分内容层次。 */
.fun{font-size:14px;line-height:1.65;padding:8px 4px 24px;--f-round:12px}
.fun button,.fun input,.fun select{min-height:34px}
.fun button:focus-visible,.fun input:focus-visible,.fun select:focus-visible,.fun textarea:focus-visible,.fun summary:focus-visible{outline:2px solid var(--f-accent);outline-offset:3px}
.fun button:disabled{cursor:default;opacity:.6}
.fun .fun-btn-primary{background:var(--f-accent);border-color:var(--f-accent);color:var(--accent-foreground,#fff)}
.fun-heading{margin-bottom:16px;padding:4px 0 12px;border-bottom:1px solid var(--f-line)}
.fun-heading h2{font-size:20px;line-height:1.4;margin:0 0 4px;letter-spacing:.03em}
.fun-heading p{margin:0;color:var(--f-dim);font-size:12.5px}
.fun-kicker{margin:0 0 6px!important;font-size:11px!important;letter-spacing:.14em;color:var(--f-dim)}
.fun-heading-lead{font-size:12.5px!important;line-height:1.8}
.fun-live,.fun-trip,.fun-stats,.fun-form{border-radius:var(--f-round);padding:14px 16px}
.fun-live{background:linear-gradient(120deg,color-mix(in srgb,var(--f-accent) 8%,var(--f-card)),var(--f-card));margin-bottom:16px}
.fun-live h3{font-size:16px}
.fun-grid{grid-template-columns:repeat(auto-fill,minmax(min(232px,100%),1fr));gap:12px}
.fun-card{padding:14px;border-radius:var(--f-round);min-height:136px;background:linear-gradient(180deg,color-mix(in srgb,var(--f-accent) 4%,var(--f-card)),var(--f-card) 65%)}
.fun-card-name{font-size:15px}.fun-card-head{flex-wrap:wrap}.fun-card-desc{line-height:1.7;margin-top:8px}
.fun-detail{padding:16px;border-radius:0 0 var(--f-round) var(--f-round)}
.fun-card-active{border-bottom-left-radius:0;border-bottom-right-radius:0;background:color-mix(in srgb,var(--f-accent) 7%,var(--f-card))}
.fun-tabs,.fun-filters{display:flex;gap:7px;flex-wrap:wrap;margin:12px 0 16px}
.fun-tabs button,.fun-filters button{border-radius:999px;padding:5px 13px;background:transparent}
.fun-tabs button[aria-pressed="true"],.fun-filters button[aria-pressed="true"]{border-color:var(--f-accent);color:var(--f-ink);background:color-mix(in srgb,var(--f-accent) 12%,var(--f-card));font-weight:600}
.fun-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:14px 16px;background:var(--f-soft);border:none}.fun-stat b{font-size:21px}.fun-stat span{font-size:12px}
.fun-trip-head{flex-wrap:wrap}.fun-trip-name{font-size:14px}.fun-trip-when{white-space:normal}
.fun-date{margin:20px 0 10px;font-size:12px;color:var(--f-dim);font-weight:600;display:flex;align-items:center;gap:10px}
.fun-date:after{content:'';height:1px;background:var(--f-line);flex:1}
.fun-ticket{position:relative;border-left:3px solid color-mix(in srgb,var(--f-accent) 55%,var(--f-line));margin-bottom:12px}
.fun-trip-detail{border-top:1px dashed var(--f-line);margin-top:12px;padding-top:4px}
.fun-trip-detail .fun-sec{margin-top:10px}.fun-trip-detail p{margin:4px 0;font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere}
.fun-postcard{margin:7px 0;padding:9px 12px;border-left:3px solid var(--f-warm);border-radius:8px;background:color-mix(in srgb,var(--f-warm) 10%,var(--f-card));font:italic 13px/1.7 Georgia,"Songti SC",serif;white-space:pre-wrap;overflow-wrap:anywhere}
.fun-wish{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 14px;padding:12px 15px;border:1px solid color-mix(in srgb,var(--f-warm) 45%,var(--f-line));border-radius:var(--f-round);background:color-mix(in srgb,var(--f-warm) 8%,var(--f-card))}
.fun-wish-copy{min-width:0}.fun-wish-label{display:block;color:var(--f-dim);font-size:11.5px}.fun-wish-text{margin:2px 0 0;font-weight:650;overflow-wrap:anywhere}.fun-wish button{flex:0 0 auto}
.fun-global-progress{margin:0 0 14px;padding:12px 15px;border:1px solid var(--f-line);border-radius:var(--f-round);background:var(--f-soft)}.fun-global-progress .fun-progress{margin:8px 0 0}
.fun-prompt-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0}.fun-image-prompt{min-height:92px}.fun-prompt-status{margin:0}
.fun-visited-history{margin-top:14px}.fun-visited-history>summary{cursor:pointer;padding:8px 0;color:var(--f-dim)}
.fun-shelf-cabinet{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(180px,100%),1fr));gap:10px;margin-top:12px}
.fun-keepsake{border:1px solid var(--f-line);border-radius:10px;padding:12px;background:var(--f-soft);min-width:0}
.fun-keepsake>summary{cursor:pointer;line-height:1.7;overflow-wrap:anywhere}.fun-keepsake>summary strong{display:block;color:var(--f-ink);font-weight:600}
.fun-keepsake .fun-trip-sum{border-top:1px dashed var(--f-line);margin-top:9px;padding-top:9px}
.fun-progress{display:block;width:100%;height:7px;margin:10px 0;accent-color:var(--f-accent);border:0;border-radius:8px;overflow:hidden;background:var(--f-line)}
.fun-progress::-webkit-progress-bar{background:var(--f-line);border-radius:8px}.fun-progress::-webkit-progress-value{background:var(--f-accent);border-radius:8px}.fun-progress::-moz-progress-bar{background:var(--f-accent);border-radius:8px}
.fun-feedback:empty{display:none}.fun-feedback{margin:10px 0}.fun-feedback .fun-err{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.fun-loading{padding:18px;color:var(--f-dim);font-size:13px}.fun-empty{border:1px dashed var(--f-line);border-radius:var(--f-round);margin:10px 0;background:var(--f-soft)}
@media(max-width:420px){.fun{padding-inline:0}.fun-live,.fun-trip,.fun-form{padding:12px}.fun-stats{gap:12px}.fun-detail-cols,.fun-form-grid{grid-template-columns:1fr}.fun-detail-top{flex-wrap:wrap}.fun-trip-actions{flex-wrap:wrap}}
.fun-art{display:block;color:color-mix(in srgb,var(--f-ink) 64%,var(--f-card));background:color-mix(in srgb,var(--f-accent) 5%,var(--f-card));border-radius:8px;margin-bottom:10px;overflow:hidden;pointer-events:none}.fun-art svg{display:block;width:100%;height:116px}.fun-art-detail svg{height:160px}.fun-icon{display:inline-flex;vertical-align:middle;flex:none;width:22px;height:22px;color:var(--f-dim);margin-right:5px}.fun-icon svg{width:100%;height:100%}.fun-keepsake>summary .fun-icon{width:32px;height:32px;margin-bottom:5px}.fun-recommendations{margin:18px 0 20px}.fun-recommendations h3{font-size:16px;margin:0 0 3px}.fun-recommend-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(218px,100%),1fr));gap:12px;margin-top:10px}.fun-recommend-card{padding:13px;border:1px solid var(--f-line);border-radius:var(--f-round);background:var(--f-card);cursor:pointer;transition:border-color .15s,background .15s}.fun-recommend-card:hover{border-color:var(--f-accent)}.fun-recommend-card:focus-visible{outline:2px solid var(--f-accent);outline-offset:3px}.fun-recommend-name{font-weight:650;font-size:15px}.fun-recommend-reason{margin-top:7px;color:var(--f-dim);font-size:12px}.fun-management{margin:16px 0;color:var(--f-dim);font-size:12px}.fun-management>summary{cursor:pointer;padding:6px 0}.fun-management .fun-bar{margin-top:8px}.fun-detail-actions{flex-wrap:wrap}.fun-detail-edit{border-color:var(--f-line);color:var(--f-dim)}.fun-album-filters{display:grid;grid-template-columns:minmax(160px,2fr) minmax(130px,1fr) minmax(130px,1fr);gap:8px;margin:14px 0}.fun-link{background:transparent!important;color:var(--f-link)!important;font-size:12px!important;min-height:30px!important}.fun-inspector{margin-top:10px;padding:12px;border:1px solid var(--f-line);border-radius:10px;background:var(--f-soft)}.fun-inspector h4{margin:0 0 4px}.fun-inline-status{font-size:12px;color:var(--f-dim);padding:8px 0}.fun-timeline{list-style:none;padding:0;margin:8px 0}.fun-timeline-block{border-left:2px solid var(--f-line);padding:0 0 12px 13px;margin-left:4px}.fun-timeline-block:last-child{padding-bottom:2px}.fun-timeline-area{font-size:13px;font-weight:600;margin-bottom:5px}.fun-timeline-row{display:grid;grid-template-columns:minmax(78px,auto) 1fr;gap:10px;font-size:12.5px;margin:5px 0;overflow-wrap:anywhere}.fun-timeline-time{color:var(--f-dim);font-size:11px;font-variant-numeric:tabular-nums}.fun-timeline-choice{border-left:2px solid color-mix(in srgb,var(--f-accent) 40%,var(--f-line));margin:5px 0 5px 10px;padding-left:8px}.fun-timeline-event{margin:6px 0}.fun-timeline-source{font-size:11px;color:var(--f-dim)}.fun-recommend-card,.fun-inspector,.fun-feedback,.fun-outing-result{animation:fun-appear .16s ease-out}@keyframes fun-appear{from{opacity:.4;transform:translateY(3px)}to{opacity:1;transform:translateY(0)}}.fun-trip-detail,.fun-detail,.fun-inspector{overflow-wrap:anywhere}.fun{--f-art-warm:color-mix(in srgb,#e9b97e 63%,var(--f-card));--f-art-mint:color-mix(in srgb,#79b7a6 62%,var(--f-card));--f-art-blue:color-mix(in srgb,#7cacc2 62%,var(--f-card));--f-art-pink:color-mix(in srgb,#ce91af 56%,var(--f-card))}@media(max-width:560px){.fun-album-filters{grid-template-columns:1fr}.fun-timeline-row{grid-template-columns:78px 1fr}.fun-art-detail svg{height:128px}}@media(prefers-reduced-motion:reduce){.fun *{transition:none!important;animation:none!important;scroll-behavior:auto!important}}



/* ─────────────────────────────────────────────────────────────
   旅行手账主题层（0.4.3）
   在既有类名之上统一配色、圆角、间距与层级；不改 DOM 契约。
   ───────────────────────────────────────────────────────────── */
.fun,.fpl,.sw{
  --f-paper:var(--surface,#fffef9);--f-paper-soft:color-mix(in srgb,var(--f-accent,#3d7462) 5%,var(--surface,#fffef9));
  --f-warm:#a17b4b;--f-round:14px;--f-round-sm:10px;
}
.fun-heading{border-bottom:1px solid var(--f-line);padding-bottom:14px;margin-bottom:20px}
.fun-heading h2{font-size:25px;letter-spacing:.04em;font-weight:650;line-height:1.3;margin:0 0 7px}
.fun-heading p{font-size:12.5px;line-height:1.75}
.fun-tabs button,.fun-filters button{min-height:32px;font-size:12.5px;padding:6px 14px}
.fun-tabs button[aria-pressed="true"],.fun-filters button[aria-pressed="true"]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--f-accent) 35%,transparent)}
.fun-card{border-radius:var(--f-round);box-shadow:0 1px 0 color-mix(in srgb,var(--f-ink) 4%,transparent)}
.fun-card:focus-visible{outline:3px solid color-mix(in srgb,var(--f-accent) 55%,transparent);outline-offset:2px}
.fun-stats{border-radius:var(--f-round);background:var(--f-soft);padding:16px 20px}
.fun-stat{min-width:64px}
.fun-stat b{font:26px/1.3 Georgia,serif;font-weight:600;letter-spacing:.02em}
.fun-stat span{font-size:11.5px;letter-spacing:.02em}
.fun-ticket{border-left:3px solid color-mix(in srgb,var(--f-accent) 50%,var(--f-line));border-radius:var(--f-round);padding:16px 18px}
.fun-ticket .fun-trip-head{align-items:center}
.fun-trip-name{font-size:15px;letter-spacing:.02em}
.fun-trip-sum{font-size:13px;line-height:1.8;color:color-mix(in srgb,var(--f-ink) 88%,var(--f-dim))}
.fun-detail{border-radius:0 0 var(--f-round) var(--f-round);padding:18px;border-top:0}
.fun-detail h4{font-size:15.5px;letter-spacing:.02em}
.fun-detail .fun-sec{margin-top:12px;font-size:11px;letter-spacing:.12em;text-transform:uppercase}
.fun-live{border-left:3px solid var(--f-accent);border-radius:var(--f-round);padding:16px 18px}
.fun-live-idle{border-left-color:var(--f-line)}
/* 纪念品架：展示柜网格（跨地点一格一件）与进度卡片 */
.fun-shelf-cabinet{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(198px,100%),1fr));gap:14px;margin-top:12px}
.fun-shelf-cabinet .fun-keepsake{border-radius:var(--f-round);padding:0;background:var(--f-paper);overflow:hidden;transition:border-color .15s,background .15s}
.fun-shelf-cabinet .fun-keepsake:hover,.fun-shelf-cabinet .fun-keepsake[open]{border-color:color-mix(in srgb,var(--f-accent) 45%,var(--f-line))}
.fun-shelf-cabinet .fun-keepsake>summary{display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;gap:3px;padding:18px 14px 14px;text-align:center;border-bottom:1px solid transparent}
.fun-shelf-cabinet .fun-keepsake[open]>summary{border-bottom-color:var(--f-line)}
.fun-shelf-cabinet .fun-keepsake>summary .fun-icon{width:46px;height:46px;margin:0 0 7px;color:var(--f-warm)}
.fun-shelf-cabinet .fun-keepsake>summary strong{font-size:14px;letter-spacing:.02em}
.fun-keepsake-place{font-size:10.5px;color:var(--f-dim);line-height:1.55;overflow-wrap:anywhere}
.fun-keepsake-count{width:100%;margin-top:7px;padding-top:8px;border-top:1px dashed var(--f-line);font-size:10.5px;color:var(--f-dim)}
.fun-shelf-cabinet .fun-keepsake>.fun-note,.fun-shelf-cabinet .fun-keepsake>.fun-trip-sum{padding:0 14px}
.fun-shelf-cabinet .fun-keepsake>.fun-note{padding-top:12px}
.fun-shelf-cabinet .fun-keepsake>.fun-trip-sum:last-child{padding-bottom:14px}
.fun-shelf-places{margin-top:14px}
.fun-sec-row{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;margin:20px 0 4px}
.fun-sec-row .fun-sec{margin:0}
.fun-sec-row .fun-note{margin:0;font-size:11.5px}
.fun-progress-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(320px,100%),1fr));gap:14px;margin-top:12px}
.fun-progress-card{margin-bottom:0}
.fun-progress-card .fun-trip-sum{margin-top:8px}
.fun-empty{border-radius:var(--f-round);padding:34px 16px}
.fun-form{border-radius:var(--f-round);border-width:1px}
.fun-form-title{font-size:15px;letter-spacing:.03em}
.fun-field-label{font-size:11.5px;letter-spacing:.04em}
.fun input,.fun select,.fun textarea{border-radius:9px}
.fun-chip{border-radius:6px;letter-spacing:.02em}
.fun-recommend-card{box-shadow:0 1px 0 color-mix(in srgb,var(--f-ink) 4%,transparent)}
.fun-art-detail svg{height:180px}
/* 去哪儿：推荐主卡（有推荐时放宽成一张大卡） */
.fun-hero{border:1px solid var(--f-line);border-radius:var(--f-round);overflow:hidden;margin:0 0 18px;background:var(--f-paper)}
.fun-hero-body{padding:22px 24px}
.fun-hero h3{font-size:19px;letter-spacing:.03em;margin:8px 0 6px}
.fun-hero p{font-size:13px;line-height:1.85;color:var(--f-dim);margin-bottom:14px;max-width:52ch}
.fun-hero .fun-art{margin:0;border-radius:0}
.fun-hero .fun-art svg{height:150px}
@media(min-width:720px){
  .fun-hero{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);align-items:stretch}
  .fun-hero .fun-art{order:2;display:flex;align-items:center;margin:0;border-left:1px solid var(--f-line)}
  .fun-hero .fun-art svg{height:100%;min-height:150px}
  .fun-hero-body{order:1}
}
/* 纪念册：票笺日期列 */
.fun-ticket{display:grid;gap:0}
@media(min-width:641px){
  .fun-book-results .fun-ticket{grid-template-columns:86px minmax(0,1fr);align-items:start}
  .fun-book-results .fun-ticket>.fun-ticket-date{border-right:1px dashed var(--f-line);padding-right:16px;margin-right:16px;text-align:center}
  .fun-ticket-date b{display:block;font:34px/1.1 Georgia,serif;letter-spacing:.01em}
  .fun-ticket-date small{display:block;font-size:10.5px;color:var(--f-dim);margin-top:4px}
  .fun-book-results .fun-ticket>.fun-ticket-main{min-width:0}
}
@media(max-width:640px){
  .fun-ticket-date{display:flex;gap:8px;align-items:baseline;margin-bottom:6px}
  .fun-ticket-date b{font:22px/1.2 Georgia,serif}
}
.fun-book-main{min-width:0}
@media(max-width:640px){
  .fun-album-filters{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
  .fun-album-filters .fun-book-search{grid-column:1/-1}
  /* 统计改三列：五条数在一块里排整齐，不用挤成 4+1。 */
  .fun-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 14px}
  /* 票笺窄屏已经横排，进门时间在内容列里还会再出现一次。 */
  .fun-book-results .fun-ticket>.fun-ticket-date small:last-child{display:none}
}
.fun-quickstats{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 16px}
.fun-quickstat{flex:1 1 120px;border:1px solid var(--f-line);border-radius:var(--f-round-sm);padding:12px 14px;background:var(--f-paper-soft);min-width:0}
.fun-quickstat b{display:block;font:20px/1.3 Georgia,serif}
.fun-quickstat span{font-size:11px;color:var(--f-dim)}
/* 故事：底部提示与作品库卡片 */
.sw-bottom-note{font-size:11px;color:var(--sw-muted);text-align:center;padding:22px 0 6px;border-top:1px solid var(--sw-line);margin-top:26px}
.sw-story-card{overflow:hidden}
.sw-story-info{padding:16px 18px}
.sw-story-info h3{font-size:16px;letter-spacing:.02em}
.sw-story-info p{font-size:12.5px;line-height:1.8;color:var(--sw-muted);margin-top:6px}
@media(max-width:420px){
  .fun-heading h2{font-size:20px}
  .fun-hero-body{padding:18px}
  .fun-hero h3{font-size:17px}
  .fun-stat b{font:22px/1.3 Georgia,serif}
  .fun-shelf-cabinet{grid-template-columns:repeat(auto-fill,minmax(min(140px,100%),1fr));gap:10px}
  .fun-shelf-cabinet .fun-keepsake>summary{padding:14px 10px 11px}
  .fun-shelf-cabinet .fun-keepsake>summary .fun-icon{width:38px;height:38px}
  .fun-progress-grid{grid-template-columns:minmax(0,1fr)}
}
@media(prefers-reduced-motion:reduce){
  .fun *,.fpl *,.sw *{transition:none!important;animation:none!important;scroll-behavior:auto!important}
}
.fun-memories{--fun-ui-surface:var(--f-paper);--fun-ui-foreground:var(--f-ink);--fun-ui-muted:var(--f-muted,var(--muted-foreground,#5c5c60));--fun-ui-border:var(--f-line);--fun-ui-accent:var(--f-accent);--fun-ui-radius:12px}
.fun-memories .fun-memory-overview{margin:16px 0;background:var(--f-soft)}
.fun-memories .fun-memory-overview .fun-stats{margin:0;border:0;padding:0;background:transparent}
.fun-memories .fun-album-filters{padding:14px;border:1px solid var(--f-line);border-radius:12px;background:var(--f-paper);align-items:center}
.fun-memories .fun-memory-filter-field{display:grid;gap:5px;min-width:0;font-size:12px;color:var(--fun-ui-muted)}
.fun-memories .fun-memory-filter-field>input,.fun-memories .fun-memory-filter-field>select{width:100%;min-width:0;min-height:38px}
.fun-memories .fun-memory-filter-field:first-child{grid-column:1/-1}
.fun-memories .fun-book-results{margin-top:18px}
.fun-memories .fun-date{border-left:3px solid var(--f-accent);padding-left:10px}
.fun-memories .fun-ticket{padding:16px;margin-block:12px}
.fun-memories .fun-trip-actions{flex-wrap:wrap}
.fun-memories .fun-empty{margin:18px 0}
.fun-memories .fun-empty .fun-ui-empty-icon{display:grid;place-items:center}
.fun-memories .fun-memory-outing{display:inline-flex;margin-top:12px;text-decoration:none}
.fun-memories .fun-shelf-filters{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:14px 0}
.fun-memories .fun-shelf-filters select{min-height:38px;max-width:100%}
.fun-memories .fun-keepsake .fun-keepsake-records{border:0;border-radius:0;border-top:1px solid var(--f-line);background:var(--f-soft);padding:12px 14px;text-align:left}
.fun-memories .fun-progress-card{margin:0}
.fun-memories .fun-progress-card .fun-ui-card-body{margin-top:0}
@media(max-width:520px){.fun-memories .fun-album-filters{grid-template-columns:minmax(0,1fr)}.fun-memories .fun-ticket{padding:12px}.fun-memories .fun-trip-actions>button{min-height:36px}}
@media(prefers-contrast:more){
  .fun,.fpl,.sw{--f-line:currentColor}
}
`;
function ensureStyle(root) {
  if (root.querySelector("style.fun-style")) return;
  root.appendChild(el("style", { class: "fun-style", text: SHARED_CSS + CSS2 }));
}
function shell(root) {
  ensureStyle(root);
  const box = el("div", { class: "fun" });
  root.appendChild(box);
  return box;
}
function sceneArt(place, detail = false) {
  return el("div", {
    class: `fun-art${detail ? " fun-art-detail" : ""}`,
    "aria-hidden": "true",
    "data-artwork": place.userVenue ? "custom" : place.id,
    html: venueArtwork(place.userVenue ? "" : place.id)
  });
}
function itemIcon(name) {
  return el("span", { class: "fun-icon", "aria-hidden": "true", "data-category": souvenirCategory(name), html: souvenirArtwork(name) });
}
function rememberFocus(container) {
  const active = document.activeElement;
  let parent = active;
  while (parent && parent !== container) parent = parent.parentNode;
  const key = parent ? active?.getAttribute?.("data-focus-key") : null;
  const start = active?.selectionStart;
  const end = active?.selectionEnd;
  return () => {
    if (!key) return;
    const target = [...container.querySelectorAll("input"), ...container.querySelectorAll("select")].find((node2) => node2.getAttribute("data-focus-key") === key);
    target?.focus?.();
    if (typeof start === "number" && typeof target?.setSelectionRange === "function" && target.type !== "date") {
      try {
        target.setSelectionRange(start, end);
      } catch {
      }
    }
  };
}
function tripImagePrompt(trip) {
  const events = [...new Set([
    ...trip.events ?? [],
    ...(trip.timeline ?? []).filter((entry) => entry.kind === "event").map((entry) => entry.text),
    ...(trip.choices ?? []).flatMap((choice) => [choice.event, choice.result])
  ].filter((value) => typeof value === "string" && value.trim()))];
  const souvenirs = (trip.souvenirs ?? []).filter((value) => typeof value === "string" && value.trim());
  return [
    `地点：${trip.placeName || "未记地点"}`,
    `事件：${events.join("、") || "未记录"}`,
    `纪念品：${souvenirs.join("、") || "未记录"}`
  ].join("\n");
}
function tripDetails(trip) {
  const detail = el("section", { class: "fun-trip-detail", "aria-label": `${trip.placeName}行程详情` });
  if (trip.postcard) detail.appendChild(el("div", { class: "fun-postcard", "aria-label": "明信片", text: trip.postcard }));
  if (trip.company) detail.appendChild(el("p", { text: `同行 · ${trip.company}` }));
  if (trip.timelineTruncated) detail.appendChild(el("p", { class: "fun-note", text: "这趟记录较长，时间线保留进门与最近的活动；较早的逐项细节已省略。" }));
  const supplied = Array.isArray(trip.timeline) && trip.timeline.length > 0;
  const timeline = supplied ? trip.timeline : [
    ...(trip.visited ?? []).map((area) => ({ kind: "area", text: typeof area === "string" ? area : area.area, area: typeof area === "string" ? area : area.area, at: null })),
    ...(trip.events ?? []).map((text2) => ({ kind: "event", text: text2, event: text2, at: null })),
    ...(trip.choices ?? []).map((choice) => ({ kind: "choice", text: choice.result, event: choice.event, at: null })),
    ...(trip.souvenirs ?? []).map((text2) => ({ kind: "buy", text: text2, at: null })),
    ...(trip.photos ?? []).map((text2) => ({ kind: "photo", text: text2, at: null })),
    ...(trip.ate ?? []).map((item) => ({ kind: "consume", text: `${item.verb}了 ${item.item}`, at: null }))
  ];
  if (timeline.length) {
    detail.appendChild(el("div", { class: "fun-sec", text: "沿途时间线" }));
    if (!supplied) detail.appendChild(el("p", { class: "fun-note", text: "这趟旧记录没有保存逐项时间，以下均标为时间不详。" }));
    const list3 = el("ol", { class: "fun-timeline" });
    const blocks = [];
    let current = null;
    const block = (area) => {
      const node2 = el("li", { class: "fun-timeline-block", "data-area": area || "" }, el("div", { class: "fun-timeline-area", text: area || "途中记录（区域未记）" }));
      const value = { area, node: node2, events: [] };
      blocks.push(value);
      list3.appendChild(node2);
      return value;
    };
    const labels = { enter: "进门", area: "逛到", event: "小事", choice: "选择", buy: "带回", photo: "拍照", consume: "吃喝", close: "回家" };
    for (const entry of timeline) {
      const known = typeof entry.at === "number" && Number.isFinite(entry.at);
      const clock = known ? [entry.day, entry.hm].filter(Boolean).join(" ") || "时间未标注" : "时间不详";
      const row = el(
        "div",
        { class: "fun-timeline-row", "data-kind": entry.kind, "data-at": known ? String(entry.at) : "unknown" },
        el("span", { class: "fun-timeline-time", text: clock }),
        el("span", null, entry.kind === "buy" ? itemIcon(entry.text) : null, `${labels[entry.kind] ?? "记录"} · ${entry.text || (entry.kind === "area" ? entry.area : "") || "未记内容"}`)
      );
      if (entry.kind === "enter" || entry.kind === "close") {
        current = block(entry.kind === "enter" ? "出发与进门" : "回家");
        current.node.appendChild(row);
        current = null;
        continue;
      }
      const source = entry.kind === "choice" ? [...blocks].reverse().flatMap((group) => [...group.events].reverse()).find((event) => entry.event && event.name === entry.event && (!entry.area || event.area === entry.area)) : null;
      if (source && current === source.group && current.lastNode === source.node) {
        source.node.appendChild(el("div", { class: "fun-timeline-choice", "data-event": entry.event }, row));
        continue;
      }
      const area = entry.area || "";
      if (!current || area !== current.area) current = block(area);
      if (entry.kind === "event") {
        const event = el("div", { class: "fun-timeline-event", "data-event": entry.event || entry.text }, row);
        current.events.push({ name: entry.event || entry.text, area: current.area, group: current, node: event });
        current.node.appendChild(event);
        current.lastNode = event;
      } else {
        if (entry.kind === "choice" && entry.event) {
          row.appendChild(el("span", { class: "fun-timeline-source", text: `对应小事：${entry.event}` }));
          const choice = el("div", { class: "fun-timeline-choice", "data-event": entry.event }, row);
          current.node.appendChild(choice);
          current.lastNode = choice;
        } else {
          current.node.appendChild(row);
          current.lastNode = row;
        }
      }
    }
    detail.appendChild(list3);
  }
  if (trip.note) detail.appendChild(el("p", { text: `回家备注 · ${trip.note}` }));
  if (trip.scene) detail.appendChild(el("p", { class: "fun-dim", text: `生图 scene：${trip.scene}${trip.outfit ? ` · outfits：${trip.outfit}` : ""}` }));
  const prompt = tripImagePrompt(trip);
  const promptField = el("textarea", { class: "fun-image-prompt", rows: "3", readonly: "readonly", hidden: true, "aria-label": "配图提示文本" });
  promptField.value = prompt;
  const promptStatus = el("span", { class: "fun-note fun-prompt-status", role: "status" });
  detail.appendChild(el(
    "div",
    { class: "fun-prompt-actions" },
    el("button", { type: "button", class: "fun-copy-prompt", onclick: async () => {
      const clipboard = globalThis.navigator?.clipboard;
      if (typeof clipboard?.writeText === "function") {
        try {
          await clipboard.writeText(prompt);
          promptStatus.textContent = "配图提示已复制。";
          return;
        } catch {
        }
      }
      promptField.hidden = false;
      promptField.focus?.();
      promptField.select?.();
      promptStatus.textContent = "剪贴板暂不可用，可从下方文本框手动复制。";
    } }, "复制配图提示"),
    promptStatus
  ));
  detail.appendChild(promptField);
  return detail;
}
function tripLookup(ctx, method, parameter, label2) {
  const states = /* @__PURE__ */ new Map();
  const views = /* @__PURE__ */ new Map();
  const redraw = (id) => {
    for (const view of views.get(id) ?? []) {
      if (view.host.isConnected === false) views.get(id).delete(view);
      else view.paint();
    }
  };
  return (id) => {
    const state = states.get(id) ?? { opened: false, pending: false, trips: null, error: "" };
    states.set(id, state);
    const host = el("section", { class: "fun-history", "data-lookup-id": id });
    const paint = () => {
      let focused = document.activeElement;
      while (focused && focused !== host) focused = focused.parentNode;
      host.replaceChildren(el(
        "button",
        {
          type: "button",
          class: "fun-link fun-history-toggle",
          "aria-expanded": String(state.opened),
          disabled: state.pending ? "disabled" : null,
          onclick: () => {
            if (state.pending) return;
            state.opened = !state.opened;
            if (state.opened && state.trips === null) void load();
            else redraw(id);
          }
        },
        state.pending ? "读取中…" : state.opened ? "收起回看" : label2
      ));
      const restore = () => {
        if (!focused) return;
        if (state.pending) {
          host.setAttribute("tabindex", "-1");
          host.focus?.();
        } else host.querySelector(".fun-history-toggle")?.focus?.();
      };
      if (!state.opened) {
        restore();
        return;
      }
      const content = el("div", { class: "fun-history-content", "aria-live": "polite" });
      host.appendChild(content);
      if (state.pending) content.appendChild(el("div", { class: "fun-inline-status", role: "status", text: "正在找这段回忆…" }));
      if (state.error) content.appendChild(el("div", { class: "fun-err", role: "alert" }, el("span", { text: state.error }), el("button", { type: "button", onclick: () => {
        void load();
      } }, "重试")));
      if (state.trips?.length === 0) content.appendChild(el("div", { class: "fun-note", text: "没有可回看的详细行程；较早记录可能已经归档。" }));
      for (const trip of state.trips ?? []) content.appendChild(el(
        "details",
        { class: "fun-inspector", open: state.trips.length === 1 ? "open" : null, "data-trip-id": trip.id },
        el("summary", { text: `${trip.placeName} · ${trip.day || "日期不详"} · ${trip.summary || "行程记录"}` }),
        tripDetails(trip)
      ));
      restore();
    };
    const load = async () => {
      if (state.pending) return;
      state.pending = true;
      state.error = "";
      redraw(id);
      try {
        const result = await ctx.invoke(method, [{ [parameter]: id }]);
        if (!result?.ok) throw new Error(result?.error ?? "详细行程暂时读不到");
        if (!Array.isArray(result.trips)) throw new Error("详细行程格式不正确");
        state.trips = result.trips;
      } catch (error) {
        state.error = error?.message ?? String(error);
      } finally {
        state.pending = false;
        if (!ctx.signal?.aborted) redraw(id);
      }
    };
    if (!views.has(id)) views.set(id, /* @__PURE__ */ new Set());
    views.get(id).add({ host, paint });
    paint();
    return host;
  };
}
function mountPlaces2(ctx) {
  const root = ctx.root;
  root.replaceChildren();
  const box = shell(root);
  const body = el("div");
  box.appendChild(body);
  let keyword = "";
  let quickFilter = "全部";
  let expanded = null;
  let expandedOrigin = "list";
  const historyView = tripLookup(ctx, "history", "placeId", "回看这里的行程");
  let outingAction = "";
  let notice = null;
  let outingPlace = "";
  let outingSteps = 1;
  let outingNotify;
  let outingNotifyDefault;
  let loadSequence = 0;
  let currentData = null;
  const status = feedback(box);
  body.appendChild(el("div", { class: "fun-loading", role: "status", text: "正在看看有哪些地方开着…" }));
  const render = (data) => {
    const restoreFocus = rememberFocus(body);
    currentData = data;
    if (outingNotifyDefault !== (data.outing?.notifyOnGo !== false)) {
      outingNotifyDefault = data.outing?.notifyOnGo !== false;
      outingNotify = outingNotifyDefault;
    }
    body.replaceChildren(heading("今天，想去哪儿？", "有些地方适合热闹，有些地方适合慢慢待着。"));
    const wish = typeof data.wish === "string" ? data.wish.trim() : "";
    const wishVenue = wish ? (data.places ?? []).find((place) => place.id === wish || place.name === wish || (place.aliases ?? []).includes(wish)) : null;
    if (wish) body.appendChild(el(
      "section",
      { class: "fun-wish", "aria-label": "当前小心愿" },
      el(
        "div",
        { class: "fun-wish-copy" },
        el("span", { class: "fun-wish-label", text: "她此刻的小心愿" }),
        el("p", { class: "fun-wish-text", text: wish })
      ),
      wishVenue && wishVenue.state !== "closed" ? el("button", {
        type: "button",
        class: "fun-btn-primary",
        disabled: data.outing?.available !== true || Boolean(data.session || data.draft || outingAction) ? "disabled" : null,
        onclick: () => {
          outingPlace = wishVenue.id;
          outingSteps = 1;
          void goOuting();
        }
      }, "顺势出发") : null
    ));
    const draft = data.draft;
    if (draft) {
      const draftAction = (method, label2) => el("button", {
        type: "button",
        disabled: outingAction || method === "resume" && draft.canResume === false ? "disabled" : null,
        onclick: () => resolveDraft(method, draft.id)
      }, outingAction === method ? "处理中…" : label2);
      body.appendChild(el(
        "section",
        { class: "fun-draft" },
        el("h3", { text: `未逛完 · ${draft.placeName}` }),
        el("div", { class: "fun-meta", text: `最后活动 ${draft.lastDay ? `${draft.lastDay} ` : ""}${draft.lastHm} · 逛了 ${draft.visited.length} 处` }),
        el("div", { class: "fun-meta", text: draft.visited.length ? `逛过：${draft.visited.map((v) => v.area).join("、")}` : "还没逛到哪儿" }),
        draft.canResume === false ? el("div", { class: "fun-meta", text: "这处已不在地点清单中，可以按已有记录回家。" }) : null,
        el("div", { class: "fun-draft-actions" }, draftAction("resume", "继续逛"), draftAction("closeDraft", "按已有记录回家"))
      ));
    }
    const actionHub = createCard({ className: `fun-live${!data.session ? " fun-live-idle" : ""}` });
    actionHub.setAttribute("aria-label", "让她去逛");
    body.appendChild(actionHub);
    if (data.session) {
      const s = data.session;
      const venue = data.places.find((p) => p.id === s.placeId);
      const leftAreas = venue ? venue.areas.filter((a) => !s.visited.some((v) => v.area === a)) : [];
      const leftText = venue?.state === "closed" ? "这处已经打烊" : leftAreas.length ? `还能逛：${leftAreas.slice(0, 5).join("、")}` : "这会儿开放的都逛过了";
      const progress = s.venueAreaCount ? `${s.visited.length}/${s.venueAreaCount}` : String(s.visited.length);
      actionHub.appendChild(el(
        "div",
        null,
        el(
          "div",
          { class: "fun-live-summary" },
          el("h3", { text: `正在${s.placeName}逛` }),
          createBadge(`已逛 ${progress} 处`, "open")
        ),
        s.venueAreaCount > 0 ? el("progress", {
          class: "fun-progress",
          max: s.venueAreaCount,
          value: Math.min(s.visited.length, s.venueAreaCount),
          "aria-label": `已逛 ${progress} 处`
        }) : null,
        el(
          "div",
          { class: "fun-meta" },
          `${s.enteredHm} 进门 · 待了 ${s.stayedMin} 分钟 · 逛了 ${progress} 处`,
          s.stale ? el("span", { class: "fun-stale", text: " · 这一趟挂得有点久了" }) : null
        ),
        el("div", { class: "fun-meta", text: `逛过：${s.visited.length ? s.visited.map((v) => v.area).join("、") : "还没逛到哪儿"}` }),
        el(
          "div",
          { class: "fun-chips" },
          createBadge(`已买 ${s.souvenirs.length} 件`, "accent"),
          createBadge(`拍照 ${s.photos.length} 张`)
        ),
        s.souvenirs.length ? el("div", { class: "fun-chips" }, s.souvenirs.map((x) => createBadge(`买了 ${x}`, "accent"))) : null,
        s.photos.length ? el("div", { class: "fun-chips" }, s.photos.map((x) => createBadge(`📷 ${x}`))) : null,
        s.ate && s.ate.length ? el("div", { class: "fun-chips" }, s.ate.map((x) => el("span", { class: "fun-chip fun-chip-ate", text: `${x.verb}了 ${x.item}` }))) : null,
        s.events.length ? el("ul", { class: "fun-list" }, s.events.slice(-3).map((e) => el("li", { text: e }))) : null,
        venue ? el("div", { class: "fun-meta", text: leftText }) : null
      ));
    } else if (!draft) {
      actionHub.appendChild(createEmptyState({
        icon: "☀",
        title: "这会儿没在逛",
        description: `现在 ${data.nowHm} · ${data.total} 处地方里 ${data.openCount} 处开着。选一个喜欢的地方，从第一次出门开始。`,
        actionLabel: "挑一个地方",
        onAction: () => {
          input.focus();
          input.scrollIntoView?.({ block: "nearest" });
        }
      }));
    }
    const availablePlaces = data.places.filter((place) => place.state !== "closed");
    const plan = data.outing;
    const blocked = Boolean(outingAction) || plan?.available !== true || !availablePlaces.length;
    if (!availablePlaces.some((place) => place.id === outingPlace)) outingPlace = data.recommendationIds?.[0] ?? availablePlaces[0]?.id ?? "";
    if (data.session) outingPlace = data.session.placeId;
    const placeSelect = el(
      "select",
      {
        "aria-label": "让她去逛的地点",
        "data-focus-key": "outing-place",
        disabled: blocked || data.session ? "disabled" : null
      },
      availablePlaces.map((place) => el("option", { value: place.id, text: place.name }))
    );
    placeSelect.value = outingPlace;
    placeSelect.addEventListener("change", () => {
      outingPlace = placeSelect.value;
    });
    const stepSelect = el("select", {
      "aria-label": "这次逛几处",
      "data-focus-key": "outing-steps",
      disabled: blocked ? "disabled" : null
    }, Array.from({ length: 8 }, (_, index) => el("option", { value: index + 1, text: `${index + 1}${!data.session && index === 0 ? " 步（只进门）" : " 处"}` })));
    stepSelect.value = String(outingSteps);
    stepSelect.addEventListener("change", () => {
      outingSteps = Number(stepSelect.value);
      render(currentData);
    });
    const goLabel = data.session ? `再逛 ${outingSteps} 处` : "让她去逛";
    actionHub.appendChild(el(
      "div",
      null,
      el(
        "div",
        { class: "fun-outing-controls" },
        el(
          "div",
          { class: "fun-bar" },
          placeSelect,
          stepSelect,
          el("button", {
            type: "button",
            "aria-label": goLabel,
            "data-focus-key": "outing-go",
            disabled: blocked || !availablePlaces.some((place) => place.id === outingPlace) ? "disabled" : null,
            onclick: () => {
              void goOuting();
            }
          }, outingAction === "outingGo" ? "正在逛…" : goLabel)
        ),
        el(
          "label",
          { class: "fun-notify" },
          el("input", {
            type: "checkbox",
            "aria-label": "通知她聊一聊",
            checked: outingNotify ? "checked" : null,
            "data-focus-key": "outing-notify",
            disabled: outingAction ? "disabled" : null,
            onchange: (event) => {
              outingNotify = event.currentTarget.checked;
            }
          }),
          " 通知她聊一聊"
        )
      ),
      data.session ? createBanner("想回家时，在聊天里告诉她「回家吧」。这一趟会按已有记录收好。") : null,
      el("div", { class: "fun-meta", text: plan?.reason || (data.session ? "继续当前地点，1–8 处；不会换地方、代选、购买或拍照。" : "确认地点和步数后点击出发：1 步只进门，2–8 步在同一地点批量逛。不会代选、购买或拍照。") })
    ));
    if (notice) body.appendChild(el("div", {
      class: "fun-meta fun-outing-result",
      role: notice.error ? "alert" : "status",
      tabindex: "-1",
      text: notice.text
    }));
    const recommendBox = el("section", { class: "fun-recommendations", "aria-label": "此刻推荐" });
    body.appendChild(recommendBox);
    body.appendChild(el("div", { class: "fun-sec", text: "全部地方 · 找一处看看" }));
    const management = el("details", { class: "fun-management" }, el("summary", { text: "地点管理与说明" }));
    const input = el("input", {
      class: "fun-search",
      type: "search",
      placeholder: "搜地方名、别名或标签（庙会 / 室内 / 夜…）",
      "aria-label": "搜索全部地方",
      "data-focus-key": "places-search",
      value: keyword
    });
    input.addEventListener("input", () => {
      keyword = input.value;
      renderList();
    });
    body.appendChild(el("div", { class: "fun-bar" }, input));
    management.appendChild(el(
      "div",
      { class: "fun-hint" },
      `这里只负责看和出发。要改地点（名字、描写、时间、能逛的、纪念品、画风、封面、关联）或添加新地点，请到「地点册」。　预设 ${data.total - data.userVenueCount} 处，自己加了 ${data.userVenueCount} 处。` + (data.overriddenCount ? `　已改过 ${data.overriddenCount} 处预设，可在地点册恢复。` : "") + (data.feast ? "　吃喝的味道会去「鱼的每一天」拿（可在配置里关掉）。" : "　吃喝只记名字、不描述味道（可在配置里打开「去鱼的每一天拿」）。")
    ));
    const filterBar = el("div", { class: "fun-filters", role: "group", "aria-label": "地点快捷筛选" });
    const filterButtons = [];
    for (const label2 of ["全部", "现在开着", "常去", "室内", "户外", "夜游", "我的地点"]) {
      const button2 = el("button", { type: "button", "aria-pressed": String(quickFilter === label2), onclick: () => {
        quickFilter = label2;
        for (const item of filterButtons) item.button.setAttribute("aria-pressed", String(item.label === label2));
        renderList();
      } }, label2);
      filterButtons.push({ label: label2, button: button2 });
      filterBar.appendChild(button2);
    }
    body.appendChild(filterBar);
    const listBox = el("div");
    body.appendChild(listBox);
    body.appendChild(management);
    function renderList() {
      listBox.replaceChildren();
      const kw = keyword.trim().toLowerCase();
      recommendBox.replaceChildren();
      const recommendations = [...new Set(data.recommendationIds ?? [])].map((id) => data.places.find((p) => p.id === id && p.state !== "closed")).filter(Boolean).slice(0, 3);
      if (!kw && quickFilter === "全部" && recommendations.length) {
        const [hero, ...rest] = recommendations;
        const heroOpen = expanded === hero.id && expandedOrigin === "recommend";
        const heroCard = el(
          "div",
          {
            class: `fun-recommend-card fun-hero${heroOpen ? " fun-card-active" : ""}`,
            role: "button",
            tabindex: "0",
            "aria-expanded": heroOpen ? "true" : "false",
            "aria-label": `${hero.name}，${hero.stateLabel}，查看详情`,
            "data-place-id": hero.id,
            onclick: () => toggle(hero.id, true),
            onkeydown: (ev) => {
              if (ev.key === "Enter" || ev.key === " " || ev.key === "Spacebar") {
                ev.preventDefault?.();
                toggle(hero.id, true, true);
              }
            }
          },
          el(
            "div",
            { class: "fun-hero-body" },
            el(
              "div",
              { class: "fun-chips" },
              el("span", { class: "fun-chip fun-chip-on", text: "此刻推荐" }),
              hero.crowdLabel ? el("span", { class: "fun-chip", text: hero.crowdLabel }) : null,
              hero.visitCount > 0 && hero.familiarity ? el("span", { class: "fun-chip fun-familiarity", text: hero.familiarity }) : null,
              hero.phase ? el("span", { class: "fun-chip", text: hero.phase }) : null
            ),
            el(
              "div",
              { class: "fun-card-head" },
              el("h3", { class: "fun-recommend-name", text: hero.name }),
              el("span", { class: "fun-card-state", text: hero.stateLabel })
            ),
            el("p", { class: "fun-recommend-reason", text: hero.revisitReason || hero.desc }),
            el(
              "div",
              { class: "fun-chips" },
              el("span", { class: "fun-chip", text: `${hero.hours.open}–${hero.hours.close}` }),
              hero.tags?.length ? el("span", { class: "fun-chip", text: hero.tags[0] }) : null
            )
          ),
          sceneArt(hero)
        );
        recommendBox.appendChild(heroCard);
        if (heroOpen) recommendBox.appendChild(detail(hero));
        if (rest.length) {
          recommendBox.appendChild(el("p", { class: "fun-note", text: "点卡片看详情，或直接从卡片里带她出发。" }));
          recommendBox.appendChild(el("div", { class: "fun-recommend-grid" }, rest.map((p) => {
            const selected = expanded === p.id && expandedOrigin === "recommend";
            const cell2 = el("div", { class: selected ? "fun-cell fun-cell-open" : "fun-cell" }, card(p, true));
            if (selected) cell2.appendChild(detail(p));
            return cell2;
          })));
        }
      }
      const filtered = data.places.filter((p) => {
        const tags = p.tags ?? [];
        if (quickFilter === "现在开着") return p.state !== "closed";
        if (quickFilter === "我的地点") return p.userVenue;
        if (quickFilter === "常去") return p.visitCount >= 2;
        if (quickFilter === "室内") return tags.some((tag) => tag.includes("室内"));
        if (quickFilter === "户外") return tags.some((tag) => /户外|室外/.test(tag));
        if (quickFilter === "夜游") return tags.some((tag) => /夜/.test(tag));
        return true;
      });
      const matched = kw ? filtered.filter((p) => p.name.toLowerCase().includes(kw) || p.aliases.some((a) => a.toLowerCase().includes(kw)) || p.tags.some((t) => t.toLowerCase().includes(kw))) : filtered;
      const open = matched.filter((p) => p.state !== "closed");
      const closed = matched.filter((p) => p.state === "closed");
      const cell = (p) => {
        const isOpen = expanded === p.id && expandedOrigin === "list";
        const wrap = el("div", { class: isOpen ? "fun-cell fun-cell-open" : "fun-cell" });
        wrap.appendChild(card(p));
        if (isOpen) wrap.appendChild(detail(p));
        return wrap;
      };
      const section = (title, items) => {
        if (!items.length) return;
        listBox.appendChild(el("div", { class: "fun-sec", text: title }));
        listBox.appendChild(el("div", { class: "fun-grid" }, items.map(cell)));
      };
      section(kw || quickFilter !== "全部" ? `筛选结果 · 开着的（${open.length}）` : `开着的（${open.length}）`, open);
      section("已经关了", closed);
      if (!matched.length) {
        const empty = createEmptyState({
          title: "没有符合条件的地方",
          description: kw ? `没有匹配「${keyword}」的地方，试试其他筛选。` : "这个筛选下还没有地方，换一项看看。",
          actionLabel: "查看全部地方",
          onAction: () => {
            keyword = "";
            quickFilter = "全部";
            input.value = "";
            for (const item of filterButtons) item.button.setAttribute("aria-pressed", String(item.label === "全部"));
            renderList();
            input.focus();
          }
        });
        empty.classList.add("fun-empty");
        listBox.appendChild(empty);
      }
    }
    const card = (p, recommended = false) => {
      const selected = expanded === p.id && expandedOrigin === (recommended ? "recommend" : "list");
      const cls = [recommended ? "fun-recommend-card" : "fun-card"];
      if (p.state === "closed") cls.push("fun-card-closed");
      else if (p.state === "closingSoon") cls.push("fun-card-soon");
      else cls.push("fun-card-open");
      if (selected) cls.push("fun-card-active");
      const stateCls = p.state === "open" ? "fun-card-state-open" : p.state === "closingSoon" ? "fun-card-state-soon" : "";
      const node2 = el(
        "div",
        {
          class: cls.join(" "),
          role: "button",
          tabindex: "0",
          "aria-expanded": selected ? "true" : "false",
          "aria-label": `${p.name}，${p.stateLabel}，查看详情`,
          "data-place-id": p.id,
          onclick: () => toggle(p.id, recommended),
          onkeydown: (ev) => {
            if (ev.key === "Enter" || ev.key === " " || ev.key === "Spacebar") {
              ev.preventDefault?.();
              toggle(p.id, recommended, true);
            }
          }
        },
        sceneArt(p),
        el(
          "div",
          { class: "fun-card-head" },
          el("span", { class: recommended ? "fun-recommend-name" : "fun-card-name", text: p.name }),
          p.phase ? el("span", { class: "fun-chip fun-chip-phase", text: p.phase }) : null,
          el("span", { class: `fun-card-state ${stateCls}`, text: p.stateLabel }),
          el("span", { class: "fun-card-arrow", text: selected ? "⌃" : "⌄" })
        ),
        recommended ? el("div", { class: "fun-recommend-reason", text: p.revisitReason || p.desc }) : null,
        recommended ? null : el("div", { class: "fun-card-desc", text: p.desc }),
        !recommended && p.revisitReason ? el("div", { class: "fun-meta", text: p.revisitReason }) : null,
        el(
          "div",
          { class: "fun-card-foot" },
          el("span", { text: `${p.hours.open}–${p.hours.close}` }),
          el("span", { text: p.crowdLabel }),
          el("span", { text: `${p.areaCount} 处可逛` }),
          p.food ? el("span", { class: "fun-chip fun-chip-ate", text: p.food.verb === "喝" ? "能喝" : "能吃" }) : null,
          p.visitCount > 0 && p.familiarity ? el("span", { class: "fun-chip fun-familiarity", text: p.familiarity }) : null,
          p.visitCount > 0 ? el("span", { class: "fun-chip", text: `去过 ${p.visitCount} 次` }) : null,
          p.visitCount > 0 && p.recent ? el("span", { class: "fun-chip", text: "刚去过" }) : null
        )
      );
      return node2;
    };
    function toggle(id, recommended = false, keyboard = false) {
      const origin = recommended ? "recommend" : "list";
      const wasOpen = expanded === id && expandedOrigin === origin;
      expanded = wasOpen ? null : id;
      expandedOrigin = origin;
      renderList();
      if (keyboard) [...(recommended ? recommendBox : listBox).querySelectorAll(recommended ? ".fun-recommend-card" : ".fun-card")].find((node2) => node2.getAttribute("data-place-id") === id)?.focus?.();
      if (!wasOpen) {
        const active = (recommended ? recommendBox : listBox).querySelector(".fun-card-active");
        const target = active?.parentNode ?? active;
        if (target && typeof target.scrollIntoView === "function") {
          target.scrollIntoView({ block: "nearest", behavior: "auto" });
        }
      }
    }
    const detail = (p) => {
      const d = el(
        "div",
        { class: "fun-detail" },
        el(
          "div",
          { class: "fun-detail-top" },
          el(
            "h4",
            { text: p.name },
            p.overridden ? el("span", { class: "fun-chip fun-chip-on", text: "已改", style: { marginLeft: "6px" } }) : null
          ),
          el(
            "div",
            { class: "fun-detail-actions" },
            p.state !== "closed" && data.outing?.available === true && (!data.session || data.session.placeId === p.id) ? el(
              "button",
              {
                type: "button",
                class: "fun-primary",
                disabled: outingAction ? "disabled" : null,
                onclick: (ev) => {
                  ev?.stopPropagation?.();
                  outingPlace = p.id;
                  void goOuting();
                }
              },
              outingAction === "outingGo" ? "正在逛…" : data.session ? "在这里再逛几步" : "带她去这里逛"
            ) : null,
            el("button", {
              class: "fun-detail-close",
              type: "button",
              title: "收起",
              onclick: (ev) => {
                ev?.stopPropagation?.();
                expanded = null;
                renderList();
              }
            }, "收起")
          )
        ),
        sceneArt(p, true),
        el("p", { class: "fun-dim", text: `${p.kindLabel} · ${p.crowdLabel} · ${p.hours.open}–${p.hours.close} · ${p.stateLabel}` }),
        // 此刻的那段描写：有阶段的场所显示的是「这会儿的样子」，不是通用那段。
        el("p", { class: "fun-detail-desc", text: p.desc }),
        // 时段一览：让她和主人都看得出「换个时间来是另一副样子」。
        p.phases && p.phases.length > 1 ? el(
          "div",
          {},
          el("div", { class: "fun-sec", text: "不同时段" }),
          el("div", { class: "fun-phases" }, p.phases.map((ph) => el("span", {
            class: ph.label === p.phase ? "fun-chip fun-chip-phase fun-chip-on" : "fun-chip",
            title: `${ph.from}–${ph.to}`,
            text: `${ph.label} ${ph.from}–${ph.to}`
          })))
        ) : null,
        // 三块并成一排：能逛的 / 纪念品 / 拍照点，省纵向高度（原来三个小节摞起来很高）。
        el(
          "div",
          { class: "fun-detail-cols" },
          el(
            "div",
            { class: "fun-detail-col" },
            el("div", { class: "fun-sec", text: "能逛的" }),
            el("ul", { class: "fun-list" }, p.areas.map((a) => el("li", { text: a })))
          ),
          el(
            "div",
            { class: "fun-detail-col" },
            el("div", { class: "fun-sec", text: "纪念品" }),
            el("div", { class: "fun-chips" }, p.souvenirs.map((s) => el("span", { class: "fun-chip" }, itemIcon(s), s))),
            el("div", { class: "fun-sec", text: "拍照点" }),
            el("div", { class: "fun-chips" }, p.photoSpots.map((s) => el("span", { class: "fun-chip", text: s }))),
            p.food ? el(
              "div",
              {},
              el("div", { class: "fun-sec", text: `能${p.food.verb}的` }),
              el("div", { class: "fun-chips" }, p.food.items.map((s) => el("span", { class: "fun-chip", text: s }))),
              el("div", { class: "fun-note", text: `味道不在这儿——装了「鱼的每一天」才有九维口感，没装就只知道${p.food.verb}了什么。` })
            ) : null
          )
        ),
        el(
          "div",
          { class: "fun-scene" },
          p.hasScene ? el("span", {}, "生图时 ", el("b", { text: `scene 填「${p.scene}」` }), `，outfits 建议「${p.outfit}」`) : el("span", {}, "素材库里没有这处的场景，生图时 ", el("b", { text: "scene 不用填" }), "，把地方写进 prompt 就行")
        ),
        el("div", { class: "fun-note", text: "要改这处地点（名字、描写、时间、能逛的、纪念品、画风、封面、关联），请到「地点册」——那里是唯一的编辑器。" })
      );
      d.appendChild(historyView(p.id));
      return d;
    };
    renderList();
    restoreFocus();
  };
  const load = async () => {
    const sequence = ++loadSequence;
    try {
      const data = await ctx.invoke("list");
      if (sequence !== loadSequence || ctx.signal?.aborted) return;
      if (!data?.ok) throw new Error(data?.error ?? "返回不正常");
      status.replaceChildren();
      render(data);
    } catch (err) {
      if (sequence !== loadSequence || ctx.signal?.aborted) return;
      if (currentData) status.replaceChildren(errorCard(err, load, true));
      else {
        status.replaceChildren();
        body.replaceChildren(
          heading("今天，想去哪儿？", "有些地方适合热闹，有些地方适合慢慢待着。"),
          el("div", { class: "fun-error-state" }, errorCard(err, load))
        );
      }
    }
  };
  async function goOuting() {
    if (outingAction || currentData?.outing?.available !== true) return;
    const payload = {
      place: outingPlace,
      steps: outingSteps,
      notify: outingNotify,
      ...currentData.session ? { tripId: currentData.session.id } : {}
    };
    outingAction = "outingGo";
    notice = null;
    ++loadSequence;
    render(currentData);
    try {
      const result = await ctx.invoke("outingGo", [payload]);
      notice = { text: result.text || result.error || "行程已更新。", error: !result.ok };
    } catch (error) {
      notice = { text: error?.message ?? String(error), error: true };
    } finally {
      if (!ctx.signal?.aborted) {
        currentData = { ...currentData, outing: { ...currentData.outing, available: false, reason: "请刷新确认当前行程。" } };
        await load();
        outingAction = "";
        render(currentData);
        body.querySelector(".fun-outing-result")?.focus?.();
      }
    }
  }
  async function resolveDraft(method, id) {
    if (outingAction) return;
    outingAction = method;
    notice = null;
    render(currentData);
    try {
      const result = await ctx.invoke(method, [{ id }]);
      if (!result?.ok) throw new Error(result?.error ?? "行程更新失败");
      notice = { text: result.text || "行程已更新。" };
      currentData = { ...currentData, draft: null };
    } catch (err) {
      notice = { text: err?.message ?? String(err), error: true };
    } finally {
      outingAction = "";
      if (ctx.signal?.aborted) return;
      render(currentData);
      await load();
      body.querySelector(".fun-outing-result")?.focus?.();
    }
  }
  void load();
  ctx.interval(() => {
    void load();
  }, 6e4);
  return { refresh: load };
}
function memoryEmpty(ctx, title, description) {
  const empty = createEmptyState({ title, description });
  empty.classList.add("fun-empty");
  empty.appendChild(el("a", {
    class: "fun-ui-button fun-ui-button-primary fun-memory-outing",
    href: `#/provider/${encodeURIComponent(ctx.pageId || "world:fun")}/outing`,
    text: "前往「自己去逛」"
  }));
  return empty;
}
function mountBook(ctx) {
  const root = ctx.root;
  root.replaceChildren();
  const box = shell(root);
  box.classList.add("fun-ui", "fun-memories");
  const body = el("div");
  box.appendChild(body);
  let bookTab = "all";
  let bookKeyword = "";
  let bookPlace = "";
  let bookDate = "";
  const expandedTrips = /* @__PURE__ */ new Set();
  const status = feedback(box);
  body.appendChild(el("div", { class: "fun-loading", role: "status", text: "正在翻开纪念册…" }));
  const pending = /* @__PURE__ */ new Set();
  const errors = /* @__PURE__ */ new Map();
  let currentData = null;
  const render = (data) => {
    const restoreFocus = rememberFocus(body);
    currentData = data;
    body.replaceChildren(heading("那些一起出门的日子。", "每一趟都留在这里，想起时再翻一翻。"));
    if (data.session) body.appendChild(createCard({
      className: "fun-live",
      title: "正在逛 · " + data.session.placeName,
      badge: createBadge("进行中", "open"),
      body: data.session.summary
    }));
    else if (data.draft) body.appendChild(createCard({
      className: "fun-live",
      title: "未完行程 · " + data.draft.placeName,
      badge: createBadge("等待继续", "warm"),
      body: "这趟还没有收进手账，回到「自己去逛」即可继续。"
    }));
    const tabs = el("nav", { class: "fun-tabs", "aria-label": "纪念册分类" });
    for (const [id, label2] of [["all", "全部行程"], ["kept", "珍藏"]]) tabs.appendChild(el("button", {
      type: "button",
      "aria-pressed": String(bookTab === id),
      onclick: () => {
        bookTab = id;
        render(currentData);
      }
    }, label2));
    if (!data.total && !(data.keepsakeCount > 0)) {
      body.appendChild(tabs);
      body.appendChild(memoryEmpty(ctx, "纪念册还是空的", data.session || data.draft ? "这趟行程还在路上，回到「自己去逛」继续，回家收摊后就会收进手账。" : "去「自己去逛」选个地方，逛一逛再回家，第一趟行程就会留在这里。"));
      restoreFocus();
      return;
    }
    body.appendChild(createCard({ className: "fun-memory-overview", body: el(
      "div",
      { class: "fun-stats" },
      stat(data.totalRecent ?? data.total, "近期行程"),
      stat(data.keepsakeCount ?? 0, "珍藏"),
      stat(data.visitedAreaCount, "处逛过"),
      stat(data.souvenirCount, "件纪念品"),
      stat(data.photoCount, "张照片")
    ) }));
    if (data.mostVisited?.length) body.appendChild(el(
      "details",
      { class: "fun-visited-history" },
      el("summary", { text: "常去的" }),
      el("div", { class: "fun-chips" }, data.mostVisited.slice(0, 8).map((m) => el("span", { class: "fun-chip", text: `${m.name} ×${m.times}` })))
    ));
    const main = el("div", { class: "fun-book-main" });
    body.appendChild(main);
    main.appendChild(tabs);
    const search = el("input", { class: "fun-book-search", type: "search", placeholder: "搜地点、同行人、日期、备注或沿途回忆", value: bookKeyword, "aria-label": "搜索纪念册", "data-focus-key": "book-search" });
    const placeOptions = new Map((data.trips ?? []).map((trip) => [trip.placeId, trip.placeName]));
    const place = el(
      "select",
      { class: "fun-book-place", "aria-label": "按地点筛选行程", "data-focus-key": "book-place" },
      el("option", { value: "", text: "所有地点" }),
      [...placeOptions].map(([id, name]) => el("option", { value: id, text: name }))
    );
    place.value = bookPlace;
    const days = [...new Set((data.trips ?? []).map((trip) => trip.day || "unknown"))];
    const date2 = el(
      "select",
      { class: "fun-book-date", "aria-label": "按日期筛选行程", "data-focus-key": "book-date" },
      el("option", { value: "", text: "所有日期" }),
      days.map((day) => el("option", { value: day, text: day === "unknown" ? "日期不详" : day }))
    );
    date2.value = bookDate;
    const reset = el("button", { type: "button", class: "fun-ui-button fun-ui-button-ghost", text: "清除筛选", onclick: () => {
      bookKeyword = bookPlace = bookDate = "";
      search.value = place.value = date2.value = "";
      renderResults();
      search.focus();
    } });
    main.appendChild(el(
      "div",
      { class: "fun-album-filters" },
      el("label", { class: "fun-memory-filter-field" }, "搜索回忆", search),
      el("label", { class: "fun-memory-filter-field" }, "地点", place),
      el("label", { class: "fun-memory-filter-field" }, "日期", date2),
      reset
    ));
    const results = el("div", { class: "fun-book-results" });
    main.appendChild(results);
    const allTrips = data.trips ?? [];
    const textFor = (trip) => [
      trip.placeName,
      trip.company,
      trip.day,
      trip.note,
      trip.summary,
      ...(trip.visited ?? []).map((area) => typeof area === "string" ? area : area.area),
      ...trip.events ?? [],
      ...trip.souvenirs ?? [],
      ...trip.photos ?? [],
      ...(trip.choices ?? []).map((choice) => choice.event + " " + choice.result),
      ...(trip.timeline ?? []).map((entry) => entry.text)
    ].filter(Boolean).join(" ").toLowerCase();
    const renderResults = () => {
      results.replaceChildren();
      const keyword = bookKeyword.trim().toLowerCase();
      const trips = allTrips.filter((trip) => {
        if (bookTab === "kept" && !trip.kept) return false;
        if (bookPlace && trip.placeId !== bookPlace) return false;
        if (bookDate && (trip.day || "unknown") !== bookDate) return false;
        if (!keyword) return true;
        return textFor(trip).includes(keyword);
      });
      if (keyword || bookPlace || bookDate) results.appendChild(el("div", { class: "fun-note", role: "status", text: "找到 " + trips.length + " 趟行程。" }));
      const appendTrip = (trip, parent) => {
        const open = expandedTrips.has(trip.id);
        const toggleKeep = async () => {
          if (pending.has(trip.id)) return;
          pending.add(trip.id);
          errors.delete(trip.id);
          renderResults();
          try {
            const result = await ctx.invoke("favorite", [{ id: trip.id, keep: !trip.kept }]);
            if (!result?.ok) throw new Error(result?.error ?? "珍藏状态保存失败");
            await load(true);
          } catch (error) {
            errors.set(trip.id, error?.message ?? String(error));
          } finally {
            pending.delete(trip.id);
            render(currentData ?? data);
          }
        };
        const card = createCard({ className: "fun-trip fun-ticket" });
        card.append(
          el(
            "div",
            { class: "fun-ticket-date" },
            el("b", { text: String(Number(String(trip.day ?? "").slice(-2)) || "—") }),
            el("small", { text: (trip.day || "").slice(0, 7) || "日期不详" }),
            el("small", { text: trip.enteredHm || "时间不详" })
          ),
          el(
            "div",
            { class: "fun-ticket-main" },
            el(
              "div",
              { class: "fun-trip-head" },
              el("span", { class: "fun-trip-name", text: trip.placeName }),
              trip.auto ? createBadge("自己出门", "open") : null,
              trip.kept ? createBadge("已珍藏", "warm") : null,
              el("span", { class: "fun-trip-when", text: (() => {
                const enteredHm = trip.enteredHm || "时间不详";
                const leftHm = trip.leftHm || "时间不详";
                const when = enteredHm === leftHm ? enteredHm : `${enteredHm}–${leftHm}`;
                return when + (trip.stayedMin ? ` · ${trip.stayedMin} 分钟` : "");
              })() })
            ),
            trip.postcard ? el("div", { class: "fun-postcard", "aria-label": "明信片", text: trip.postcard }) : null,
            el("div", { class: "fun-trip-sum", text: trip.summary }),
            trip.company ? el("div", { class: "fun-trip-extras", text: `同行 · ${trip.company}` }) : null,
            el(
              "div",
              { class: "fun-trip-actions" },
              el("button", { type: "button", class: "fun-detail-toggle", "data-trip-id": trip.id, "aria-expanded": String(open), onclick: () => {
                if (open) expandedTrips.delete(trip.id);
                else expandedTrips.add(trip.id);
                renderResults();
                [...results.querySelectorAll(".fun-detail-toggle")].find((button2) => button2.getAttribute("data-trip-id") === trip.id)?.focus?.();
              } }, open ? "收起详情" : "查看详情"),
              el("button", { type: "button", disabled: pending.has(trip.id) ? "disabled" : null, onclick: toggleKeep }, pending.has(trip.id) ? "保存中…" : trip.kept ? "取消珍藏" : "珍藏"),
              errors.has(trip.id) ? el("span", { class: "fun-trip-error", role: "alert", text: errors.get(trip.id) }) : null
            )
          )
        );
        card.setAttribute("data-trip-id", trip.id);
        if (open) card.querySelector(".fun-ticket-main").appendChild(tripDetails(trip));
        parent.appendChild(card);
      };
      let previousDay = null;
      for (const trip of trips) {
        if (trip.day !== previousDay) {
          results.appendChild(el("div", { class: "fun-date", text: trip.day || "日期不详" }));
          previousDay = trip.day;
        }
        appendTrip(trip, results);
      }
      if (!trips.length) {
        const filtered = Boolean(keyword || bookPlace || bookDate);
        const empty = filtered || bookTab === "kept" ? createEmptyState({
          title: filtered ? "没有匹配的行程" : "还没有珍藏的行程。",
          description: filtered ? "试试其他地点、日期或搜索词。" : "在全部行程中点「珍藏」，就能把喜欢的日子留在这里。",
          actionLabel: filtered ? "清除筛选" : "查看全部行程",
          onAction: () => {
            bookTab = "all";
            bookKeyword = bookPlace = bookDate = "";
            render(currentData);
          }
        }) : memoryEmpty(ctx, "还没有可回看的行程。", "前往「自己去逛」完成一趟行程，再来翻翻手账。");
        empty.classList.add("fun-empty");
        results.appendChild(empty);
      }
    };
    search.addEventListener("input", () => {
      bookKeyword = search.value;
      renderResults();
    });
    place.addEventListener("change", () => {
      bookPlace = place.value;
      renderResults();
    });
    date2.addEventListener("change", () => {
      bookDate = date2.value;
      renderResults();
    });
    renderResults();
    restoreFocus();
  };
  const stat = (n, label2) => el(
    "div",
    { class: "fun-stat" },
    el("b", { text: String(n) }),
    el("span", { text: label2 })
  );
  const load = async (propagate = false) => {
    try {
      const data = await ctx.invoke("list");
      if (!data?.ok) throw new Error(data?.error ?? "返回不正常");
      status.replaceChildren();
      render(data);
    } catch (err) {
      if (propagate) throw err;
      if (currentData) status.replaceChildren(errorCard(err, load, true));
      else {
        status.replaceChildren();
        body.replaceChildren(
          heading("那些一起出门的日子。", "每一趟都留在这里，想起时再翻一翻。"),
          el("div", { class: "fun-error-state" }, errorCard(err, load))
        );
      }
    }
  };
  void load();
  return { refresh: load };
}
function mountShelf(ctx) {
  const root = ctx.root;
  root.replaceChildren();
  const box = shell(root);
  box.classList.add("fun-ui", "fun-memories");
  const body = el("div");
  box.appendChild(body);
  const status = feedback(box);
  let currentData = null;
  let shelfPlace = "";
  body.appendChild(el("div", { class: "fun-loading", role: "status", text: "正在整理纪念品架…" }));
  const stat = (n, label2) => el(
    "div",
    { class: "fun-stat" },
    el("b", { text: String(n) }),
    el("span", { text: label2 })
  );
  const pct = (part) => `${part.done}/${part.total}`;
  const memoryTrip = tripLookup(ctx, "trip", "id", "回看这趟行程");
  const shelfKeepsakes = (data) => {
    if (Array.isArray(data.items) && data.items.length) return data.items;
    return (data.byPlace ?? []).flatMap((group) => (group.items ?? []).map((item) => ({ ...item, placeName: item.placeName || group.placeName })));
  };
  const keepsakeCard = (it) => el(
    "details",
    { class: "fun-keepsake" },
    el(
      "summary",
      null,
      itemIcon(it.name),
      el("strong", { text: it.name }),
      el("span", { class: "fun-keepsake-place", text: `${it.placeName || "未记地点"}${it.firstDay ? ` · ${it.firstDay}` : ""}` }),
      createBadge(it.times > 1 ? `收藏 ${it.times} 次` : "收藏 1 次", "warm")
    ),
    createCard({ className: "fun-keepsake-records", body: [
      it.archivedCount ? el("div", { class: "fun-note", text: `${it.archivedCount} 次收藏仅保留账本，详细行程已不在近期记录中。` }) : null,
      ...(it.memories ?? []).map((m) => el(
        "div",
        { class: "fun-trip-sum" },
        el("div", { text: `${m.day || "日期不详"} · ${m.summary}` }),
        m.note ? el("div", { text: `你记的：${m.note}` }) : null,
        m.id ? memoryTrip(m.id) : null
      ))
    ] })
  );
  const render = (data) => {
    const restoreFocus = rememberFocus(body);
    currentData = data;
    body.replaceChildren(heading("带回来的小东西。", "一件纪念品，连着一处地方，也连着那一天。"));
    const progressRows = Array.isArray(data.progress) ? data.progress : [];
    if (progressRows.length) {
      const visitedPlaces = Number.isFinite(data.visitedPlaces) ? data.visitedPlaces : progressRows.filter((place) => place.visits > 0).length;
      const placeCount = progressRows.length;
      const pieces = Number.isFinite(data.pieces) ? data.pieces : 0;
      body.appendChild(el(
        "section",
        { class: "fun-global-progress", "aria-label": "全图鉴探索进度" },
        el("div", { text: `已踏足 ${visitedPlaces} / ${placeCount} 处地点 · 收集 ${pieces} 件纪念品` }),
        el("progress", {
          class: "fun-progress",
          max: placeCount,
          value: Math.min(visitedPlaces, placeCount),
          "aria-label": `已踏足 ${visitedPlaces} / ${placeCount} 处地点`
        })
      ));
    }
    if (!data.total) {
      body.appendChild(memoryEmpty(ctx, "架子上还什么都没有", "去「自己去逛」带回一件纪念品，这里会记录它来自哪里、连着哪一天。"));
    }
    body.appendChild(createCard({ className: "fun-memory-overview", body: el(
      "div",
      { class: "fun-stats" },
      stat(data.total, "样东西"),
      stat(data.pieces, "件"),
      stat(data.places, "处地方"),
      stat(data.completePlaces, "处逛遍")
    ) }));
    body.appendChild(el("div", { class: "fun-note", text: "收藏账本长期保留；详细行程可查看最近 40 趟与珍藏行程。进度按当前场所清单统计，移除或改名不删除旧回忆。" }));
    const keepsakes = shelfKeepsakes(data);
    const shelves = (data.byPlace ?? []).filter((group) => (group.items ?? []).length);
    if (keepsakes.length) {
      body.appendChild(el("div", { class: "fun-sec", text: "展示柜" }));
      const places = [...new Set(keepsakes.map((item) => item.placeName || "未记地点"))];
      if (!places.includes(shelfPlace)) shelfPlace = "";
      const place = el(
        "select",
        { "aria-label": "按地点筛选纪念品", "data-focus-key": "shelf-place" },
        el("option", { value: "", text: "所有地点" }),
        places.map((name) => el("option", { value: name, text: name }))
      );
      place.value = shelfPlace;
      const cabinet = el("div", { class: "fun-shelf-cabinet" });
      const count = el("span", { role: "status", class: "fun-note" });
      const paintCabinet = () => {
        const visible = keepsakes.filter((item) => !shelfPlace || (item.placeName || "未记地点") === shelfPlace);
        cabinet.replaceChildren(...visible.map(keepsakeCard));
        count.textContent = `${visible.length} 样纪念品`;
      };
      place.addEventListener("change", () => {
        shelfPlace = place.value;
        paintCabinet();
      });
      body.appendChild(el("div", { class: "fun-shelf-filters" }, el("label", {}, "纪念品地点 ", place), count));
      body.appendChild(cabinet);
      paintCabinet();
      if (shelves.length) body.appendChild(el(
        "div",
        { class: "fun-chips fun-shelf-places" },
        shelves.map((group) => el("span", { class: "fun-chip", text: `${group.placeName} ${group.items.length} 样` }))
      ));
    }
    const visited = (data.progress ?? []).filter((p) => p.visits > 0);
    if (visited.length) {
      body.appendChild(el(
        "div",
        { class: "fun-sec-row" },
        el("div", { class: "fun-sec", text: "快要逛遍的地方" }),
        el("span", { class: "fun-note", text: `逛过的 ${visited.length} 处 · 按当前地点内容统计` })
      ));
      body.appendChild(el("div", { class: "fun-progress-grid" }, visited.map((p) => {
        const left = p.areas.left.length;
        return createCard({ className: "fun-trip fun-progress-card", body: [
          el(
            "div",
            { class: "fun-trip-head" },
            el("span", { class: "fun-trip-name", text: p.placeName }),
            el("span", { class: "fun-trip-when", text: `去过 ${p.visits} 次 · ${p.percent}%` })
          ),
          el("progress", { class: "fun-progress", max: "100", value: String(p.percent), "aria-label": `${p.placeName}探索进度 ${p.percent}%` }),
          el("div", { class: "fun-meta", text: `逛过 ${pct(p.areas)}${p.souvenirs.total ? ` · 纪念品 ${pct(p.souvenirs)}` : ""}${p.photos.total ? ` · 拍过 ${pct(p.photos)}` : ""}` }),
          p.phases?.length ? el("div", { class: "fun-note fun-visited-phases", text: `去过的时段：${p.phases.join("、")}` }) : null,
          left ? el("div", { class: "fun-trip-sum", text: `还差：${p.areas.left.slice(0, 6).join("、")}${left > 6 ? ` 等 ${left} 处` : ""}` }) : el("div", { class: "fun-trip-sum", text: "这一处已经逛遍了。" })
        ] });
      })));
    }
    restoreFocus();
  };
  const load = async () => {
    try {
      const data = await ctx.invoke("list");
      if (!data?.ok) throw new Error(data?.error ?? "返回不正常");
      status.replaceChildren();
      render(data);
    } catch (err) {
      if (currentData) status.replaceChildren(errorCard(err, load, true));
      else {
        status.replaceChildren();
        body.replaceChildren(
          heading("带回来的小东西。", "一件纪念品，连着一处地方，也连着那一天。"),
          el("div", { class: "fun-error-state" }, errorCard(err, load))
        );
      }
    }
  };
  void load();
  return { refresh: load };
}
var panelSequence = 0;
function mergedPanel(ctx, sections, initial = 0) {
  ctx.root.replaceChildren();
  ensureStyle(ctx.root);
  const doc = ctx.root.ownerDocument;
  const nav = doc.createElement("div");
  const key = `fun-panel-${++panelSequence}`;
  let active = Math.min(Math.max(initial, 0), sections.length - 1);
  nav.className = "fun-panel-tabs";
  nav.setAttribute("role", "tablist");
  nav.setAttribute("aria-orientation", "horizontal");
  const panes = [];
  const buttons = [];
  const activate = (next, focus = false) => {
    active = (next + sections.length) % sections.length;
    sections.forEach((_, i) => {
      const selected = i === active;
      panes[i].hidden = !selected;
      buttons[i].setAttribute("aria-selected", selected ? "true" : "false");
      buttons[i].setAttribute("tabindex", selected ? "0" : "-1");
    });
    if (focus) buttons[active].focus();
  };
  sections.forEach((section, index) => {
    const pane = doc.createElement("section");
    const button2 = doc.createElement("button");
    pane.setAttribute("id", `${key}-panel-${index}`);
    pane.hidden = index !== active;
    pane.setAttribute("role", "tabpanel");
    pane.setAttribute("aria-labelledby", `${key}-tab-${index}`);
    button2.setAttribute("id", `${key}-tab-${index}`);
    button2.type = "button";
    button2.textContent = section.title;
    button2.setAttribute("role", "tab");
    button2.setAttribute("aria-controls", pane.getAttribute("id"));
    button2.setAttribute("aria-selected", index === active ? "true" : "false");
    button2.setAttribute("tabindex", index === active ? "0" : "-1");
    button2.addEventListener("click", () => activate(index));
    button2.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        activate(index + 1, true);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        activate(index - 1, true);
      } else if (event.key === "Home") {
        event.preventDefault();
        activate(0, true);
      } else if (event.key === "End") {
        event.preventDefault();
        activate(sections.length - 1, true);
      }
    });
    buttons.push(button2);
    panes.push(pane);
    nav.appendChild(button2);
    ctx.root.appendChild(pane);
    const childCtx = { ...ctx, root: pane, invoke: (method, args = []) => ctx.invoke(method, [...args, { __panelSource: section.source }]) };
    section.mount(childCtx);
  });
  ctx.root.prepend(nav);
}
function mountOuting(ctx) {
  mergedPanel(ctx, [
    { title: "此刻去逛", source: "places", mount: mountPlaces2 },
    { title: "地点册", source: "locations", mount: mountPlaces }
  ]);
}
function mountJournal(ctx) {
  mergedPanel(ctx, [
    { title: "行程手账", source: "book", mount: mountBook },
    { title: "珍藏柜", source: "shelf", mount: mountShelf }
  ]);
}
function mountStoryJournal(ctx) {
  const doc = ctx.root.ownerDocument;
  const main = doc.createElement("section");
  const library = doc.createElement("section");
  library.className = "fun-story-pane";
  ctx.root.replaceChildren(main);
  let authoring = null;
  let panel = null;
  const pane = () => {
    if (!authoring) {
      authoring = mountStories({ ...ctx, root: library, openEditor: () => {
        if (library.getAttribute("data-mode") !== "author") panel?.goAuthor?.();
      } });
    }
    return library;
  };
  const show = (mode) => {
    pane();
    library.setAttribute("data-mode", mode);
    return library;
  };
  panel = mountFishStory({
    ...ctx,
    root: main,
    authorNode: () => show("author"),
    packNode: () => show("packs"),
    openAuthor: () => {
      show("author");
      authoring.expand();
    }
  });
  injectSharedStyles(ctx.root);
}
function mountHomePanel(ctx) {
  const mounted = mountHome(ctx);
  injectSharedStyles(ctx.root);
  return mounted;
}
var testMounts = { home: mountHome, places: mountPlaces2, locations: mountPlaces, story: mountFishStory, stories: mountStories, book: mountBook, shelf: mountShelf };
var webui_default = {
  panels: {
    home: { mount: mountHomePanel },
    outing: { mount: mountOuting },
    story: { mount: mountStoryJournal },
    journal: { mount: mountJournal }
  }
};
export {
  createActionBar,
  createBadge,
  createBanner,
  createCard,
  createEmptyState,
  webui_default as default,
  testMounts
};
