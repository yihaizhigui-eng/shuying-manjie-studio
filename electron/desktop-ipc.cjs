const fs = require("fs");
const path = require("path");
const { dialog, ipcMain, protocol, safeStorage, shell } = require("electron");

let registered = false;
let protocolRegistered = false;

function registerDesktopIpc(options) {
  if (registered) return;
  registered = true;

  const {
    getMainWindow,
    userDataDir,
    resourcesPath,
    logFilePath,
    appRoot,
    relaunch,
  } = options;

  function assertTrusted(evt) {
    const mainWindow = getMainWindow();
    if (!mainWindow || evt.sender !== mainWindow.webContents || evt.senderFrame !== mainWindow.webContents.mainFrame) {
      throw new Error("untrusted ipc");
    }
  }

  function projectsDir() {
    return path.join(userDataDir, "projects");
  }
  function projectFile(id) {
    return path.join(projectsDir(), `${id}.json`);
  }
  function indexFile() {
    return path.join(projectsDir(), "index.json");
  }
  function settingsFile() {
    return path.join(userDataDir, "settings.json");
  }
  function validId(value) {
    return typeof value === "string" && /^[a-z0-9._-]{1,160}$/i.test(value);
  }

  function readJson(filePath, fallback) {
    try {
      if (!fs.existsSync(filePath)) return fallback;
      return JSON.parse(fs.readFileSync(filePath, "utf8"));
    } catch {
      return fallback;
    }
  }

  function writeJson(filePath, data) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    const tmp = `${filePath}.tmp`;
    fs.writeFileSync(tmp, typeof data === "string" ? data : JSON.stringify(data, null, 2));
    fs.renameSync(tmp, filePath);
  }

  function isSecretSetting(key) {
    return key === "gateway-key" || key === "gateway-access-token";
  }

  function encryptValue(text) {
    if (safeStorage.isEncryptionAvailable()) {
      return `enc:${safeStorage.encryptString(text).toString("base64")}`;
    }
    return text;
  }

  function decryptValue(text) {
    if (typeof text === "string" && text.startsWith("enc:") && safeStorage.isEncryptionAvailable()) {
      try {
        return safeStorage.decryptString(Buffer.from(text.slice(4), "base64"));
      } catch {
        return "";
      }
    }
    return text;
  }

  function isSafeHttps(url) {
    try {
      const parsed = new URL(url);
      return parsed.protocol === "https:";
    } catch {
      return false;
    }
  }

  function gatewayUrl(target) {
    const url = new URL(target);
    const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
    if (url.username || url.password || (url.protocol !== "https:" && !(local && url.protocol === "http:"))) {
      throw new Error("模型接口须使用 HTTPS 或本机 HTTP");
    }
    return url;
  }

  function buildMultipart(form) {
    const boundary = `----Shuying${Date.now()}`;
    const chunks = [];
    for (const [key, value] of Object.entries(form.fields || {})) {
      chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${value}\r\n`));
    }
    for (const file of form.files || []) {
      chunks.push(Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="${file.fieldName}"; filename="${file.fileName}"\r\nContent-Type: ${file.mimeType}\r\n\r\n`,
      ));
      chunks.push(Buffer.from(file.bytes));
      chunks.push(Buffer.from("\r\n"));
    }
    chunks.push(Buffer.from(`--${boundary}--\r\n`));
    return { body: Buffer.concat(chunks), contentType: `multipart/form-data; boundary=${boundary}` };
  }

  async function parseFetch(response) {
    const text = await response.text();
    let json;
    if (text) {
      try { json = JSON.parse(text); } catch { json = undefined; }
    }
    return { status: response.status, headers: {}, json, text };
  }

  function appSkillsRoot() {
    const packed = path.join(resourcesPath || "", "skills");
    if (fs.existsSync(packed)) return packed;
    return path.join(appRoot, "skills");
  }

  function listSkills() {
    const records = [];
    const walk = (dir, source) => {
      if (!fs.existsSync(dir)) return;
      for (const name of fs.readdirSync(dir)) {
        const full = path.join(dir, name);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) {
          const skillMd = path.join(full, "SKILL.md");
          if (fs.existsSync(skillMd)) {
            records.push({
              id: source === "shanyin" ? "shanyin-screenwriting-master" : name,
              name,
              source,
              fileName: "SKILL.md",
              filePath: skillMd,
            });
          } else walk(full, source);
        } else if (/\.(md|txt)$/i.test(name) && !/^readme/i.test(name) && name !== "LICENSE" && name !== "integrated.md") {
          if (source === "shanyin" && name !== "SKILL.md") continue;
          const id = source === "shanyin"
            ? "shanyin-screenwriting-master"
            : path.basename(name, path.extname(name));
          records.push({ id, name, source, fileName: name, filePath: full });
        }
      }
    };
    walk(path.join(appSkillsRoot(), "system"), "system");
    walk(path.join(appSkillsRoot(), "shanyin"), "shanyin");
    walk(path.join(userDataDir, "skills", "user"), "user");
    return records;
  }

  ipcMain.handle("shuying-gateway", async (evt, input) => {
    assertTrusted(evt);
    const headers = { ...(input.headers || {}) };
    let body;
    if (input.form) {
      const packed = buildMultipart(input.form);
      body = packed.body;
      headers["Content-Type"] = packed.contentType;
    } else if (input.body !== undefined) {
      body = JSON.stringify(input.body);
    }
    try {
      const response = await fetch(gatewayUrl(input.url), {
        redirect: "error",
        method: input.method || "GET",
        headers,
        body,
      });
      return parseFetch(response);
    } catch {
      throw new Error("无法连接模型服务，请检查设置中的地址和协议");
    }
  });

  ipcMain.handle("shuying-gateway-stream", async (evt, input) => {
    assertTrusted(evt);
    let response;
    try {
      response = await fetch(gatewayUrl(input.url), {
        redirect: "error",
        method: input.method || "POST",
        headers: input.headers,
        body: input.body === undefined ? undefined : JSON.stringify(input.body),
      });
    } catch {
      throw new Error("无法连接模型服务，请检查设置中的地址和协议");
    }
    if (!response.body) return parseFetch(response);
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let acc = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      acc += decoder.decode(value, { stream: true });
      evt.sender.send("shuying-gateway-stream", { streamId: input.streamId, chunk: acc });
    }
    let json;
    try { json = JSON.parse(acc); } catch { /* 流式响应 */ }
    return { status: response.status, headers: {}, text: acc, json };
  });

  ipcMain.handle("shuying-projects-index-load", async (evt) => {
    assertTrusted(evt);
    if (!fs.existsSync(indexFile())) return null;
    return fs.readFileSync(indexFile(), "utf8");
  });
  ipcMain.handle("shuying-projects-index-save", async (evt, json) => {
    assertTrusted(evt);
    writeJson(indexFile(), json);
  });
  ipcMain.handle("shuying-project-load", async (evt, id) => {
    assertTrusted(evt);
    if (!validId(id) || !fs.existsSync(projectFile(id))) return null;
    return fs.readFileSync(projectFile(id), "utf8");
  });
  ipcMain.handle("shuying-project-save", async (evt, id, json) => {
    assertTrusted(evt);
    if (!validId(id) || typeof json !== "string") return;
    writeJson(projectFile(id), json);
  });
  ipcMain.handle("shuying-project-delete", async (evt, id) => {
    assertTrusted(evt);
    if (!validId(id)) return;
    fs.rmSync(projectFile(id), { force: true });
    fs.rmSync(path.join(projectsDir(), id), { recursive: true, force: true });
  });

  ipcMain.handle("shuying-settings-load", async (evt, key) => {
    assertTrusted(evt);
    const all = readJson(settingsFile(), {});
    const value = all[key];
    if (typeof value !== "string") return null;
    return isSecretSetting(key) ? decryptValue(value) : value;
  });
  ipcMain.handle("shuying-settings-save", async (evt, key, json) => {
    assertTrusted(evt);
    if (typeof key !== "string" || typeof json !== "string") return;
    const all = readJson(settingsFile(), {});
    all[key] = isSecretSetting(key) ? encryptValue(json) : json;
    writeJson(settingsFile(), all);
  });
  ipcMain.handle("shuying-settings-remove", async (evt, key) => {
    assertTrusted(evt);
    const all = readJson(settingsFile(), {});
    delete all[key];
    writeJson(settingsFile(), all);
  });

  ipcMain.handle("shuying-save-media", async (evt, input) => {
    assertTrusted(evt);
    if (!validId(input.projectId)) return { ok: false, error: "invalid project" };
    const dir = path.join(projectsDir(), input.projectId, "media");
    fs.mkdirSync(dir, { recursive: true });
    const safeName = String(input.fileName || "media.bin").replace(/[^\w.\u4e00-\u9fa5-]+/g, "_");
    const dest = path.join(dir, safeName);
    if (input.b64) fs.writeFileSync(dest, Buffer.from(input.b64, "base64"));
    else if (input.url) {
      const response = await fetch(input.url);
      fs.writeFileSync(dest, Buffer.from(await response.arrayBuffer()));
    } else return { ok: false, error: "no data" };
    const mime = input.mimeType || "application/octet-stream";
    const dataUri = mime.startsWith("image/")
      ? `data:${mime};base64,${fs.readFileSync(dest).toString("base64")}`
      : undefined;
    return {
      ok: true,
      path: `shuying-media://local/${input.projectId}/${safeName}`,
      dataUri,
    };
  });

  ipcMain.handle("shuying-import-media", async (evt) => {
    assertTrusted(evt);
    const result = await dialog.showOpenDialog(getMainWindow(), {
      title: "导入素材",
      properties: ["openFile", "multiSelections"],
      filters: [{ name: "媒体", extensions: ["png", "jpg", "jpeg", "webp", "mp4", "webm"] }],
    });
    if (result.canceled) return [];
    return result.filePaths.map((filePath) => {
      const buf = fs.readFileSync(filePath);
      const ext = path.extname(filePath).toLowerCase();
      const mime = ext === ".mp4" ? "video/mp4" : ext === ".webm" ? "video/webm" : ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : "image/png";
      return {
        name: path.basename(filePath),
        mimeType: mime,
        dataUri: mime.startsWith("image/") ? `data:${mime};base64,${buf.toString("base64")}` : undefined,
        path: filePath,
      };
    });
  });

  ipcMain.handle("shuying-skills-list", async (evt) => {
    assertTrusted(evt);
    return listSkills();
  });
  ipcMain.handle("shuying-skills-read", async (evt, id) => {
    assertTrusted(evt);
    const item = listSkills().find((skill) => skill.id === id);
    if (!item) return null;
    return fs.readFileSync(item.filePath, "utf8");
  });
  ipcMain.handle("shuying-skills-import", async (evt) => {
    assertTrusted(evt);
    const result = await dialog.showOpenDialog(getMainWindow(), {
      title: "导入 Skill",
      properties: ["openFile"],
      filters: [{ name: "Skill", extensions: ["md", "txt", "skill", "zip"] }],
    });
    if (result.canceled || !result.filePaths[0]) return { ok: false, error: "canceled" };
    const src = result.filePaths[0];
    const destDir = path.join(userDataDir, "skills", "user");
    fs.mkdirSync(destDir, { recursive: true });
    const dest = path.join(destDir, path.basename(src));
    fs.copyFileSync(src, dest);
    return { ok: true };
  });
  ipcMain.handle("shuying-skills-delete", async (evt, id) => {
    assertTrusted(evt);
    const item = listSkills().find((skill) => skill.id === id && skill.source === "user");
    if (!item) return false;
    fs.rmSync(item.filePath, { force: true });
    return true;
  });

  ipcMain.handle("shuying-open-external", async (evt, url) => {
    assertTrusted(evt);
    if (!isSafeHttps(url)) return false;
    await shell.openExternal(url);
    return true;
  });
  ipcMain.handle("shuying-reveal-license", async (evt) => {
    assertTrusted(evt);
    const license = path.join(appSkillsRoot(), "shanyin", "LICENSE");
    if (fs.existsSync(license)) {
      await shell.openPath(license);
      return true;
    }
    return false;
  });
  ipcMain.handle("shuying-open-log", async (evt) => {
    assertTrusted(evt);
    if (!logFilePath || !fs.existsSync(logFilePath)) return false;
    await shell.openPath(logFilePath);
    return true;
  });
  ipcMain.handle("shuying-relaunch", async (evt) => {
    assertTrusted(evt);
    relaunch();
  });

  function libraryRoot() {
    return path.join(userDataDir, "library");
  }
  function assetsRoot() {
    return path.join(libraryRoot(), "assets");
  }
  function assetsIndexPath() {
    return path.join(assetsRoot(), "index.json");
  }
  function subjectsPath() {
    return path.join(libraryRoot(), "subjects.json");
  }
  function profileRoot() {
    return path.join(userDataDir, "profile");
  }
  function avatarFile() {
    const dir = profileRoot();
    if (!fs.existsSync(dir)) return null;
    const found = fs.readdirSync(dir).find((name) => name.startsWith("avatar."));
    return found ? path.join(dir, found) : null;
  }
  function readAssetIndex() {
    const items = readJson(assetsIndexPath(), []);
    return Array.isArray(items) ? items : [];
  }
  function writeAssetIndex(items) {
    writeJson(assetsIndexPath(), items);
  }
  function extFrom(mime, fileName) {
    const fromName = fileName ? path.extname(fileName) : "";
    if (fromName) return fromName.toLowerCase();
    if (mime === "video/mp4") return ".mp4";
    if (mime === "video/webm") return ".webm";
    if (mime === "image/jpeg") return ".jpg";
    if (mime === "image/webp") return ".webp";
    return ".png";
  }
  function mimeFromExt(ext) {
    if (ext === ".mp4") return "video/mp4";
    if (ext === ".webm") return "video/webm";
    if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
    if (ext === ".webp") return "image/webp";
    return "image/png";
  }
  function withAssetPath(item) {
    return { ...item, path: `shuying-media://library/${item.id}` };
  }
  function parseDataUri(dataUri) {
    const match = /^data:([^;]+);base64,(.+)$/.exec(dataUri || "");
    if (!match) return null;
    return { mime: match[1], buf: Buffer.from(match[2], "base64") };
  }
  function resolveExistingMedia(inputPath, projectId) {
    if (!inputPath) return null;
    if (inputPath.startsWith("shuying-media://local/")) {
      try {
        const url = new URL(inputPath);
        const parts = url.pathname.split("/").filter(Boolean);
        const id = parts[0];
        const fileName = parts.slice(1).join("/");
        if (!validId(id)) return null;
        const filePath = path.join(projectsDir(), id, "media", fileName);
        return fs.existsSync(filePath) ? filePath : null;
      } catch {
        return null;
      }
    }
    if (projectId && validId(projectId)) {
      const nested = path.join(projectsDir(), projectId, "media", path.basename(inputPath));
      if (fs.existsSync(nested)) return nested;
    }
    if (path.isAbsolute(inputPath) && fs.existsSync(inputPath)) return inputPath;
    return null;
  }
  function writeAssetFile(id, mime, fileName, buffer) {
    const dir = path.join(assetsRoot(), "files");
    fs.mkdirSync(dir, { recursive: true });
    const stored = `${id}${extFrom(mime, fileName)}`;
    const dest = path.join(dir, stored);
    fs.writeFileSync(dest, buffer);
    return stored;
  }
  function assetFilePath(item) {
    return path.join(assetsRoot(), "files", item.fileName);
  }

  ipcMain.handle("shuying-library-assets-list", async (evt) => {
    assertTrusted(evt);
    return readAssetIndex().map(withAssetPath);
  });
  ipcMain.handle("shuying-library-assets-save", async (evt, json) => {
    assertTrusted(evt);
    if (typeof json !== "string") return;
    try {
      const parsed = JSON.parse(json);
      if (!Array.isArray(parsed)) return;
      const current = new Map(readAssetIndex().map((item) => [item.id, item]));
      const next = parsed.map((item) => {
        const prev = current.get(item.id);
        return prev ? { ...prev, name: item.name || prev.name } : prev;
      }).filter(Boolean);
      writeAssetIndex(next);
    } catch {
      /* keep */
    }
  });
  ipcMain.handle("shuying-library-asset-import", async (evt) => {
    assertTrusted(evt);
    const result = await dialog.showOpenDialog(getMainWindow(), {
      title: "收入资产库",
      properties: ["openFile", "multiSelections"],
      filters: [{ name: "媒体", extensions: ["png", "jpg", "jpeg", "webp", "mp4", "webm"] }],
    });
    if (result.canceled) return [];
    const created = [];
    const index = readAssetIndex();
    for (const filePath of result.filePaths) {
      const buf = fs.readFileSync(filePath);
      const ext = path.extname(filePath).toLowerCase();
      const mime = mimeFromExt(ext);
      const kind = mime.startsWith("video/") ? "video" : "image";
      const id = `asset-${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 8)}`;
      if (!validId(id)) continue;
      const stored = writeAssetFile(id, mime, path.basename(filePath), buf);
      const item = {
        id,
        kind,
        name: path.basename(filePath, ext),
        mimeType: mime,
        createdAt: new Date().toISOString(),
        source: "upload",
        fileName: stored,
      };
      index.unshift(item);
      created.push(withAssetPath({
        ...item,
        dataUri: kind === "image" ? `data:${mime};base64,${buf.toString("base64")}` : undefined,
      }));
    }
    writeAssetIndex(index);
    return created;
  });
  ipcMain.handle("shuying-library-asset-from-project", async (evt, input) => {
    assertTrusted(evt);
    if (!input || !validId(input.id) || !validId(input.projectId)) return null;
    let buffer = null;
    const parsed = parseDataUri(input.dataUri);
    if (parsed) buffer = parsed.buf;
    if (!buffer) {
      const existing = resolveExistingMedia(input.path, input.projectId);
      if (existing) buffer = fs.readFileSync(existing);
    }
    if (!buffer) return null;
    const mime = input.mimeType || "image/png";
    const stored = writeAssetFile(input.id, mime, input.fileName, buffer);
    const item = {
      id: input.id,
      kind: input.kind === "video" ? "video" : "image",
      name: input.name,
      mimeType: mime,
      createdAt: new Date().toISOString(),
      source: "project",
      fileName: stored,
      fromProjectId: input.projectId,
      fromMediaId: input.fromMediaId,
    };
    const index = readAssetIndex().filter((entry) => entry.id !== item.id);
    index.unshift(item);
    writeAssetIndex(index);
    return withAssetPath({
      ...item,
      dataUri: item.kind === "image" ? `data:${mime};base64,${buffer.toString("base64")}` : undefined,
    });
  });
  ipcMain.handle("shuying-library-asset-delete", async (evt, id) => {
    assertTrusted(evt);
    if (!validId(id)) return false;
    const index = readAssetIndex();
    const item = index.find((entry) => entry.id === id);
    if (!item) return false;
    const filePath = assetFilePath(item);
    fs.rmSync(filePath, { force: true });
    writeAssetIndex(index.filter((entry) => entry.id !== id));
    return true;
  });
  ipcMain.handle("shuying-subjects-load", async (evt) => {
    assertTrusted(evt);
    if (!fs.existsSync(subjectsPath())) return null;
    return fs.readFileSync(subjectsPath(), "utf8");
  });
  ipcMain.handle("shuying-subjects-save", async (evt, json) => {
    assertTrusted(evt);
    if (typeof json !== "string") return;
    writeJson(subjectsPath(), json);
  });
  ipcMain.handle("shuying-avatar-get", async (evt) => {
    assertTrusted(evt);
    const filePath = avatarFile();
    if (!filePath) return { url: null, dataUri: null };
    return { url: "shuying-media://profile/avatar" };
  });
  ipcMain.handle("shuying-avatar-set", async (evt) => {
    assertTrusted(evt);
    const result = await dialog.showOpenDialog(getMainWindow(), {
      title: "选择头像",
      properties: ["openFile"],
      filters: [{ name: "图片", extensions: ["png", "jpg", "jpeg", "webp"] }],
    });
    if (result.canceled || !result.filePaths[0]) return { url: null, dataUri: null };
    const src = result.filePaths[0];
    const ext = path.extname(src).toLowerCase() || ".png";
    fs.mkdirSync(profileRoot(), { recursive: true });
    const existing = avatarFile();
    if (existing) fs.rmSync(existing, { force: true });
    const dest = path.join(profileRoot(), `avatar${ext}`);
    fs.copyFileSync(src, dest);
    return { url: `shuying-media://profile/avatar?t=${Date.now()}` };
  });
  ipcMain.handle("shuying-avatar-clear", async (evt) => {
    assertTrusted(evt);
    const filePath = avatarFile();
    if (filePath) fs.rmSync(filePath, { force: true });
  });

  if (!protocolRegistered) {
    protocolRegistered = true;
    protocol.handle("shuying-media", async (request) => {
      const url = new URL(request.url);
      if (url.hostname === "library") {
        const assetId = url.pathname.split("/").filter(Boolean)[0];
        if (!validId(assetId)) return new Response("not found", { status: 404 });
        const item = readAssetIndex().find((entry) => entry.id === assetId);
        if (!item) return new Response("not found", { status: 404 });
        const filePath = assetFilePath(item);
        if (!fs.existsSync(filePath)) return new Response("not found", { status: 404 });
        return new Response(fs.readFileSync(filePath));
      }
      if (url.hostname === "profile") {
        const filePath = avatarFile();
        if (!filePath || !fs.existsSync(filePath)) return new Response("not found", { status: 404 });
        return new Response(fs.readFileSync(filePath));
      }
      const projectId = url.hostname === "local" ? url.pathname.split("/").filter(Boolean)[0] : "";
      const fileName = url.pathname.split("/").filter(Boolean).slice(1).join("/");
      if (!validId(projectId)) return new Response("not found", { status: 404 });
      const filePath = path.join(projectsDir(), projectId, "media", fileName);
      if (!fs.existsSync(filePath)) return new Response("not found", { status: 404 });
      return new Response(fs.readFileSync(filePath));
    });
  }

  return { isSafeHttps };
}

module.exports = { registerDesktopIpc };
