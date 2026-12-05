import { NextRequest, NextResponse } from 'next/server';
import { getSectionsByProject, createSection, updateSection, deleteSection, getProjectById, uuid } from '@/lib/database';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params: routeParams }: { params: { projectId: string } }
) {
  const projectId = routeParams.projectId;
  const sections = getSectionsByProject(projectId);
  return NextResponse.json({ sections });
}

export async function POST(
  request: NextRequest,
  { params: routeParams }: { params: { projectId: string } }
) {
  const authHeader = request.headers.get('authorization');
  const token = extractTokenFromHeader(authHeader);

  if (!token) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  const projectId = routeParams.projectId;

  // Check ownership
  const project = getProjectById(projectId);
  if (!project) {
    return NextResponse.json({ error: 'Projet non trouvé' }, { status: 404 });
  }

  try {
    const { content, status, parentId, metadata } = await request.json();

    const sectionId = uuid();
    const allSections = getSectionsByProject(projectId);
    const maxOrder = allSections.reduce(
      (max: number, s: { order_index: number }) => Math.max(max, s.order_index), 0
    );

    createSection(
      sectionId,
      projectId,
      parentId || null,
      '',
      'Nouvelle section',
      content || '',
      status || 'to_arbitrate',
      maxOrder + 1,
      JSON.stringify(metadata || {})
    );

    const updated = getSectionsByProject(projectId);
    const newSection = updated.find((s: { id: string }) => s.id === sectionId);

    return NextResponse.json({ section: newSection });
  } catch (error) {
    console.error('Section creation error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la création' },
      { status: 500 }
    );
  }
}
