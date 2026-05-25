import MarkdownIt from 'markdown-it';

let mdInstance: MarkdownIt | null = null;

export function useMarkdown() {
  if (!mdInstance) {
    mdInstance = new MarkdownIt({
      html: false,
      linkify: true,
      breaks: true,
      typographer: true,
    });
  }

  function render(text: string): string {
    if (!mdInstance) return text;
    return mdInstance.render(text);
  }

  return {
    render,
  };
}
