import researchData from '../../../../data/research-results.json';

export type ResearchResultsBundle = typeof researchData;

/**
 * Empirical research benchmark portfolio sourced strictly from verified
 * thesis/paper tables in `data/research-results.json` (not live bank telemetry).
 */
export const RESEARCH_RESULTS: ResearchResultsBundle = researchData;
