# Production Launch Checklist

Before launching to real users, make sure to re-enable the following jobs in `.github/workflows/ci.yml` that were disabled to save GitHub Actions minutes during active development:

- [ ] **Test Job**: Re-enable the `test` job (uncomment lines in `ci.yml`). This ensures API and Web linting, type checking, and unit/integration tests are run.
- [ ] **Security Scan Job**: Re-enable the `security-scan` job (uncomment lines in `ci.yml`). This ensures the Trivy vulnerability scanner runs on the filesystem.
- [ ] **Build & Push Dependencies**: Re-add the `needs: [test, security-scan]` requirement to the `build-and-push` job so that images are only built and pushed if tests and security scans pass.

Make sure to delete the TODO block at the top of `.github/workflows/ci.yml` once these are restored.
