
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export function safeExportUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return undefined;

  try {
    const parsed = new URL(url);

    if (!['http:', 'https:'].includes(parsed.protocol)) return undefined;
    if (!parsed.hostname || parsed.hostname.includes('%')) return undefined;

    return parsed.toString();
  } catch {
    return undefined;
  }
}

// Convert the portfolio's HEX colors to safe RGB values for html2canvas.
function hexToRgb(value, fallback) {
  const hex = String(value || '').trim();

  if (!/^#[0-9a-f]{6}$/i.test(hex)) return fallback;

  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16),
  };
}

function rgba(color, alpha) {
  return `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha})`;
}

function mixColors(foreground, background, amount) {
  return {
    r: Math.round(foreground.r * amount + background.r * (1 - amount)),
    g: Math.round(foreground.g * amount + background.g * (1 - amount)),
    b: Math.round(foreground.b * amount + background.b * (1 - amount)),
  };
}

function addPdfColorFallbacks(clonedDocument, colors) {
  const { text, accent, bg } = colors;

  const style = clonedDocument.createElement('style');

  style.setAttribute('data-pdf-color-fallbacks', 'true');

  style.textContent = `
    [data-portfolio-export="true"] .pf-nav {
      border-bottom-color: ${rgba(text, 0.12)} !important;
    }

    [data-portfolio-export="true"] .pf-sec.is-editable:hover {
      outline-color: ${rgba(accent, 0.55)} !important;
    }

    [data-portfolio-export="true"] .pf-badge {
      border-color: ${rgba(text, 0.15)} !important;
    }

    [data-portfolio-export="true"] .pf-empty {
      border-color: ${rgba(text, 0.25)} !important;
    }

    [data-portfolio-export="true"] .pf-btn.is-ghost {
      border-color: ${rgba(text, 0.28)} !important;
    }

    [data-portfolio-export="true"] .pf-chip,
    [data-portfolio-export="true"] .pf-tags li {
      border-color: ${rgba(text, 0.14)} !important;
    }

    [data-portfolio-export="true"] .pf-skill-table {
      border-top-color: ${rgba(text, 0.18)} !important;
      border-inline-start-color: ${rgba(text, 0.18)} !important;
    }

    [data-portfolio-export="true"] .pf-skill-table li {
      border-inline-end-color: ${rgba(text, 0.18)} !important;
      border-bottom-color: ${rgba(text, 0.18)} !important;
    }

    [data-portfolio-export="true"] .pf-entries.is-timeline {
      border-inline-start-color: ${rgba(accent, 0.45)} !important;
    }

    [data-portfolio-export="true"] .pf-card {
      border-color: ${rgba(text, 0.12)} !important;
    }

    [data-portfolio-export="true"] .pf-footer {
      border-top-color: ${rgba(text, 0.12)} !important;
    }

    [data-portfolio-export="true"] .pf-editorial .pf-h2 {
      border-bottom-color: ${rgba(text, 0.20)} !important;
    }

    [data-portfolio-export="true"] .pf-freelance .pf-sec-hero {
      background-image: radial-gradient(
        900px 340px at 20% 0%,
        ${rgba(accent, 0.28)},
        transparent
      ) !important;
    }

    [data-portfolio-export="true"] .pf-freelance .pf-card {
      border-color: ${rgba(accent, 0.28)} !important;
    }

    [data-portfolio-export="true"] .pf-graduate .pf-chip {
      background-color: ${`rgb(${mixColors(accent, bg, 0.14).r}, ${mixColors(accent, bg, 0.14).g}, ${mixColors(accent, bg, 0.14).b})`} !important;
    }
  `;

  clonedDocument.head.appendChild(style);
}

export async function downloadPortfolioPdf(portfolioOrMeta = {}) {
  const targetEl = document.querySelector('[data-portfolio-export="true"]');

  if (!targetEl) {
    throw new Error('Portfolio preview is not available to export.');
  }

  const portfolioElement = targetEl.querySelector('.pf') || targetEl;
  const computedStyle = window.getComputedStyle(portfolioElement);

  const textColor = hexToRgb(
    computedStyle.getPropertyValue('--pf-text'),
    { r: 15, g: 23, b: 42 },
  );

  const accentColor = hexToRgb(
    computedStyle.getPropertyValue('--pf-accent'),
    { r: 79, g: 70, b: 229 },
  );

  const backgroundColor = hexToRgb(
    computedStyle.getPropertyValue('--pf-bg'),
    { r: 255, g: 255, b: 255 },
  );

  const canvas = await html2canvas(targetEl, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff',

    onclone: (clonedDocument) => {
      addPdfColorFallbacks(clonedDocument, {
        text: textColor,
        accent: accentColor,
        bg: backgroundColor,
      });
    },
  });

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  const margin = 24;
  const printableWidth = pageWidth - margin * 2;
  const printableHeight = pageHeight - margin * 2;

  const renderedHeight = (canvas.height * printableWidth) / canvas.width;
  const totalPages = Math.max(1, Math.ceil(renderedHeight / printableHeight));

  const imgData = canvas.toDataURL('image/png');

  for (let pageIndex = 0; pageIndex < totalPages; pageIndex += 1) {
    if (pageIndex > 0) pdf.addPage();

    const yOffset = margin - pageIndex * printableHeight;

    pdf.addImage(
      imgData,
      'PNG',
      margin,
      yOffset,
      printableWidth,
      renderedHeight,
    );
  }

  const containerRect = targetEl.getBoundingClientRect();
  const pxToPtX = printableWidth / containerRect.width;
  const pxToPtY = renderedHeight / containerRect.height;

  targetEl.querySelectorAll('a[href]').forEach((link) => {
    const validHref = safeExportUrl(link.href);

    if (!validHref) return;

    const rect = link.getBoundingClientRect();

    const relLeftPx = rect.left - containerRect.left;
    const relTopPx = rect.top - containerRect.top;

    const relTopPt = relTopPx * pxToPtY;

    const targetPageIndex = Math.max(
      0,
      Math.min(totalPages - 1, Math.floor(relTopPt / printableHeight)),
    );

    const pdfX = margin + relLeftPx * pxToPtX;
    const pdfY = margin + relTopPt - targetPageIndex * printableHeight;

    const linkWidthPt = rect.width * pxToPtX;
    const linkHeightPt = rect.height * pxToPtY;

    pdf.setPage(targetPageIndex + 1);

    pdf.link(
      pdfX,
      pdfY,
      linkWidthPt,
      linkHeightPt,
      { url: validHref },
    );
  });

  const rawName = portfolioOrMeta.slug || portfolioOrMeta.title || 'portfolio';

  const filename =
    String(rawName)
      .replace(/[^a-z0-9-_]/gi, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'portfolio';

  pdf.save(`${filename}.pdf`);
}
