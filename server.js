const express = require('express');
const session = require('express-session');
const http = require('http');
const socketIO = require('socket.io');
require('dotenv').config();

// 导入路由
const gameProgressRouter = require('./routes/gameProgress');

// 创建Express应用
const app = express();

// 配置Socket.io
let io;
let server;

// 只有在非测试环境下才创建HTTP服务器和Socket.io
if (process.env.NODE_ENV !== 'test') {
  // 创建HTTP服务器
  server = http.createServer(app);
  
  // 配置Socket.io
  io = socketIO(server);
  
  // Socket.io连接处理
  const onlineUsers = new Set();
  
  io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);
    
    // 当用户连接时，将其添加到在线用户集合
    onlineUsers.add(socket.id);
    
    // 广播在线用户数量更新
    io.emit('online-users', onlineUsers.size);
    
    // 当用户断开连接时，从在线用户集合中移除
    socket.on('disconnect', () => {
      console.log('A user disconnected:', socket.id);
      onlineUsers.delete(socket.id);
      
      // 广播在线用户数量更新
      io.emit('online-users', onlineUsers.size);
    });
    
    // 监听游戏进度更新
    socket.on('game-progress-updated', (progress) => {
      // 可以在这里添加任何需要的处理逻辑
      // 比如广播给其他用户（如果需要的话）
      // io.emit('game-progress-updated', progress);
    });
  });
} else {
  // 在测试环境中，创建一个模拟的io对象
  io = {
    on: jest.fn(),
    emit: jest.fn()
  };
}

// 配置中间件
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// 配置会话（使用内存存储）
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: true,
  cookie: {
    maxAge: 1000 * 60 * 60 * 24 // 24小时
  }
}));

// 配置路由
app.use('/api/game-progress', gameProgressRouter);

// 根路径重定向到index.html
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/index.html');
});

// 启动服务器（只有在非测试环境下）
if (process.env.NODE_ENV !== 'test') {
  const PORT = process.env.PORT || 3000;
  server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

// 导出app实例供测试使用
module.exports = app;