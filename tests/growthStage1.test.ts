import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const app = readFileSync('App.tsx', 'utf8');

describe('Growth Stage 1: App Store links', () => {
  it('Rate opens the App Store write-review page directly', () => {
    const line = app.split('\n').find((l) => l.includes('const rate ='))!;
    expect(line).toContain("Linking.openURL('https://apps.apple.com/app/id6846736972?action=write-review')");
    expect(line).not.toContain('StoreReview');
  });
  it('the automatic prompt after the first win is unchanged', () => {
    expect(app).toContain("s.status === 'won' && !metaRef.current.rated");
    expect(app).toContain('StoreReview.requestReview()');
  });
  it('shared results carry the App Store link', () => {
    expect(app).toContain("msg + '\\n' + APP_STORE_LINK");
    expect(app).toContain("const APP_STORE_LINK = 'https://apps.apple.com/app/id6846736972';");
  });
  it('contact stays a plain email link for everyone', () => {
    expect(app).toContain("'mailto:' + SUPPORT.email");
  });
});
