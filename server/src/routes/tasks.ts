import express from 'express';
import {
  getTasks,
  createTask,
  editTask,
  deleteTask,
  completeTask,
  uncompleteTask,
} from '../controllers/taskController.js';
import validateObjectId from '../middleware/validateObjectId.js';
import requireAuth from '../middleware/requireAuth.js';

const router = express.Router();

// Every task route operates on the signed-in user's data
router.use(requireAuth);

router.get('/', getTasks);
router.post('/', createTask);
router.patch('/:id', validateObjectId, editTask);
router.delete('/:id', validateObjectId, deleteTask);
router.patch('/:id/complete', validateObjectId, completeTask);
router.patch('/:id/uncomplete', validateObjectId, uncompleteTask);

export default router;
