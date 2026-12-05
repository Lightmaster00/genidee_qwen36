import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Genidee — Maturation & Standardisation de Projets',
  description: 'Passez d\'une idée floue à un dossier de projet complet, arbitré et standardisé.',
};

const features = [
  {
    icon: '🎯',
    title: 'Noyau Universel',
    desc: 'Intention, contraintes, architecture, risques, critères de réussite — structuré pour tous les types de projets.',
  },
  {
    icon: '🤖',
    title: 'Maturation IA',
    desc: 'Questionnement adaptatif en 1-3 questions, détection d\'incohérences, sparring-partner intelligent.',
  },
  {
    icon: '📊',
    title: 'Jauge de Maturité',
    desc: 'Visualisation en temps réel de la complétude par pilier, avec scoring automatique.',
  },
  {
    icon: '🏷️',
    title: 'Marquage de Provenance',
    desc: '[Validé Humain], [Complété IA], [À Arbitrer] — traçabilité complète de chaque décision.',
  },
  {
    icon: '📤',
    title: 'Export Multi-Format',
    desc: 'Markdown IA-Ready, JSON structuré, PDF — prêt pour les humains et les agents code.',
  },
  {
    icon: '🔗',
    title: 'Partage & Collaboration',
    desc: 'Lien de partage interactif, commentaires, branding personnalisé pour les prestataires B2B.',
  },
];

const projectTypes = [
  { icon: '💻', label: 'Application / SaaS' },
  { icon: '🎮', label: 'Jeu vidéo' },
  { icon: '🔧', label: 'DIY / Produit physique' },
  { icon: '🎬', label: 'Film / Vidéo' },
  { icon: '🎵', label: 'Musique / Audio' },
  { icon: '🧩', label: 'Projet hybride' },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 text-white">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: 'radial-gradient(circle at 25% 25%, white 1px, transparent 1px), radial-gradient(circle at 75% 75%, white 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }} />
        </div>
        <div className="max-w-6xl mx-auto px-4 py-24 relative">
          <div className="max-w-3xl">
            <h1 className="text-5xl md:text-6xl font-bold leading-tight mb-6">
              Passez d&apos;une idée floue<br />
              à un dossier de projet <span className="text-primary-200">complet</span>
            </h1>
            <p className="text-xl text-primary-100 mb-10 leading-relaxed">
              Maturation guidée par IA, standardisation automatique, export multi-format.
              Prêt à être partagé à un humain ou injecté dans une IA.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/register" className="btn-primary text-lg px-8 py-3 bg-white text-primary-900 hover:bg-gray-100">
                Démarrer un projet — c&apos;est gratuit
              </Link>
              <a href="#how-it-works" className="btn-secondary text-lg px-8 py-3">
                Comment ça marche ?
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Project Types */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold text-center mb-10 text-gray-800">
          Tous types de projets supportés
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {projectTypes.map((pt) => (
            <div key={pt.label} className="card text-center hover:shadow-md transition-shadow">
              <div className="text-3xl mb-2">{pt.icon}</div>
              <div className="text-sm font-medium text-gray-700">{pt.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-center mb-4 text-gray-800">
          Comment ça marche ?
        </h2>
        <p className="text-center text-gray-500 mb-12 max-w-2xl mx-auto">
          En 4 étapes, transformez votre idée brute en un dossier de projet structuré,
          arbitré et standardisé.
        </p>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => (
            <div key={f.title} className="card hover:shadow-md transition-shadow">
              <div className="text-3xl mb-3">{f.icon}</div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">{f.title}</h3>
              <p className="text-gray-600 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works steps */}
      <section className="bg-gray-100 py-20">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12 text-gray-800">
            Le parcours en 4 phases
          </h2>
          <div className="grid md:grid-cols-4 gap-8">
            {[
              { step: '01', title: 'Initialisation', desc: 'Saisissez votre idée en quelques phrases. L\'IA détecte le domaine et initialise l\'arbre de maturation.' },
              { step: '02', title: 'Maturation', desc: 'Questionnement progressif par paliers. L\'IA challenge vos choix et détecte les incohérences.' },
              { step: '03', title: 'Spécifications', desc: 'Génération automatique des spécifications détaillées adaptées au médium choisi.' },
              { step: '04', title: 'Export & Partage', desc: 'Lien de partage interactif, exports Markdown IA-Ready, JSON et PDF.' },
            ].map((s) => (
              <div key={s.step} className="text-center">
                <div className="text-5xl font-bold text-primary-600 mb-3">{s.step}</div>
                <h3 className="text-lg font-semibold text-gray-800 mb-2">{s.title}</h3>
                <p className="text-gray-600 text-sm">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-4 py-20 text-center">
        <h2 className="text-3xl font-bold text-gray-800 mb-4">
          Prêt à structurer votre projet ?
        </h2>
        <p className="text-gray-500 mb-8 text-lg">
          Gratuit pour les particuliers. Templates personnalisables pour les PME.
        </p>
        <Link href="/register" className="btn-primary text-lg px-10 py-3">
          Commencer maintenant
        </Link>
      </section>
    </div>
  );
}
