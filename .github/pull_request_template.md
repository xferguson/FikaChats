## Summary

<!-- What does this change do and why? One or two sentences. -->

Closes #

## Red → Green

<!-- List the TDD commit pairs, e.g. `abc123 test: … (red)` → `def456 feat: … (green)` -->

-

## How to see it

<!-- Live after merge at https://xferguson.github.io/FikaChats/ — what to tap/type to see this change. -->

## Approval

- [ ] This task is labelled `needs-approval` (PR stays draft until the user approves). Otherwise it
      auto-merges when `ci` is green.

## Checklist

- [ ] `npm run ci` passes locally
- [ ] Stayed within the task's owned files (or explained why not)
- [ ] Functional core stays pure; no new side effects outside `storage`/`pwa`/UI handlers
- [ ] Swedish content verified against SAOL/svenska.se or marked `uncertain`
