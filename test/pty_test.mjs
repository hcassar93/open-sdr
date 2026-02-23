import pty from 'node-pty';

// Now test spawning the login shell running the copilot CLI
const cmd = '/bin/zsh';
const args = ['-l', '-c', 'copilot --yolo'];

console.log('Spawning:', cmd, args.join(' '));
try {
  const term = pty.spawn(cmd, args, {
    name: 'xterm-256color',
    cols: 80,
    rows: 24,
    cwd: process.cwd(),
    env: { ...process.env }
  });

  console.log('Spawned PTY with pid:', term.pid);

  term.onData((d) => process.stdout.write(d));
  term.onExit(({ exitCode }) => {
    console.log('\nPTY exited with', exitCode);
    process.exit(exitCode ?? 0);
  });
} catch (err) {
  console.error('Failed to spawn PTY:', err && err.message ? err.message : err);
  process.exit(2);
}
