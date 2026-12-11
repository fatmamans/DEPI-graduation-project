import { apiRequest } from '../lib/api.js';
import { ApiError } from '../lib/errors.js';

// Reads the text of a PDF in the browser (pdf.js, loaded on demand) and asks the server to
// structure it. Scanned/image-only PDFs have no text layer and are rejected with a clear message.
export async function extractPdfText(file) {
  const pdfjs = await import('pdfjs-dist');
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  let text = '';
  for (let i = 1; i <= Math.min(pdf.numPages, 12); i += 1) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += `${content.items.map((it) => it.str).join(' ')}\n`;
  }
  return text.trim();
}

export async function parseCvFile(file, lang = 'en') {
  if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) throw new ApiError('bad_file', 'Please upload a PDF file.');
  if (file.size > 5 * 1048576) throw new ApiError('bad_file', 'CV is too large (max 5 MB).');
  const text = await extractPdfText(file);
  if (text.length < 80) throw new ApiError('cv_unreadable');
  return apiRequest('/ai/parse-cv', { method: 'POST', body: JSON.stringify({ text, lang }) });
}
