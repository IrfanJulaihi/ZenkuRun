export function parseActivityVideo(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || url.username || url.password) return null;

    if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(url.hostname)) {
      const id = url.hostname === 'youtu.be'
        ? url.pathname.split('/')[1]
        : url.pathname === '/watch'
          ? url.searchParams.get('v')
          : url.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/)?.[1];
      if (id && /^[\w-]{11}$/.test(id)) {
        return { url: url.href, kind: 'embed', source: `https://www.youtube-nocookie.com/embed/${id}` } as const;
      }
    }

    if (url.hostname === 'drive.google.com') {
      const id = url.pathname.match(/^\/file\/d\/([\w-]+)/)?.[1] ??
        (url.pathname === '/open' ? url.searchParams.get('id') : null);
      if (id && /^[\w-]+$/.test(id)) {
        const preview = new URL(`https://drive.google.com/file/d/${id}/preview`);
        const resourceKey = url.searchParams.get('resourcekey');
        if (resourceKey) preview.searchParams.set('resourcekey', resourceKey);
        return { url: url.href, kind: 'embed', source: preview.href } as const;
      }
    }

    if (/\.(?:mp4|webm|ogv)$/i.test(url.pathname)) {
      return { url: url.href, kind: 'file', source: url.href } as const;
    }

    return { url: url.href, kind: 'link' } as const;
  } catch {
    return null;
  }
}
