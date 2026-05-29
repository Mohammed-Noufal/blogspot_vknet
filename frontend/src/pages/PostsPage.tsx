import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { Post } from '../types';

function formatDate(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function PostsPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadPosts() {
      setLoading(true);
      setError('');
      try {
        const data = await api.getPosts(page, 8);
        if (!cancelled) {
          setPosts(data.content);
          setTotalPages(data.totalPages);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load posts.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadPosts();
    return () => {
      cancelled = true;
    };
  }, [page]);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Latest posts</h1>
          <p>Discover stories from the community.</p>
        </div>
        <Link to="/posts/new" className="btn btn-primary">
          Write a post
        </Link>
      </div>

      {loading && <div className="loading">Loading posts…</div>}
      {error && <div className="error-banner">{error}</div>}

      {!loading && !error && posts.length === 0 && (
        <div className="card empty-state">
          <h2>No posts yet</h2>
          <p>Be the first to share something with the community.</p>
        </div>
      )}

      <div className="post-list">
        {posts.map((post) => (
          <Link key={post.id} to={`/posts/${post.id}`} className="card post-card">
            <h2>{post.title}</h2>
            <div className="post-meta">
              <span>By {post.authorUsername}</span>
              <span>{formatDate(post.createdAt)}</span>
              <span>{post.commentCount} comments</span>
            </div>
            <p className="post-excerpt">
              {post.content.length > 180 ? `${post.content.slice(0, 180)}…` : post.content}
            </p>
          </Link>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="pagination">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page === 0}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </button>
          <span className="user-chip">
            Page {page + 1} of {totalPages}
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={page >= totalPages - 1}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </button>
        </div>
      )}
    </>
  );
}
