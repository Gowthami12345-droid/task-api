const mongoose = require('mongoose');
const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const logger = require('../config/logger');

function assertValidId(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid task id: ${id}`);
  }
}

// GET /api/tasks
// Supports: ?status=pending&priority=high&page=1&limit=10&sort=-createdAt
const listTasks = asyncHandler(async (req, res) => {
  const { status, priority, page = 1, limit = 10, sort = '-createdAt' } = req.query;

  const filter = {};
  if (status) filter.status = status;
  if (priority) filter.priority = priority;

  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
  const skip = (pageNum - 1) * limitNum;

  const [tasks, total] = await Promise.all([
    Task.find(filter).sort(sort).skip(skip).limit(limitNum),
    Task.countDocuments(filter)
  ]);

  logger.info(`Listed ${tasks.length} tasks (page ${pageNum}, filter: ${JSON.stringify(filter)})`);

  res.status(200).json({
    success: true,
    data: tasks,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum) || 1
    }
  });
});

// GET /api/tasks/:id
const getTask = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidId(id);

  const task = await Task.findById(id);
  if (!task) {
    throw new ApiError(404, `Task not found with id: ${id}`);
  }

  res.status(200).json({ success: true, data: task });
});

// POST /api/tasks
const createTask = asyncHandler(async (req, res) => {
  const task = await Task.create(req.body);
  logger.info(`Task created: ${task._id}`);
  res.status(201).json({ success: true, data: task });
});

// PUT /api/tasks/:id  (full replace - required fields enforced)
const replaceTask = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidId(id);

  const existing = await Task.findById(id);
  if (!existing) {
    throw new ApiError(404, `Task not found with id: ${id}`);
  }

  // Full replace: only fields sent in the body survive (besides defaults)
  const { title, description, status, priority, dueDate, tags } = req.body;
  existing.set({
    title,
    description: description || '',
    status: status || 'pending',
    priority: priority || 'medium',
    dueDate: dueDate || undefined,
    tags: tags || []
  });

  const updated = await existing.save(); // triggers full schema validation
  logger.info(`Task replaced: ${updated._id}`);

  res.status(200).json({ success: true, data: updated });
});

// PATCH /api/tasks/:id (partial update)
const updateTask = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidId(id);

  if (Object.keys(req.body).length === 0) {
    throw new ApiError(400, 'Request body must contain at least one field to update');
  }

  const updated = await Task.findByIdAndUpdate(
    id,
    { $set: req.body },
    { new: true, runValidators: true, context: 'query' }
  );

  if (!updated) {
    throw new ApiError(404, `Task not found with id: ${id}`);
  }

  logger.info(`Task updated: ${updated._id}`);
  res.status(200).json({ success: true, data: updated });
});

// DELETE /api/tasks/:id
const deleteTask = asyncHandler(async (req, res) => {
  const { id } = req.params;
  assertValidId(id);

  const deleted = await Task.findByIdAndDelete(id);
  if (!deleted) {
    throw new ApiError(404, `Task not found with id: ${id}`);
  }

  logger.info(`Task deleted: ${id}`);
  res.status(200).json({ success: true, data: deleted, message: 'Task deleted successfully' });
});

module.exports = {
  listTasks,
  getTask,
  createTask,
  replaceTask,
  updateTask,
  deleteTask
};
