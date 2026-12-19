export {};

type ShuyingGatewayRequest = {
  method: "GET" | "POST";
  url: string;
  headers?: Record<string, string>;
  body?: unknown;
  form?: {
    fields: Record<string, string>;
    files: Array<{ fieldName: string; fileName: string; mimeType: string; bytes: number[] }>;
  };
};

type ShuyingGatewayResponse = {
  status: number;
  headers: Record<string, string>;
  json?: unknown;
  text?: string;
};

declare global {
  interface Window {
    shuyingDesktop?: {
      isDesktop: true;
      gatewayRequest: (input: ShuyingGatewayRequest) => Promise<ShuyingGatewayResponse>;
      gatewayStream: (
        input: ShuyingGatewayRequest,
        onChunk: (text: string) => void,
      ) => Promise<ShuyingGatewayResponse>;
      projectsIndexLoad: () => Promise<string | null>;
      projectsIndexSave: (json: string) => Promise<void>;
      projectLoad: (projectId: string) => Promise<string | null>;
      projectSave: (projectId: string, json: string) => Promise<void>;
      projectDelete: (projectId: string) => Promise<void>;
      settingsLoad: (key: string) => Promise<string | null>;
      settingsSave: (key: string, json: string) => Promise<void>;
      settingsRemove: (key: string) => Promise<void>;
      saveGeneratedMedia: (input: {
        projectId: string;
        fileName: string;
        mimeType: string;
        b64?: string;
        url?: string;
      }) => Promise<{ ok: boolean; path?: string; dataUri?: string; error?: string }>;
      importMedia: () => Promise<Array<{ name: string; mimeType: string; dataUri: string; path?: string }>>;
      skillsList: () => Promise<Array<{ id: string; name: string; source: string; fileName?: string }>>;
      skillsRead: (id: string) => Promise<string | null>;
      skillsImport: () => Promise<{ ok: boolean; error?: string }>;
      skillsDeleteUser: (id: string) => Promise<boolean>;
      libraryAssetsList: () => Promise<Array<{
        id: string;
        kind: "image" | "video";
        name: string;
        mimeType: string;
        createdAt: string;
        source: "upload" | "generated" | "project";
        fileName: string;
        fromProjectId?: string;
        fromMediaId?: string;
        path?: string;
        dataUri?: string;
      }>>;
      libraryAssetsSave: (json: string) => Promise<void>;
      libraryAssetImport: () => Promise<Array<{
        id: string;
        kind: "image" | "video";
        name: string;
        mimeType: string;
        createdAt: string;
        source: "upload" | "generated" | "project";
        fileName: string;
        path?: string;
        dataUri?: string;
      }>>;
      libraryAssetFromProject: (input: {
        id: string;
        projectId: string;
        name: string;
        mimeType: string;
        fileName: string;
        kind: "image" | "video";
        dataUri?: string;
        path?: string;
        fromMediaId?: string;
      }) => Promise<{
        id: string;
        kind: "image" | "video";
        name: string;
        mimeType: string;
        createdAt: string;
        source: "project";
        fileName: string;
        fromProjectId?: string;
        fromMediaId?: string;
        path?: string;
        dataUri?: string;
      } | null>;
      libraryAssetDelete: (id: string) => Promise<boolean>;
      subjectsLoad: () => Promise<string | null>;
      subjectsSave: (json: string) => Promise<void>;
      profileAvatarGet: () => Promise<{ url?: string; dataUri?: string | null }>;
      profileAvatarSet: () => Promise<{ url?: string; dataUri?: string | null }>;
      profileAvatarClear: () => Promise<void>;
      openExternal: (url: string) => Promise<boolean>;
      revealLicense: () => Promise<boolean>;
      openLog: () => Promise<boolean>;
      relaunch: () => Promise<void>;
    };
  }
}
