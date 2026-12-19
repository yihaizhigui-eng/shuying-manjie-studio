import { loadSettings, saveSettings } from "../persist.ts";
import type { LibraryAsset, SubjectRecord } from "./types.ts";

const ASSETS_KEY = "library-assets";
const SUBJECTS_KEY = "library-subjects";
const AVATAR_KEY = "profile-avatar-data";
const DEFAULT_SKILLS_KEY = "default-skill-ids";
const CANVAS_PREFS_KEY = "canvas-prefs";

export type CanvasPrefs = { minimap: boolean; snap: boolean };

function desktop() {
  return typeof window !== "undefined" ? window.shuyingDesktop : undefined;
}

export async function loadAssets(): Promise<LibraryAsset[]> {
  const d = desktop();
  if (d?.libraryAssetsList) return d.libraryAssetsList();
  const raw = await loadSettings(ASSETS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as LibraryAsset[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveAssets(assets: LibraryAsset[]): Promise<void> {
  const d = desktop();
  if (d?.libraryAssetsSave) {
    await d.libraryAssetsSave(JSON.stringify(assets.map(stripHeavy)));
    return;
  }
  await saveSettings(ASSETS_KEY, JSON.stringify(assets));
}

export async function importAssetsFromDisk(): Promise<LibraryAsset[]> {
  const d = desktop();
  if (d?.libraryAssetImport) return d.libraryAssetImport();
  return pickBrowserAssets();
}

export async function deleteAssetFile(id: string): Promise<void> {
  const d = desktop();
  if (d?.libraryAssetDelete) {
    await d.libraryAssetDelete(id);
  }
}

export async function loadSubjects(): Promise<SubjectRecord[]> {
  const d = desktop();
  if (d?.subjectsLoad) {
    const raw = await d.subjectsLoad();
    return parseSubjects(raw);
  }
  return parseSubjects(await loadSettings(SUBJECTS_KEY));
}

export async function saveSubjects(subjects: SubjectRecord[]): Promise<void> {
  const json = JSON.stringify(subjects);
  const d = desktop();
  if (d?.subjectsSave) {
    await d.subjectsSave(json);
    return;
  }
  await saveSettings(SUBJECTS_KEY, json);
}

export async function loadAvatar(): Promise<string | null> {
  const d = desktop();
  if (d?.profileAvatarGet) {
    const result = await d.profileAvatarGet();
    return result.url || result.dataUri || null;
  }
  return loadSettings(AVATAR_KEY);
}

export async function saveAvatarFromDisk(): Promise<string | null> {
  const d = desktop();
  if (d?.profileAvatarSet) {
    const result = await d.profileAvatarSet();
    return result.url || result.dataUri || null;
  }
  return pickBrowserImage();
}

export async function clearAvatar(): Promise<void> {
  const d = desktop();
  if (d?.profileAvatarClear) {
    await d.profileAvatarClear();
    return;
  }
  await saveSettings(AVATAR_KEY, "");
}

export async function loadDefaultSkillIds(): Promise<string[]> {
  const raw = await loadSettings(DEFAULT_SKILLS_KEY);
  if (!raw) return ["shanyin-screenwriting-master"];
  try {
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) && parsed.length ? parsed : ["shanyin-screenwriting-master"];
  } catch {
    return ["shanyin-screenwriting-master"];
  }
}

export async function saveDefaultSkillIds(ids: string[]): Promise<void> {
  await saveSettings(DEFAULT_SKILLS_KEY, JSON.stringify(ids));
}

export async function loadCanvasPrefs(): Promise<CanvasPrefs> {
  const raw = await loadSettings(CANVAS_PREFS_KEY);
  if (!raw) return { minimap: true, snap: false };
  try {
    const parsed = JSON.parse(raw) as Partial<CanvasPrefs>;
    return { minimap: parsed.minimap !== false, snap: Boolean(parsed.snap) };
  } catch {
    return { minimap: true, snap: false };
  }
}

export async function saveCanvasPrefs(prefs: CanvasPrefs): Promise<void> {
  await saveSettings(CANVAS_PREFS_KEY, JSON.stringify(prefs));
}

export function assetDisplayUrl(asset: LibraryAsset): string | undefined {
  if (asset.dataUri) return asset.dataUri;
  if (asset.path) return asset.path;
  if (typeof window !== "undefined" && window.shuyingDesktop) {
    return `shuying-media://library/${asset.id}`;
  }
  return undefined;
}

function stripHeavy(asset: LibraryAsset): Omit<LibraryAsset, "dataUri"> {
  const rest = { ...asset };
  delete rest.dataUri;
  return rest;
}

function parseSubjects(raw: string | null): SubjectRecord[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as SubjectRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function pickBrowserAssets(): Promise<LibraryAsset[]> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/png,image/jpeg,image/webp,image/jpg,video/mp4,video/webm";
    input.multiple = true;
    input.onchange = async () => {
      const files = Array.from(input.files || []);
      const now = new Date().toISOString();
      const assets: LibraryAsset[] = [];
      for (const file of files) {
        const dataUri = await readDataUri(file);
        const kind = file.type.startsWith("video/") ? "video" as const : "image" as const;
        assets.push({
          id: crypto.randomUUID(),
          kind,
          name: file.name.replace(/\.[^.]+$/, "") || file.name,
          mimeType: file.type || (kind === "video" ? "video/mp4" : "image/png"),
          createdAt: now,
          source: "upload",
          fileName: file.name,
          dataUri: kind === "image" ? dataUri : undefined,
        });
      }
      resolve(assets);
    };
    input.click();
  });
}

function pickBrowserImage(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/png,image/jpeg,image/webp,image/jpg";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const dataUri = await readDataUri(file);
      await saveSettings(AVATAR_KEY, dataUri);
      resolve(dataUri);
    };
    input.click();
  });
}

function readDataUri(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
