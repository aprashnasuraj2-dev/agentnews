export const PUBLIC_ORIGIN:string;export const THUMBNAIL_TOPICS:readonly string[];type PreviewStory={id?:string;category?:string;headline_ne?:string;headline?:{ne:string}};export function socialTopic(story?:PreviewStory):string;export function socialImagePath(story:PreviewStory):string;export function shortStoryPath(story:PreviewStory,lang?:string):string;export function shortStoryUrl(story:PreviewStory,lang?:string):string;

export function normalizeStoryId(id:string):string;
