import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import {
  type AcervoItem,
  type BackupV2,
  CATEGORY_LABELS,
  type CollectorProfile,
  getAlbumProgress,
  isItemLinkedToEstadio,
  type JogoItem,
} from '../types/acervo';
import { downloadBlob, formatDateBR } from './format';

function itemSummaryText(item: AcervoItem, allItems: AcervoItem[]): string {
  switch (item.categoria) {
    case 'camisa':
      return [
        item.temporada,
        item.modelo,
        item.marca,
        item.jogador || item.numero ? `${item.jogador} ${item.numero}`.trim() : '',
        item.tamanho ? `Tam. ${item.tamanho}` : '',
        item.estado,
      ]
        .filter(Boolean)
        .join(' · ');
    case 'card':
      return [
        item.time,
        item.colecao,
        item.ano,
        item.numero ? `#${item.numero}` : '',
        item.marca,
        item.estado,
      ]
        .filter(Boolean)
        .join(' · ');
    case 'album': {
      const pct = getAlbumProgress(item);
      return [
        item.competicao,
        item.ano,
        item.editora,
        `${item.tenhoFigurinhas}/${item.totalFigurinhas} (${pct}%)`,
      ]
        .filter(Boolean)
        .join(' · ');
    }
    case 'fotoJogador':
      return [item.time, item.data ? formatDateBR(item.data) : '', item.local]
        .filter(Boolean)
        .join(' · ');
    case 'jogo':
      return [
        item.placar ? `Placar ${item.placar}` : '',
        item.competicao,
        item.data ? formatDateBR(item.data) : '',
        item.estadioNome,
        item.comQuemFui ? `Com: ${item.comQuemFui}` : '',
      ]
        .filter(Boolean)
        .join(' · ');
    case 'estadio': {
      const count = allItems.filter(
        (other): other is JogoItem =>
          other.categoria === 'jogo' && isItemLinkedToEstadio(other, item),
      ).length;
      return [
        [item.cidade, item.pais].filter(Boolean).join(', '),
        `${count} ${count === 1 ? 'jogo visto' : 'jogos vistos'}`,
      ]
        .filter(Boolean)
        .join(' · ');
    }
  }
}

export function exportCollectionExcel(items: AcervoItem[]): void {
  const rows = items.map((item) => {
    const base: Record<string, string | number> = {
      Categoria: CATEGORY_LABELS[item.categoria],
      Favorito: item.fav ? 'Sim' : 'Não',
    };
    switch (item.categoria) {
      case 'camisa':
        return {
          ...base,
          'Nome / Título': item.nome,
          Temporada: item.temporada,
          Modelo: item.modelo,
          Marca: item.marca,
          Jogador: item.jogador,
          Número: item.numero,
          Tamanho: item.tamanho,
          Conservação: item.estado,
          Observações: item.observacoes,
        };
      case 'card':
        return {
          ...base,
          'Nome / Título': item.nome,
          Time: item.time,
          Coleção: item.colecao,
          Ano: item.ano,
          Número: item.numero,
          Fabricante: item.marca,
          Conservação: item.estado,
          Observações: item.observacoes,
        };
      case 'album':
        return {
          ...base,
          'Nome / Título': item.nome,
          Competição: item.competicao,
          Ano: item.ano,
          Editora: item.editora,
          'Total de figurinhas': item.totalFigurinhas,
          'Quantas tenho': item.tenhoFigurinhas,
          Progresso: `${getAlbumProgress(item)}%`,
          Faltam: item.faltam,
          Repetidas: item.repetidas,
          Observações: item.observacoes,
        };
      case 'fotoJogador':
        return {
          ...base,
          'Nome / Título': item.nome,
          Time: item.time,
          Data: formatDateBR(item.data),
          Local: item.local,
          História: item.historia,
        };
      case 'jogo':
        return {
          ...base,
          'Nome / Título': item.times,
          Placar: item.placar,
          Competição: item.competicao,
          Data: formatDateBR(item.data),
          Estádio: item.estadioNome,
          'Com quem fui': item.comQuemFui,
          Lembranças: item.lembrancas,
        };
      case 'estadio': {
        const jogos = items.filter(
          (other): other is JogoItem =>
            other.categoria === 'jogo' && isItemLinkedToEstadio(other, item),
        );
        return {
          ...base,
          'Nome / Título': item.nome,
          Cidade: item.cidade,
          País: item.pais,
          'Jogos vistos': jogos.map((j) => `${j.times}${j.placar ? ` (${j.placar})` : ''}`).join('; '),
          Observações: item.observacoes,
        };
      }
    }
  });

  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(workbook, sheet, 'Meu Acervo');
  const buffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
  downloadBlob(
    'meu-acervo.xlsx',
    new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
  );
}

export function exportCollectionPdf(items: AcervoItem[], profile?: CollectorProfile): void {
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();

  pdf.setFillColor(8, 16, 31);
  pdf.rect(0, 0, pageWidth, 26, 'F');
  pdf.setDrawColor(217, 180, 91);
  pdf.setLineWidth(0.8);
  pdf.line(0, 26, pageWidth, 26);

  pdf.setTextColor(217, 180, 91);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(17);
  pdf.text('MEU ACERVO', 14, 13);

  pdf.setTextColor(238, 241, 248);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  const subtitle = profile?.nome
    ? `Acervo de ${profile.nome} · ${items.length} ${items.length === 1 ? 'item' : 'itens'}`
    : `Catálogo pessoal · ${items.length} ${items.length === 1 ? 'item' : 'itens'}`;
  pdf.text(subtitle, 14, 20);

  pdf.setTextColor(25, 32, 48);
  let y = 36;

  if (items.length === 0) {
    pdf.setFontSize(11);
    pdf.text('Nenhum item cadastrado no acervo.', 14, y);
  } else {
    items.forEach((item, index) => {
      const title = item.categoria === 'jogo' ? item.times : item.nome;
      const headline = `${index + 1}. [${CATEGORY_LABELS[item.categoria]}] ${title}${item.fav ? ' ★' : ''}`;
      const details = itemSummaryText(item, items);

      const linesHeadline = pdf.splitTextToSize(headline, pageWidth - 28);
      const linesDetails = details ? pdf.splitTextToSize(details, pageWidth - 28) : [];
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

      if (linesDetails.length > 0) {
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(9);
        pdf.setTextColor(75, 88, 112);
        pdf.text(linesDetails, 14, y);
        y += linesDetails.length * 4.2 + 2;
      }

      pdf.setDrawColor(220, 226, 236);
      pdf.setLineWidth(0.25);
      pdf.line(14, y, pageWidth - 14, y);
      y += 4;
    });
  }

  pdf.save('meu-acervo.pdf');
}

export function downloadBackupFile(backup: BackupV2): void {
  const json = JSON.stringify(backup, null, 2);
  downloadBlob('backup-meu-acervo.json', new Blob([json], { type: 'application/json' }));
}
