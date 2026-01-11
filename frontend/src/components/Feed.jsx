import { useState, useEffect } from 'react';
import { postsAPI, commentsAPI } from '../api';
import PostCard from './PostCard';
import './Feed.css';

function Feed({ user, onLogout }) {
    const [posts, setPosts] = useState([]);
    const [newPost, setNewPost] = useState('');
    const [loading, setLoading] = useState(true);
    const [posting, setPosting] = useState(false);
    const [error, setError] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [searching, setSearching] = useState(false);

    useEffect(() => {
        fetchPosts();
    }, []);

    // Debounced search effect
    useEffect(() => {
        const delaySearch = setTimeout(() => {
            if (searchQuery.trim()) {
                handleSearch(searchQuery);
            } else {
                fetchPosts();
            }
        }, 500); // 500ms debounce

        return () => clearTimeout(delaySearch);
    }, [searchQuery]);

    const fetchPosts = async () => {
        try {
            setLoading(true);
            const response = await postsAPI.getAll();
            setPosts(response.data.posts);
        } catch (err) {
            console.error('Error fetching posts:', err);
            setError('Failed to load posts');
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async (query) => {
        try {
            setSearching(true);
            const response = await postsAPI.search(query);
            setPosts(response.data.posts);
        } catch (err) {
            console.error('Error searching posts:', err);
            setError('Failed to search posts');
        } finally {
            setSearching(false);
        }
    };

    const handleClearSearch = () => {
        setSearchQuery('');
        fetchPosts();
    };

    const handleCreatePost = async (e) => {
        e.preventDefault();
        if (!newPost.trim()) return;

        setPosting(true);
        setError('');

        try {
            const response = await postsAPI.create({ content: newPost });
            setPosts([response.data.post, ...posts]);
            setNewPost('');
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to create post');
        } finally {
            setPosting(false);
        }
    };

    const handleDeletePost = async (postId) => {
        try {
            await postsAPI.delete(postId);
            setPosts(posts.filter(post => post.id !== postId));
        } catch (err) {
            console.error('Error deleting post:', err);
        }
    };

    const charCount = newPost.length;
    const maxChars = 280;
    const isOverLimit = charCount > maxChars;

    return (
        <div className="feed-container">
            <header className="feed-header">
                <div className="container">
                    <div className="header-content">
                        <div className="header-left">
                            <h1>Home</h1>
                        </div>
                        <div className="header-center">
                            <div className="search-container">
                                <svg className="search-icon" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                                    <path d="M21.53 20.47l-3.66-3.66C19.195 15.24 20 13.214 20 11c0-4.97-4.03-9-9-9s-9 4.03-9 9 4.03 9 9 9c2.215 0 4.24-.804 5.808-2.13l3.66 3.66c.147.146.34.22.53.22s.385-.073.53-.22c.295-.293.295-.767.002-1.06zM3.5 11c0-4.135 3.365-7.5 7.5-7.5s7.5 3.365 7.5 7.5-3.365 7.5-7.5 7.5-7.5-3.365-7.5-7.5z" />
                                </svg>
                                <input
                                    type="text"
                                    className="search-input"
                                    placeholder="Search posts or users..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                                {searchQuery && (
                                    <button
                                        className="search-clear"
                                        onClick={handleClearSearch}
                                        type="button"
                                    >
                                        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                                            <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                                        </svg>
                                    </button>
                                )}
                            </div>
                        </div>
                        <div className="header-right">
                            <div className="user-info">
                                <div className="user-avatar">
                                    {user.display_name?.charAt(0).toUpperCase() || user.username?.charAt(0).toUpperCase()}
                                </div>
                                <div className="user-details">
                                    <div className="user-name">{user.display_name || user.username}</div>
                                    <div className="user-username">@{user.username}</div>
                                </div>
                            </div>
                            <button onClick={onLogout} className="btn btn-secondary btn-sm">
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            <main className="feed-main">
                <div className="container">
                    <div className="compose-section">
                        <form onSubmit={handleCreatePost} className="compose-form">
                            <div className="compose-header">
                                <div className="user-avatar">
                                    {user.display_name?.charAt(0).toUpperCase() || user.username?.charAt(0).toUpperCase()}
                                </div>
                                <textarea
                                    className="compose-input"
                                    placeholder="What's happening?"
                                    value={newPost}
                                    onChange={(e) => setNewPost(e.target.value)}
                                    rows="3"
                                    disabled={posting}
                                />
                            </div>

                            {error && <div className="error-message">{error}</div>}

                            <div className="compose-footer">
                                <div className="char-counter" style={{
                                    color: isOverLimit ? 'var(--error-color)' :
                                        charCount > maxChars * 0.9 ? 'var(--warning-color)' :
                                            'var(--text-secondary)'
                                }}>
                                    {charCount} / {maxChars}
                                </div>
                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={posting || !newPost.trim() || isOverLimit}
                                >
                                    {posting ? (
                                        <>
                                            <span className="spinner"></span>
                                            Posting...
                                        </>
                                    ) : (
                                        'Post'
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>

                    <div className="posts-section">
                        {loading ? (
                            <div className="loading-container">
                                <div className="spinner" style={{ width: '40px', height: '40px' }}></div>
                            </div>
                        ) : posts.length === 0 ? (
                            <div className="empty-state">
                                <svg viewBox="0 0 24 24" width="64" height="64" fill="var(--text-secondary)">
                                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z" />
                                </svg>
                                <h3>No posts yet</h3>
                                <p className="text-secondary">Be the first to share something!</p>
                            </div>
                        ) : (
                            posts.map(post => (
                                <PostCard
                                    key={post.id}
                                    post={post}
                                    currentUser={user}
                                    onDelete={handleDeletePost}
                                />
                            ))
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}

export default Feed;
