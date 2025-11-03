const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../server');
const GameProgress = require('../models/GameProgress');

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

// 连接到测试数据库
beforeAll(async () => {
  // 使用内存数据库进行测试
  await mongoose.connect('mongodb://localhost:27017/sokoban-game-test', {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });
});

// 在每个测试前清理数据库
beforeEach(async () => {
  await GameProgress.deleteMany({});
});

// 在所有测试后断开数据库连接
// afterAll(async () => {
//   await mongoose.connection.close();
// });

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
    
    // 验证数据是否保存到数据库
    const savedProgress = await GameProgress.findOne({ sessionId: testProgress.sessionId });
    expect(savedProgress).not.toBeNull();
    expect(savedProgress.currentLevel).toBe(testProgress.currentLevel);
    expect(savedProgress.playerPosition).toEqual(testProgress.playerPosition);
    expect(savedProgress.boxes).toEqual(testProgress.boxes);
    expect(savedProgress.moves).toBe(testProgress.moves);
  });
  
  it('should update existing game progress', async () => {
    // 先保存一次进度
    await GameProgress.create(testProgress);
    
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
    
    // 验证数据是否更新到数据库
    const savedProgress = await GameProgress.findOne({ sessionId: testProgress.sessionId });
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
    await GameProgress.create(testProgress);
    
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
    
    await GameProgress.create([progress1, progress2]);
    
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