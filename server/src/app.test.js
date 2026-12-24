import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './app.js';

const id = '507f1f77bcf86cd799439011';
let rows;
let server;
let base;

const model = {
  find(filter) {
    let result = [...rows];
    if (filter.status) result = result.filter(row => row.status === filter.status);
    if (filter.severity) result = result.filter(row => row.severity === filter.severity);
    return { sort() { return { limit: async () => result }; } };
  },
  async create(payload) {
    if (!payload.title || !payload.summary || !payload.service || !payload.owner) {
      const error = new Error('Required fields missing'); error.name = 'ValidationError'; throw error;
    }
    const row = { _id: id, status: 'Investigating', severity: 'Medium', updates: [], ...payload, updatedAt: new Date().toISOString() };
    rows.unshift(row); return row;
  },
  async findById(value) { return rows.find(row => row._id === value) || null; },
  async findByIdAndUpdate(value, update) {
    const row = rows.find(item => item._id === value);
    if (!row) return null;
    if (update.$push) row.updates.push({ ...update.$push.updates, at: new Date().toISOString() });
    else Object.assign(row, update);
    row.updatedAt = new Date().toISOString();
    return row;
  }
};

before(async () => {
  rows = [];
  server = createApp({ IncidentModel: model }).listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise(resolve => server.close(resolve)));

test('health endpoint reports API readiness', async () => {
  const response = await fetch(`${base}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'ok', service: 'cloudpulse-api' });
});

test('incident API creates, filters, reads, updates and appends a timeline update', async () => {
  const payload = { title: 'API latency spike', service: 'Public API', owner: 'Amisha', summary: 'Latency is elevated in the west region.', severity: 'High' };
  let response = await fetch(`${base}/api/incidents`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
  assert.equal(response.status, 201);
  assert.equal((await response.json()).data.title, payload.title);

  response = await fetch(`${base}/api/incidents?severity=High`);
  assert.equal((await response.json()).data.length, 1);
  response = await fetch(`${base}/api/incidents/${id}`);
  assert.equal((await response.json()).data.service, 'Public API');

  response = await fetch(`${base}/api/incidents/${id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status: 'Monitoring' }) });
  assert.equal((await response.json()).data.status, 'Monitoring');

  response = await fetch(`${base}/api/incidents/${id}/updates`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: 'Rollback is in progress.' }) });
  assert.equal(response.status, 201);
  assert.equal((await response.json()).data.updates.length, 1);
});

test('API returns clear errors for invalid updates and missing incidents', async () => {
  let response = await fetch(`${base}/api/incidents/${id}/updates`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: 'x' }) });
  assert.equal(response.status, 400);
  response = await fetch(`${base}/api/incidents/507f191e810c19729de860ea`);
  assert.equal(response.status, 404);
  assert.equal((await response.json()).error, 'Incident not found');
});
