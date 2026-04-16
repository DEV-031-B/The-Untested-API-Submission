const request = require('supertest');
const app = require('../src/app');
const taskService = require('../src/services/taskService');

beforeEach(() => {
  taskService._reset();
});

const seed = (overrides = {}) =>
  taskService.create({
    title: 'Test Task',
    description: '',
    status: 'todo',
    priority: 'medium',
    dueDate: null,
    ...overrides,
  });

describe('POST /tasks', () => {
  it('creates task and returns 201', async () => {
    const res = await request(app).post('/tasks').send({ title: 'Write tests' });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Write tests');
    expect(res.body.id).toBeDefined();
    expect(res.body.status).toBe('todo');
    expect(res.body.priority).toBe('medium');
    expect(res.body.completedAt).toBeNull();
    expect(res.body.createdAt).toBeDefined();
  });

  it('creates a task with all fields', async () => {
    const res = await request(app).post('/tasks').send({
      title: 'Full task',
      description: 'some desc',
      status: 'in_progress',
      priority: 'high',
      dueDate: '2026-12-31T00:00:00.000Z',
    });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('in_progress');
    expect(res.body.priority).toBe('high');
    expect(res.body.dueDate).toBe('2026-12-31T00:00:00.000Z');
  });

  it('fails if title is missing', async () => {
    const res = await request(app).post('/tasks').send({ priority: 'low' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/title/i);
  });

  it('fails if title is whitespace', async () => {
    const res = await request(app).post('/tasks').send({ title: '   ' });
    expect(res.status).toBe(400);
  });

  it('fails for invalid status', async () => {
    const res = await request(app).post('/tasks').send({ title: 'T', status: 'invalid' });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/status/i);
  });

  it('fails for invalid priority', async () => {
    const res = await request(app).post('/tasks').send({ title: 'T', priority: 'urgent' });
    expect(res.status).toBe(400);
  });

  it('fails for bad date', async () => {
    const res = await request(app).post('/tasks').send({ title: 'T', dueDate: 'not-a-date' });
    expect(res.status).toBe(400);
  });
});

describe('GET /tasks', () => {
  it('returns empty array initally', async () => {
    const res = await request(app).get('/tasks');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns all tasks', async () => {
    seed({ title: 'A' });
    seed({ title: 'B' });
    const res = await request(app).get('/tasks');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });
});

describe('GET /tasks?status=', () => {
  beforeEach(() => {
    seed({ title: 'Todo 1', status: 'todo' });
    seed({ title: 'Todo 2', status: 'todo' });
    seed({ title: 'In progress', status: 'in_progress' });
    seed({ title: 'Done', status: 'done' });
  });

  it('returns only todo tasks', async () => {
    const res = await request(app).get('/tasks?status=todo');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    res.body.forEach((t) => expect(t.status).toBe('todo'));
  });

  it('returns in_progress tasks', async () => {
    const res = await request(app).get('/tasks?status=in_progress');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].status).toBe('in_progress');
  });

  it('returns done tasks', async () => {
    const res = await request(app).get('/tasks?status=done');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  it('doesnt return substring matches (bug 1)', async () => {
    const res = await request(app).get('/tasks?status=in');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(0);
  });
});

describe('GET /tasks pagination', () => {
  beforeEach(() => {
    for (let i = 1; i <= 5; i++) seed({ title: `Task ${i}` });
  });

  it('page 1 is correct (bug 2)', async () => {
    const res = await request(app).get('/tasks?page=1&limit=3');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
    expect(res.body[0].title).toBe('Task 1');
  });

  it('page 2 returns next items', async () => {
    const res = await request(app).get('/tasks?page=2&limit=3');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].title).toBe('Task 4');
  });

  it('empty for out of bounds page', async () => {
    const res = await request(app).get('/tasks?page=10&limit=10');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe('GET /tasks/stats', () => {
  it('zeros when no tasks', async () => {
    const res = await request(app).get('/tasks/stats');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ todo: 0, in_progress: 0, done: 0, overdue: 0 });
  });

  it('counts by status', async () => {
    seed({ status: 'todo' });
    seed({ status: 'todo' });
    seed({ status: 'in_progress' });
    seed({ status: 'done' });
    const res = await request(app).get('/tasks/stats');
    expect(res.body.todo).toBe(2);
    expect(res.body.in_progress).toBe(1);
    expect(res.body.done).toBe(1);
  });

  it('counts overdue tasks', async () => {
    seed({ status: 'todo', dueDate: '2020-01-01T00:00:00.000Z' });
    seed({ status: 'in_progress', dueDate: '2020-01-01T00:00:00.000Z' });
    seed({ status: 'done', dueDate: '2020-01-01T00:00:00.000Z' });
    seed({ status: 'todo', dueDate: '2099-01-01T00:00:00.000Z' });
    const res = await request(app).get('/tasks/stats');
    expect(res.body.overdue).toBe(2);
  });

  it('ignores null dates for overdue', async () => {
    seed({ status: 'todo', dueDate: null });
    const res = await request(app).get('/tasks/stats');
    expect(res.body.overdue).toBe(0);
  });
});

