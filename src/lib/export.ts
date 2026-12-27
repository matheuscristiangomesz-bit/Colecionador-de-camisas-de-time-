import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import {
  type BackupPayload,
  type Camisa,
  type CamisaFoto,
  type CollectorProfile,
  EXPORT_COLUMNS,
} from '../types/collection';
import { brl, downloadBlob } from './format';

export function exportCollectionExcel(items: Camisa[]): void {
  const rows = items.map((item) => {
    const row: Record<string, string | number> = {};
    for (const col of EXPORT_COLUMNS) {
      const val = item[col.key];
      row[col.label] = typeof val === 'number' ? val : String(val ?? '');
    }
    row['Favorita'] = item.fav ? 'Sim' : 'Não';
    row['Rara'] = item.rara ? 'Sim' : 'Não';
    return row;
  });

  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(workbook, sheet, 'Coleção');
  const buffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
  downloadBlob(
    'camisa-collection.xlsx',
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
  );
}

export function exportCollectionPdf(items: Camisa[], profile?: CollectorProfile | null): void {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();

  // Header bar in navy & gold
  pdf.setFillColor(8, 16, 31);
  pdf.rect(0, 0, pageWidth, 26, 'F');
  pdf.setDrawColor(217, 180, 91);
  pdf.setLineWidth(0.8);
  pdf.line(0, 26, pageWidth, 26);

  pdf.setTextColor(217, 180, 91);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(17);
  pdf.text('CAMISA COLLECTION', 14, 13);

  pdf.setTextColor(238, 241, 248);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  const subtitle = profile?.nome
    ? `Acervo de ${profile.nome} · ${items.length} camisas`
    : `Catálogo pessoal · ${items.length} camisas`;
  pdf.text(subtitle, 14, 20);

  const totalValor = items.reduce((acc, item) => acc + (Number(item.valor) || 0), 0);
  const totalPago = items.reduce((acc, item) => acc + (Number(item.pago) || 0), 0);
  pdf.text(`Investido: ${brl(totalPago)}  |  Estimado: ${brl(totalValor)}`, pageWidth - 14, 20, {
    align: 'right',
  });

  pdf.setTextColor(25, 32, 48);
  let y = 36;

  if (items.length === 0) {
    pdf.setFontSize(11);
    pdf.text('Nenhuma camisa cadastrada na coleção.', 14, y);
  } else {
    items.forEach((item, index) => {
      const headline = `${index + 1}. ${item.nome} ${item.temporada}${item.fav ? ' [Favorita]' : ''}${item.rara ? ' [Rara]' : ''}`;
      const details = [
        item.uniforme,
        item.marca,
        item.jogador || item.numero ? `${item.jogador} ${item.numero}`.trim() : null,
        `Tam. ${item.tamanho}`,
        item.estado,
        `Estimado: ${brl(item.valor)}`,
      ]
        .filter(Boolean)
        .join(' · ');

      const linesHeadline = pdf.splitTextToSize(headline, pageWidth - 28);
      const linesDetails = pdf.splitTextToSize(details, pageWidth - 28);
      const blockHeight = linesHeadline.length * 4.8 + linesDetails.length * 4.2 + 5;

      if (y + blockHeight > 282) {
        pdf.addPage();
        y = 18;
      }

      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10.5);
      pdf.setTextColor(12, 22, 42);
      pdf.text(linesHeadline, 14, y);
      y += linesHeadline.length * 4.8;

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(75, 88, 112);
      pdf.text(linesDetails, 14, y);
      y += linesDetails.length * 4.2 + 2;

      pdf.setDrawColor(220, 226, 236);
      pdf.setLineWidth(0.25);
      pdf.line(14, y, pageWidth - 14, y);
      y += 4;
    });
  }

  pdf.save('camisa-collection.pdf');
}

export function exportBackupJson(
  profile: CollectorProfile | null,
  items: Camisa[],
  fotos: CamisaFoto[],
): void {
  const payload = {
    perfil: {
      nome: profile?.nome ?? '',
      bio: profile?.bio ?? '',
    },
    camisas: items.map(({ id, ownerId: _o, createdAt: _c, updatedAt: _u, ...rest }) => ({
      id,
      ...rest,
    })),
    fotos: fotos.map(({ id, camisaId, d, order }) => ({
      id,
      camisaId,
      d,
      order,
    })),
  };

  const json = JSON.stringify(payload, null, 2);
  downloadBlob('backup-camisas.json', new Blob([json], { type: 'application/json' }));
}

export function parseBackupJson(text: string): BackupPayload {
  const parsed = JSON.parse(text) as unknown;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('O arquivo selecionado não é um backup válido.');
  }
  const obj = parsed as Partial<BackupPayload>;
  if (!Array.isArray(obj.camisas)) {
    throw new Error('O arquivo não contém a lista de camisas esperada.');
  }
  return obj as BackupPayload;
}
