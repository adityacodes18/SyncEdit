import { apiClient } from './client';
import type { Collaborator, Permission } from '../types';

export const sharingApi = {
  async invite(documentId: string, email: string, permission: 'EDITOR' | 'VIEWER') {
    const { data } = await apiClient.post<{ data: { collaborator: Collaborator } }>('/documents/share', {
      documentId,
      email,
      permission,
    });
    return data.data.collaborator;
  },

  async list(documentId: string) {
    const { data } = await apiClient.get<{ data: { collaborators: Collaborator[] } }>(
      `/documents/${documentId}/collaborators`
    );
    return data.data.collaborators;
  },

  async updatePermission(documentId: string, userId: string, permission: Permission) {
    const { data } = await apiClient.patch<{ data: { collaborator: Collaborator } }>(
      `/documents/${documentId}/collaborators/${userId}`,
      { permission }
    );
    return data.data.collaborator;
  },

  async remove(documentId: string, userId: string) {
    await apiClient.delete(`/documents/${documentId}/collaborators/${userId}`);
  },

  async transferOwnership(documentId: string, newOwnerId: string) {
    await apiClient.post(`/documents/${documentId}/transfer-ownership`, { newOwnerId });
  },
};
