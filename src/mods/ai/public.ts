// The only file of the ai module other modules and the app may import.
// AiDraftButton: the ticket reply box (c-service) and email composers; emits `draft` with text.
// AiSummaryPanel: a record's AI summary on request. It is also registered as the record side
// panel "Assistant" (ai.panels.ts): a page that renders <RecordPanels> gets it there, so place
// it directly only on pages that do not.
export { default as AiDraftButton } from './components/AiDraftButton.vue';
export { default as AiKeyDialog } from './components/AiKeyDialog.vue';
export { default as AiSummaryPanel } from './components/AiSummaryPanel.vue';
