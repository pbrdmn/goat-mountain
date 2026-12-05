export interface AssetStatus {
  loaded: number;
  total: number;
  failed: string[];
}

export const assetStatus: AssetStatus = {
  loaded: 0,
  total: 0,
  failed: [],
};

export function resetAssetStatus(total: number): void {
  assetStatus.loaded = 0;
  assetStatus.total = total;
  assetStatus.failed = [];
}
