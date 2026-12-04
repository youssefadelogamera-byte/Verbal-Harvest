// Start file for hosts that load the app with require() (CommonJS), such as Hostinger's
// Node.js web apps. It starts the ES-module server in server/server.js.
import('./server/server.js').catch((err) => {
  console.error(err);
  process.exit(1);
});
