import express from 'express';
import cors from 'cors';
import Incident from './models/Incident.js';

const allowedSeverities = ['Critical', 'High', 'Medium', 'Low'];
const allowedStatuses = ['Investigating', 'Identified', 'Monitoring', 'Resolved'];
const fields = ['title', 'service', 'severity', 'status', 'owner', 'summary'];

export function createApp({ IncidentModel = Incident } = {}) {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
  app.use(express.json({ limit: '20kb' }));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'cloudpulse-api' }));

  app.get('/api/incidents', async (req, res, next) => {
    try {
      const filter = {};
      if (req.query.status && allowedStatuses.includes(req.query.status)) filter.status = req.query.status;
      if (req.query.severity && allowedSeverities.includes(req.query.severity)) filter.severity = req.query.severity;
      if (req.query.q) filter.$or = ['title', 'service', 'owner'].map(key => ({ [key]: { $regex: String(req.query.q).slice(0, 80), $options: 'i' } }));
      const incidents = await IncidentModel.find(filter).sort({ updatedAt: -1 }).limit(100);
      res.json({ data: incidents });
    } catch (error) { next(error); }
  });

  app.post('/api/incidents', async (req, res, next) => {
    try {
      const payload = Object.fromEntries(fields.filter(key => req.body[key] !== undefined).map(key => [key, req.body[key]]));
      const incident = await IncidentModel.create(payload);
      res.status(201).json({ data: incident });
    } catch (error) { next(error); }
  });

  app.get('/api/incidents/:id', async (req, res, next) => {
    try {
      const incident = await IncidentModel.findById(req.params.id);
      if (!incident) return res.status(404).json({ error: 'Incident not found' });
      res.json({ data: incident });
    } catch (error) { next(error); }
  });

  app.patch('/api/incidents/:id', async (req, res, next) => {
    try {
      const updates = Object.fromEntries(fields.filter(key => req.body[key] !== undefined).map(key => [key, req.body[key]]));
      const incident = await IncidentModel.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
      if (!incident) return res.status(404).json({ error: 'Incident not found' });
      res.json({ data: incident });
    } catch (error) { next(error); }
  });

  app.post('/api/incidents/:id/updates', async (req, res, next) => {
    try {
      const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
      if (message.length < 3 || message.length > 500) return res.status(400).json({ error: 'Update must be between 3 and 500 characters' });
      const incident = await IncidentModel.findByIdAndUpdate(req.params.id, { $push: { updates: { message } } }, { new: true, runValidators: true });
      if (!incident) return res.status(404).json({ error: 'Incident not found' });
      res.status(201).json({ data: incident });
    } catch (error) { next(error); }
  });

  app.use((req, res) => res.status(404).json({ error: `Route ${req.method} ${req.path} not found` }));
  app.use((error, _req, res, _next) => {
    if (error.name === 'ValidationError' || error.name === 'CastError') return res.status(400).json({ error: error.message });
    if (error instanceof SyntaxError && 'body' in error) return res.status(400).json({ error: 'Request body must be valid JSON' });
    console.error(error);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });
  return app;
}
