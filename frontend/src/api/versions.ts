import { apiClient } from './client';
import type { DocumentSummary, Version } from '../types';

export const versionsApi = {
  async history(documentId: string) {
    const { data } = await apiClient.get<{ data: { versions: Version[] } }>(
      `/documents/${documentId}/history`
    );
    return data.data.versions;
  },

  async restore(documentId: string, versionId: string) {
    const { data } = await apiClient.post<{ data: { document: DocumentSummary } }>(
      `/documents/${documentId}/history/restore`,
      { versionId }
    );
    return data.data.document;
  },

  async compare(documentId: string, versionA: string, versionB: string) {
    const { data } = await apiClient.get<{ data: { versionA: Version; versionB: Version } }>(
      `/documents/${documentId}/history/compare`,
      { params: { versionA, versionB } }
    );
    return data.data;
  },
};
