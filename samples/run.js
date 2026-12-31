/* global fetch */
'use strict';

/**
 * Runs the sample cases of cases.json against the service. Every case gets a freshly started server.
 *   npm run samples          all cases
 *   npm run samples -- 3     only case 3
 */
const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, 'cases.json'), 'utf8'));
const sleep = (milliseconds) => new Promise((resolve) => { setTimeout(resolve, milliseconds); });

function freePort() {
  return new Promise((resolve) => {
    const server = net.createServer().listen(0, () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function startServer(folder) {
  const port = await freePort();
  const env = { ...process.env, PORT: String(port), DATABASE_FILE: path.join(folder, 'samples.db') };
  const child = spawn(process.execPath, [path.join(ROOT, 'src', 'server.js')], { cwd: folder, env, stdio: ['ignore', 'ignore', 'pipe'] });
  let errors = '';
  child.stderr.on('data', (chunk) => { errors += chunk; });
  const url = `http://localhost:${port}`;
  for (let attempt = 0; attempt < 100 && child.exitCode === null; attempt += 1) {
    if (await fetch(`${url}/health`).then((response) => response.ok, () => false)) return { child, url, log: () => errors };
    await sleep(50);
  }
  child.kill();
  throw new Error(`The server did not start.\n${errors}`);
}

/** Fills in {{saved}} values and {{inHours:N}}, a time N hours from now. */
function fill(value, saved) {
  if (typeof value === 'string') {
    const whole = value.match(/^\{\{(\w+)\}\}$/);
    if (whole) return saved[whole[1]];
    return value
      .replace(/\{\{inHours:(\d+)\}\}/g, (match, hours) => new Date(Date.now() + hours * 3600000).toISOString())
      .replace(/\{\{(\w+)\}\}/g, (match, name) => saved[name]);
  }
  if (Array.isArray(value)) return value.map((item) => fill(item, saved));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, fill(item, saved)]));
  }
  return value;
}

async function send(url, step, saved) {
  const [method, target] = fill(step.request, saved).split(' ');
  const headers = { 'Content-Type': 'application/json', ...fill(step.headers || {}, saved) };
  const body = step.body === undefined ? undefined : JSON.stringify(fill(step.body, saved));
  const response = await fetch(url + target, { method, headers, body, redirect: 'manual' });
  const text = await response.text();
  let parsed = text;
  try { parsed = text === '' ? undefined : JSON.parse(text); } catch { /* not JSON: compare it as text */ }
  return { status: response.status, headers: Object.fromEntries(response.headers), body: parsed };
}

/** Objects may contain more than expected. Lists must have the same length and order. */
function matches(actual, expected) {
  if (Array.isArray(expected)) {
    return Array.isArray(actual) && actual.length === expected.length && expected.every((item, index) => matches(actual[index], item));
  }
  if (expected && typeof expected === 'object') {
    return Boolean(actual) && typeof actual === 'object' && Object.entries(expected).every(([key, item]) => matches(actual[key], item));
  }
  return actual === expected;
}

async function runStep(url, step, saved) {
  const expected = fill(step.expect, saved);
  if (step.repeat) {
    const responses = [];
    if (step.atOnce) responses.push(...await Promise.all(Array.from({ length: step.repeat }, () => send(url, step, saved))));
    else for (let index = 0; index < step.repeat; index += 1) responses.push(await send(url, step, saved));
    const statuses = responses.map((response) => response.status);
    if (step.atOnce) statuses.sort();
    return { ok: matches(statuses, expected.statuses), expected, actual: { statuses } };
  }
  const deadline = Date.now() + (step.withinSeconds || 0) * 1000;
  let actual = await send(url, step, saved);
  while (!matches(actual, expected) && Date.now() < deadline) {
    await sleep(100);
    actual = await send(url, step, saved);
  }
  for (const [name, field] of Object.entries(step.save || {})) saved[name] = actual.body?.[field];
  const shown = { status: actual.status, body: actual.body };
  if (expected.headers) shown.headers = Object.fromEntries(Object.keys(expected.headers).map((name) => [name, actual.headers[name]]));
  return { ok: matches(actual, expected), expected, actual: shown };
}

async function runCase(sample) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'samples-'));
  let server;
  try {
    server = await startServer(folder);
    const saved = {};
    for (const [index, step] of sample.steps.entries()) {
      const { ok, expected, actual } = await runStep(server.url, step, saved).catch(() => ({
        ok: false, expected: step.expect, actual: 'no answer: the service has stopped',
      }));
      if (!ok) return { step: index + 1, request: fill(step.request, saved), expected, actual, log: server.log().trim() };
    }
    return null;
  } finally {
    if (server && server.child.exitCode === null) {
      const closed = new Promise((resolve) => { server.child.once('close', resolve); });
      server.child.kill();
      await closed;
    }
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

async function main() {
  const only = Number(process.argv[2]);
  let failed = 0;
  let total = 0;
  for (const [index, sample] of cases.entries()) {
    if (only && only !== index + 1) continue;
    total += 1;
    const problem = await runCase(sample);
    console.log(`${problem ? 'FAIL' : 'PASS'}  ${index + 1}. ${sample.title}`);
    if (!problem) continue;
    failed += 1;
    console.log(`      Step ${problem.step}: ${problem.request}`);
    console.log(`      Expected: ${JSON.stringify(problem.expected)}`);
    console.log(`      Received: ${JSON.stringify(problem.actual)}`);
    if (problem.log) console.log(`      Service output:\n${problem.log.replace(/^/gm, '        ')}`);
  }
  console.log(`\n${total - failed} of ${total} sample cases passed`);
  if (failed > 0) process.exitCode = 1;
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
