import express from 'express';
import pool from '../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get all comments for a post
router.get('/post/:postId', async (req, res) => {
    const { postId } = req.params;

    try {
        // Get all comments (both direct comments and replies)
        const result = await pool.query(`
      SELECT 
        c.id, c.content, c.parent_comment_id, c.created_at,
        u.id as user_id, u.username, u.display_name,
        (SELECT COUNT(*) FROM comments WHERE parent_comment_id = c.id) as reply_count
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.post_id = $1
      ORDER BY c.created_at ASC
    `, [postId]);

        // Organize comments into tree structure
        const comments = result.rows;
        const commentMap = {};
        const rootComments = [];

        // First pass: create map of all comments
        comments.forEach(comment => {
            commentMap[comment.id] = { ...comment, replies: [] };
        });

        // Second pass: organize into tree
        comments.forEach(comment => {
            if (comment.parent_comment_id === null) {
                rootComments.push(commentMap[comment.id]);
            } else if (commentMap[comment.parent_comment_id]) {
                commentMap[comment.parent_comment_id].replies.push(commentMap[comment.id]);
            }
        });

        res.json({ comments: rootComments });
    } catch (error) {
        console.error('Get comments error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get replies for a specific comment
router.get('/:commentId/replies', async (req, res) => {
    const { commentId } = req.params;

    try {
        const result = await pool.query(`
      SELECT 
        c.id, c.content, c.parent_comment_id, c.created_at,
        u.id as user_id, u.username, u.display_name
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.parent_comment_id = $1
      ORDER BY c.created_at ASC
    `, [commentId]);

        res.json({ replies: result.rows });
    } catch (error) {
        console.error('Get replies error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Create comment on a post (protected)
router.post('/post/:postId', authenticateToken, async (req, res) => {
    const { postId } = req.params;
    const { content } = req.body;

    if (!content || content.trim().length === 0) {
        return res.status(400).json({ error: 'Comment content is required' });
    }

    try {
        // Check if post exists
        const postCheck = await pool.query('SELECT id FROM posts WHERE id = $1', [postId]);
        if (postCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Post not found' });
        }

        const result = await pool.query(`
      INSERT INTO comments (post_id, user_id, content, parent_comment_id)
      VALUES ($1, $2, $3, NULL)
      RETURNING *
    `, [postId, req.user.id, content.trim()]);

        const comment = result.rows[0];

        // Get user info
        const userResult = await pool.query(
            'SELECT username, display_name FROM users WHERE id = $1',
            [req.user.id]
        );

        res.status(201).json({
            message: 'Comment created successfully',
            comment: {
                ...comment,
                username: userResult.rows[0].username,
                display_name: userResult.rows[0].display_name,
                replies: []
            }
        });
    } catch (error) {
        console.error('Create comment error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Create reply to a comment (protected)
router.post('/:commentId/reply', authenticateToken, async (req, res) => {
    const { commentId } = req.params;
    const { content } = req.body;

    if (!content || content.trim().length === 0) {
        return res.status(400).json({ error: 'Reply content is required' });
    }

    try {
        // Check if parent comment exists and get post_id
        const parentCheck = await pool.query(
            'SELECT post_id FROM comments WHERE id = $1',
            [commentId]
        );

        if (parentCheck.rows.length === 0) {
            return res.status(404).json({ error: 'Parent comment not found' });
        }

        const postId = parentCheck.rows[0].post_id;

        const result = await pool.query(`
      INSERT INTO comments (post_id, user_id, content, parent_comment_id)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `, [postId, req.user.id, content.trim(), commentId]);

        const reply = result.rows[0];

        // Get user info
        const userResult = await pool.query(
            'SELECT username, display_name FROM users WHERE id = $1',
            [req.user.id]
        );

        res.status(201).json({
            message: 'Reply created successfully',
            reply: {
                ...reply,
                username: userResult.rows[0].username,
                display_name: userResult.rows[0].display_name
            }
        });
    } catch (error) {
        console.error('Create reply error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Delete comment (protected, only owner)
router.delete('/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;

    try {
        const checkResult = await pool.query(
            'SELECT * FROM comments WHERE id = $1 AND user_id = $2',
            [id, req.user.id]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({ error: 'Comment not found or unauthorized' });
        }

        await pool.query('DELETE FROM comments WHERE id = $1', [id]);

        res.json({ message: 'Comment deleted successfully' });
    } catch (error) {
        console.error('Delete comment error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

export default router;
