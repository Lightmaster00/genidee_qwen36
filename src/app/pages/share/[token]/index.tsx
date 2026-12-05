'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Project, ProjectSection, StatusTag, STATUS_LABELS, CORE_SECTIONS, MODULE_SECTIONS, ProjectType, PROJECT_TYPE_LABELS } from '@/types';

const STATUS_LABELS_PROJECT: Record<string, string> = {
  draft: '📝 Brouillon',
  maturing: '🔄 En maturation',
  spec_generated: '✅ Spécifications générées',
  shared: '🔗 Partagé',
  archived: '📦 Archivé',
};

export default function SharedProjectPage() {
  const params = useParams();
  const token = params.token as string;
  const router = useRouter();

  const [project, setProject] = useState<Project | null>(null);
  const [sections, setSections] = useState<ProjectSection[]>([]);
  const [comments, setComments] = useState<Array<{ id: string; author_name: string; content: string; created_at: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [commentName, setCommentName] = useState('');
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    if (!token) return;
    fetchSharedProject();
  }, [token]);

  const fetchSharedProject = async () => {
    try {
      const res = await fetch(`/api/share/${token}`);
      if (res.ok) {
        const data = await res.json();
        setProject(data.project);
        setSections(data.sections);
        setComments(data.comments);
      }
    } catch (e) {
      console.error('Failed to fetch shared project:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentName.trim() || !commentText.trim()) return;

    setSubmittingComment(true);

    try {
      const res = await fetch(`/api/share/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ authorName: commentName, content: commentText }),
      });

      if (res.ok) {
        const data = await res.json();
        setComments(data.comments);
        setCommentText('');
      }
    } catch (e) {
      console.error('Failed to add comment:', e);
    } finally {
      setSubmittingComment(false);
    }
  };

  const getMaturityColor = (score: number) => {
    if (score >= 70) return 'bg-emerald-500';
    if (score >= 40) return 'bg-amber-500';
    return 'bg-red-400';
  };

  const getStatusBadgeClass = (status: StatusTag) => {
    switch (status) {
      case 'validated_human': return 'status-validated';
      case 'completed_ai': return 'status-ai';
      case 'to_arbitrate': return 'status-pending';
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="text-gray-400">Chargement du projet partagé...</div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="text-2xl text-gray-600 mb-4">Projet non trouvé</div>
        <p className="text-gray-500 mb-6">Ce lien de partage a peut-être expiré.</p>
        <Link href="/" className="btn-primary">
          Découvrir Genidee
        </Link>
      </div>
    );
  }

  const sortedSections = [...sections].sort((a, b) => a.order_index - b.order_index);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="text-lg font-bold text-primary-900">
            Genidee
          </Link>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400">Projet partagé</span>
            <Link href="/" className="text-sm text-primary-600 hover:underline">
              Découvrir Genidee
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-10">
        {/* Project Header */}
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {project.title}
          </h1>
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <span>{TYPE_LABELS[project.type] || project.type}</span>
            <span>•</span>
            <span>{STATUS_LABELS_PROJECT[project.status] || project.status}</span>
            <span>•</span>
            <span>Maturité: {project.maturity_score}%</span>
          </div>

          {/* Maturity Bar */}
          <div className="mt-4">
            <div className="maturity-bar">
              <div
                className={`maturity-fill ${getMaturityColor(project.maturity_score)}`}
                style={{ width: `${project.maturity_score}%` }}
              />
            </div>
          </div>
        </div>

        {/* Initial Idea */}
        {project.initial_idea && (
          <div className="card mb-8 bg-primary-50 border-primary-100">
            <h2 className="font-semibold text-primary-800 mb-2">💡 Idée Initiale</h2>
            <p className="text-gray-700 whitespace-pre-wrap">{project.initial_idea}</p>
          </div>
        )}

        {/* Sections */}
        <div className="space-y-6 mb-12">
          {sortedSections.map((section) => (
            <div key={section.id} className="card">
              <div className="flex items-center gap-2 mb-3">
                <span className={getStatusBadgeClass(section.status)}>
                  {STATUS_LABELS[section.status as StatusTag]}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-gray-800 mb-3">{section.title}</h3>
              {section.content ? (
                <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap">
                  {section.content}
                </div>
              ) : (
                <p className="text-gray-400 text-sm italic">Section non complétée</p>
              )}
            </div>
          ))}
        </div>

        {/* Comments */}
        <div className="card">
          <h2 className="font-semibold text-gray-700 mb-4">💬 Commentaires</h2>

          {/* Add Comment Form */}
          <form onSubmit={handleAddComment} className="mb-6 space-y-3">
            <input
              type="text"
              value={commentName}
              onChange={(e) => setCommentName(e.target.value)}
              className="input-field"
              placeholder="Votre nom"
              required
            />
            <textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              className="input-field resize-none"
              rows={3}
              placeholder="Ajouter un commentaire..."
              required
            />
            <button
              type="submit"
              disabled={submittingComment}
              className="btn-primary text-sm"
            >
              {submittingComment ? 'Envoi...' : 'Ajouter le commentaire'}
            </button>
          </form>

          {/* Comments List */}
          {comments.length > 0 ? (
            <div className="space-y-4">
              {comments.map((comment) => (
                <div key={comment.id} className="border-t border-gray-100 pt-4">
                  <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                    <span className="font-medium text-gray-700">{comment.author_name}</span>
                    <span>•</span>
                    <span>{new Date(comment.created_at).toLocaleDateString('fr-FR')}</span>
                  </div>
                  <p className="text-gray-700">{comment.content}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-sm text-center py-4">
              Aucun commentaire pour le moment.
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="text-center mt-12 text-sm text-gray-400">
          <p>Document généré par <Link href="/" className="text-primary-500 hover:underline">Genidee</Link></p>
          <p>Plateforme de maturation et standardisation de projets</p>
        </div>
      </main>
    </div>
  );
}

const TYPE_LABELS: Record<string, string> = {
  application: '💻 Application',
  game: '🎮 Jeu vidéo',
  diy: '🔧 DIY',
  film: '🎬 Film',
  music: '🎵 Musique',
  hybrid: '🧩 Hybride',
};
