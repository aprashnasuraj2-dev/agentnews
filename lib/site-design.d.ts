import type { SiteDesign } from './types';
export const SITE_DESIGN_KEY: string;
export const DESIGN_BLOCKS: readonly string[];
export const BASE_DESIGN: Readonly<SiteDesign>;
export function validateSiteDesign(value: unknown): SiteDesign;
export function publicSiteDesign(version: unknown, now?: number): SiteDesign | null;
