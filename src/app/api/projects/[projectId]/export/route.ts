import { NextRequest, NextResponse } from 'next/server';
import { getProjectById, getSectionsByProject } from '@/lib/database';
import { projectToMarkdown, projectToJson, generatePdfBuffer, generateExportFilename } from '@/lib/export-utils';

export async function GET(
  request: NextRequest,
  { params: routeParams }: { params: { projectId: string } }
) {
  const projectId = routeParams.projectId;

  const { searchParams } = new URL(request.url);
  const format = searchParams.get('format') || 'md';

  const project = getProjectById(projectId);
  if (!project) {
    return NextResponse.json({ error: 'Projet non trouvé' }, { status: 404 });
  }

  const sections = getSectionsByProject(projectId) as any[];

  switch (format) {
    case 'md': {
      const markdown = projectToMarkdown(project as any, sections);
      const filename = generateExportFilename(project as any, 'md');
      return new NextResponse(markdown, {
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          'Content-Disposition': `attachment; filename="${filename}"`,
        },
      });
    }

    case 'json': {
      const json = projectToJson(project as any, sections);
      const filename = generateExportFilename(project as any, 'json');
      return new NextResponse(JSON.stringify(json, null, 2), {
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="${filename}"`,
        },
      });
    }

    case 'pdf': {
      const pdfBuffer = generatePdfBuffer(project as any, sections);
      const filename = generateExportFilename(project as any, 'pdf');
      return new NextResponse(Buffer.from(pdfBuffer), {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="${filename}"`,
        },
      });
    }

    default:
      return NextResponse.json(
        { error: 'Format non supporté. Utilisez md, json ou pdf.' },
        { status: 400 }
      );
  }
}
