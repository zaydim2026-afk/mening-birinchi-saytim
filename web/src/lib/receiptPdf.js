/**
 * Chekni PDF sifatida yuklab olish — kutubxonasiz, minimal PDF yozuvchi.
 * Faqat ASCII matn (o'zbek lotin) ishlatiladi.
 */
const nf = new Intl.NumberFormat('ru-RU');

function money(value) {
  return `${nf.format(Math.round(Number(value) || 0))} so'm`;
}

function esc(value) {
  return String(value ?? '')
    .replace(/[‘’]/g, "'")
    .replace(/[—–]/g, '-')
    .replace(/×/g, 'x')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapLine(text, max = 78) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (test.length > max && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

function sanaVaqt(iso) {
  const d = new Date(iso || Date.now());
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

export function receiptLines(order, storeName = 'TEZ BOZOR') {
  const lines = [
    storeName,
    '30 daqiqada eshigingda',
    '',
    `Chek: ${order.raqam || '-'}`,
    `Sana: ${sanaVaqt(order.created_at)}`,
    `Kassir: ${order.kassir || '-'}`,
    '------------------------------------------',
  ];
  for (const item of order.items || []) {
    lines.push(...wrapLine(`${item.nom}  x${item.qty}`));
    lines.push(`   ${money(item.narx)} x ${item.qty} = ${money(item.narx * item.qty)}`);
  }
  lines.push('------------------------------------------');
  lines.push(`JAMI: ${money(order.jami)}`);
  lines.push(`To'lov: ${order.tolov_nom || order.tolov || '-'}`);
  if (order.ism && order.ism !== 'Mehmon') lines.push(`Mijoz: ${order.ism}`);
  lines.push('');
  lines.push('Xaridingiz uchun rahmat!');
  return lines;
}

export function receiptPdfBlob(order, storeName = 'TEZ BOZOR') {
  const all = [];
  for (const line of receiptLines(order, storeName)) {
    for (const part of wrapLine(line)) all.push(part);
  }
  // A4 balandligida ~52 qator sig'adi
  const perPage = 52;
  const pages = [];
  for (let i = 0; i < all.length; i += perPage) pages.push(all.slice(i, i + perPage));
  if (!pages.length) pages.push(['']);

  const objects = [];
  const pageIds = pages.map((_, i) => 4 + i * 2);
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`;
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';

  pages.forEach((lines, i) => {
    const pageId = pageIds[i];
    const contentId = pageId + 1;
    objects[pageId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] ` +
      `/Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`;
    const body = lines
      .map((line) => `(${esc(line)}) Tj\nT*`)
      .join('\n');
    const content = `BT\n/F1 11 Tf\n15 TL\n1 0 0 1 48 792 Tm\n${body}\nET`;
    objects[contentId] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
  });

  const total = Math.max(...pageIds) + 2;
  let pdf = '%PDF-1.4\n';
  const offsets = [];
  for (let i = 1; i < total; i += 1) {
    if (!objects[i]) continue;
    offsets[i] = pdf.length;
    pdf += `${i} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (let i = 1; i < total; i += 1) {
    const offset = offsets[i] || 0;
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
}

export function downloadReceiptPdf(order, storeName = 'TEZ BOZOR') {
  const blob = receiptPdfBlob(order, storeName);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `chek-${order.raqam || 'tezbozor'}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
