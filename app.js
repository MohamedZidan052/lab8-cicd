const express = require('express');
const os = require('os');
const mongoose = require('mongoose');

const app = express();
const PORT = 3000;

const MONGO_URL = process.env.MONGO_URL || 'mongodb://db:27017/lab6';

const taskSchema = new mongoose.Schema(
  {
    id: Number,
    name: String,
    status: String,
  },
  { versionKey: false }
);

const Task = mongoose.model('Task', taskSchema);

function groupTasks(tasks) {
  return tasks.reduce((acc, task) => {
    if (!acc[task.status]) acc[task.status] = [];
    acc[task.status].push({
      id: task.id,
      name: task.name,
      status: task.status,
    });
    return acc;
  }, {});
}

async function connectWithRetry() {
  while (true) {
    try {
      await mongoose.connect(MONGO_URL);
      console.log('Connected to MongoDB');
      break;
    } catch (err) {
      console.log('MongoDB not ready yet, retrying in 5 seconds...');
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
}

async function ensureTeaTask() {
  await Task.updateOne(
    { id: 7 },
    { $setOnInsert: { id: 7, name: 'Tea', status: 'pending' } },
    { upsert: true }
  );
}

app.get('/', (req, res) => {
  res.json({
    app: 'CISC 886 Lab 8',
    mode: process.env.MODE || 'docker-compose',
    node: process.version,
    host: os.hostname(),
  });
});

app.get('/tasks', async (req, res) => {
  try {
    const tasks = await Task.find({}, { _id: 0 }).sort({ id: 1 });
    const grouped = groupTasks(tasks);
    res.json(grouped);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

connectWithRetry().then(async () => {
  await ensureTeaTask();

  app.listen(PORT, () => {
    console.log('--------------------------------------------------');
    console.log('  CISC 886 Lab 8 — App started');
    console.log(`  Port:  ${PORT}`);
    console.log(`  Mode:  ${process.env.MODE || 'docker-compose'}`);
    console.log(`  Node:  ${process.version}`);
    console.log(`  Host:  ${os.hostname()}`);
    console.log('--------------------------------------------------');
  });
});
