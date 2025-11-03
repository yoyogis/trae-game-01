const io = require('socket.io-client');

// 模拟3个用户连接到服务器
const user1 = io('http://localhost:3000');
const user2 = io('http://localhost:3000');
const user3 = io('http://localhost:3000');

// 监听在线用户数量更新
user1.on('online-users', (count) => {
  console.log(`User 1: Online users count: ${count}`);
});

user2.on('online-users', (count) => {
  console.log(`User 2: Online users count: ${count}`);
});

user3.on('online-users', (count) => {
  console.log(`User 3: Online users count: ${count}`);
});

// 模拟用户断开连接
setTimeout(() => {
  console.log('User 2 is disconnecting...');
  user2.disconnect();
}, 3000);

// 模拟另一个用户连接
setTimeout(() => {
  console.log('User 4 is connecting...');
  const user4 = io('http://localhost:3000');
  
  user4.on('online-users', (count) => {
    console.log(`User 4: Online users count: ${count}`);
  });
}, 6000);

// 3秒后断开所有连接
setTimeout(() => {
  console.log('Disconnecting all users...');
  user1.disconnect();
  user3.disconnect();
  
  // 退出程序
  process.exit(0);
}, 9000);