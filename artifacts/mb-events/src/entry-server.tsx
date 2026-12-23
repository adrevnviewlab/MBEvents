import { renderToString } from 'react-dom/server';

import App from './App';
import { SITE_URL } from '@/lib/content';
import { notFoundPage, pages } from '@/lib/pages';
import { headHtml } from '@/lib/seo';

export { SITE_URL, notFoundPage, pages, headHtml };

export function render(path: string) {
  return renderToString(<App ssrPath={path} />);
}
