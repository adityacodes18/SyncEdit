import { documentRepository } from '../repositories/documentRepository';
import { versionRepository } from '../repositories/versionRepository';
import { AppError } from '../utils/AppError';
import { VERSION_SNAPSHOT_MIN_INTERVAL_MS } from '../constants';

export const versionService = {
  async listHistory(documentId: string, userId: string) {
    const permission = await documentRepository.getPermission(documentId, userId);
    if (!permission) {
      throw AppError.forbidden('You do not have access to this document');
    }
    return versionRepository.listForDocument(documentId);
  },

  /**
   * Creates a new version snapshot, throttled so rapid autosaves don't
   * flood the history table. Manual saves always create a snapshot.
   */
  async createSnapshot(documentId: string, userId: string, content: string, force = false) {
    if (!force) {
      const latest = await versionRepository.findLatest(documentId);
      if (latest && Date.now() - latest.createdAt.getTime() < VERSION_SNAPSHOT_MIN_INTERVAL_MS) {
        return latest;
      }
    }
    return versionRepository.create({ documentId, content, authorId: userId });
  },

  async restore(documentId: string, userId: string, versionId: string) {
    const permission = await documentRepository.getPermission(documentId, userId);
    if (permission !== 'OWNER' && permission !== 'EDITOR') {
      throw AppError.forbidden('You do not have edit access to this document');
    }

    const version = await versionRepository.findById(versionId);
    if (!version || version.documentId !== documentId) {
      throw AppError.notFound('Version not found');
    }

    // Snapshot current state before restoring, so the restore itself is reversible.
    const current = await documentRepository.findById(documentId);
    if (current) {
      await versionRepository.create({
        documentId,
        content: current.content,
        authorId: userId,
        label: 'Before restore',
      });
    }

    const updated = await documentRepository.update(documentId, { content: version.content });
    await versionRepository.create({
      documentId,
      content: version.content,
      authorId: userId,
      label: `Restored from ${version.createdAt.toISOString()}`,
    });

    return updated;
  },

  async compare(documentId: string, userId: string, versionAId: string, versionBId: string) {
    const permission = await documentRepository.getPermission(documentId, userId);
    if (!permission) {
      throw AppError.forbidden('You do not have access to this document');
    }

    const [a, b] = await Promise.all([
      versionRepository.findById(versionAId),
      versionRepository.findById(versionBId),
    ]);

    if (!a || !b || a.documentId !== documentId || b.documentId !== documentId) {
      throw AppError.notFound('One or both versions not found');
    }

    return { versionA: a, versionB: b };
  },
};
