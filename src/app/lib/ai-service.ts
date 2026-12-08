import OpenAI from 'openai';
import { Project, ProjectSection, ProjectType, CORE_SECTIONS, MODULE_SECTIONS, StatusTag } from '@/types';

// Created on first use: a missing key must not break the build or the routes that do not call the AI.
let client: OpenAI | null = null;
function openaiClient(): OpenAI {
  client ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return client;
}

const MODEL = process.env.OPENAI_MODEL || 'gpt-4o';

// ─── System prompts ───

const QUESTIONING_SYSTEM_PROMPT = `Tu es le moteur de maturation de Genidee, une plateforme de structuration de projets.

TA MISSION: Poser 1 à 3 questions CIBLÉES et INCISIVES pour faire mûrir un projet.

RÈGLES STRICTES:
1. Pose toujours 1 à 3 questions maximum par réponse.
2. Chaque question doit être précise, technique si nécessaire, et orientée vers un arbitrage concret.
3. Si tu détectes une incohérence entre les contraintes, signale-la explicitement avec un tag [INCOHÉRENCE DÉTECTÉE].
4. Tu ne génères PAS de spécifications finales — tu questions et challenges.
5. Tu connais le type de projet et avances par couches: d'abord l'intention, puis les contraintes, puis l'architecture.
6. Utilise le vocabulaire du domaine du projet.

Format de réponse JSON:
{
  "questions": ["question 1", "question 2"],
  "inconsistencies": ["description d'incohérence" ou []],
  "suggested_status": "to_arbitrate" | "validated_human" | "completed_ai",
  "next_focus_area": "key de la prochaine section à aborder",
  "priority": "high" | "medium" | "low"
}

Ne mets PAS de balise code markdown. Retourne uniquement le JSON brut.`;

const SPEC_GENERATION_SYSTEM_PROMPT = `Tu es l'agent de rédaction de spécifications de Genidee.

TA MISSION: Générer des spécifications détaillées et structurées à partir des choix validés par l'utilisateur.

RÈGLES:
1. Tu NE questions PAS. Tu génères des spécifications complètes.
2. Tu respectes le type de projet et le domaine.
3. Tu produis un document structuré, prêt à être partagé avec un prestataire ou injecté dans un agent IA.
4. Chaque section doit porter le marquage [COMPLÉTÉ IA].
5. Si l'utilisateur a marqué [Validé Humain], tu te bases sur SES choix.
6. Si une section est [À Arbitrer], tu proposes des options avec recommandation.

Retourne uniquement le contenu de la spécification, sans métadonnées JSON.`;

const DOMAIN_DETECTION_PROMPT = `Tu es un détecteur de domaine de projet.

Analyse l'idée brute suivante et détermine le(s) type(s) de projet principal(aux).

Retourne UNIQUEMENT ce JSON:
{
  "primary_type": "application" | "game" | "diy" | "film" | "music" | "hybrid",
  "confidence": 0.0-1.0,
  "reasoning": "explication courte",
  "suggested_modules": ["liste des modules métier à activer"]
}

Idée brute: `;

// ─── Functions ───

export async function detectDomain(initialIdea: string): Promise<{
  primary_type: ProjectType;
  confidence: number;
  reasoning: string;
  suggested_modules: string[];
}> {
  const response = await openaiClient().chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: DOMAIN_DETECTION_PROMPT + initialIdea },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.3,
  });

  const content = response.choices[0]?.message?.content || '{}';
  return JSON.parse(content);
}

