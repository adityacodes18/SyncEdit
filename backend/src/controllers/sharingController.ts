import { Request, Response } from 'express';
import { sharingService } from '../services/sharingService';
import { asyncHandler } from '../utils/asyncHandler';

export const sharingController = {
  invite: asyncHandler(async (req: Request, res: Response) => {
    const { documentId, email, permission } = req.body;
    const result = await sharingService.inviteCollaborator(documentId, req.user!.id, email, permission);
    res.status(201).json({ success: true, data: result });
  }),

  list: asyncHandler(async (req: Request, res: Response) => {
    const collaborators = await sharingService.listCollaborators(req.params.id, req.user!.id);
    res.status(200).json({ success: true, data: { collaborators } });
  }),

  updatePermission: asyncHandler(async (req: Request, res: Response) => {
    const { id: documentId, userId } = req.params;
    const { permission } = req.body;
    const updated = await sharingService.updatePermission(documentId, req.user!.id, userId, permission);
    res.status(200).json({ success: true, data: { collaborator: updated } });
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    const { id: documentId, userId } = req.params;
    await sharingService.removeCollaborator(documentId, req.user!.id, userId);
    res.status(200).json({ success: true, data: { message: 'Collaborator removed' } });
  }),

  transferOwnership: asyncHandler(async (req: Request, res: Response) => {
    const { id: documentId } = req.params;
    const { newOwnerId } = req.body;
    await sharingService.transferOwnership(documentId, req.user!.id, newOwnerId);
    res.status(200).json({ success: true, data: { message: 'Ownership transferred' } });
  }),
};
