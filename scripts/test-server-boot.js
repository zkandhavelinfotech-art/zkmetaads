const { spawn } = require('child_process');

const child = spawn('node', ['server.js'], { stdio: 'pipe' });

let output = '';
child.stdout.on('data', (d) => {
  output += d.toString();
  console.log('[server stdout]:', d.toString().trim());
});

child.stderr.on('data', (d) => {
  output += d.toString();
  console.error('[server stderr]:', d.toString().trim());
});

setTimeout(() => {
  if (child.exitCode !== null) {
    console.error(`Server died with exitCode: ${child.exitCode}`);
    process.exit(1);
  } else {
    console.log('✅ Server started up successfully without error! Killing test process.');
    child.kill();
    process.exit(0);
  }
}, 3000);
