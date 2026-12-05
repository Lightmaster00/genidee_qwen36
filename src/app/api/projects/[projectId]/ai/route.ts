import { NextRequest, NextResponse } from 'next/server';
import { getProjectById, getSectionsByProject, updateSection, updateProjectStatus, uuid } from '@/lib/database';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';
import { generateNextQuestions, generateSpecifications, generateSectionSpec } from '@/lib/ai-service';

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

  const project = getProjectById(projectId);
  if (!project) {
    return NextResponse.json({ error: 'Projet non trouvé' }, { status: 404 });
  }

  try {
    const body = await request.json();
    const { conversationHistory, sectionKey } = body as { conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>; sectionKey?: string };

    const sections = getSectionsByProject(projectId) as any[];

    // Determine if this is a questioning or spec generation request
    const hasQuestions = body.questions || body.conversationHistory;

    if (sectionKey || (body.content && !body.questions)) {
      // Spec generation mode
      let specContent: string;

      if (sectionKey) {
        specContent = await generateSectionSpec(project as any, sections, sectionKey);
      } else {
        specContent = await generateSpecifications(project as any, sections);
      }

      return NextResponse.json({ content: specContent });
    } else {
      // Questioning mode
      const result = await generateNextQuestions(
        project as any,
        sections,
        conversationHistory || []
      );

      return NextResponse.json(result);
    }
  } catch (error) {
    console.error('AI error:', error);
    return NextResponse.json(
      { error: 'Erreur lors du traitement IA' },
      { status: 500 }
    );
  }
}
