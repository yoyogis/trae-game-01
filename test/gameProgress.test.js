const request = require('supertest');
const app = require('../server');
const { saveGameProgress, loadGameProgress, getAllGameProgresses } = require('../utils/storage');
const fs = require('fs');
const path = require('path');

// 测试用的游戏进度数据
const testProgress = {
  sessionId: 'test-session-id-123',
  currentLevel: 1,
  playerPosition: { x: 2, y: 3 },
  boxes: [
    { x: 4, y: 5, isOnTarget: false },
    { x: 6, y: 7, isOnTarget: true }
  ],
  moves: 15
};

// 存储文件路径
const STORAGE_FILE = path.join(__dirname, '../data/gameProgress.json');

// 在每个测试前清理存储文件
beforeEach(() => {
  // 确保数据目录存在
  const dataDir = path.dirname(STORAGE_FILE);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  // 清空存储文件
  fs.writeFileSync(STORAGE_FILE, JSON.stringify({}));
});

// 测试保存游戏进度
describe('POST /api/game-progress/save', () => {
  it('should save game progress', async () => {
    const response = await request(app)
      .post('/api/game-progress/save')
      .send(testProgress)
      .expect(200);
    
    // 验证响应数据
    expect(response.body.sessionId).toBe(testProgress.sessionId);
    expect(response.body.currentLevel).toBe(testProgress.currentLevel);
    expect(response.body.playerPosition).toEqual(testProgress.playerPosition);
    expect(response.body.boxes).toEqual(testProgress.boxes);
    expect(response.body.moves).toBe(testProgress.moves);
    
    // 验证数据是否保存到存储
    const savedProgress = loadGameProgress(testProgress.sessionId);
    expect(savedProgress).not.toBeNull();
    expect(savedProgress.currentLevel).toBe(testProgress.currentLevel);
    expect(savedProgress.playerPosition).toEqual(testProgress.playerPosition);
    expect(savedProgress.boxes).toEqual(testProgress.boxes);
    expect(savedProgress.moves).toBe(testProgress.moves);
  });
  
  it('should update existing game progress', async () => {
    // 先保存一次进度
    saveGameProgress(testProgress.sessionId, testProgress);
    
    // 更新进度数据
    const updatedProgress = {
      ...testProgress,
      currentLevel: 2,
      moves: 30
    };
    
    const response = await request(app)
      .post('/api/game-progress/save')
      .send(updatedProgress)
      .expect(200);
    
    // 验证响应数据
    expect(response.body.currentLevel).toBe(2);
    expect(response.body.moves).toBe(30);
    
    // 验证数据是否更新到存储
    const savedProgress = loadGameProgress(testProgress.sessionId);
    expect(savedProgress.currentLevel).toBe(2);
    expect(savedProgress.moves).toBe(30);
  });
  
  it('should return 400 if sessionId is missing', async () => {
    const { sessionId, ...progressWithoutSessionId } = testProgress;
    
    await request(app)
      .post('/api/game-progress/save')
      .send(progressWithoutSessionId)
      .expect(400);
  });
});

// 测试加载游戏进度
describe('GET /api/game-progress/load', () => {
  it('should load game progress', async () => {
    // 先保存进度
    saveGameProgress(testProgress.sessionId, testProgress);
    
    const response = await request(app)
      .get(`/api/game-progress/load?sessionId=${testProgress.sessionId}`)
      .expect(200);
    
    // 验证响应数据
    expect(response.body.sessionId).toBe(testProgress.sessionId);
    expect(response.body.currentLevel).toBe(testProgress.currentLevel);
    expect(response.body.playerPosition).toEqual(testProgress.playerPosition);
    expect(response.body.boxes).toEqual(testProgress.boxes);
    expect(response.body.moves).toBe(testProgress.moves);
  });
  
  it('should return 404 if no progress found for sessionId', async () => {
    await request(app)
      .get('/api/game-progress/load?sessionId=non-existent-session')
      .expect(404);
  });
  
  it('should return 400 if sessionId is missing', async () => {
    await request(app)
      .get('/api/game-progress/load')
      .expect(400);
  });
});

// 测试获取所有游戏进度
describe('GET /api/game-progress/all', () => {
  it('should get all game progresses', async () => {
    // 保存多个进度
    const progress1 = { ...testProgress, sessionId: 'session-1' };
    const progress2 = { ...testProgress, sessionId: 'session-2', currentLevel: 3 };
    
    saveGameProgress(progress1.sessionId, progress1);
    saveGameProgress(progress2.sessionId, progress2);
    
    const response = await request(app)
      .get('/api/game-progress/all')
      .expect(200);
    
    // 验证响应数据
    expect(response.body.length).toBe(2);
    expect(response.body[0].sessionId).toBe('session-1');
    expect(response.body[1].sessionId).toBe('session-2');
    expect(response.body[1].currentLevel).toBe(3);
  });
});