const express = require('express');
const router = express.Router();
const taskService = require('../services/taskService');
const { validateCreateTask, validateUpdateTask } = require('../utils/validators');

// /stats needs to come before /:id or express treats "stats" as an id param
router.get('/stats', (req, res) => {
  const stats = taskService.getStats();
  res.json(stats);
});

// handles ?status=, ?page=&limit=, or just plain GET /tasks
router.get('/', (req, res) => {
  const { status, page, limit } = req.query;

  if (status) {
    return res.json(taskService.getByStatus(status));
  }

  if (page !== undefined || limit !== undefined) {
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 10;
    return res.json(taskService.getPaginated(pageNum, limitNum));
  }

  res.json(taskService.getAll());
});

router.post('/', (req, res) => {
  const error = validateCreateTask(req.body);
  if (error) return res.status(400).json({ error });

  const task = taskService.create(req.body);
  res.status(201).json(task);
});

router.put('/:id', (req, res) => {
  const error = validateUpdateTask(req.body);
  if (error) return res.status(400).json({ error });

  const task = taskService.update(req.params.id, req.body);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  res.json(task);
});

router.delete('/:id', (req, res) => {
  const deleted = taskService.remove(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Task not found' });

  res.status(204).send();
});

router.patch('/:id/complete', (req, res) => {
  const task = taskService.completeTask(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  res.json(task);
});

// PATCH /tasks/:id/assign
// assignee must be a real non-empty string — trim it before storing
// re-assigning is allowed, blocking that is a product decision not done here
router.patch('/:id/assign', (req, res) => {
  const { assignee } = req.body;

  if (!assignee || typeof assignee !== 'string' || assignee.trim() === '') {
    return res.status(400).json({ error: 'assignee is required and must be a non-empty string' });
  }

  const task = taskService.assignTask(req.params.id, assignee.trim());
  if (!task) return res.status(404).json({ error: 'Task not found' });

  res.json(task);
});

module.exports = router;
