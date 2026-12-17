# Publication checklist

- Generate/preserve merchant license authority privately; publish the matching public build.
- npm ci; npm run verify; install Chromium; npm run test:browser; npm audit.
- Set real HTTPS origin and recompile for absolute SEO/social URLs.
- Publish dist/ only. Check legal links and cancellation email route.
- Confirm beneficiary, fiscal receipt process, scope and support availability.
- Optional cloud: active project, compatibility SQL, auth URLs, production RLS, Edge secrets and live smoke test. Do not advertise it before this.
- Optional international recurring payments: provision actual provider/product, publish its link, disclose processing and test signed provider events. The operator HMAC receiver is not a replacement for PSP signature verification.
- Verify remote CI and require its check before a release tag.
- Validate a sanitized real >50-node workflow when one is available. Current large-fixture evidence is synthetic.
