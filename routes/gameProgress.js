const express = require('express');
const router = express.Router();
const { saveGameProgress, loadGameProgress, getAllGameProgresses } = require('../utils/storage');

// 保存游戏进度
router.post('/save', (req, res) => {
  try {
    const { sessionId, currentLevel, playerPosition, boxes, moves } = req.body;
    
    if (!sessionId) {
      return res.status(400).json({ message: 'Session ID is required' });
    }
    
    // 保存游戏进度
    const gameProgress = saveGameProgress(sessionId, {
      sessionId,
      currentLevel,
      playerPosition,
      boxes,
      moves
    });
    
    res.json(gameProgress);
  } catch (error) {
    res.status(500).json({ message: 'Error saving game progress', error: error.message });
  }
});

// 加载游戏进度
router.get('/load', (req, res) => {
  try {
    const { sessionId } = req.query;
    
    if (!sessionId) {
      return res.status(400).json({ message: 'Session ID is required' });
    }
    
    const gameProgress = loadGameProgress(sessionId);
    
    if (!gameProgress) {
      return res.status(404).json({ message: 'No game progress found for this session' });
    }
    
    res.json(gameProgress);
  } catch (error) {
    res.status(500).json({ message: 'Error loading game progress', error: error.message });
  }
});

// 获取所有游戏进度（用于统计在线玩家）
router.get('/all', (req, res) => {
  try {
    // 获取最近30分钟内有活动的玩家
    const gameProgresses = getAllGameProgresses();
    
    res.json(gameProgresses.map(gp => ({
      sessionId: gp.sessionId,
      currentLevel: gp.currentLevel,
      moves: gp.moves,
      lastUpdated: gp.lastUpdated
    })));
  } catch (error) {
    res.status(500).json({ message: 'Error getting all game progresses', error: error.message });
  }
});

module.exports = router;