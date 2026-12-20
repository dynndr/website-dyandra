(function () {
  'use strict';
  const STORAGE_KEY = 'dyandra_site_content_v1';
  const CHANNEL_NAME = 'dyandra_sync_channel';

  const DEFAULT_CONTENT = {
    updatedAt: null,
    hero: {
      eyebrow: 'ARCHITECT\'S DESK · EDITORIAL',
      title: 'Dyandra’s Journey',
      subtitle: 'Catatan perjalanan, gagasan, dan ruang tumbuh yang dirawat dengan kepala dingin.',
      ctaText: 'Jelajahi Catatan'
    },
    threeTheory: {
      commitment: 'Menyiapkan aplikasi studi ke luar negeri dengan ritme tenang dan terukur.',
      wordOfYear: 'Intentional'
    },
    posts: [],
    wishes: [],
    routes: []
  };

  function readContent() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? Object.assign({}, DEFAULT_CONTENT, JSON.parse(raw)) : structuredClone(DEFAULT_CONTENT);
    } catch {
      return structuredClone(DEFAULT_CONTENT);
    }
  }

  function writeContent(next) {
    const payload = Object.assign({}, DEFAULT_CONTENT, next, { updatedAt: new Date().toISOString() });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: 'content-updated', payload });
      ch.close();
    }
    return payload;
  }

  window.DyandraSync = { STORAGE_KEY, CHANNEL_NAME, DEFAULT_CONTENT, readContent, writeContent };
})();
