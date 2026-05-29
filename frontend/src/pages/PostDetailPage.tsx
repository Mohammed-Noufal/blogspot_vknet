import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import type { Comment, Post } from '../types';

function formatDate(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function PostDetailPage() {
  const { id } = useParams();
  const postId = Number(id);
  const navigate = useNavigate();
  const { username } = useAuth();

  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingCommentText, setEditingCommentText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  async function loadPostAndComments() {
    setLoading(true);
    setError('');
    try {
      const [postData, commentsData] = await Promise.all([
        api.getPost(postId),
        api.getComments(postId),
      ]);
      setPost(postData);
      setComments(commentsData.content);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load post.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!Number.isFinite(postId)) {
      setError('Invalid post id.');
      setLoading(false);
      return;
    }
    loadPostAndComments();
  }, [postId]);

  async function handleDeletePost() {
    if (!window.confirm('Delete this post?')) return;
    setActionError('');
    try {
      await api.deletePost(postId);
      navigate('/');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete post.');
    }
  }

  async function handleAddComment(event: FormEvent) {
    event.preventDefault();
    setActionError('');
    try {
      const created = await api.addComment(postId, commentText.trim());
      setComments((current) => [created, ...current]);
      setCommentText('');
      if (post) {
        setPost({ ...post, commentCount: post.commentCount + 1 });
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to add comment.');
    }
  }

  async function handleUpdateComment(commentId: number) {
    setActionError('');
    try {
      const updated = await api.updateComment(postId, commentId, editingCommentText.trim());
      setComments((current) => current.map((c) => (c.id === commentId ? updated : c)));
      setEditingCommentId(null);
      setEditingCommentText('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update comment.');
    }
  }

  async function handleDeleteComment(commentId: number) {
    if (!window.confirm('Delete this comment?')) return;
    setActionError('');
    try {
      await api.deleteComment(postId, commentId);
      setComments((current) => current.filter((c) => c.id !== commentId));
      if (post) {
        setPost({ ...post, commentCount: Math.max(0, post.commentCount - 1) });
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete comment.');
    }
  }

  if (loading) {
    return <div className="loading">Loading post…</div>;
  }

  if (error || !post) {
    return <div className="error-banner">{error || 'Post not found.'}</div>;
  }

  const isOwner = username === post.authorUsername;

  return (
    <article className="card post-detail">
      <div className="post-meta">
        <span>By {post.authorUsername}</span>
        <span>{formatDate(post.createdAt)}</span>
        <span>{post.commentCount} comments</span>
      </div>
      <h1>{post.title}</h1>
      <p className="post-content">{post.content}</p>

      {isOwner && (
        <div className="post-actions">
          <Link to={`/posts/${post.id}/edit`} className="btn btn-secondary">
            Edit post
          </Link>
          <button type="button" className="btn btn-danger" onClick={handleDeletePost}>
            Delete post
          </button>
        </div>
      )}

      <section className="comments-section">
        <h2>Comments</h2>
        {actionError && <div className="error-banner">{actionError}</div>}

        <form className="form-grid" onSubmit={handleAddComment}>
          <label>
            Add a comment
            <textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              maxLength={1000}
              required
            />
          </label>
          <button type="submit" className="btn btn-primary">
            Post comment
          </button>
        </form>

        <div className="comment-list">
          {comments.length === 0 && <p className="empty-state">No comments yet. Start the conversation.</p>}
          {comments.map((comment) => {
            const canModify = username === comment.authorUsername;
            const isEditing = editingCommentId === comment.id;

            return (
              <div key={comment.id} className="comment-item">
                <div className="comment-header">
                  <div>
                    <div className="comment-author">{comment.authorUsername}</div>
                    <div className="comment-date">{formatDate(comment.createdAt)}</div>
                  </div>
                  {canModify && !isEditing && (
                    <div className="comment-actions">
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => {
                          setEditingCommentId(comment.id);
                          setEditingCommentText(comment.content);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => handleDeleteComment(comment.id)}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <form
                    className="form-grid"
                    onSubmit={(event) => {
                      event.preventDefault();
                      handleUpdateComment(comment.id);
                    }}
                  >
                    <textarea
                      value={editingCommentText}
                      onChange={(e) => setEditingCommentText(e.target.value)}
                      maxLength={1000}
                      required
                    />
                    <div className="comment-actions">
                      <button type="submit" className="btn btn-primary">
                        Save
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => {
                          setEditingCommentId(null);
                          setEditingCommentText('');
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <p>{comment.content}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </article>
  );
}
