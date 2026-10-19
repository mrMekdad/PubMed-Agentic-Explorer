import type { PubMedArticle } from '../types/pubmed';

export function formatAPA(article: PubMedArticle): string {
  const authorNames = article.authors.slice(0, 6).map(a => a.name).join(', ') + 
    (article.authors.length > 6 ? ', et al.' : '');
  const yearStr = article.year ? `(${article.year}). ` : '';
  const titleStr = article.title.endsWith('.') ? `${article.title} ` : `${article.title}. `;
  const journalStr = article.journal ? `${article.journal}. ` : '';
  const doiStr = article.doi ? `https://doi.org/${article.doi}` : `PMID: ${article.pmid}`;

  return `${authorNames ? authorNames + ' ' : ''}${yearStr}${titleStr}${journalStr}${doiStr}`.trim();
}

export function formatAMA(article: PubMedArticle): string {
  const authorNames = article.authors.slice(0, 6).map(a => a.name).join(', ') +
    (article.authors.length > 6 ? ', et al.' : '');
  const titleStr = article.title.endsWith('.') ? `${article.title} ` : `${article.title}. `;
  const journalStr = article.journalAbbr || article.journal || 'PubMed';
  const yearStr = article.year ? `${article.year};` : '';
  const doiStr = article.doi ? ` doi:${article.doi}` : ` PMID:${article.pmid}`;

  return `${authorNames ? authorNames + '. ' : ''}${titleStr}${journalStr}. ${yearStr}${doiStr}`.trim();
}

export function formatBibTeX(article: PubMedArticle): string {
  const citeKey = (article.authors[0]?.name.split(' ')[0] || 'article') + (article.year || '2024') + article.pmid;
  const authorsBib = article.authors.map(a => a.name).join(' and ');
  
  return `@article{${citeKey},
  title = {${article.title.replace(/[{}]/g, '')}},
  author = {${authorsBib}},
  journal = {${article.journal}},
  year = {${article.year || ''}},
  pmid = {${article.pmid}},
  ${article.doi ? `doi = {${article.doi}},` : ''}
  ${article.pmcid ? `pmcid = {${article.pmcid}},` : ''}
  url = {https://pubmed.ncbi.nlm.nih.gov/${article.pmid}/}
}`;
}

export function formatRIS(article: PubMedArticle): string {
  const lines: string[] = [
    'TY  - JOUR',
    `TI  - ${article.title}`,
    ...article.authors.map(a => `AU  - ${a.name}`),
    `JO  - ${article.journal}`,
    `PY  - ${article.year || ''}`,
    `ID  - PMID:${article.pmid}`,
  ];
  if (article.doi) lines.push(`DO  - ${article.doi}`);
  if (article.abstract) lines.push(`AB  - ${article.abstract.replace(/\n+/g, ' ')}`);
  lines.push('ER  - ');
  return lines.join('\n');
}

export function exportArticlesToCSV(articles: PubMedArticle[]): string {
  const headers = ['PMID', 'Pertinence Score', 'Pertinence Tier', 'Evidence Level', 'Study Focus', 'Title', 'Journal', 'Year', 'DOI', 'Authors', 'Free Full Text'];
  const rows = articles.map(a => [
    `"${a.pmid}"`,
    `"${a.pertinenceScore}"`,
    `"${a.pertinenceTier}"`,
    `"${a.evidenceLevel}"`,
    `"${a.studyFocus}"`,
    `"${a.title.replace(/"/g, '""')}"`,
    `"${a.journal.replace(/"/g, '""')}"`,
    `"${a.year}"`,
    `"${a.doi || ''}"`,
    `"${a.authors.map(auth => auth.name).join('; ').replace(/"/g, '""')}"`,
    `"${a.isFreeFullText ? 'Yes' : 'No'}"`
  ]);

  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}

export function exportArticlesToMarkdown(query: string, articles: PubMedArticle[]): string {
  let md = `# PubMed Pertinence Report: ${query}\n`;
  md += `Generated: ${new Date().toLocaleDateString()} | Total Articles Scored: ${articles.length}\n\n`;
  md += `---\n\n`;

  for (const a of articles) {
    md += `### [${a.pertinenceScore}/100] ${a.title}\n`;
    md += `- **Pertinence Tier:** ${a.pertinenceTier.replace('_', ' ').toUpperCase()} | **Evidence:** ${a.evidenceLevel} | **Focus:** ${a.studyFocus}\n`;
    md += `- **Authors:** ${a.authors.map(auth => auth.name).slice(0, 5).join(', ')}${a.authors.length > 5 ? ' et al.' : ''}\n`;
    md += `- **Journal:** *${a.journal}* (${a.year})\n`;
    md += `- **Links:** [PubMed](https://pubmed.ncbi.nlm.nih.gov/${a.pmid}/)${a.doi ? ` | [DOI](https://doi.org/${a.doi})` : ''}${a.pmcid ? ` | [PMC OA Full Text](https://www.ncbi.nlm.nih.gov/pmc/articles/${a.pmcid}/)` : ''}\n\n`;
    md += `> **Abstract:** ${a.abstract.slice(0, 400)}...\n\n`;
    md += `---\n\n`;
  }

  return md;
}
