import { Router } from 'express';
import { documentController } from '../controllers/documentController';
import { sharingController } from '../controllers/sharingController';
import { versionController } from '../controllers/versionController';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  createDocumentSchema,
  listDocumentsQuerySchema,
  shareDocumentSchema,
  transferOwnershipSchema,
  updateDocumentSchema,
  updatePermissionSchema,
  restoreVersionSchema,
} from '../validation/schemas';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listDocumentsQuerySchema, 'query'), documentController.list);
router.post('/', validate(createDocumentSchema), documentController.create);
router.post('/share', validate(shareDocumentSchema), sharingController.invite);

router.get('/:id', documentController.getById);
router.put('/:id', validate(updateDocumentSchema), documentController.update);
router.delete('/:id', documentController.delete);
router.post('/:id/duplicate', documentController.duplicate);
router.patch('/:id/rename', documentController.rename);

router.get('/:id/collaborators', sharingController.list);
router.patch('/:id/collaborators/:userId', validate(updatePermissionSchema), sharingController.updatePermission);
router.delete('/:id/collaborators/:userId', sharingController.remove);
router.post('/:id/transfer-ownership', validate(transferOwnershipSchema), sharingController.transferOwnership);

router.get('/:id/history', versionController.history);
router.post('/:id/history/restore', validate(restoreVersionSchema), versionController.restore);
router.get('/:id/history/compare', versionController.compare);

export default router;
