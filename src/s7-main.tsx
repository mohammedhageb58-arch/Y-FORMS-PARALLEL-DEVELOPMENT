import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './modules/s7-design-system/styles/index.css';
import S7App from './modules/s7-design-system/S7App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <S7App />
  </StrictMode>,
);
