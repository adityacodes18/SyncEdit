import { Request, Response } from 'express';
import { documentService } from '../services/documentService';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/AppError';

export const documentController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const { search, page, pageSize, sortField, sortOrder } = req.query as Record<string, string>;
    const result = await documentService.list({
      userId: req.user!.id,
      search,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
      sortField: sortField as 'updatedAt' | 'createdAt' | 'title' | undefined,
      sortOrder: sortOrder as 'asc' | 'desc' | undefined,
    });
    res.status(200).json({ success: true, data: result });
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const doc = await documentService.getById(req.params.id, req.user!.id);
    res.status(200).json({ success: true, data: { document: doc } });
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const doc = await documentService.create(req.user!.id, req.body.title);
    res.status(201).json({ success: true, data: { document: doc } });
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const doc = await documentService.update(req.params.id, req.user!.id, req.body);
    res.status(200).json({ success: true, data: { document: doc } });
  }),

  delete: asyncHandler(async (req: Request, res: Response) => {
    await documentService.delete(req.params.id, req.user!.id);
    res.status(200).json({ success: true, data: { message: 'Document deleted' } });
  }),

  duplicate: asyncHandler(async (req: Request, res: Response) => {
    const doc = await documentService.duplicate(req.params.id, req.user!.id);
    res.status(201).json({ success: true, data: { document: doc } });
  }),

  rename: asyncHandler(async (req: Request, res: Response) => {
    if (!req.body.title) throw AppError.badRequest('Title is required');
    const doc = await documentService.rename(req.params.id, req.user!.id, req.body.title);
    res.status(200).json({ success: true, data: { document: doc } });
  }),
};
