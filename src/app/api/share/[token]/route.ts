import { NextRequest, NextResponse } from 'next/server';
import { getProjectByToken, getSectionsByProject, getCommentsByProject, createComment, uuid } from '@/lib/database';

export async function GET(
  request: NextRequest,
  { params: routeParams }: { params: { token: string } }
) {
  const token = routeParams.token;

  const project = getProjectByToken(token);
  if (!project) {
    return NextResponse.json(
      { error: 'Projet non trouvé ou lien expiré' },
      { status: 404 }
    );
  }

  const sections = getSectionsByProject((project as any).id);
  const comments = getCommentsByProject((project as any).id);

  const { password_hash, ...safeProject } = project as any;

  return NextResponse.json({
    project: safeProject,
    sections,
    comments,
  });
}

export async function POST(
  request: NextRequest,
  { params: routeParams }: { params: { token: string } }
) {
  const token = routeParams.token;

  const project = getProjectByToken(token);
  if (!project) {
    return NextResponse.json(
      { error: 'Projet non trouvé' },
      { status: 404 }
    );
  }

  try {
    const { authorName, sectionId, content } = await request.json();

    if (!authorName || !content) {
      return NextResponse.json(
        { error: 'Nom et contenu sont requis' },
        { status: 400 }
      );
    }

    const commentId = uuid();
    createComment(commentId, (project as any).id, sectionId || null, authorName, content);

    const updated = getCommentsByProject((project as any).id);

    return NextResponse.json({ comments: updated });
  } catch (error) {
    console.error('Comment creation error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de l\'ajout du commentaire' },
      { status: 500 }
    );
  }
}
