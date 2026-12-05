'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { Project, ProjectSection, StatusTag, STATUS_LABELS, CORE_SECTIONS, MODULE_SECTIONS, ProjectType, PROJECT_TYPE_LABELS, MaturityBreakdown } from '@/types';

const STATUS_LABELS_PROJECT: Record<string, string> = {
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

export default function ProjectEditorPage() {
  const router = useRouter();
  const params = useParams();
  const projectId = params.projectId as string;

  const [project, setProject] = useState<Project | null>(null);
  const [sections, setSections] = useState<ProjectSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiQuestions, setAiQuestions] = useState<string[]>([]);
  const [inconsistencies, setInconsistencies] = useState<string[]>([]);
  const [aiResponse, setAiResponse] = useState('');
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [conversationHistory, setConversationHistory] = useState<Array<{ role: string; content: string }>>([]);
  const [userAnswer, setUserAnswer] = useState('');
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [editingSection, setEditingSection] = useState<ProjectSection | null>(null);
  const [editContent, setEditContent] = useState('');
  const [exportFormat, setExportFormat] = useState<'md' | 'json' | 'pdf' | null>(null);
  const [shareUrl, setShareUrl] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);
  const [clientBranding, setClientBranding] = useState('');
  const [generatingSpecs, setGeneratingSpecs] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    fetchProject();
  }, [projectId]);

  const getToken = () => localStorage.getItem('token') || '';

  const fetchProject = async () => {
    const token = getToken();
    if (!token) {
      router.push('/login');
      return;
    }

    try {
      const [projRes, secsRes] = await Promise.all([
        fetch(`/api/projects/${projectId}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`/api/projects/${projectId}/sections`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (projRes.ok) {
        const projData = await projRes.json();
        setProject(projData.project);
      }

      if (secsRes.ok) {
        const secsData = await secsRes.json();
        setSections(secsData.sections);
      }
    } catch (e) {
      console.error('Failed to fetch project:', e);
    } finally {
      setLoading(false);
    }
  };

  const saveSection = async (section: ProjectSection) => {
    const token = getToken();
    setSaving(true);

    try {
      const res = await fetch(`/api/projects/${projectId}/sections/${section.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          content: section.content,
          status: section.status,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setSections(prev => prev.map(s => s.id === section.id ? data.section : s));
        setEditingSection(null);
        setEditContent('');
        await updateMaturityScore();
      }
    } catch (e) {
      console.error('Failed to save section:', e);
    } finally {
      setSaving(false);
    }
  };

  const updateMaturityScore = async () => {
    const total = sections.length;
    if (total === 0) return;

    const validated = sections.filter(s => s.status === 'validated_human').length;
    const completed = sections.filter(s => s.status === 'completed_ai').length;
    const score = Math.round(((validated + completed) / total) * 100);

    const token = getToken();
    await fetch(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ maturityScore: score }),
    });

    if (project) {
      setProject({ ...project, maturity_score: score });
    }
  };

  const handleAskAi = async () => {
    const token = getToken();
    setAiLoading(true);
    setShowAiPanel(true);

    try {
      const res = await fetch(`/api/projects/${projectId}/ai`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ conversationHistory }),
      });

      if (res.ok) {
        const data = await res.json();
        setAiQuestions(data.questions || []);
        setInconsistencies(data.inconsistencies || []);
        setAiResponse('');
      }
    } catch (e) {
      console.error('AI error:', e);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSendAnswer = async () => {
    if (!userAnswer.trim()) return;

    const token = getToken();
    const updatedHistory = [
      ...conversationHistory,
      { role: 'user', content: userAnswer },
    ];

    setConversationHistory(updatedHistory);
    setUserAnswer('');

    try {
      const res = await fetch(`/api/projects/${projectId}/ai`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ conversationHistory: updatedHistory }),
      });

      if (res.ok) {
        const data = await res.json();
        setAiQuestions(data.questions || []);
        setInconsistencies(data.inconsistencies || []);

        // If there's a validated section, update it
        if (data.validatedSection) {
          // Update the section in state
        }
      }
    } catch (e) {
      console.error('AI error:', e);
    }
  };

  const handleUpdateSectionContent = async (sectionId: string, content: string, status: StatusTag) => {
    const token = getToken();
    setSaving(true);

    try {
      const res = await fetch(`/api/projects/${projectId}/sections/${sectionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content, status }),
      });

      if (res.ok) {
        const data = await res.json();
        setSections(prev => prev.map(s => s.id === sectionId ? data.section : s));
        await updateMaturityScore();
      }
    } catch (e) {
      console.error('Failed to update section:', e);
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateSpecs = async () => {
    const token = getToken();
    setGeneratingSpecs(true);

    try {
      const res = await fetch(`/api/projects/${projectId}/ai/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        const data = await res.json();
        // Update the relevant sections with generated content
        setSections(prev => prev.map(s => ({
          ...s,
          content: s.content ? s.content : data.content,
          status: 'completed_ai' as StatusTag,
        })));
        await updateMaturityScore();
      }
    } catch (e) {
      console.error('Spec generation error:', e);
    } finally {
      setGeneratingSpecs(false);
    }
  };

  const handleExport = (format: 'md' | 'json' | 'pdf') => {
    const token = getToken();
    const url = `/api/projects/${projectId}/export?format=${format}`;

    if (format === 'pdf') {
      window.open(url, '_blank');
    } else {
      fetch(url, { headers: { Authorization: `Bearer ${token}` } })
        .then(res => res.text())
        .then(text => {
          const ext = format === 'json' ? 'json' : 'md';
          const blob = new Blob([text], { type: format === 'json' ? 'application/json' : 'text/markdown' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `genidee_${project?.title?.toLowerCase().replace(/\s+/g, '-')}.${ext}`;
          a.click();
          URL.revokeObjectURL(url);
        });
    }
  };

  const handleCreateShareLink = async () => {
    const token = getToken();
    const res = await fetch(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ clientBranding }),
    });

    if (res.ok) {
      const data = await res.json();
      setShareUrl(data.shareUrl);
    }
  };

  const getMaturityBreakdown = (): MaturityBreakdown => {
    const coreKeys = ['intent', 'constraints', 'architecture', 'invariants', 'success_criteria'];
    const breakdown: MaturityBreakdown = {
      intent: 0, constraints: 0, architecture: 0, risks: 0, success_criteria: 0,
      modules: {},
    };

    for (const key of coreKeys) {
      const section = sections.find(s => s.key === key);
      if (section) {
        const score = section.content && section.content.trim() ? 100 : 0;
        (breakdown as any)[key] = score;
      }
    }

    const moduleSections = MODULE_SECTIONS[project?.type as ProjectType] || [];
    for (const mod of moduleSections) {
      const section = sections.find(s => s.key === mod.key);
      if (section) {
        breakdown.modules[mod.key] = section.content && section.content.trim() ? 100 : 0;
      }
    }

    return breakdown;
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
      <div className="max-w-6xl mx-auto px-4 py-20 text-center">
        <div className="text-gray-400">Chargement du projet...</div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-20 text-center">
        <div className="text-xl text-gray-600">Projet non trouvé</div>
        <Link href="/dashboard" className="text-primary-600 hover:underline mt-4 inline-block">
          ← Retour au tableau de bord
        </Link>
      </div>
    );
  }

  const breakdown = getMaturityBreakdown();
  const sortedSections = [...sections].sort((a, b) => a.order_index - b.order_index);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="text-gray-400 hover:text-gray-600 text-sm">
            ← Dashboard
          </Link>
          <span className="text-gray-300">/</span>
          <h1 className="text-2xl font-bold text-gray-900">{project.title}</h1>
          <span className="text-xs bg-gray-100 text-gray-500 px-2 py-1 rounded-full">
            {TYPE_LABELS[project.type] || project.type}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleAskAi}
            disabled={aiLoading}
            className="btn-primary text-sm"
          >
            {aiLoading ? '⏳ Questionnement...' : '💬 Questionner l\'IA'}
          </button>
          <button
            onClick={handleGenerateSpecs}
            disabled={generatingSpecs}
            className="btn-secondary text-sm"
          >
            {generatingSpecs ? '⏳ Génération...' : '📄 Générer les Specs'}
          </button>
          <div className="relative">
            <button
              onClick={() => setExportFormat(exportFormat ? null : 'md')}
              className="btn-secondary text-sm"
            >
              📤 Exporter
            </button>
            {exportFormat && (
              <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-[140px]">
                {(['md', 'json', 'pdf'] as const).map(fmt => (
                  <button
                    key={fmt}
                    onClick={() => { handleExport(fmt); setExportFormat(null); }}
                    className="block w-full text-left px-4 py-2 text-sm hover:bg-gray-50"
                  >
                    {fmt === 'md' ? 'Markdown' : fmt === 'json' ? 'JSON' : 'PDF'}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={() => setShowShareModal(true)}
            className="btn-secondary text-sm"
          >
            🔗 Partager
          </button>
        </div>
      </div>

      {/* Maturity Score */}
      <div className="card mb-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-700">Score de Maturité Global</h2>
          <span className="text-2xl font-bold text-primary-600">{project.maturity_score}%</span>
        </div>
        <div className="maturity-bar mb-4">
          <div
            className={`maturity-fill ${getMaturityColor(project.maturity_score)}`}
            style={{ width: `${project.maturity_score}%` }}
          />
        </div>

        {/* Pillar Breakdown */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {Object.entries(breakdown).filter(([k]) => k !== 'modules').map(([key, score]) => {
            const coreDef = CORE_SECTIONS.find(c => c.key === key);
            return (
              <div key={key} className="text-center">
                <div className="text-xs text-gray-500 mb-1">{coreDef?.title || key}</div>
                <div className="maturity-bar mb-1">
                  <div
                    className={`maturity-fill ${getMaturityColor(score as number)}`}
                    style={{ width: `${score as number}%` }}
                  />
                </div>
                <div className="text-xs font-medium">{score as number}%</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI Panel */}
      {showAiPanel && (
        <div className="card mb-8 border-primary-200 bg-primary-50">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-primary-800">💬 Moteur de Questionnement IA</h2>
            <button
              onClick={() => { setShowAiPanel(false); setAiQuestions([]); setInconsistencies([]); }}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Fermer
            </button>
          </div>

          {aiLoading ? (
            <div className="text-center py-8 text-gray-400">
              L&apos;IA réfléchit...
            </div>
          ) : (
            <>
              {inconsistencies.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
                  <h3 className="text-sm font-semibold text-amber-700 mb-2">⚠️ Incohérences détectées :</h3>
                  <ul className="text-sm text-amber-600 space-y-1">
                    {inconsistencies.map((inc, i) => (
                      <li key={i}>• {inc}</li>
                    ))}
                  </ul>
                </div>
              )}

              {aiQuestions.length > 0 && (
                <div className="space-y-3 mb-4">
                  {aiQuestions.map((q, i) => (
                    <div key={i} className="bg-white rounded-lg p-4 border border-gray-200">
                      <p className="text-gray-800 font-medium">{q}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendAnswer()}
                  className="input-field flex-1"
                  placeholder="Votre réponse..."
                />
                <button
                  onClick={handleSendAnswer}
                  disabled={!userAnswer.trim()}
                  className="btn-primary"
                >
                  Envoyer
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Sections */}
      <div className="space-y-6">
        {sortedSections.map((section) => (
          <div
            key={section.id}
            className={`card transition-all ${
              activeSection === section.id ? 'ring-2 ring-primary-300' : ''
            }`}
          >
            <div
              className="flex items-start justify-between cursor-pointer"
              onClick={() => setActiveSection(activeSection === section.id ? null : section.id)}
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className={getStatusBadgeClass(section.status)}>
                    {STATUS_LABELS[section.status as StatusTag]}
                  </span>
                  {section.metadata && typeof section.metadata === 'object' && (
                    (section.metadata as any).module && (
                      <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                        Module métier
                      </span>
                    )
                  )}
                </div>
                <h3 className="text-lg font-semibold text-gray-800">{section.title}</h3>
              </div>
              <span className="text-gray-400 text-xl ml-4">
                {activeSection === section.id ? '−' : '+'}
              </span>
            </div>

            {activeSection === section.id && (
              <div className="mt-4 space-y-4">
                {section.content ? (
                  <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-wrap">
                    {section.content}
                  </div>
                ) : (
                  <p className="text-gray-400 text-sm italic">Section non complétée</p>
                )}

                {/* Edit area */}
                <div className="flex gap-2">
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="input-field resize-none flex-1"
                    rows={4}
                    placeholder="Ajouter du contenu..."
                  />
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => {
                        setEditingSection(section);
                        setEditContent(section.content || '');
                      }}
                      className="btn-secondary text-xs"
                    >
                      ✏️ Éditer
                    </button>
                    {section.status !== 'validated_human' && (
                      <button
                        onClick={() => handleUpdateSectionContent(section.id, section.content, 'validated_human')}
                        className="btn-primary text-xs bg-emerald-600 hover:bg-emerald-700"
                      >
                        ✅ Valider
                      </button>
                    )}
                    {section.status !== 'to_arbitrate' && (
                      <button
                        onClick={() => handleUpdateSectionContent(section.id, section.content, 'to_arbitrate')}
                        className="btn-secondary text-xs"
                      >
                        ⏸️ Mettre en attente
                      </button>
                    )}
                  </div>
                </div>

                {editingSection?.id === section.id && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        saveSection({ ...section, content: editContent });
                      }}
                      disabled={saving}
                      className="btn-primary text-xs"
                    >
                      {saving ? '⏳ Sauvegarde...' : '💾 Sauvegarder'}
                    </button>
                    <button
                      onClick={() => { setEditingSection(null); setEditContent(''); }}
                      className="btn-secondary text-xs"
                    >
                      Annuler
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card max-w-md w-full">
            <h2 className="text-xl font-bold mb-4">Partager le Projet</h2>

            {shareUrl ? (
              <div className="space-y-4">
                <div className="bg-gray-50 p-3 rounded-lg break-all text-sm font-mono">
                  {shareUrl}
                </div>
                <button
                  onClick={() => navigator.clipboard.writeText(shareUrl)}
                  className="btn-primary text-sm w-full"
                >
                  Copier le lien
                </button>
                <button
                  onClick={() => setShowShareModal(false)}
                  className="btn-secondary text-sm w-full"
                >
                  Fermer
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Branding client (optionnel — pour les prestataires B2B)
                  </label>
                  <input
                    type="text"
                    value={clientBranding}
                    onChange={(e) => setClientBranding(e.target.value)}
                    className="input-field"
                    placeholder="Ex: Cadrez votre projet pour [Agence X]"
                  />
                </div>
                <button
                  onClick={handleCreateShareLink}
                  className="btn-primary text-sm w-full"
                >
                  Générer le lien de partage
                </button>
                <button
                  onClick={() => setShowShareModal(false)}
                  className="btn-secondary text-sm w-full"
                >
                  Annuler
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
