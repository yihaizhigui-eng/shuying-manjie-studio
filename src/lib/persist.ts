import { migrateProject, type Project, type ProjectSummary } from "./project/types.ts";

const INDEX_KEY = "shuying-projects-index";
const PROJECT_KEY = (id: string) => `shuying-project:${id}`;
const SETTINGS_KEY = (key: string) => `shuying-setting:${key}`;

function desktop() {
  return typeof window !== "undefined" ? window.shuyingDesktop : undefined;
}

export async function loadSettings(key: string): Promise<string | null> {
  const d = desktop();
  if (d) return d.settingsLoad(key);
  try { return localStorage.getItem(SETTINGS_KEY(key)); } catch { return null; }
}

export async function saveSettings(key: string, json: string): Promise<void> {
  const d = desktop();
  if (d) {
    await d.settingsSave(key, json);
    return;
  }
  localStorage.setItem(SETTINGS_KEY(key), json);
}

export async function removeSettings(key: string): Promise<void> {
  const d = desktop();
  if (d) {
    await d.settingsRemove(key);
    return;
  }
  localStorage.removeItem(SETTINGS_KEY(key));
}

export async function loadProjectIndex(): Promise<ProjectSummary[]> {
  const d = desktop();
  const raw = d ? await d.projectsIndexLoad() : localStorage.getItem(INDEX_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as ProjectSummary[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveProjectIndex(items: ProjectSummary[]): Promise<void> {
  const json = JSON.stringify(items);
  const d = desktop();
  if (d) await d.projectsIndexSave(json);
  else localStorage.setItem(INDEX_KEY, json);
}

export async function loadProject(id: string): Promise<Project | null> {
  const d = desktop();
  const raw = d ? await d.projectLoad(id) : localStorage.getItem(PROJECT_KEY(id));
  if (!raw) return null;
  try {
    const project = migrateProject(JSON.parse(raw) as Project);
    return project;
  } catch {
    return null;
  }
}

export async function saveProject(project: Project): Promise<void> {
  const json = JSON.stringify(project);
  const d = desktop();
  if (d) await d.projectSave(project.id, json);
  else localStorage.setItem(PROJECT_KEY(project.id), json);
}

export async function deleteProject(id: string): Promise<void> {
  const d = desktop();
  if (d) await d.projectDelete(id);
  else localStorage.removeItem(PROJECT_KEY(id));
  const index = (await loadProjectIndex()).filter((item) => item.id !== id);
  await saveProjectIndex(index);
}
