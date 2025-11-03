const fs = require('fs');
const path = require('path');

// 存储文件路径
const STORAGE_FILE = path.join(__dirname, '../data/gameProgress.json');

// 确保数据目录存在
const dataDir = path.dirname(STORAGE_FILE);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// 初始化存储文件
if (!fs.existsSync(STORAGE_FILE)) {
  fs.writeFileSync(STORAGE_FILE, JSON.stringify({}));
}

// 保存游戏进度
const saveGameProgress = (sessionId, progress) => {
  try {
    // 读取当前存储的数据
    const data = JSON.parse(fs.readFileSync(STORAGE_FILE, 'utf8'));
    
    // 更新或添加游戏进度
    data[sessionId] = {
      ...progress,
      lastUpdated: Date.now()
    };
    
    // 保存回文件
    fs.writeFileSync(STORAGE_FILE, JSON.stringify(data, null, 2));
    
    return data[sessionId];
  } catch (error) {
    console.error('Error saving game progress:', error.message);
    throw error;
  }
};

// 加载游戏进度
const loadGameProgress = (sessionId) => {
  try {
    // 读取当前存储的数据
    const data = JSON.parse(fs.readFileSync(STORAGE_FILE, 'utf8'));
    
    // 返回指定会话的游戏进度
    return data[sessionId] || null;
  } catch (error) {
    console.error('Error loading game progress:', error.message);
    throw error;
  }
};

// 获取所有游戏进度（用于统计在线玩家）
const getAllGameProgresses = () => {
  try {
    // 读取当前存储的数据
    const data = JSON.parse(fs.readFileSync(STORAGE_FILE, 'utf8'));
    
    // 获取最近30分钟内有活动的玩家
    const thirtyMinutesAgo = Date.now() - 30 * 60 * 1000;
    
    return Object.entries(data)
      .map(([sessionId, progress]) => ({
        sessionId,
        ...progress
      }))
      .filter(progress => progress.lastUpdated >= thirtyMinutesAgo);
  } catch (error) {
    console.error('Error getting all game progresses:', error.message);
    throw error;
  }
};

module.exports = {
  saveGameProgress,
  loadGameProgress,
  getAllGameProgresses
};