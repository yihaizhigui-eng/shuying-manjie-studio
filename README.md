# 述影漫界

用分镜画布编排剧本、角色、场景和镜头。支持本地工程管理、图像与视频生成服务配置，适合二次开发漫剧创作流程。

**分类**　漫剧创作　·　公开源码　·　主分支 `main`

## 获取代码

在准备存放项目的目录打开 PowerShell。已安装 Git 就能克隆。只想读源码，可在仓库首页点 Code → Download ZIP。

```powershell
git clone https://github.com/yihaizhigui-eng/shuying-manjie-studio.git
cd shuying-manjie-studio
```

## 从一段故事开始

安装 Node.js 22 或 24 和 npm。首次安装还要下载 Electron。打开 PowerShell，在项目目录执行以下命令。

```powershell
npm ci
npm run dev
```

打开 http://127.0.0.1:3100 。先新建作品，在**线性工坊**写故事、设置人物与场景，切到**无限画布**编排节点和镜头。关闭后请用同一浏览器、同一地址打开。作品和非敏感设置保留在本机，换浏览器、清除站点数据或切换到独立桌面环境后不会自动同步。

希望使用桌面窗口时，先按 Ctrl+C 停止网页开发服务，然后运行 `npm run dev:desktop`。这个命令会同时启动本地服务和 Electron。

## 接入自己的模型

先打开设置，填写服务商提供的 HTTPS 基础地址，再按需要填写文本、图像和视频模型标识。以兼容 OpenAI 的服务为例，地址可写成 `https://example.invalid/v1`，实际使用时换成自己的地址。密钥仅在当前运行期间有效，刷新后需要重填。可以用本机 HTTP 服务测试。网页调用还需要服务商允许浏览器跨域访问。

本地编辑不要求会员或指定供应商。生成、对话和远程素材请求会将所选内容送到你配置的服务，可能收费。文本服务可用不代表同一地址也提供图像或视频生成，需分别配置对应的接口协议及模型。

## 从哪里改

| 目标 | 入口 |
| --- | --- |
| 首页、作品列表、线性工坊 | `src/components/home`、`works`、`workshop` |
| 画布节点和交互 | `src/components/canvas` |
| 设置、服务商和模型 | `src/components/settings`、`src/lib/providers` |
| 请求格式、任务与持久化 | `src/lib/transport`、`src/lib/generation`、`src/lib/persist.ts` |
| 桌面窗口与文件交互 | `electron/main.cjs`、`electron/preload.cjs` |

修改后先运行以下检查。做完生产构建可用 `npm start` 在本机预览。

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```

## 怎么继续开发

可以先在 GitHub 上点 **Fork** 建立自己的副本，再将下方拉取命令中的账号换成你的账号。向原项目提交修改时，从自己的分支发起 Pull Request。

```powershell
git switch main
git pull --ff-only
git switch -c dev/my-change
```

改完后运行上面的测试，确认实际修改，再提交本次需要的文件。下面用修改说明书举例，改代码时把文件名换成对应的源码路径。

```powershell
git status --short
git add -- README.md
git diff --cached
git commit -m "补充中文开发步骤"
git push -u origin HEAD
```

`git pull --ff-only` 只会在能直接前进时更新。遇到本地修改或分支分叉先保留自己的工作，避免覆盖。从 ZIP 下载的文件没有 Git 历史，长期开发建议一开始使用 git clone。

[六项目入口与批量拉取](https://github.com/yihaizhigui-eng/shuying-desktop/tree/main/tools/workspace) · [参与开发](CONTRIBUTING.md) · [更新说明](更新说明.md) · [安全说明](SECURITY.md)

## 使用许可

本项目自有代码按 [MIT 许可证](LICENSE) 开放。`skills/shanyin` 保留上游作者和 [原许可](skills/shanyin/LICENSE)。Electron、Next.js 及其他依赖保留各自的许可。
