const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("shuyingDesktop", {
  isDesktop: true,
  gatewayRequest: (input) => ipcRenderer.invoke("shuying-gateway", input),
  gatewayStream: (input, onChunk) => {
    const streamId = `s-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const handler = (_evt, payload) => {
      if (payload?.streamId === streamId && typeof payload.chunk === "string") onChunk(payload.chunk);
    };
    ipcRenderer.on("shuying-gateway-stream", handler);
    return ipcRenderer.invoke("shuying-gateway-stream", { ...input, streamId }).finally(() => {
      ipcRenderer.removeListener("shuying-gateway-stream", handler);
    });
  },
  projectsIndexLoad: () => ipcRenderer.invoke("shuying-projects-index-load"),
  projectsIndexSave: (json) => ipcRenderer.invoke("shuying-projects-index-save", json),
  projectLoad: (projectId) => ipcRenderer.invoke("shuying-project-load", projectId),
  projectSave: (projectId, json) => ipcRenderer.invoke("shuying-project-save", projectId, json),
  projectDelete: (projectId) => ipcRenderer.invoke("shuying-project-delete", projectId),
  settingsLoad: (key) => ipcRenderer.invoke("shuying-settings-load", key),
  settingsSave: (key, json) => ipcRenderer.invoke("shuying-settings-save", key, json),
  settingsRemove: (key) => ipcRenderer.invoke("shuying-settings-remove", key),
  saveGeneratedMedia: (input) => ipcRenderer.invoke("shuying-save-media", input),
  importMedia: () => ipcRenderer.invoke("shuying-import-media"),
  skillsList: () => ipcRenderer.invoke("shuying-skills-list"),
  skillsRead: (id) => ipcRenderer.invoke("shuying-skills-read", id),
  skillsImport: () => ipcRenderer.invoke("shuying-skills-import"),
  skillsDeleteUser: (id) => ipcRenderer.invoke("shuying-skills-delete", id),
  libraryAssetsList: () => ipcRenderer.invoke("shuying-library-assets-list"),
  libraryAssetsSave: (json) => ipcRenderer.invoke("shuying-library-assets-save", json),
  libraryAssetImport: () => ipcRenderer.invoke("shuying-library-asset-import"),
  libraryAssetFromProject: (input) => ipcRenderer.invoke("shuying-library-asset-from-project", input),
  libraryAssetDelete: (id) => ipcRenderer.invoke("shuying-library-asset-delete", id),
  subjectsLoad: () => ipcRenderer.invoke("shuying-subjects-load"),
  subjectsSave: (json) => ipcRenderer.invoke("shuying-subjects-save", json),
  profileAvatarGet: () => ipcRenderer.invoke("shuying-avatar-get"),
  profileAvatarSet: () => ipcRenderer.invoke("shuying-avatar-set"),
  profileAvatarClear: () => ipcRenderer.invoke("shuying-avatar-clear"),
  openExternal: (url) => ipcRenderer.invoke("shuying-open-external", url),
  revealLicense: () => ipcRenderer.invoke("shuying-reveal-license"),
  openLog: () => ipcRenderer.invoke("shuying-open-log"),
  relaunch: () => ipcRenderer.invoke("shuying-relaunch"),
});

