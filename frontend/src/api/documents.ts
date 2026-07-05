import { apiClient } from './client';
import type { DocumentSummary, PaginatedResult, SortField, SortOrder } from '../types';

export interface ListDocumentsParams {
  search?: string;
  page?: number;
  pageSize?: number;
  sortField?: SortField;
  sortOrder?: SortOrder;
}

export const documentsApi = {
  async list(params: ListDocumentsParams) {
    const { data } = await apiClient.get<{ data: PaginatedResult<DocumentSummary> }>('/documents', {
      params,
    });
    return data.data;
  },

  async getById(id: string) {
    const { data } = await apiClient.get<{ data: { document: DocumentSummary } }>(`/documents/${id}`);
    return data.data.document;
  },

  async create(title?: string) {
    const { data } = await apiClient.post<{ data: { document: DocumentSummary } }>('/documents', {
      title,
    });
    return data.data.document;
  },

  async update(id: string, payload: { title?: string; content?: string }) {
    const { data } = await apiClient.put<{ data: { document: DocumentSummary } }>(
      `/documents/${id}`,
      payload
    );
    return data.data.document;
  },

  async rename(id: string, title: string) {
    const { data } = await apiClient.patch<{ data: { document: DocumentSummary } }>(
      `/documents/${id}/rename`,
      { title }
    );
    return data.data.document;
  },

  async duplicate(id: string) {
    const { data } = await apiClient.post<{ data: { document: DocumentSummary } }>(
      `/documents/${id}/duplicate`
    );
    return data.data.document;
  },

  async remove(id: string) {
    await apiClient.delete(`/documents/${id}`);
  },
};
