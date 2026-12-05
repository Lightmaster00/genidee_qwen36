import { NextRequest, NextResponse } from 'next/server';
import { getProjectById, getProjectByToken, updateProject, deleteProject, uuid, updateProjectStatus } from '@/lib/database';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';

const params = { projectId: '' };

export async function GET(
  request: NextRequest,
  { params: routeParams }: { params: { projectId: string } }
) {
  const projectId = routeParams.projectId;

  // Check if this is a shared access (token-based)
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token');

  if (token) {
    const project = getProjectByToken(token);
    if (!project) {
      return NextResponse.json({ error: 'Projet non trouvé ou lien expiré' }, { status: 404 });
    }
    // For shared view, return project without sensitive data
    const { password_hash, ...safeProject } = project as any;
    return NextResponse.json({ project: safeProject });
  }

  // Authenticated access
  const authHeader = request.headers.get('authorization');
  const authToken = extractTokenFromHeader(authHeader);

  if (!authToken) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  const payload = verifyToken(authToken);
  if (!payload) {
    return NextResponse.json({ error: 'Token invalide' }, { status: 401 });
  }

  const project = getProjectById(projectId);
  if (!project) {
    return NextResponse.json({ error: 'Projet non trouvé' }, { status: 404 });
  }

  // Check ownership
  if ((project as any).user_id !== payload.userId) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }

  const { password_hash, ...safeProject } = project as any;
  return NextResponse.json({ project: safeProject });
}

export async function PUT(
  request: NextRequest,
  { params: routeParams }: { params: { projectId: string } }
) {
  const authHeader = request.headers.get('authorization');
  const token = extractTokenFromHeader(authHeader);

  if (!token) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return NextResponse.json({ error: 'Token invalide' }, { status: 401 });
  }

  const projectId = routeParams.projectId;

  try {
    const { title, type, initialIdea, status, maturityScore, clientBranding } = await request.json();

    const project = getProjectById(projectId);
    if (!project) {
      return NextResponse.json({ error: 'Projet non trouvé' }, { status: 404 });
    }

    if ((project as any).user_id !== payload.userId) {
      return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
    }

    updateProject(
      title || (project as any).title,
      type || (project as any).type,
      initialIdea || (project as any).initial_idea,
      status || (project as any).status,
      maturityScore ?? (project as any).maturity_score,
      (project as any).shared_link_token,
      clientBranding ?? (project as any).client_branding,
      projectId
    );

    const updated = getProjectById(projectId);
    const { password_hash, ...safeProject } = updated as any;
    return NextResponse.json({ project: safeProject });
  } catch (error) {
    console.error('Project update error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params: routeParams }: { params: { projectId: string } }
) {
  const authHeader = request.headers.get('authorization');
  const token = extractTokenFromHeader(authHeader);

  if (!token) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return NextResponse.json({ error: 'Token invalide' }, { status: 401 });
  }

  const projectId = routeParams.projectId;

  const project = getProjectById(projectId);
  if (!project) {
    return NextResponse.json({ error: 'Projet non trouvé' }, { status: 404 });
  }

  if ((project as any).user_id !== payload.userId) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }

  deleteProject(projectId);

  return NextResponse.json({ success: true });
}

// Generate share link
export async function PATCH(
  request: NextRequest,
  { params: routeParams }: { params: { projectId: string } }
) {
  const authHeader = request.headers.get('authorization');
  const token = extractTokenFromHeader(authHeader);

  if (!token) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return NextResponse.json({ error: 'Token invalide' }, { status: 401 });
  }

  const projectId = routeParams.projectId;

  const project = getProjectById(projectId);
  if (!project) {
    return NextResponse.json({ error: 'Projet non trouvé' }, { status: 404 });
  }

  if ((project as any).user_id !== payload.userId) {
    return NextResponse.json({ error: 'Accès refusé' }, { status: 403 });
  }

  const { clientBranding } = await request.json();
  const newToken = uuid().substring(0, 16);

  updateProject(
    (project as any).title,
    (project as any).type,
    (project as any).initial_idea,
    (project as any).status,
    (project as any).maturity_score,
    newToken,
    clientBranding ?? (project as any).client_branding,
    projectId
  );

  const updated = getProjectById(projectId);
  const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/share/${newToken}`;

  return NextResponse.json({
    project: { id: updated.id, shared_link_token: newToken },
    shareUrl,
  });
}
