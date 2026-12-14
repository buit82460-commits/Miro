import { api } from "@/lib/api/http";

// Library BE thật — routers/library.py (7 GET read-only, không mutation).
// BE sở hữu state; BFF /api/library/** proxy qua beFetch. Path cũ /library
// (BE không tồn tại) đã bỏ.
const PREFIX = "/api/library";

export type LibraryAsset = {
  id: string;
  sha256?: string;
  name?: string;
  // BE _public_asset: chỉ basename, không expose đường dẫn tuyệt đối.
  file_name?: string;
  kind?: string;
  size?: number;
  tags?: string[];
  collections?: string[];
  archived?: boolean;
  missing?: boolean;
  [key: string]: unknown;
};

export type LibraryCollection = {
  id: string;
  name?: string;
  asset_ids?: string[];
  [key: string]: unknown;
};

export type LibraryAssetsResult = { assets: LibraryAsset[]; count: number };
export type LibraryCollectionsResult = { collections: LibraryCollection[]; count: number };
export type LibraryAssetTrace = {
  asset_id: string;
  renders: Record<string, unknown>[];
  posts: Record<string, unknown>[];
  [key: string]: unknown;
};
export type LibraryRenderTrace = { render_id: string; asset_ids: string[]; posts: Record<string, unknown>[]; [key: string]: unknown };
export type LibraryPostTrace = { publication_id: string; asset_ids: string[]; render_ids: string[]; [key: string]: unknown };

export const LibraryService = {
  // GET /library/assets?limit=
  listAssets(limit = 50): Promise<LibraryAssetsResult> {
    return api.get<LibraryAssetsResult>(`${PREFIX}/assets?limit=${limit}`);
  },

  // GET /library/assets/{id}
  getAsset(id: string): Promise<LibraryAsset> {
    return api.get<LibraryAsset>(`${PREFIX}/assets/${encodeURIComponent(id)}`);
  },

  // GET /library/assets/{id}/trace
  traceAsset(id: string): Promise<LibraryAssetTrace> {
    return api.get<LibraryAssetTrace>(`${PREFIX}/assets/${encodeURIComponent(id)}/trace`);
  },

  // GET /library/collections
  listCollections(): Promise<LibraryCollectionsResult> {
    return api.get<LibraryCollectionsResult>(`${PREFIX}/collections`);
  },

  // GET /library/collections/{id}
  getCollection(id: string): Promise<LibraryCollection> {
    return api.get<LibraryCollection>(`${PREFIX}/collections/${encodeURIComponent(id)}`);
  },

  // GET /library/trace/render/{id}
  traceRender(renderId: string): Promise<LibraryRenderTrace> {
    return api.get<LibraryRenderTrace>(`${PREFIX}/trace/render/${encodeURIComponent(renderId)}`);
  },

  // GET /library/trace/post/{id}
  tracePost(publicationId: string): Promise<LibraryPostTrace> {
    return api.get<LibraryPostTrace>(`${PREFIX}/trace/post/${encodeURIComponent(publicationId)}`);
  },
};
