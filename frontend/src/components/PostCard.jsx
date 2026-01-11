import { useState, useEffect } from 'react';
import { commentsAPI } from '../api';
import CommentSection from './CommentSection';
import './PostCard.css';

function PostCard({ post, currentUser, onDelete }) {
    const [showComments, setShowComments] = useState(false);
    const [comments, setComments] = useState([]);
    const [commentCount, setCommentCount] = useState(post.comment_count || 0);
    const [loadingComments, setLoadingComments] = useState(false);

    const isOwner = currentUser.id === post.user_id;

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'just now';
        if (diffMins < 60) return `${diffMins}m`;
        if (diffHours < 24) return `${diffHours}h`;
        if (diffDays < 7) return `${diffDays}d`;
        return date.toLocaleDateString();
    };

    const handleToggleComments = async () => {
        if (!showComments && comments.length === 0) {
            setLoadingComments(true);
            try {
                const response = await commentsAPI.getByPost(post.id);
                setComments(response.data.comments);
            } catch (err) {
                console.error('Error loading comments:', err);
            } finally {
                setLoadingComments(false);
            }
        }
        setShowComments(!showComments);
    };

    const handleCommentAdded = (newComment) => {
        setComments([...comments, newComment]);
        setCommentCount(commentCount + 1);
    };

    const handleReplyAdded = (commentId, newReply) => {
        const updateComments = (commentsList) => {
            return commentsList.map(comment => {
                if (comment.id === commentId) {
                    return {
                        ...comment,
                        replies: [...(comment.replies || []), newReply]
                    };
                } else if (comment.replies && comment.replies.length > 0) {
                    return {
                        ...comment,
                        replies: updateComments(comment.replies)
                    };
                }
                return comment;
            });
        };
        setComments(updateComments(comments));
        setCommentCount(commentCount + 1);
    };

    const handleDelete = () => {
        if (window.confirm('Are you sure you want to delete this post?')) {
            onDelete(post.id);
        }
    };

    return (
        <div className="post-card fade-in">
            <div className="post-header">
                <div className="post-user">
                    <div className="user-avatar">
                        {post.display_name?.charAt(0).toUpperCase() || post.username?.charAt(0).toUpperCase()}
                    </div>
                    <div className="post-user-info">
                        <div className="post-user-name">{post.display_name || post.username}</div>
                        <div className="post-meta">
                            <span className="post-username">@{post.username}</span>
                            <span className="post-dot">·</span>
                            <span className="post-time">{formatDate(post.created_at)}</span>
                        </div>
                    </div>
                </div>
                {isOwner && (
                    <button onClick={handleDelete} className="btn-delete" title="Delete post">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                            <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
                        </svg>
                    </button>
                )}
            </div>

            <div className="post-content">
                {post.content}
            </div>

            <div className="post-actions">
                <button
                    className={`action-btn ${showComments ? 'active' : ''}`}
                    onClick={handleToggleComments}
                >
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                        <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z" />
                    </svg>
                    <span>{commentCount}</span>
                </button>
            </div>

            {showComments && (
                <div className="comments-container">
                    {loadingComments ? (
                        <div className="loading-comments">
                            <div className="spinner"></div>
                        </div>
                    ) : (
                        <CommentSection
                            postId={post.id}
                            comments={comments}
                            currentUser={currentUser}
                            onCommentAdded={handleCommentAdded}
                            onReplyAdded={handleReplyAdded}
                        />
                    )}
                </div>
            )}
        </div>
    );
}

export default PostCard;
