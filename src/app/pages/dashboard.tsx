'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Project {
  id: string;
  type: string;
  title: string;
  status: string;
  maturity_score: number;
  shared_link_token: string | null;
  created_at: string;
  updated_at: string;
}

const STATUS_LABELS: Record<string, string> = {
  draft: '📝 Brouillon',
  maturing: '🔄 En maturation',
  spec_generated: '✅ Spécifications générées',
  shared: '🔗 Partagé',
  archived: '📦 Archivé',
};

const TYPE_LABELS: Record<string, string> = {
  application: '💻 Application',
  game: '🎮 Jeu vidéo',
  diy: '🔧 DIY',
  film: '🎬 Film',
  music: '🎵 Musique',
  hybrid: '🧩 Hybride',
};

export default function DashboardPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [newProjectIdea, setNewProjectIdea] = useState('');
  const [newProjectType, setNewProjectType] = useState<string>('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    fetchProjects();
  }, [router]);

  const fetchProjects = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const res = await fetch('/api/projects', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectTitle.trim() || !newProjectIdea.trim()) return;

    setCreating(true);
    const token = localStorage.getItem('token');

    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: newProjectTitle,
          initialIdea: newProjectIdea,
          type: newProjectType || undefined,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setShowCreateModal(false);
        setNewProjectTitle('');
        setNewProjectIdea('');
        setNewProjectType('');
        router.push(`/project/${data.project.id}`);
      }
    } catch {
      // ignore
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (projectId: string) => {
    if (!confirm('Supprimer ce projet ?')) return;
    const token = localStorage.getItem('token');
    const res = await fetch(`/api/projects/${projectId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setProjects(prev => prev.filter(p => p.id !== projectId));
    }
  };

  const getMaturityColor = (score: number) => {
    if (score >= 70) return 'bg-emerald-500';
    if (score >= 40) return 'bg-amber-500';
    return 'bg-red-400';
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-20 text-center">
        <div className="text-gray-400">Chargement de vos projets...</div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      {/* Header */}
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Mes Projets</h1>
          <p className="text-gray-500 mt-1">
            {projects.length} projet{projects.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary"
        >
          + Nouveau Projet
        </button>
      </div>

      {/* Empty State */}
      {projects.length === 0 && (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🚀</div>
          <h2 className="text-xl font-semibold text-gray-700 mb-2">
            Aucun projet pour le moment
          </h2>
          <p className="text-gray-500 mb-6">
            Créez votre premier projet et lancez la maturation.
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn-primary"
          >
            Créer mon premier projet
          </button>
        </div>
      )}

      {/* Project Grid */}
      {projects.length > 0 && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <div
              key={project.id}
              className="card hover:shadow-md transition-all cursor-pointer group"
            >
              <Link href={`/project/${project.id}`} className="block">
                <div className="flex items-start justify-between mb-3">
                  <span className="text-2xl">
                    {TYPE_LABELS[project.type] || '💻'}
                  </span>
                  <span className="text-xs text-gray-400">
                    {new Date(project.updated_at).toLocaleDateString('fr-FR')}
                  </span>
                </div>

                <h3 className="text-lg font-semibold text-gray-800 mb-2 group-hover:text-primary-600 transition-colors">
                  {project.title}
                </h3>

                <div className="flex items-center gap-2 mb-4">
                  <span className="text-xs text-gray-500">{STATUS_LABELS[project.status] || project.status}</span>
                </div>

                {/* Maturity Bar */}
                <div className="mb-3">
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>Maturité</span>
                    <span>{project.maturity_score}%</span>
                  </div>
                  <div className="maturity-bar">
                    <div
                      className={`maturity-fill ${getMaturityColor(project.maturity_score)}`}
                      style={{ width: `${project.maturity_score}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <span>{project.type}</span>
                  {project.shared_link_token && (
                    <span className="text-primary-500">🔗 Partagé</span>
                  )}
                </div>
              </Link>

              <button
                onClick={(e) => {
                  e.preventDefault();
                  handleDelete(project.id);
                }}
                className="mt-3 text-xs text-red-400 hover:text-red-600 w-full text-center py-1"
              >
                Supprimer
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-6">Nouveau Projet</h2>

            <form onSubmit={handleCreate} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Titre du projet
                </label>
                <input
                  type="text"
                  value={newProjectTitle}
                  onChange={(e) => setNewProjectTitle(e.target.value)}
                  className="input-field"
                  placeholder="Mon super projet"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Type de projet (optionnel — détecté automatiquement sinon)
                </label>
                <select
                  value={newProjectType}
                  onChange={(e) => setNewProjectType(e.target.value)}
                  className="input-field"
                >
                  <option value="">Automatique</option>
                  <option value="application">Application / SaaS</option>
                  <option value="game">Jeu vidéo</option>
                  <option value="diy">DIY / Produit physique</option>
                  <option value="film">Film / Vidéo</option>
                  <option value="music">Musique / Audio</option>
                  <option value="hybrid">Projet hybride</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Idée initiale
                </label>
                <textarea
                  value={newProjectIdea}
                  onChange={(e) => setNewProjectIdea(e.target.value)}
                  className="input-field resize-none"
                  rows={5}
                  placeholder="Décrivez votre idée en quelques phrases. Plus c'est précis, mieux l'IA pourra vous guider..."
                  required
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-secondary flex-1"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={creating || !newProjectTitle.trim() || !newProjectIdea.trim()}
                  className="btn-primary flex-1"
                >
                  {creating ? 'Création...' : 'Démarrer la maturation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
