import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import db from '../db/connection.js';
import { authMiddleware, signToken, type AuthRequest } from '../middleware/auth.js';

const router = Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({ error: '用户名和密码不能为空' });
      return;
    }
    if (username.length < 2 || username.length > 20) {
      res.status(400).json({ error: '用户名长度应在 2-20 之间' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: '密码长度不能少于 6 位' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (existing) {
      res.status(409).json({ error: '用户名已存在' });
      return;
    }

    const id = uuidv4();
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const now = new Date().toISOString();

    db.prepare('INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, ?)').run(id, username, passwordHash, now);

    const token = signToken(id, username);
    res.json({ token, user: { id, username } });
  } catch (err: any) {
    console.error('[Register Error]', err);
    res.status(500).json({ error: err.message || '注册失败' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({ error: '用户名和密码不能为空' });
      return;
    }

    const user = db.prepare('SELECT id, username, password_hash FROM users WHERE username = ?').get(username) as any;
    if (!user) {
      res.status(401).json({ error: '用户名或密码错误' });
      return;
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      res.status(401).json({ error: '用户名或密码错误' });
      return;
    }

    const token = signToken(user.id, user.username);
    res.json({ token, user: { id: user.id, username: user.username } });
  } catch (err: any) {
    console.error('[Login Error]', err);
    res.status(500).json({ error: err.message || '登录失败' });
  }
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req: AuthRequest, res) => {
  res.json({ id: req.userId, username: req.username });
});

export default router;
