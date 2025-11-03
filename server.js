const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const mongoose = require('mongoose');
const http = require('http');
const socketIO = require('socket.io');
require('dotenv').config();

// 导入路由
const gameProgressRouter = require('./routes/gameProgress');

// 连接数据库
const connectDB = require('./config/db');
connectDB();

// 创建Express应用
const app = express();

// 创建HTTP服务器
const server = http.createServer(app);

// 配置Socket.io
const io = socketIO(server);

// 配置中间件
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// 配置会话
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: true,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    collectionName: 'sessions'
  }),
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

// 启动服务器
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});