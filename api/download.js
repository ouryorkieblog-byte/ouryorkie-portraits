import { toPath, toUrl } from '../lib/photos.js';

export default async function handler(req, res) {
  const path = toPath(req.query.url);
  if (!path) return res.status(400).json({ error: 'Invalid URL' });
  const filename = String(req.query.filename || '').replace(/[^A-Za-z0-9._-]/g, '') || 'yorkie-portrait.jpg';

  try {
    const response = await fetch(toUrl(path), { redirect: 'error' });
    if (!response.ok) throw new Error('Status ' + response.status);
    const file = Buffer.from(await response.arrayBuffer());
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', file.length);
    res.send(file);
  } catch (err) {
    console.error('Download error:', err.message);
    res.status(500).json({ error: 'Download failed' });
  }
}
