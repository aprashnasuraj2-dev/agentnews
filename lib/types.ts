export type Language = 'ne' | 'en';
export type Text = Readonly<Record<Language,string>>;
export const categories = ['national','international','tech','market','economy','employment','society','education','health','environment','tourism','sports','entertainment','opinion'] as const;
export type Category = typeof categories[number];
export type ClaimStatus = 'verified'|'unverified'|'disputed'|'opinion';
export type Source = {id:string;outletId:string;headline:Text;frame:Text;publishedAt:string;demo:true};
export type Claim = {id:string;text:Text;status:ClaimStatus;explanation:Text;sourceIds:string[]};
export type Story = {id:string;category:Category;headline:Text;summary:Text;analysis:Text;missing:Text;impact:Text;simple:Text;date:string;readMinutes:number;framing:number;confidence:number;sourcing:number;controversy:number;claims:Claim[];sources:Source[];entities:Text[];demo:true};
export type Outlet = {id:string;name:Text;description:Text;transparency:number;corrections:number;sourcing:number;sensationalism:number;demo:true};
export type Query = {category?:Category;search?:string;outlet?:string;sort?:'latest'|'coverage'|'controversy';page?:number;pageSize?:number;maxFraming?:number;days?:number};
export type Page<T> = {items:T[];total:number;page:number;pageSize:number;pages:number};
export type Resource<T> = {status:'loading'}|{status:'success';data:T}|{status:'empty'}|{status:'error';message:string}|{status:'offline';data?:T};
export type AgentId = 'sankalak'|'vishleshak'|'tathya'|'aalochak'|'byangyakar'|'chitrakar'|'sampadak';
export type AgentState = 'idle'|'working'|'celebrating'|'waiting';
export type AgentEvent = {id:number;at:number;agent:AgentId;message:Text;kind:'collect'|'cluster'|'verify'|'critique'|'satire'|'draw'|'publish';demo:true};
export type Intensity = 'mild'|'medium'|'spicy';
export type FunItem = {id:string;storyId:string;format:'roast'|'reality'|'horoscope'|'bingo';takes:Record<Intensity,Text>;demo:true};
export type Cartoon = {id:string;date:string;storyId:string;title:Text;caption:Text;symbolism:Text;motif:'budget'|'roads'|'internet'|'school'|'water'|'market'|'clinic'|'tourism'|'energy'|'books'|'jobs'|'sport'|'film'|'trade'|'forest';demo:true};
// Interface copy follows the selected locale; authored editorial copy follows its own language.
export const text = (ne:string,en:string):Text=>({ne,en});
export type EditorialText = Text & {readonly contentLanguage:'ne'};
export const editorialText = (ne:string,en=ne):EditorialText=>({ne,en,contentLanguage:'ne'});
export function localizeText(value:Text,locale:Language):string{
  return 'contentLanguage' in value && value.contentLanguage==='ne' ? value.ne : value[locale];
}
