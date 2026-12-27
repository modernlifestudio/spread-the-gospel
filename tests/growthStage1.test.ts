import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as GR from '../src/ui/growth';

const app = readFileSync('App.tsx', 'utf8');

describe('Growth Stage 1: App Store links', () => {
  it('Rate opens the App Store write-review page directly', () => {
    const line = app.split('\n').find((l) => l.includes('const rate ='))!;
    expect(line).toContain("Linking.openURL('https://apps.apple.com/app/id6846736972?action=write-review')");
    expect(line).not.toContain('StoreReview');
  });
  it('the old first-win prompt (possible in the first session) is replaced by the guarded growth-standard prompt', () => {
    expect(app).not.toContain("s.status === 'won' && !metaRef.current.rated");
    expect(app).toContain('GR.recordReviewRequest(g, Date.now())');
    expect(app).toContain('requestNativeReview()');
  });
  it('shared results carry the App Store link', () => {
    expect(app).toContain('GR.shareMessage(msg, placement)');
    expect(GR.shareMessage('x', 'result')).toContain('https://apps.apple.com/app/id6846736972');
    expect(app).toContain("const APP_STORE_LINK = 'https://apps.apple.com/app/id6846736972';");
  });
  it('contact stays a plain email link for everyone', () => {
    expect(app).toContain("'mailto:' + SUPPORT.email");
  });
});
