Task Manager API

Basic express api with in-memory storage for managing task objects.

Setup Instructions

Requires node to run.

npm install
npm start
npm test

To get test coverage, run:
npm run coverage

Core Endpoints

GET /tasks - lists all tasks
GET /tasks?status=todo - filters task list
GET /tasks?page=1&limit=10 - standard pagination
POST /tasks - make a task
PUT /tasks/:id - edits a task
DELETE /tasks/:id - deletes a task
PATCH /tasks/:id/complete - finishes a task
GET /tasks/stats - counts
PATCH /tasks/:id/assign - add an assignee to a task

Data Format

id: uuid
title: string
description: string
status: todo | in_progress | done
priority: low | medium | high
dueDate: ISO | null
completedAt: ISO | null
assignee: string
createdAt: ISO

Bugs fixed during development:
1. Status filter was returning partial string matches instead of exact matches
2. The pagination math was off by one page causing page 1 to be skipped
3. Completing tasks was randomly changing their priorities to medium
