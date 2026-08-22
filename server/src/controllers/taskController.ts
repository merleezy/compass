import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import Task from '../models/Task.js';

// Every route in this controller sits behind requireAuth, so the session is
// guaranteed to carry a userId; this converts it into an ObjectId for queries.
const ownerId = (req: Request): Types.ObjectId =>
  new Types.ObjectId(req.session.userId as string);

// GET /api/tasks
// Returns all tasks
const getTasks = async (req: Request, res: Response) => {
  try {
    const tasks = await Task.find({ user: ownerId(req) });
    res.json(tasks);
  } catch (error) {
    console.error('Failed to fetch tasks:', error);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
};

// POST /api/tasks
// Creates a new task
const createTask = async (req: Request, res: Response) => {
  try {
    const { title, description, dueDate, tags } = req.body;

    if (!title || title.trim() === '') {
      return res.status(400).json({ error: 'Task title is required' });
    }

    const task = await Task.create({ user: ownerId(req), title, description, dueDate, tags });
    res.status(201).json(task);
  } catch (error) {
    console.error('Failed to create task:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
};

// PATCH /api/tasks/:id
// Edits a task
const editTask = async (req: Request, res: Response) => {
  try {
    const { title, description, dueDate, tags } = req.body;

    if (!title || title.trim() === '') {
      return res.status(400).json({ error: 'Task title is required' });
    }

    // findOneAndUpdate (not findByIdAndUpdate): its first argument is a real
    // filter object, so the user condition actually scopes the match.
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: ownerId(req) },
      { title, description, dueDate, tags },
      {
        returnDocument: 'after',
        runValidators: true,
      },
    );

    if (!task) return res.status(404).json({ error: 'Task not found' });

    res.json(task);
  } catch (error) {
    console.error('Failed to edit task:', error);
    res.status(500).json({ error: 'Failed to edit task' });
  }
};

// DELETE /api/tasks/:id
// Deletes a task
const deleteTask = async (req: Request, res: Response) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: ownerId(req) });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    res.json({ message: 'Task deleted' });
  } catch (error) {
    console.error('Failed to delete task:', error);
    res.status(500).json({ error: 'Failed to delete task' });
  }
};

// PATCH /api/tasks/:id/complete
// Sets a task as completed
const completeTask = async (req: Request, res: Response) => {
  try {
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: ownerId(req) },
      { completed: true },
      {
        returnDocument: 'after',
        runValidators: true,
      },
    );

    if (!task) return res.status(404).json({ error: 'Task not found' });

    res.json(task);
  } catch (error) {
    console.error('Failed to complete task:', error);
    res.status(500).json({ error: 'Failed to complete task' });
  }
};

// PATCH /api/tasks/:id/uncomplete
// Uncompletes a task
const uncompleteTask = async (req: Request, res: Response) => {
  try {
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: ownerId(req) },
      { completed: false },
      {
        returnDocument: 'after',
        runValidators: true,
      },
    );

    if (!task) return res.status(404).json({ error: 'Task not found' });

    res.json(task);
  } catch (error) {
    console.error('Failed to uncomplete task:', error);
    res.status(500).json({ error: 'Failed to uncomplete task' });
  }
};

export { getTasks, createTask, editTask, deleteTask, completeTask, uncompleteTask };
