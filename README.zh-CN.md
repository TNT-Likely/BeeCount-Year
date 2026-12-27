# BeeCount Year · 一笔一光年

BeeCount 的离线 3D 年度账单播放器。App 和自建 Cloud 使用同一份无数据模板。个人也可以通过用户自己的 BeeCount Cloud MCP 只读工具汇总一个账本，生成可断网查看的单个 HTML。无需起 Web 服务，无需修改 App 或自建服务。

[用我的 CSV 生成星球](https://year.beejz.com/?lang=zh-CN) · [English](README.md) · [在线演示](https://tnt-likely.github.io/BeeCount-Year/?lang=zh-CN) · [繁體中文](https://tnt-likely.github.io/BeeCount-Year/?lang=zh-TW)

[![实录，全部使用虚构数据](docs/demo/orbit.webp)](https://tnt-likely.github.io/BeeCount-Year/?lang=zh-CN)

演示中的 1,053 笔收支和 265 个记账日全部由程序生成。可以直接选择一张票根，沿着星轨去看那一天，最后带回一张不含金额的星图。

## 公开活动站

点顶部中央的箭头可以收起或展开工具栏，保留当前章节。公开站打开时尝试自动播放配乐。如果浏览器拦截，点一下画面即可开始。点声波按钮可静音或恢复，活动站内切换语言和导入账本均保留静音状态。

[三题测星球](https://year.beejz.com/?lang=zh-CN#play)可以直接玩。回答三个问题，看看你属于六种消费人格中的哪一种。导入 CSV 后，点击「我的人格」可从这一年的记账习惯生成星球。两种结果都能保存为 1080 × 1440 的海报。

点击「邀请」可以分享小测。选一个跨年心愿就能发起「双星之约」，朋友选完会看到两人专属的明信片。明信片上的二维码会带着回答者的心愿邀请下一位。链接只携带语言和可选的心愿编号，答题内容、人格结果和账本数据都留在当前标签页。

从蜜蜂记账 App 或 Cloud 导出单个账本的 CSV，或解压完整备份中的 transactions.csv。在[活动站](https://year.beejz.com/?lang=zh-CN)点击「导入账本」，选择文件、币种、每月起始日和年份。支持简中、繁中和英文表头的 UTF-8 CSV，上限 12 MiB、10 万行。导入框可下载虚构样例。

文件仅在浏览器内存中处理。刷新或点「清除并退出」即可回到示例。按选定币种统计，跳过未来记录和转账。导出文件可能缺少不计统计标记、本位币折算或完整精度，核账请以原账本为准。

活动站星图只展示年份、心愿和星球类型。扫描星图二维码会以同一种语言打开三题小测。独立演示和私人离线版的星图另含记账天数及笔数。

| 选择账本 | 核对币种和周期 | 保存星图、邀请好友 |
| --- | --- | --- |
| [![导入示例 CSV](docs/demo/choose-zh-CN.jpg)](https://year.beejz.com/?lang=zh-CN#join) | ![确认虚构账本的统计范围](docs/demo/review-zh-CN.jpg) | [![星图和邀请二维码](docs/demo/map-zh-CN.jpg)](https://year.beejz.com/?lang=zh-CN#play) |

以上实录使用可下载的虚构 CSV，选取 2025 年、每月 10 日起算。点击网站顶部的 GitHub 图标可直接打开本仓库。

## 为 App 和 Cloud 构建

用 Python 3.10 或以上版本运行以下命令，无需访问账本或联网。

~~~sh
python3 bundle.py
(cd dist && shasum -a 256 -c SHA256SUMS)
~~~

- 将 `dist/player.html` 分别放到 App 的 `assets/year/player.html` 和 Cloud 的 `frontend/apps/web/src/annual-story/player.html`。Cloud 还需复制 `dist/annual_story.py` 到 `src/annual_story.py`。两个仓库均随源码固定文件和上游版本，构建时无须访问 GitHub。
- 宿主将汇总中的 `source` 设为 `app` 或 `web`，两端均隐藏重复标志。Cloud 默认静音。App 在首帧就绪及恢复前台时调用 `window.setAnnualActive(true)` 播放离线配乐，退后台或关闭时传入 `false` 暂停。手动静音在本次观看期间持续有效。从跨年邀请进入时额外传入 `invited: true`，跳过片头。就绪信号为 App 的 `YearPoster` 消息 `ready` 或网页父窗口收到的 `annual-story-ready`，均不带账务数据。网页接收方须校验消息来自当前播放器窗口。
- 宿主只替换三种标记。年份 `@YEAR@` 取整数，`@LABEL@` 取固定来源说明，`@DATA@` 取年度汇总 JSON 的 UTF-8 Base64。用户输入不可直接拼入 HTML 或脚本。脚本由 CSP 哈希锁定，禁止联网。
- 汇总格式见 `report.py` 的 `rollup` 和 `tests/fixture.py`。schema 为 1，source 为 app、web、cloud 或 test。日期为本地日历日，金额为最小单位的十进制整数字符串。没有有效收支时由宿主展示空态。
- App 用系统 WebView 载入内存 HTML，YearPoster 通道只发送 ready 和用户点选的 PNG。Cloud 通过不允许同源访问的沙盒 iframe 展示。两个宿主都不会向播放器传递登录令牌。播放器支持英文、简体中文和繁體中文，未指定时使用英文。
- `dist/` 只有无数据模板、纯统计模块和校验文件。请勿用个人模式的 HTML 或 JSON 覆盖这些文件。

## 个人模式的查看与更新

- macOS 在 Finder 双击「打开年报.command」即可查看已生成的 2026 年报。也可以用 Chrome 或 Safari 直接打开生成的 HTML。
- 首屏点「进入我的 2026」顺序观看，也可点左下角「章节」跳转。上下方向键切幕，左右方向键切换选项。点右上角眼睛临时查看金额，切到后台后重新遮挡。
- 末幕可预览并保存纪念图。PNG 包含年份、有效天数、收支笔数和选定的心愿，请检查内容后再分享。不要分享整个 HTML 或中间 JSON。

运行环境为 Python 3.10 或以上，使用系统时区数据库。年报生成无需安装第三方 Python 包。

```sh
# 仅根据上一次保存的汇总重建界面，不联网
python3 year.py --render --locale zh-CN

# 从自建 Cloud 重新获取。首次运行和刷新时使用
python3 year.py --year 2026 --zone Asia/Shanghai --locale zh-CN
```

程序依次提示输入实例地址、MCP 个人访问令牌、账本名称。输入时不回显。建议在 Cloud 设置中的个人访问令牌页创建仅有读取权限的临时令牌，用完撤销。支持自建实例根地址和以 `/api/v1/mcp` 结尾的地址。优先使用 HTTPS。为了兼容本机测试，显式的内网 IP 也可以用 HTTP，此时凭据和响应没有 TLS 加密。没有重定向和系统代理。凭据不写入项目、报告或下次启动配置。

不填账本名称时，采用当前 Cloud 接口列出的第一个可访问账本。若同名或标识冲突、统计年内无有效收支，程序会停止。使用相同年份再跑会更新该年份的本地文件。若取数失败，旧文件仍在，重建前请确认数据截止时间。

## 数据边界

`cloud.py` 只允许账本列表、分类、交易查询和汇总读取，使用 Cloud 1.12 的只读 MCP API。Cloud 端可能照常记录令牌使用和调用审计。客户端先核对选中账本，再分页读取上年初到本次截止时点的交易，核对游标、账本、修订与总数。原接口随交易返回的备注、账户等字段不用于生成故事，原始响应不写入磁盘。

`report.py` 计算本地时区的统计年和上年同期，按账本起始日划分十二期，排除转账和不计统计项。Cloud 工作区的总笔数可能还含转账。每日只保留收支笔数，消费时段按支出记录时间统计。支出按一级分类分组，超过五类时合并第五名及之后的分类。按本位币、币种小数位和最小单位汇总。缺外币折算值时保留计数，省略受影响的金额统计。年内的未来记录不计入本次快照。

`render.py` 组装 `player/` 和 `assets/`。完整旅程最多十四幕，新增记账里程碑、七日星系、结余山脉、四季来信。按账本月周期计算结余与季度，跳过空季度和未来月份，缺汇率时省略结余山脉。星球、粒子、拱门、花朵、蜜蜂与原配乐都随包。去掉了公网双屏中继、示例账单、自动续播记录、宣传视频和在线创作入口。只有当记录足够、数据可用时才展示对应章节。1 到 29 笔使用五幕短线。

输出位于 `~/Library/Application Support/BeeCount/YearLocal/`，目录为 0700，文件为 0600。

- `story-2026.json` 保存私人汇总，用于离线迭代。
- `BeeCount-2026.html` 是含同一份汇总的完整离线文件。

这两个文件都未加密。金额遮挡仅用于防止旁人看到屏幕。任何得到文件的人都可以读出汇总、一级分类名和记账日期。若需清除，请一起删除两个文件。图片下载副本由用户另外管理。公开仓库只包含源码、播放器素材与合成测试。

## 开发验证

```sh
python3 -m unittest discover -s tests
python3 tests/fixture.py
node tests/browser.cjs --fixture
python3 demo.py
node tests/browser.cjs --demo --webgl --motion
python3 campaign.py
python3 tests/check_campaign.py
node --test tests/*.test.cjs
node tests/campaign.cjs
node tests/social.cjs
node tests/public-controls.cjs
```

浏览器测试需要本机可解析的 `playwright-core` 及 Chrome。可用 `NODE_PATH` 和 `CHROME` 指定本机路径。默认测试公开合成演示。只有显式指定 --private 才会测试已生成的私人年报，只执行不含私人数值的断言，不截图。`--fixture` 单独使用合成样本，只在该模式保存测试场景截图。浏览器开启离线模式并检查外部请求、章节、海报和金额显隐。测试结果不代表原生 WebView 或实体手机验收。

运行 `node tests/campaign.cjs --readme` 可以从本地虚构账本重新截取导入与分享界面。

活动站只发布 `public-site/` 中通过合成数据校验的三个静态文件。GitHub Actions 在 main 上分别部署 GitHub Pages 演示和 Cloudflare Pages 活动站，部署后比对页面、分享封面及隐私响应头。Cloudflare 部署使用仓库变量 `CLOUDFLARE_ACCOUNT_ID` 和 `cloudflare-pages` 环境中的 `CLOUDFLARE_API_TOKEN`。可用 `node tests/campaign.cjs --live` 和 `node tests/public-controls.cjs --live` 在已部署的站点上复测。
