const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

const users = new Map();

app.get('/', (req, res) => {
  res.render('index');
});

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join', (username) => {
    users.set(socket.id, username);
    socket.username = username;
    io.emit('users', Array.from(users.values()));
    io.emit('message', { type: 'system', text: `${username} joined` });
  });

  socket.on('private', ({ to, msg }) => {
    const toSocket = Array.from(users.entries()).find(([id, name]) => name === to)?.[0];
    if (toSocket) {
      io.to(toSocket).emit('message', { type: 'private', from: socket.username, text: msg });
      socket.emit('message', { type: 'sent', to, text: msg });
    }
  });

  socket.on('group', (msg) => {
    io.emit('message', { type: 'group', from: socket.username, text: msg });
  });

  socket.on('disconnect', () => {
    const username = users.get(socket.id);
    users.delete(socket.id);
    if (username) {
      io.emit('users', Array.from(users.values()));
      io.emit('message', { type: 'system', text: `${username} left` });
    }
  });
});

server.listen(3005, () => console.log('Server on http://localhost:3005'));