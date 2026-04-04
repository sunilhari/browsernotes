import { marked } from 'marked';
import hljs from 'highlight.js';

const renderer = new marked.Renderer();

renderer.code = (code, lang) => {
  let highlighted;
  try {
    highlighted = lang && hljs.getLanguage(lang)
      ? hljs.highlight(code, { language: lang }).value
      : hljs.highlightAuto(code).value;
  } catch {
    highlighted = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  return `<pre><code class="hljs language-${lang || 'text'}">${highlighted}</code></pre>`;
};

renderer.checkbox = checked => {
  return `<input type="checkbox" ${checked ? 'checked' : ''} disabled class="task-checkbox">`;
};

marked.use({ renderer, gfm: true, breaks: true });

export function renderMarkdown(src) {
  return marked.parse(src || '');
}
