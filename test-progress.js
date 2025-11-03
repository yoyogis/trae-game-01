const http = require('http');

// 测试保存游戏进度
const saveProgressData = {
  sessionId: 'test-session-123',
  currentLevel: 2,
  playerPosition: { x: 3, y: 4 },
  boxes: [
    { x: 5, y: 6, isOnTarget: false },
    { x: 7, y: 8, isOnTarget: true }
  ],
  moves: 20
};

const saveOptions = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/game-progress/save',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(JSON.stringify(saveProgressData))
  }
};

const saveReq = http.request(saveOptions, (saveRes) => {
  console.log(`Save status: ${saveRes.statusCode}`);
  
  saveRes.on('data', (saveChunk) => {
    console.log(`Save response: ${saveChunk}`);
    
    // 测试加载游戏进度
    const loadOptions = {
      hostname: 'localhost',
      port: 3000,
      path: `/api/game-progress/load?sessionId=${saveProgressData.sessionId}`,
      method: 'GET'
    };
    
    const loadReq = http.request(loadOptions, (loadRes) => {
      console.log(`Load status: ${loadRes.statusCode}`);
      
      loadRes.on('data', (loadChunk) => {
        console.log(`Load response: ${loadChunk}`);
      });
    });
    
    loadReq.on('error', (loadErr) => {
      console.error(`Load error: ${loadErr.message}`);
    });
    
    loadReq.end();
  });
});

saveReq.on('error', (saveErr) => {
  console.error(`Save error: ${saveErr.message}`);
});

// 写入数据
saveReq.write(JSON.stringify(saveProgressData));
saveReq.end();