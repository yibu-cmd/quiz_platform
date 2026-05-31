const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const JUDGE_TIMEOUT_MS = 5000;
const JUDGE_MAX_OUTPUT = 100 * 1024;
const JUDGE_MAX_MEMORY = 100 * 1024 * 1024;

async function runJavaScript(code, input) {
  const tmpFile = path.join('/tmp', `judge_${uuidv4()}.js`);
  fs.writeFileSync(tmpFile, code);

  return new Promise((resolve) => {
    const startTime = Date.now();
    const child = spawn(process.execPath, [tmpFile], {
      timeout: JUDGE_TIMEOUT_MS,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=64' },
    });

    let stdout = '';
    let stderr = '';
    let killed = false;

    const timer = setTimeout(() => {
      killed = true;
      child.kill('SIGKILL');
      try { fs.unlinkSync(tmpFile); } catch (_) {}
      resolve({
        result: 'time_limit_exceeded',
        output: '',
        error: '执行超时（超过5秒）',
        timeUsed: Date.now() - startTime,
      });
    }, JUDGE_TIMEOUT_MS);

    if (input) {
      child.stdin.write(input);
      child.stdin.end();
    }

    child.stdout.on('data', (data) => {
      stdout += data.toString();
      if (stdout.length > JUDGE_MAX_OUTPUT) {
        killed = true;
        child.kill('SIGKILL');
        stdout = stdout.substring(0, JUDGE_MAX_OUTPUT) + '\n[输出过长被截断]';
      }
    });

    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      try { fs.unlinkSync(tmpFile); } catch (_) {}

      if (killed) return;

      const timeUsed = Date.now() - startTime;

      if (stderr && code !== 0) {
        resolve({
          result: 'runtime_error',
          output: stdout.trim(),
          error: stderr.trim(),
          timeUsed,
        });
        return;
      }

      resolve({
        result: 'accepted',
        output: stdout.trim(),
        error: '',
        timeUsed,
      });
    });
  });
}

async function runPython(code, input) {
  const tmpFile = path.join('/tmp', `judge_${uuidv4()}.py`);
  fs.writeFileSync(tmpFile, code);

  return new Promise((resolve) => {
    const startTime = Date.now();
    const child = spawn('python3', ['-u', tmpFile], {
      timeout: JUDGE_TIMEOUT_MS,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    let killed = false;

    const timer = setTimeout(() => {
      killed = true;
      child.kill('SIGKILL');
      try { fs.unlinkSync(tmpFile); } catch (_) {}
      resolve({
        result: 'time_limit_exceeded',
        output: '',
        error: '执行超时（超过5秒）',
        timeUsed: Date.now() - startTime,
      });
    }, JUDGE_TIMEOUT_MS);

    if (input) {
      child.stdin.write(input);
      child.stdin.end();
    }

    child.stdout.on('data', (data) => {
      stdout += data.toString();
      if (stdout.length > JUDGE_MAX_OUTPUT) {
        killed = true;
        child.kill('SIGKILL');
        stdout = stdout.substring(0, JUDGE_MAX_OUTPUT) + '\n[输出过长被截断]';
      }
    });

    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      try { fs.unlinkSync(tmpFile); } catch (_) {}

      if (killed) return;

      const timeUsed = Date.now() - startTime;

      if (code !== 0 || stderr) {
        resolve({
          result: 'runtime_error',
          output: stdout.trim(),
          error: stderr.trim(),
          timeUsed,
        });
        return;
      }

      resolve({
        result: 'accepted',
        output: stdout.trim(),
        error: '',
        timeUsed,
      });
    });
  });
}

function compareOutput(actual, expected) {
  const normalize = (s) => s.trim().replace(/\r\n/g, '\n').replace(/\s+$/gm, '');
  return normalize(actual) === normalize(expected);
}

module.exports = { runJavaScript, runPython, compareOutput };