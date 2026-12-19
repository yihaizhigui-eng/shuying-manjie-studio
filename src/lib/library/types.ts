export type LibraryAsset = {
  id: string;
  kind: "image" | "video";
  name: string;
  mimeType: string;
  createdAt: string;
  source: "upload" | "generated" | "project";
  fileName: string;
  fromProjectId?: string;
  fromMediaId?: string;
  dataUri?: string;
  path?: string;
};

export type SubjectRecord = {
  id: string;
  name: string;
  aliases: string[];
  lookPrompt: string;
  notes?: string;
  assetIds: string[];
  createdAt: string;
  updatedAt: string;
};

export type ProfileAvatar = {
  url: string | null;
  updatedAt: string | null;
};
