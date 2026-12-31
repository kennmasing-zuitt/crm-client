// The only file of the companies module other modules may import (eslint no-restricted-imports).
export { default as CompanyChip } from './components/CompanyChip.vue';
export { default as CompanyCard } from './components/CompanyCard.vue';
// Record-page and list helpers shared with contacts (contacts depends on companies, plan C §1;
// never the other way round).
export { default as RecordActions } from './components/RecordActions.vue';
export { default as CursorPager } from './components/CursorPager.vue';
export { useCursorList } from './lib/useCursorList';
export { useComposer, isComposeKind, type ComposeKind } from './lib/useComposer';
export { formatPhone, placeOf } from './lib/format';
export { rangeOf } from './lib/views';
export { fetchCompany, type Company } from './companies.api';
