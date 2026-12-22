import http from 'node:http';

import app from '../src/app.js';
import { initSocket } from '../src/config/socket.js';

// Satu fungsi Vercel menangani seluruh REST API dan Socket.IO.
// Semua path diarahkan ke sini lewat rewrites pada vercel.json.
const server = http.createServer(app);

initSocket(server);

export default server;
