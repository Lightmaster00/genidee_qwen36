// ─── Statuts de marquage ───
export type StatusTag = 'validated_human' | 'completed_ai' | 'to_arbitrate';

export const STATUS_LABELS: Record<StatusTag, string> = {
  validated_human: '✅ Validé Humain',
  completed_ai: '🤖 Complété IA',
  to_arbitrate: '⚠️ À Arbitrer',
};

// ─── Types de projet (modules) ───
export type ProjectType =
  | 'application'
  | 'game'
  | 'diy'
  | 'film'
  | 'music'
  | 'hybrid';

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  application: 'Application / SaaS',
  game: 'Jeu vidéo',
  diy: 'DIY / Produit physique',
  film: 'Film / Vidéo',
  music: 'Musique / Audio',
  hybrid: 'Projet hybride',
};

// ─── Statut du projet ───
export type ProjectStatus = 'draft' | 'maturing' | 'spec_generated' | 'shared' | 'archived';

// ─── Section de projet ───
export interface ProjectSection {
  id: string;
  project_id: string;
  parent_id: string | null;
  key: string;           // identifiant technique (ex: "intent", "constraints")
  title: string;         // titre affiché
  content: string;       // contenu/texte
  status: StatusTag;
  order_index: number;
  metadata: Record<string, unknown>;  // données spécifiques au module
  created_at: string;
  updated_at: string;
}

// ─── Projet ───
export interface Project {
  id: string;
  user_id: string;
  type: ProjectType;
  title: string;
  initial_idea: string;
  status: ProjectStatus;
  maturity_score: number;
  shared_link_token: string | null;
  client_branding: string | null;  // pour le B2B
  created_at: string;
  updated_at: string;
}

// ─── Utilisateur ───
export interface User {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  created_at: string;
  is_premium: boolean;
}

// ─── Commentaire de partage ───
export interface ShareComment {
  id: string;
  project_id: string;
  section_id: string | null;
  author_name: string;  // anonymisé pour le partage public
  content: string;
  created_at: string;
}

// ─── Structure du Noyau Universel ───
export const CORE_SECTIONS: { key: string; title: string; description: string; order: number }[] = [
  { key: 'intent', title: 'Intention & Thèse', description: 'Objectif principal, problème résolu, cible, non-objectifs', order: 1 },
  { key: 'constraints', title: 'Contraintes Dures', description: 'Budget, délais, compétences, matériel, contraintes légales', order: 2 },
  { key: 'architecture', title: 'Architecture & Dynamique', description: 'Parcours critiques, entités, règles métier ou boucle de gameplay', order: 3 },
  { key: 'invariants', title: 'Invariants & Risques', description: 'Règles non négociables, zones d\'incertitude, points de rupture', order: 4 },
  { key: 'success_criteria', title: 'Critères de Réussite', description: 'Livrables attendus, indicateurs de validation, définition de "Fini"', order: 5 },
];

// ─── Modules métier par type de projet ───
export const MODULE_SECTIONS: Record<ProjectType, { key: string; title: string; description: string }[]> = {
  application: [
    { key: 'app_user_stories', title: 'User Stories & Parcours', description: 'Récits utilisateurs détaillés' },
    { key: 'app_data_model', title: 'Modèle de Données', description: 'Entités, relations, schéma' },
    { key: 'app_tech_stack', title: 'Stack Technique', description: 'Choix technologiques et justifications' },
    { key: 'app_architecture', title: 'Architecture Logicielle', description: 'Patterns, déploiement, infra' },
  ],
  game: [
    { key: 'game_core_loop', title: 'Boucle de Gameplay', description: 'Mécanique centrale, progression, boucles' },
    { key: 'game_narrative', title: 'Narratif & Univers', description: 'Storytelling, personnages, lore' },
    { key: 'game_art_direction', title: 'Direction Artistique', description: 'Style visuel, référence, ambiance' },
    { key: 'game_audio', title: 'Design Sonore', description: 'Bande son, effets, musique' },
  ],
  diy: [
    { key: 'diy_physical', title: 'Fonction Physique', description: 'Usage, dimensions, matériaux' },
    { key: 'diy_bom', title: 'Nomenclature (BOM)', description: 'Liste des composants et fournisseurs' },
    { key: 'diy_electronics', title: 'Électronique & Firmware', description: 'Circuits, microcontrôleurs, code' },
    { key: 'diy_manufacturing', title: 'Fabrication & Assemblage', description: 'Procédés, outils, étapes' },
  ],
  film: [
    { key: 'film_premise', title: 'Prémisse & Structure', description: 'Synopsis, structure dramatique' },
    { key: 'film_visual', title: 'Partis Pris Visuels', description: 'Cadrage, éclairage, palette' },
    { key: 'film_schedule', title: 'Plan de Production', description: 'Calendrier, lieux, casting' },
  ],
  music: [
    { key: 'music_identity', title: 'Identité Sonore', description: 'Genre, références, ambiance' },
    { key: 'music_structure', title: 'Structure & Arrangement', description: 'Forme, instrumentation' },
    { key: 'music_production', title: 'Production', description: 'Studio, technique, mixing' },
  ],
  hybrid: [
    { key: 'hybrid_integration', title: 'Intégration des Modules', description: 'Comment les différents médiums interagissent' },
    { key: 'hybrid_phases', title: 'Phasage & Jalon', description: 'Étapes clés du projet hybride' },
  ],
};

// ─── Score de maturité par pilier ───
export interface MaturityBreakdown {
  intent: number;
  constraints: number;
  architecture: number;
  risks: number;
  success_criteria: number;
  modules: Record<string, number>;
}
