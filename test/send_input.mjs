import pty from 'node-pty';

const shell = pty.spawn('/bin/zsh', ['-l'], {
  name: 'xterm-256color', cols: 80, rows: 24, cwd: process.cwd(), env: process.env
});

shell.onData(d => process.stdout.write(d));

setTimeout(() => {
  console.log('\n--- Sending without newline (should not execute) ---');
  shell.write('printf "no_nl"');
}, 500);

setTimeout(() => {
  console.log('\n--- Sending with appended CR (should execute) ---');
  shell.write('\r');
}, 1500);

setTimeout(() => {
  console.log('\n--- Sending a command via write that includes newline (converted to CR) ---');
  // simulate server behavior: convert \n -> \r
  shell.write('echo hello world\n');
}, 3000);

setTimeout(() => {
  shell.kill();
  process.exit(0);
}, 4500);
