import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';

export default function PostFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const postId = Number(id);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;

    if (!Number.isFinite(postId)) {
      setError('Invalid post id.');
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function loadPost() {
      try {
        const post = await api.getPost(postId);
        if (!cancelled) {
          setTitle(post.title);
          setContent(post.content);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load post.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadPost();
    return () => {
      cancelled = true;
    };
  }, [isEdit, postId]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      if (isEdit) {
        await api.updatePost(postId, title.trim(), content.trim());
        navigate(`/posts/${postId}`);
      } else {
        const created = await api.createPost(title.trim(), content.trim());
        navigate(`/posts/${created.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save post.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className="loading">Loading post…</div>;
  }

  return (
    <section className="card">
      <div className="page-header">
        <div>
          <h1>{isEdit ? 'Edit post' : 'Write a new post'}</h1>
          <p>{isEdit ? 'Update your story and save changes.' : 'Share your thoughts with the community.'}</p>
        </div>
        <Link to={isEdit ? `/posts/${postId}` : '/'} className="btn btn-secondary">
          Cancel
        </Link>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <form className="form-grid" onSubmit={handleSubmit}>
        <label>
          Title
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            required
          />
        </label>
        <label>
          Content
          <textarea value={content} onChange={(e) => setContent(e.target.value)} required />
        </label>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Publish post'}
        </button>
      </form>
    </section>
  );
}
