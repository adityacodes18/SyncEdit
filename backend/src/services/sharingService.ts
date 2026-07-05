import { Permission } from '@prisma/client';
import { documentRepository } from '../repositories/documentRepository';
import { collaboratorRepository } from '../repositories/collaboratorRepository';
import { userRepository } from '../repositories/userRepository';
import { AppError } from '../utils/AppError';

export const sharingService = {
  async inviteCollaborator(documentId: string, ownerId: string, email: string, permission: Permission) {
    const requesterPermission = await documentRepository.getPermission(documentId, ownerId);
    if (requesterPermission !== 'OWNER') {
      throw AppError.forbidden('Only the document owner can invite collaborators');
    }

    const invitee = await userRepository.findByEmail(email);
    if (!invitee) {
      throw AppError.notFound('No user exists with that email address');
    }

    const doc = await documentRepository.findById(documentId);
    if (doc?.ownerId === invitee.id) {
      throw AppError.badRequest('The document owner cannot be added as a collaborator');
    }

    const collaborator = await collaboratorRepository.addOrUpdate(documentId, invitee.id, permission);
    return { collaborator, invitee: userRepository.toPublic(invitee) };
  },

  async listCollaborators(documentId: string, requesterId: string) {
    const permission = await documentRepository.getPermission(documentId, requesterId);
    if (!permission) {
      throw AppError.forbidden('You do not have access to this document');
    }
    return collaboratorRepository.listForDocument(documentId);
  },

  async updatePermission(documentId: string, ownerId: string, targetUserId: string, permission: Permission) {
    const requesterPermission = await documentRepository.getPermission(documentId, ownerId);
    if (requesterPermission !== 'OWNER') {
      throw AppError.forbidden('Only the document owner can change permissions');
    }
    return collaboratorRepository.updatePermission(documentId, targetUserId, permission);
  },

  async removeCollaborator(documentId: string, ownerId: string, targetUserId: string) {
    const requesterPermission = await documentRepository.getPermission(documentId, ownerId);
    const isSelfRemoval = ownerId === targetUserId;
    if (requesterPermission !== 'OWNER' && !isSelfRemoval) {
      throw AppError.forbidden('Only the document owner can remove collaborators');
    }
    await collaboratorRepository.remove(documentId, targetUserId);
  },

  async transferOwnership(documentId: string, currentOwnerId: string, newOwnerId: string) {
    const requesterPermission = await documentRepository.getPermission(documentId, currentOwnerId);
    if (requesterPermission !== 'OWNER') {
      throw AppError.forbidden('Only the current owner can transfer ownership');
    }

    const newOwner = await userRepository.findById(newOwnerId);
    if (!newOwner) {
      throw AppError.notFound('Target user does not exist');
    }

    const targetPermission = await documentRepository.getPermission(documentId, newOwnerId);
    if (!targetPermission) {
      throw AppError.badRequest('New owner must already be a collaborator on this document');
    }

    await documentRepository.transferOwnership(documentId, newOwnerId);
    await collaboratorRepository.removeAllForOwnerSwap(documentId, newOwnerId);
    // Demote the previous owner to an editor collaborator so they retain access.
    await collaboratorRepository.addOrUpdate(documentId, currentOwnerId, Permission.EDITOR);
  },
};
