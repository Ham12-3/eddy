/**
 * The privacy notice version a student acknowledges (SPEC.md section 4.1). Raise it whenever the
 * notice's meaning changes: everyone is then asked to read and acknowledge it again.
 *
 * 0.x marks a draft: the notices wait for legal review (SPEC.md section 16.2). Keep it in step
 * with `LOCAL_PRIVACY_NOTICE_VERSION` in services/api `routes/me.py`: the desktop app's notice
 * (`content/privacy-local.tsx`) says the data stays on the computer, nothing is typed to the
 * tutor and no AI is involved (ADR-0036).
 */
export const PRIVACY_NOTICE_VERSION = "0.6.0";
