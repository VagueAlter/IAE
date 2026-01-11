import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Search posts by content or username (public)
router.get('/search', async (req, res) => {
    const { q } = req.query;

    if (!q || q.trim().length === 0) {
        return res.status(400).json({ error: 'Search query is required' });
    }

    try {
        const searchTerm = `%${q.trim()}%`;
        const result = await pool.query(`
      SELECT 
        p.id, p.content, p.created_at, p.updated_at,
        u.id as user_id, u.username, u.display_name,
        (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count
      FROM posts p
      JOIN users u ON p.user_id = u.id
      WHERE p.content ILIKE $1 OR u.username ILIKE $1 OR u.display_name ILIKE $1
      ORDER BY p.created_at DESC
      LIMIT 100
    `, [searchTerm]);

        res.json({ posts: result.rows });
    } catch (error) {
        console.error('Search posts error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get all posts with user info (public)
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(`
      SELECT 
        p.id, p.content, p.created_at, p.updated_at,
        u.id as user_id, u.username, u.display_name,
        (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count
      FROM posts p
      JOIN users u ON p.user_id = u.id
      ORDER BY p.created_at DESC
      LIMIT 100
    `);

        res.json({ posts: result.rows });
    } catch (error) {
        console.error('Get posts error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get single post with details
router.get('/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const result = await pool.query(`
      SELECT 
        p.id, p.content, p.created_at, p.updated_at,
        u.id as user_id, u.username, u.display_name
      FROM posts p
      JOIN users u ON p.user_id = u.id
      WHERE p.id = $1
    `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Post not found' });
        }

        res.json({ post: result.rows[0] });
    } catch (error) {
        console.error('Get post error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Create new post (protected)
router.post('/', authenticateToken, async (req, res) => {
    const { content } = req.body;

    if (!content || content.trim().length === 0) {
        return res.status(400).json({ error: 'Post content is required' });
    }

    if (content.length > 280) {
        return res.status(400).json({ error: 'Post content must be 280 characters or less' });
    }

    try {
        const result = await pool.query(`
      INSERT INTO posts (user_id, content)
      VALUES ($1, $2)
      RETURNING *
    `, [req.user.id, content.trim()]);

        const post = result.rows[0];

        // Get user info for response
        const userResult = await pool.query(
            'SELECT username, display_name FROM users WHERE id = $1',
            [req.user.id]
        );

        res.status(201).json({
            message: 'Post created successfully',
            post: {
                ...post,
                username: userResult.rows[0].username,
                display_name: userResult.rows[0].display_name
            }
        });
    } catch (error) {
        console.error('Create post error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Delete post (protected, only owner)
router.delete('/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;

    try {
        // Check if post exists and belongs to user
        const checkResult = await pool.query(
            'SELECT * FROM posts WHERE id = $1 AND user_id = $2',
            [id, req.user.id]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({ error: 'Post not found or unauthorized' });
        }

        await pool.query('DELETE FROM posts WHERE id = $1', [id]);

        res.json({ message: 'Post deleted successfully' });
    } catch (error) {
        console.error('Delete post error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

export default router;
