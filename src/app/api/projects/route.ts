import { NextRequest, NextResponse } from 'next/server';
import { getProjectsByUser, getProjectByToken, getProjectById, createProject, updateProject, uuid, getSectionsByProject, createSection } from '@/lib/database';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';
import { detectDomain } from '@/lib/ai-service';
import { CORE_SECTIONS, MODULE_SECTIONS, ProjectType } from '@/types';

// GET /api/projects — Liste les projets de l'utilisateur
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const token = extractTokenFromHeader(authHeader);

  if (!token) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return NextResponse.json({ error: 'Token invalide' }, { status: 401 });
  }

  const projects = getProjectsByUser(payload.userId);

  return NextResponse.json({ projects });
}

// POST /api/projects — Crée un nouveau projet
export async function POST(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const token = extractTokenFromHeader(authHeader);

  if (!token) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return NextResponse.json({ error: 'Token invalide' }, { status: 401 });
  }

  try {
    const { title, initialIdea, type: requestedType, clientBranding } = await request.json();

    if (!title || !initialIdea) {
      return NextResponse.json(
        { error: 'Titre et idée initiale sont requis' },
        { status: 400 }
      );
    }

    // Detect domain/type from initial idea if not specified
    let projectType: ProjectType = (requestedType as ProjectType) || 'application';

    if (!requestedType) {
      const detection = await detectDomain(initialIdea);
      projectType = detection.primary_type;
    }

    const id = uuid();
    const sharedToken = uuid().substring(0, 16);

    createProject(id, payload.userId, projectType, title, initialIdea);

    // Initialize core sections
    for (const core of CORE_SECTIONS) {
      const sectionId = uuid();
      createSection(
        sectionId,
        id,
        null,
        core.key,
        core.title,
        '',
        'to_arbitrate',
        core.order,
        JSON.stringify({ description: core.description })
      );
    }

    // Initialize module sections based on project type
    const moduleSections = MODULE_SECTIONS[projectType] || [];
    let moduleOrder = 100;
    for (const mod of moduleSections) {
      const sectionId = uuid();
      createSection(
        sectionId,
        id,
        null,
        mod.key,
        mod.title,
        '',
        'to_arbitrate',
        moduleOrder++,
        JSON.stringify({ description: mod.description, module: true })
      );
    }

    const project = getProjectById(id);

    return NextResponse.json({ project });
  } catch (error) {
    console.error('Project creation error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la création du projet' },
      { status: 500 }
    );
  }
}
