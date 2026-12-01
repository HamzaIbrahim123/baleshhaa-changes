# Bundle 59 — Production Authentication preparation (not deployed)

Production branch `br-autumn-pond-b92zfumu` was inspected read-only: the existing main auth API and app_users/app_sessions exist; Code Names rooms/words tables and the Code Names Function do not exist yet.

- Existing QA mode remains default and uses its isolated sign-in and member keys. Production URL `?cn=1` fails closed with an unavailable message while CN_PRODUCTION_ENABLED is false.
- Production mode uses the main verified account token and fixed production Code Names endpoint, not the QA endpoint. Login/register return to room setup or restore the existing room. Guest invites carry room code only. Member and pending-create tokens are scoped by mode, account and tab.
- Production function must have CN_ACCOUNT_BOUND_MEMBERS=1 (plus existing CN_ALLOWED_ORIGINS and CN_IP_PEPPER). That enables matching live-account checks on account-bound members' state and all commands; guest capabilities remain separate. No secrets in this bundle.
- Production activation requires approved application of existing migrations 005, 006, 007, 008 in order, verification of the current word bank and role/grants, a correctly bundled production function on the production branch, authenticated smoke tests against the same branch, CORS/credential revocation and multi-room performance re-test. The release flag stays off until then. Never send main sessions to QA or enable the flag against an absent function.
- The new account lookup on every authenticated state request changes workload; Bundle 58 results are not a certification of production capacity after this change.
- QA source tests use mocked sessions/in-memory backend; browser tests use the actual App and Code Names components with simulated API responses and unrelated game module stubs. The CI test-only Vite transform enables the gate solely in its local fixture, not in the delivered source.
- No migration, Function deployment, production data modification, or main repository push is part of this preparation.
