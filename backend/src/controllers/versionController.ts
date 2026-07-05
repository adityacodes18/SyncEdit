import { Request, Response } from 'express';
import { versionService } from '../services/versionService';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';

export const versionController = {
  history: asyncHandler(async (req: Request, res: Response) => {
    const versions = await versionService.listHistory(req.params.id, req.user!.id);
    res.status(200).json({ success: true, data: { versions } });
  }),

  restore: asyncHandler(async (req: Request, res: Response) => {
    const { versionId } = req.body;
    const doc = await versionService.restore(req.params.id, req.user!.id, versionId);
    res.status(200).json({ success: true, data: { document: doc } });
  }),

  compare: asyncHandler(async (req: Request, res: Response) => {
    const { versionA, versionB } = req.query as Record<string, string>;
    if (!versionA || !versionB) throw AppError.badRequest('versionA and versionB query params are required');
    const result = await versionService.compare(req.params.id, req.user!.id, versionA, versionB);
    res.status(200).json({ success: true, data: result });
  }),
};
