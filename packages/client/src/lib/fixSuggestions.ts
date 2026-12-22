// The scanner and the web app share one list of fix guides. The file has no
// imports, so it is safe to bundle here.
export { fixGuideFor as getFixSuggestion } from '../../../server/src/standards/fix-guides';
