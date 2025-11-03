const mongoose = require('mongoose');

const GameProgressSchema = new mongoose.Schema({
  // 使用会话ID作为用户标识
  sessionId: {
    type: String,
    required: true,
    unique: true
  },
  // 当前关卡
  currentLevel: {
    type: Number,
    default: 0
  },
  // 玩家位置
  playerPosition: {
    x: {
      type: Number,
      default: 0
    },
    y: {
      type: Number,
      default: 0
    }
  },
  // 箱子位置和状态
  boxes: [{
    x: {
      type: Number,
      required: true
    },
    y: {
      type: Number,
      required: true
    },
    isOnTarget: {
      type: Boolean,
      default: false
    }
  }],
  // 移动次数
  moves: {
    type: Number,
    default: 0
  },
  // 最后更新时间
  lastUpdated: {
    type: Date,
    default: Date.now
  }
});

// 在保存文档之前更新lastUpdated字段
GameProgressSchema.pre('save', function(next) {
  this.lastUpdated = Date.now();
  next();
});

module.exports = mongoose.model('GameProgress', GameProgressSchema);