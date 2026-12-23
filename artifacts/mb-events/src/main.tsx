import { createRoot, hydrateRoot, type RootOptions } from 'react-dom/client';

import App from './App';

import './index.css';

const options: RootOptions = {
  // Keeps caught errors off reportError(), which would raise the dev overlay.
  onCaughtError: (error, errorInfo) => {
    console.error(error, errorInfo.componentStack);
  },
};

const root = document.getElementById('root')!;

// The build writes each page's HTML ahead of time. `pnpm dev` starts empty.
if (root.firstElementChild) hydrateRoot(root, <App />, options);
else createRoot(root, options).render(<App />);
