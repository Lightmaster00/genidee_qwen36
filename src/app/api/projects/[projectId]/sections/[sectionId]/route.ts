import { NextRequest, NextResponse } from 'next/server';
import { getSectionById, updateSection, deleteSection, getProjectById, uuid } from '@/lib/database';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';

export async function PUT(
  request: NextRequest,
  { params: routeParams }: { params: { projectId: string; sectionId: string } }
) {
  const authHeader = request.headers.get('authorization');
  const token = extractTokenFromHeader(authHeader);

  if (!token) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  const { sectionId } = routeParams;

  const section = getSectionById(sectionId);
  if (!section) {
    return NextResponse.json({ error: 'Section non trouvée' }, { status: 404 });
  }

  try {
    const { content, status, metadata } = await request.json();

    updateSection(
      content ?? section.content,
      status ?? section.status,
      JSON.stringify(metadata ?? JSON.parse((section as any).metadata || '{}')),
      sectionId
    );

    const updated = getSectionById(sectionId);
    return NextResponse.json({ section: updated });
  } catch (error) {
    console.error('Section update error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params: routeParams }: { params: { sectionId: string } }
) {
  const { sectionId } = routeParams;
  deleteSection(sectionId);
  return NextResponse.json({ success: true });
}
