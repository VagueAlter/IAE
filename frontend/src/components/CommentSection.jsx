import { useState } from 'react';
import { commentsAPI } from '../api';
import './CommentSection.css';

function Comment({ comment, currentUser, onReplyAdded, level = 0 }) {
    const [showReplyForm, setShowReplyForm] = useState(false);
    const [replyContent, setReplyContent] = useState('');
    const [posting, setPosting] = useState(false);

    const isOwner = currentUser.id === comment.user_id;

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);

        if (diffMins < 1) return 'just now';
        if (diffMins < 60) return `${diffMins}m`;
        if (diffHours < 24) return `${diffHours}h`;
        return date.toLocaleDateString();
    };

    const handleReply = async (e) => {
        e.preventDefault();
        if (!replyContent.trim()) return;

        setPosting(true);
        try {
            const response = await commentsAPI.createReply(comment.id, { content: replyContent });
            onReplyAdded(comment.id, response.data.reply);
            setReplyContent('');
            setShowReplyForm(false);
        } catch (err) {
            console.error('Error posting reply:', err);
        } finally {
            setPosting(false);
        }
    };

    return (
        <div className={`comment ${level > 0 ? 'comment-reply' : ''}`}>
            <div className="comment-line"></div>
            <div className="comment-content-wrapper">
                <div className="comment-header">
                    <div className="comment-user">
                        <div className="user-avatar-sm">
                            {comment.display_name?.charAt(0).toUpperCase() || comment.username?.charAt(0).toUpperCase()}
                        </div>
                        <span className="comment-user-name">{comment.display_name || comment.username}</span>
                        <span className="comment-username">@{comment.username}</span>
                        <span className="comment-dot">·</span>
                        <span className="comment-time">{formatDate(comment.created_at)}</span>
                    </div>
                </div>

                <div className="comment-text">
                    {comment.content}
                </div>

                <div className="comment-actions">
                    <button
                        className="comment-action-btn"
                        onClick={() => setShowReplyForm(!showReplyForm)}
                    >
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                            <path d="M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z" />
                        </svg>
                        Reply
                    </button>
                </div>

                {showReplyForm && (
                    <form onSubmit={handleReply} className="reply-form">
                        <div className="reply-input-wrapper">
                            <div className="user-avatar-sm">
                                {currentUser.display_name?.charAt(0).toUpperCase() || currentUser.username?.charAt(0).toUpperCase()}
                            </div>
                            <input
                                type="text"
                                className="reply-input"
                                placeholder="Write a reply..."
                                value={replyContent}
                                onChange={(e) => setReplyContent(e.target.value)}
                                disabled={posting}
                                autoFocus
                            />
                        </div>
                        <div className="reply-actions">
                            <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => {
                                    setShowReplyForm(false);
                                    setReplyContent('');
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="btn btn-primary btn-sm"
                                disabled={posting || !replyContent.trim()}
                            >
                                {posting ? 'Posting...' : 'Reply'}
                            </button>
                        </div>
                    </form>
                )}

                {comment.replies && comment.replies.length > 0 && (
                    <div className="replies">
                        {comment.replies.map(reply => (
                            <Comment
                                key={reply.id}
                                comment={reply}
                                currentUser={currentUser}
                                onReplyAdded={onReplyAdded}
                                level={level + 1}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

function CommentSection({ postId, comments, currentUser, onCommentAdded, onReplyAdded }) {
    const [newComment, setNewComment] = useState('');
    const [posting, setPosting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        setPosting(true);
        try {
            const response = await commentsAPI.createComment(postId, { content: newComment });
            onCommentAdded(response.data.comment);
            setNewComment('');
        } catch (err) {
            console.error('Error posting comment:', err);
        } finally {
            setPosting(false);
        }
    };

    return (
        <div className="comment-section">
            <form onSubmit={handleSubmit} className="comment-form">
                <div className="comment-input-wrapper">
                    <div className="user-avatar-sm">
                        {currentUser.display_name?.charAt(0).toUpperCase() || currentUser.username?.charAt(0).toUpperCase()}
                    </div>
                    <input
                        type="text"
                        className="comment-input"
                        placeholder="Write a comment..."
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        disabled={posting}
                    />
                </div>
                <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={posting || !newComment.trim()}
                >
                    {posting ? 'Posting...' : 'Comment'}
                </button>
            </form>

            <div className="comments-list">
                {comments.length === 0 ? (
                    <div className="no-comments">
                        <p className="text-secondary">No comments yet. Be the first to comment!</p>
                    </div>
                ) : (
                    comments.map(comment => (
                        <Comment
                            key={comment.id}
                            comment={comment}
                            currentUser={currentUser}
                            onReplyAdded={onReplyAdded}
                        />
                    ))
                )}
            </div>
        </div>
    );
}

export default CommentSection;
