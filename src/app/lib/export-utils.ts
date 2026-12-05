import { Project, ProjectSection, StatusTag, STATUS_LABELS } from '@/types';
import PDFDocument from 'pdfkit';
import { Buffer } from 'buffer';

export function projectToMarkdown(project: Project, sections: ProjectSection[]): string {
  const lines: string[] = [];

  // Header
  lines.push(`# ${project.title}`);
  lines.push('');
  lines.push(`**Type:** ${project.type}`);
  lines.push(`**Statut:** ${project.status}`);
  lines.push(`**Score de maturité:** ${project.maturity_score}%`);
  lines.push(`**Généré le:** ${new Date().toISOString().split('T')[0]}`);
  lines.push('');
  lines.push(`---`);
  lines.push('');

  // Sections ordered
  const sorted = [...sections].sort((a, b) => a.order_index - b.order_index);

  for (const section of sorted) {
    const tag = STATUS_LABELS[section.status as StatusTag];
    lines.push(`## ${tag} ${section.title}`);
    lines.push('');

    if (section.content) {
      lines.push(section.content);
    } else {
      lines.push('*Section non complétée.*');
    }

    lines.push('');
    lines.push(`---`);
    lines.push('');
  }

  // Footer
  lines.push(`---`);
  lines.push('');
  lines.push(`*Document généré par [Genidee](https://genidee.app) — Plateforme de maturation de projets*`);

  return lines.join('\n');
}

export function projectToJson(project: Project, sections: ProjectSection[]): object {
  const sorted = [...sections].sort((a, b) => a.order_index - b.order_index);

  return {
    project: {
      id: project.id,
      type: project.type,
      title: project.title,
      status: project.status,
      maturity_score: project.maturity_score,
      initial_idea: project.initial_idea,
      created_at: project.created_at,
      updated_at: project.updated_at,
    },
    sections: sorted.map(s => ({
      key: s.key,
      title: s.title,
      content: s.content,
      status: s.status,
      metadata: s.metadata,
      updated_at: s.updated_at,
    })),
    generated_at: new Date().toISOString(),
    version: '1.0.0',
  };
}

export function generatePdfBuffer(project: Project, sections: ProjectSection[]): Buffer {
  const doc = new PDFDocument({
    margins: { top: 72, bottom: 72, left: 72, right: 72 },
  });

  const chunks: Buffer[] = [];
  doc.on('data', chunk => chunks.push(chunk));

  // Title
  doc.fontSize(24).text(project.title, { align: 'center' });
  doc.moveDown(0.5);

  // Metadata
  doc.fontSize(10).text(`Type: ${project.type}`, { align: 'center' });
  doc.text(`Score de maturité: ${project.maturity_score}%`, { align: 'center' });
  doc.text(`Date: ${new Date().toISOString().split('T')[0]}`, { align: 'center' });
  doc.moveDown(1);

  // Sections
  const sorted = [...sections].sort((a, b) => a.order_index - b.order_index);

  for (const section of sorted) {
    doc.fontSize(16).text(section.title);
    doc.moveDown(0.3);

    if (section.content) {
      const paragraphs = section.content.split('\n\n');
      doc.fontSize(10);
      for (const para of paragraphs) {
        if (para.trim()) {
          doc.text(para, { indent: 18 });
        }
      }
    } else {
      doc.fontSize(10).text('(Section non complétée)', { indent: 18 });
    }

    doc.moveDown(0.8);

    // Check page break
    if (doc.y > 650) {
      doc.addPage();
    }
  }

  // Footer
  doc.fontSize(8).text('Genidee — Plateforme de maturation de projets', { align: 'center' });

  doc.end();

  return Buffer.concat(chunks);
}

export function generateExportFilename(project: Project, format: 'md' | 'json' | 'pdf'): string {
  const slug = project.title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .substring(0, 50);
  return `genidee_${slug}.${format}`;
}