describe('PUT /tasks/:id', () => {
  it('updates task', async () => {
    const task = seed({ title: 'Old title' });
    const res = await request(app)
      .put(`/tasks/${task.id}`)
      .send({ title: 'New title', priority: 'high' });
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('New title');
    expect(res.body.priority).toBe('high');
  });

  it('404 for bad id', async () => {
    const res = await request(app).put('/tasks/fake-id').send({ title: 'X' });
    expect(res.status).toBe(404);
  });

  it('400 for bad status', async () => {
    const task = seed();
    const res = await request(app).put(`/tasks/${task.id}`).send({ status: 'flying' });
    expect(res.status).toBe(400);
  });

  it('400 for empty title', async () => {
    const task = seed();
    const res = await request(app).put(`/tasks/${task.id}`).send({ title: '' });
    expect(res.status).toBe(400);
  });
});

describe('DELETE /tasks/:id', () => {
  it('deletes task', async () => {
    const task = seed();
    const res = await request(app).delete(`/tasks/${task.id}`);
    expect(res.status).toBe(204);
  });

  it('404 if fake id', async () => {
    const res = await request(app).delete('/tasks/fake-id');
    expect(res.status).toBe(404);
  });

  it('is actually removed', async () => {
    const task = seed();
    await request(app).delete(`/tasks/${task.id}`);
    const res = await request(app).get('/tasks');
    expect(res.body.find((t) => t.id === task.id)).toBeUndefined();
  });
});

describe('PATCH /tasks/:id/complete', () => {
  it('marks as done', async () => {
    const task = seed({ status: 'todo' });
    const res = await request(app).patch(`/tasks/${task.id}/complete`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('done');
    expect(res.body.completedAt).not.toBeNull();
  });

  it('404 for fake id', async () => {
    const res = await request(app).patch('/tasks/fake-id/complete');
    expect(res.status).toBe(404);
  });

  it('keeps previous priority (bug 3)', async () => {
    const task = seed({ priority: 'high' });
    const res = await request(app).patch(`/tasks/${task.id}/complete`);
    expect(res.body.priority).toBe('high');
  });
});

describe('PATCH /tasks/:id/assign', () => {
  it('assigns user', async () => {
    const task = seed();
    const res = await request(app).patch(`/tasks/${task.id}/assign`).send({ assignee: 'Alice' });
    expect(res.status).toBe(200);
    expect(res.body.assignee).toBe('Alice');
    expect(res.body.id).toBe(task.id);
  });

  it('trims string', async () => {
    const task = seed();
    const res = await request(app).patch(`/tasks/${task.id}/assign`).send({ assignee: '  Bob  ' });
    expect(res.status).toBe(200);
    expect(res.body.assignee).toBe('Bob');
  });

  it('can reassign', async () => {
    const task = seed();
    await request(app).patch(`/tasks/${task.id}/assign`).send({ assignee: 'Alice' });
    const res = await request(app).patch(`/tasks/${task.id}/assign`).send({ assignee: 'Bob' });
    expect(res.status).toBe(200);
    expect(res.body.assignee).toBe('Bob');
  });

  it('404 if missing task', async () => {
    const res = await request(app).patch('/tasks/fake-id/assign').send({ assignee: 'Alice' });
    expect(res.status).toBe(404);
  });

  it('400 if missing body', async () => {
    const task = seed();
    const res = await request(app).patch(`/tasks/${task.id}/assign`).send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/assignee/i);
  });

  it('fails if empty string', async () => {
    const task = seed();
    const res = await request(app).patch(`/tasks/${task.id}/assign`).send({ assignee: '' });
    expect(res.status).toBe(400);
  });

  it('fails if whitespace', async () => {
    const task = seed();
    const res = await request(app).patch(`/tasks/${task.id}/assign`).send({ assignee: '   ' });
    expect(res.status).toBe(400);
  });

  it('fails if totally wrong type', async () => {
    const task = seed();
    const res = await request(app).patch(`/tasks/${task.id}/assign`).send({ assignee: 123 });
    expect(res.status).toBe(400);
  });
});

describe('taskService functions', () => {
  describe('getByStatus', () => {
    it('exact match only', () => {
      taskService.create({ title: 'A', status: 'todo' });
      taskService.create({ title: 'B', status: 'in_progress' });
      expect(taskService.getByStatus('in')).toHaveLength(0);
      expect(taskService.getByStatus('in_progress')).toHaveLength(1);
    });
  });

  describe('getPaginated', () => {
    beforeEach(() => {
      for (let i = 1; i <= 6; i++) taskService.create({ title: `T${i}` });
    });

    it('works for page 1', () => {
      const result = taskService.getPaginated(1, 3);
      expect(result).toHaveLength(3);
      expect(result[0].title).toBe('T1');
    });

    it('works for page 2', () => {
      const result = taskService.getPaginated(2, 3);
      expect(result[0].title).toBe('T4');
    });
  });

  describe('completeTask', () => {
    it('doesnt change priority', () => {
      const task = taskService.create({ title: 'T', priority: 'high' });
      const completed = taskService.completeTask(task.id);
      expect(completed.priority).toBe('high');
    });

    it('updates status and completedAt', () => {
      const task = taskService.create({ title: 'T' });
      const completed = taskService.completeTask(task.id);
      expect(completed.status).toBe('done');
      expect(typeof completed.completedAt).toBe('string');
    });
  });

  describe('assignTask', () => {
    it('adds assignee', () => {
      const task = taskService.create({ title: 'T' });
      const result = taskService.assignTask(task.id, 'Alice');
      expect(result.assignee).toBe('Alice');
    });

    it('null if bad id', () => {
      expect(taskService.assignTask('not-real', 'Alice')).toBeNull();
    });
  });
});
