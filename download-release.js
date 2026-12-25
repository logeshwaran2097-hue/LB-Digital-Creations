// Review-only release manifest. Set only after an owner-approved public APK upload
// has been independently verified against the signed release (package, version,
// signer and SHA-256). Never substitute a private/internal artifact URL.
// Exact verified local signed artifact metadata; keep publicApproved false
// until publication is authorized and the public asset bytes match this SHA-256.
const LBDC_RELEASE = Object.freeze({
  version: '0.2.18', build: 50, publicApproved: false,
  publicUrl: 'https://github.com/logeshwaran2097-hue/LB-Digital-Creations/releases/download/customer-v0.2.18/LB-Digital-Creations-Build50.apk',
  sha256: '52c8f501c7559ac6f6251a3c49d1ce00f8735e8d02c200e54f13e41c9d46c5c5',
  sizeBytes: 59133003
});
function approvedReleaseUrl(release) {
  if (!release || release.publicApproved !== true || release.version !== '0.2.18' ||
      release.build !== 50 || typeof release.sha256 !== 'string' ||
      !/^[a-f0-9]{64}$/i.test(release.sha256) || !Number.isSafeInteger(release.sizeBytes) || release.sizeBytes <= 0 || typeof release.publicUrl !== 'string') return null;
  try {
    const url = new URL(release.publicUrl);
    if (url.protocol !== 'https:' || url.hostname !== 'github.com' ||
        url.username || url.password || url.port || url.search || url.hash ||
        url.pathname !== '/logeshwaran2097-hue/LB-Digital-Creations/releases/download/customer-v0.2.18/LB-Digital-Creations-Build50.apk') return null;
    return url.href;
  } catch { return null; }
}
function updateReleasePage(doc, release) {
  const url = approvedReleaseUrl(release);
  if (!url) return false;
  const link = doc.getElementById('download-apk');
  link.href = url;
  link.hidden = false;
  doc.getElementById('release-pending').hidden = true;
  doc.getElementById('release-size').textContent = (release.sizeBytes / 1_000_000).toFixed(1) + ' MB';
  doc.getElementById('release-status').textContent = 'Official signed Android release. SHA-256: ' + release.sha256;
  return true;
}
if (typeof document !== 'undefined') updateReleasePage(document, LBDC_RELEASE);
if (typeof module !== 'undefined') module.exports = {LBDC_RELEASE, approvedReleaseUrl, updateReleasePage};
