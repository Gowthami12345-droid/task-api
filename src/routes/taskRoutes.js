const express = require('express');
const {
  listTasks,
  getTask,
  createTask,
  replaceTask,
  updateTask,
  deleteTask
} = require('../controllers/taskController');

const router = express.Router();

router.route('/')
  .get(listTasks)
  .post(createTask);

router.route('/:id')
  .get(getTask)
  .put(replaceTask)
  .patch(updateTask)
  .delete(deleteTask);

module.exports = router;
