Bug Report

Bug 1
getByStatus is doing a loose match

File: src/services/taskService.js

Issue: getByStatus used t.status.includes(status).
If you request GET /tasks?status=in, it returns all in_progress tasks instead of nothing.

Fix: Changed the includes to a strict === check.
const getByStatus = (status) => tasks.filter((t) => t.status === status);


Bug 2
Pagination skips the entire first page of results.

File: src/services/taskService.js

Issue: The math for offset was page * limit.
If someone asks for page 1 with limit 10, offset becomes 10. So it starts returning from item 10 and skips 0-9.

Fix: Replaced with standard zero-indexed math.
const offset = (page - 1) * limit;


Bug 3
Completing a task overrides its priority

File: src/services/taskService.js

Issue: completeTask had priority: 'medium' hardcoded in the object spread. Every time you complete a task, it would just quietly reset its priority back to medium. So a high priority task becomes medium once finished.

Fix: Yanked out that line entirely so only status and completedAt are changed.
const updated = { ...task, status: 'done', completedAt: new Date().toISOString() };
