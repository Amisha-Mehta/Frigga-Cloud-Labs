import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Incident, { incidentFields } from './models/Incident.js';

test('incident schema requires a title, owner, service and summary', async () => {
  const incident = new Incident({});
  const error = await incident.validate().catch(value => value);
  for (const key of ['title', 'service', 'owner', 'summary']) assert.ok(error.errors[key]);
});

test('incident schema rejects unsupported severity and short summaries', async () => {
  const incident = new Incident({ title: 'Cloud outage', service: 'API', owner: 'Amisha', summary: 'short', severity: 'Urgent' });
  const error = await incident.validate().catch(value => value);
  assert.ok(error.errors.severity);
  assert.ok(error.errors.summary);
});

test('incident schema accepts a valid incident and defaults status', async () => {
  const incident = new Incident({ title: 'API latency spike', service: 'Public API', owner: 'Amisha', summary: 'Elevated latency affecting requests in the west region.', severity: 'High' });
  await incident.validate();
  assert.equal(incident.status, 'Investigating');
});

test('status and severity enums expose only documented values', () => {
  assert.deepEqual(incidentFields.status.enum, ['Investigating', 'Identified', 'Monitoring', 'Resolved']);
  assert.deepEqual(incidentFields.severity.enum, ['Critical', 'High', 'Medium', 'Low']);
});
