import React from 'react';
import {createRoot} from 'react-dom/client';
import './styles.css';

const rootElement=document.getElementById('root');
const root=createRoot(rootElement);
rootElement.innerHTML='<main style="min-height:100vh;display:grid;place-items:center;background:#080d16;color:#a8c9c1;font:12px monospace;letter-spacing:1px">INITIALIZING ETERNALTERA…</main>';

import('./App.jsx')
  .then(({default:App})=>root.render(<React.StrictMode><App/></React.StrictMode>))
  .catch(error=>{
    console.error('Eternaltera failed to initialize:',error);
    const detail=String(error?.stack||error?.message||error);
    const safe=detail.replace(/[&<>"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[char]));
    rootElement.innerHTML='<main style="min-height:100vh;padding:48px;display:grid;place-content:center;gap:16px;background:#080d16;color:#e8edf2;font-family:monospace"><h1 style="font-size:20px">Eternaltera could not initialize</h1><p style="color:#9bb0c1">A startup error was detected. Reload after the issue is corrected.</p><pre style="max-width:900px;white-space:pre-wrap;color:#e5a6a0;border:1px solid #573c40;padding:18px;background:#1a1218">${safe}</pre></main>';
  });
