export interface ObjectStorage {
  getPublicUrl(key: string): string;
  put(key: string, data: ArrayBuffer, contentType: string): Promise<void>;
}

export class MockObjectStorage implements ObjectStorage {
  getPublicUrl(key: string) {
    return `/assets/${encodeURIComponent(key)}`;
  }

  async put(key: string, data: ArrayBuffer, contentType: string) {
    void [key, data.byteLength, contentType];
    return Promise.resolve();
  }
}
