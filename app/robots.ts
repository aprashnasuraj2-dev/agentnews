import type {MetadataRoute} from 'next';
export const dynamic='force-static';
export default function robots():MetadataRoute.Robots{return {rules:{userAgent:'*',allow:'/',disallow:['/api/','/ne/story/story-','/en/story/story-','/ne/literature/kavi-','/en/literature/kavi-']},sitemap:'https://nepaliaiagent.pages.dev/sitemap.xml'}}
