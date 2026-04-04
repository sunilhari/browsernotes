import { describe, it, expect } from 'vitest';
import { renderMarkdown } from '../lib/markdown.js';

describe('renderMarkdown', () => {
  it('renders headings', () => {
    const html = renderMarkdown('# Hello');
    expect(html).toContain('<h1');
    expect(html).toContain('Hello');
  });

  it('renders bold text', () => {
    const html = renderMarkdown('**bold**');
    expect(html).toContain('<strong>bold</strong>');
  });

  it('renders italic text', () => {
    const html = renderMarkdown('*italic*');
    expect(html).toContain('<em>italic</em>');
  });

  it('renders inline code', () => {
    const html = renderMarkdown('`code`');
    expect(html).toContain('<code>code</code>');
  });

  it('renders fenced code blocks with language class', () => {
    const html = renderMarkdown('```js\nconst x = 1;\n```');
    expect(html).toContain('<pre>');
    expect(html).toContain('language-js');
  });

  it('renders unordered lists', () => {
    const html = renderMarkdown('- item one\n- item two');
    expect(html).toContain('<ul>');
    expect(html).toContain('<li>');
    expect(html).toContain('item one');
  });

  it('renders ordered lists', () => {
    const html = renderMarkdown('1. first\n2. second');
    expect(html).toContain('<ol>');
    expect(html).toContain('first');
  });

  it('renders blockquotes', () => {
    const html = renderMarkdown('> quote text');
    expect(html).toContain('<blockquote>');
    expect(html).toContain('quote text');
  });

  it('renders links', () => {
    const html = renderMarkdown('[label](https://example.com)');
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('label');
  });

  it('renders horizontal rules', () => {
    const html = renderMarkdown('---');
    expect(html).toContain('<hr');
  });

  it('renders GFM tables', () => {
    const html = renderMarkdown('| A | B |\n| --- | --- |\n| 1 | 2 |');
    expect(html).toContain('<table>');
    expect(html).toContain('<th>');
    expect(html).toContain('<td>');
  });

  it('renders task list checkboxes', () => {
    const html = renderMarkdown('- [x] done\n- [ ] todo');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('checked');
  });

  it('returns empty string for empty input', () => {
    expect(renderMarkdown('')).toBe('');
    expect(renderMarkdown(null)).toBe('');
    expect(renderMarkdown(undefined)).toBe('');
  });

  it('does not double-escape HTML entities in code', () => {
    const html = renderMarkdown('`a < b`');
    expect(html).toContain('&lt;');
    // should NOT double-encode to &amp;lt;
    expect(html).not.toContain('&amp;lt;');
  });
});