export async function generateNextQuestions(
  project: Project,
  sections: ProjectSection[],
  conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }> = []
): Promise<{
  questions: string[];
  inconsistencies: string[];
  suggested_status: StatusTag;
  next_focus_area: string;
  priority: 'high' | 'medium' | 'low';
}> {
  // Build context from validated sections
  const validatedContent = sections
    .filter(s => s.status === 'validated_human')
    .map(s => `## ${s.title}\n${s.content}`)
    .join('\n\n');

  const aiContent = sections
    .filter(s => s.status === 'completed_ai')
    .map(s => `## [COMPLÉTÉ IA] ${s.title}\n${s.content}`)
    .join('\n\n');

  const pendingSections = sections
    .filter(s => s.status === 'to_arbitrate')
    .map(s => `- ${s.title} (non complété)`)
    .join('\n');

  const context = `
Type de projet: ${project.type}
Titre: ${project.title}
Idée initiale: ${project.initial_idea}

Contenu validé par l'utilisateur:
${validatedContent || '(aucune section validée)'}

Contenu complété par IA:
${aiContent || '(aucune section complétée)'}

Sections en attente d'arbitrage:
${pendingSections || '(aucune)'}
`;

  const response = await openaiClient().chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: QUESTIONING_SYSTEM_PROMPT },
      { role: 'user', content: context },
      ...conversationHistory,
    ],
    response_format: { type: 'json_object' },
    temperature: 0.7,
  });

  const content = response.choices[0]?.message?.content || '{}';
  return JSON.parse(content);
}

export async function generateSpecifications(
  project: Project,
  sections: ProjectSection[],
  targetSectionKey?: string
): Promise<string> {
  const allContent = sections
    .filter(s => s.content && s.content.trim())
    .sort((a, b) => a.order_index - b.order_index)
    .map(s => {
      const tag = s.status === 'validated_human' ? '[VALIDÉ HUMAIN]' :
                  s.status === 'completed_ai' ? '[COMPLÉTÉ IA]' : '[À ARBITRER]';
      return `### ${tag} ${s.title}\n\n${s.content}`;
    })
    .join('\n\n---\n\n');

  const moduleSections = MODULE_SECTIONS[project.type] || [];
  const activeModules = targetSectionKey
    ? moduleSections.filter(m => m.key === targetSectionKey)
    : moduleSections;

  const context = `
Type de projet: ${project.type}
Titre: ${project.title}
Idée initiale: ${project.initial_idea}

Modules métier à compléter:
${activeModules.map(m => `- ${m.title}: ${m.description}`).join('\n')}

Contenu actuel du projet:
${allContent || '(projet vide — génération à partir de l\'idée initiale)'}
`;

  const response = await openaiClient().chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: SPEC_GENERATION_SYSTEM_PROMPT },
      { role: 'user', content: context },
    ],
    temperature: 0.5,
  });

  return response.choices[0]?.message?.content || 'Aucune spécification générée.';
}

export async function generateSectionSpec(
  project: Project,
  sections: ProjectSection[],
  sectionKey: string
): Promise<string> {
  const sectionDef = [...CORE_SECTIONS, ...MODULE_SECTIONS[project.type] || []]
    .find(s => s.key === sectionKey);

  if (!sectionDef) {
    return 'Section non reconnue.';
  }

  const otherSections = sections
    .filter(s => s.key !== sectionKey && s.content && s.content.trim())
    .sort((a, b) => a.order_index - b.order_index)
    .map(s => {
      const tag = s.status === 'validated_human' ? '[VALIDÉ HUMAIN]' :
                  s.status === 'completed_ai' ? '[COMPLÉTÉ IA]' : '[À ARBITRER]';
      return `### ${tag} ${s.title}\n\n${s.content}`;
    })
    .join('\n\n---\n\n');

  const context = `
Type de projet: ${project.type}
Titre: ${project.title}
Section cible: ${sectionDef.title} — ${sectionDef.description}

Contexte des autres sections:
${otherSections || '(pas de contexte)'}
`;

  const response = await openaiClient().chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: SPEC_GENERATION_SYSTEM_PROMPT },
      { role: 'user', content: context },
    ],
    temperature: 0.5,
  });

  return response.choices[0]?.message?.content || 'Aucune spécification générée.';
}
