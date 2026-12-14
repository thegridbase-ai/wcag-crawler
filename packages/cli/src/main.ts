import { runCli } from './run.js';

runCli(process.argv.slice(2)).then(
  code => {
    process.exitCode = code;
  },
  (error: Error) => {
    process.stderr.write(`accesspulse: ${error.stack ?? error.message}\n`);
    process.exitCode = 2;
  },
);
