const express = require('express');
const {
  listTasks,
  getTask,
  createTask,
  updateTaskFull,
  updateTaskPartial,
  deleteTask
} = require('../controllers/task.controller');

const router = express.Router();

router.get('/', listTasks); // GET    /api/tasks
router.get('/:id', getTask); // GET    /api/tasks/:id
router.post('/', createTask); // POST   /api/tasks
router.put('/:id', updateTaskFull); // PUT    /api/tasks/:id
router.patch('/:id', updateTaskPartial); // PATCH  /api/tasks/:id
router.delete('/:id', deleteTask); // DELETE /api/tasks/:id

module.exports = router;
