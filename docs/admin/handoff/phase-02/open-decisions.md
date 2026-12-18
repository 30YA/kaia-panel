# Pending D02 and D15

All rows require Backend approval with the relevant owner, security or platform reviewer. See the [Admin decisions log](../../open-decisions.md).

| ID and question | Current mock | Frontend requirement | Suggested option and Backend decision | Blocking scope |
| --- | --- | --- | --- | --- |
| D02 · Which staff authentication method? | Synthetic identifier and password | A defined sign-in flow and safe failure messages | Choose method, credential policy and enumeration handling. | Login adapter |
| D02 · How are credentials transported? | Tab-scoped synthetic metadata | Credential stays out of UI models and logged data | Review same-origin opaque HttpOnly cookie against token alternatives; approve cookie attributes or token lifecycle. | All authenticated API calls |
| D02 · What are idle/absolute expiry and renewal rules? | Fixed 30 minutes, no renewal | Know when to gate UI and clear cache | Return UTC expiry; approve idle and absolute thresholds and whether renewal exists. | Session lifecycle |
| D02 · What do logout and revocation affect? | Clear current tab | Revoked sessions lose private access | Approve repeated logout, current vs all sessions, and multi-tab/client signaling. | Logout and session cleanup |
| D02 · What origin, CORS and CSRF model applies? | No remote calls | Predictable credential and origin behavior | Prefer same origin if feasible; approve origin checks, CSRF requirements and restricted CORS for split origins. | Deployment integration |
| D15 · Which staff identity fields and account statuses? | Synthetic opaque ID, active or disabled | Staff-only projection with stable identity and active status | Approve projection, when disabling takes effect and response semantics. | Session bootstrap |
| D15 · Are assignments single or multiple, custom or fixed? | Fixed roles, union of recognized grants | Reliable effective permission projection | Approve assignment model, custom roles, direct grants, and any conflict or deny precedence. | Role and permission contract |
| D15 · Which roles and effective permissions apply by resource? | Draft role matrix, no object policy | Authoritative effective codes and consistent denial | Approve role matrix, effective response schema, resource scopes and 403/concealment rules. | Protected operations |
| D15 · How do rights changes propagate or revoke access? | Role fixtures resolve on restore | Old permissions and cached data lose access | Approve revalidation window and immediate revocation where required; coordinate with D02. | Private data and sensitive writes |
