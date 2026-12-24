// 24x24 line icons (inner SVG markup) for the directory. An app uses its own icon if listed, otherwise its category's.
const byCategory = {
  'image-processing': '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m4 18 5-5 3 3 4-5 5 6"/>',
  'video-processing': '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 11 6-3v8l-6-3"/>',
  'audio-processing': '<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10v4"/>',
  'pdf-documents': '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h4"/>',
  education: '<path d="m2 9 10-5 10 5-10 5zM6 11.500V16c3 3 9 3 12 0v-4.5"/>',
  'academic-research': '<path d="M9 3h6M10 3v6L5 19a1.5 1.5 0 0 0 1.4 2h11.200a1.5 1.5 0 0 0 1.4-2L14 9V3M8 15h8"/>',
  productivity: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="m8 12 3 3 5-6"/>',
  'file-management': '<path d="M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  'developer-tools': '<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
  'data-science': '<path d="M4 4v16h16M8 16v-4M12 16V8M16 16v-6"/>',
  engineering: '<path d="M4 20 4 6l14 14zM8 16v-1.500L9.5 16z"/>',
  business: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3M3 13h18"/>',
  'personal-finance': '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h3"/>',
  'privacy-security': '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  accessibility: '<circle cx="12" cy="4.5" r="1.5"/><path d="M5 9l7 1 7-1M12 10v4M8 21l4-7 4 7"/>',
  'system-utilities': '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  communication: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>',
  'creative-design': '<path d="m4 20 1-5L16 4l4 4L9 19zM13 7l4 4"/>',
  'everyday-utilities': '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><path d="M16.5 13v7M13 16.500h7"/>',
};
const byApp = {
  'bulk-image-resizer': '<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>',
  'passport-photo-generator': '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7.5 18c.8-2.5 2.5-3.5 4.5-3.500s3.7 1 4.5 3.5"/>',
  'background-remover': '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M8 7.5 20 18M8 16.5 20 6"/>',
  'id-card-maker': '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.500" cy="10.500" r="2"/><path d="M5.500 16c.4-1.800 1.500-2.600 3-2.600s2.600.8 3 2.600M14.500 10h3.500M14.500 14h3.500"/>',
  'certificate-maker': '<path d="M12 17H4.500a1.500 1.500 0 0 1-1.500-1.500v-10A1.500 1.500 0 0 1 4.500 4h15A1.500 1.500 0 0 1 21 5.500V10"/><path d="M7 8.500h8M7 12h4"/><circle cx="17" cy="14.500" r="3"/><path d="M15.200 17v4l1.800-1.200 1.800 1.200v-4"/>',
  'qr-code-maker': '<rect x="3.500" y="3.500" width="6.500" height="6.500" rx="1.200"/><rect x="14" y="3.500" width="6.500" height="6.500" rx="1.200"/><rect x="3.500" y="14" width="6.500" height="6.500" rx="1.200"/><path d="M14 14h2.500v2.500M20.500 14v2.500M14 20.500h2.500M20.500 20.500h-.010"/>',
  'document-scanner': '<path d="M4 8V5.500A1.500 1.500 0 0 1 5.500 4H8M16 4h2.500A1.500 1.500 0 0 1 20 5.500V8M20 16v2.500a1.500 1.500 0 0 1-1.500 1.500H16M8 20H5.500A1.500 1.500 0 0 1 4 18.500V16"/><path d="M8.500 7.500h7v9h-7zM2.500 12h19"/>',
  'pdf-form-filler': '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/><path d="M7.500 8h4M7.500 12h3"/><path d="M11.500 15.500l.8-3.300L19.500 5a1.700 1.700 0 0 1 2.400 2.400l-7.200 7.200z"/>',
  'gpa-calculator': '<path d="M2.500 9 12 4.500 21.500 9 12 13.500z"/><path d="M6.500 11v5c3 2.500 8 2.500 11 0v-5M21.500 9v5"/>',
  'cv-builder': '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="9" cy="8.500" r="1.800"/><path d="M13 7.500h4M13 10h4M7.500 14h9M7.500 17h6"/>',
  'invoice-maker': '<path d="M5 3h14v18l-2.300-1.500L14.300 21 12 19.500 9.700 21l-2.400-1.500L5 21z"/><path d="M9 8h6M9 12h6"/>',
  'file-converter': '<path d="M4 9h15l-4-4M20 15H5l4 4"/>',
  'screen-recorder': '<rect x="3" y="4" width="18" height="13" rx="2"/><circle cx="12" cy="10.5" r="2.5"/><path d="M8 21h8"/>',
};
export const iconFor = (slug, category) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${byApp[slug] || byCategory[category] || byCategory['everyday-utilities']}</svg>`;
