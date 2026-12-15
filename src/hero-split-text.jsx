import React from 'react';
import { createRoot } from 'react-dom/client';
import SplitText from './components/SplitText.jsx';

function mountHeroSplitText() {
  const nodes = document.querySelectorAll('[data-camel-split-text]');
  nodes.forEach((node) => {
    const text = node.getAttribute('data-text') || node.textContent || '';
    const className = node.getAttribute('data-class') || 'camel-hero__heading';
    if (!text.trim()) return;

    const root = createRoot(node);
    root.render(
      <SplitText
        text={text}
        tag="h1"
        className={className}
        splitType="words"
        delay={55}
        duration={0.85}
        ease="power3.out"
        from={{ opacity: 0, y: 22 }}
        to={{ opacity: 1, y: 0 }}
        trigger="load"
        textAlign="left"
        mask={true}
        hoverEffect="none"
        loop={false}
      />
    );
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountHeroSplitText, { once: true });
} else {
  mountHeroSplitText();
}
