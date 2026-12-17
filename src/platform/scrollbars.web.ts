// Apply browser-only styles without affecting the native iOS bundle.
if (typeof document !== 'undefined' && !document.getElementById('tymfelt-scrollbars')) {
  const style = document.createElement('style');
  style.id = 'tymfelt-scrollbars';
  style.textContent = `/* Keep scrollable sheets, pages, and text fields on their own dark surface. */
* {
  scrollbar-width: thin;
  scrollbar-color: #49443e transparent;
}

/* Fallback for browsers using WebKit scrollbar styling. */
*::-webkit-scrollbar {
  width: 8px;
  height: 8px;
  background: transparent;
}

*::-webkit-scrollbar-track,
*::-webkit-scrollbar-corner {
  background: transparent;
}

*::-webkit-scrollbar-thumb {
  background-color: #49443e;
  border: 2px solid transparent;
  background-clip: padding-box;
  border-radius: 8px;
}

*::-webkit-scrollbar-thumb:hover {
  background-color: #6b655c;
}
`;
  document.head.appendChild(style);
}

export {};
