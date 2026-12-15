export type Job =
  | {type:'tick';scheduledAt:number}
  | {type:'ingest';sourceId?:string}
  | {type:'catalog_refresh'}
  | {type:'qualify_route';platform:string;model:string;checkTools?:boolean}
  | {type:'research_probe';query?:string}
  | {type:'snapshot_rebuild';full?:boolean}
  | {type:'analyze';articleId:string}
  | {type:'poem';date?:string}
  | {type:'satire';storyId?:string}
  | {type:'cleanup'};

export interface EditorialStory {
  headline_ne:string;
  summary_ne:string;
  analysis_ne:string;
  missing_ne:string;
  impact_ne:string;
  simple_ne:string;
  entities_ne:string[];
  source_headlines_ne:Array<{article_id:string;headline_ne:string}>;
  category:'national'|'international'|'politics'|'tech'|'market'|'economy'|'employment'|'society'|'education'|'health'|'environment'|'tourism'|'sports'|'entertainment'|'opinion';
  confidence:number;
  framing_score:number;
  claims:Array<{text_ne:string;status:'supported'|'uncertain'|'disputed'|'opinion';explanation_ne:string;confidence:number}>;
}
export interface PoemOutput {
  title_ne:string;
  lines_ne:string[];
  theme:'loss'|'hope'|'migration'|'power'|'nature'|'justice'|'belonging';
  mood:'reflective'|'tender'|'solemn'|'resilient';
  inspiration_ne:string;
  poet_note_ne:string;
}
