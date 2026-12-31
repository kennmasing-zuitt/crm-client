// The only file of the segments module other modules may import (eslint no-restricted-imports).
// Campaigns pick a segment and preview its audience with these.
export { ruleInputOf } from './lib/rule';
export { fetchSegments, previewSegment, type Segment } from './segments.api';
