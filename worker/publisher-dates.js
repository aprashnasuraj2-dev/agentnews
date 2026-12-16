import NepaliDate from 'nepali-date-converter';
import {decodeXml} from './rss.js';

const months=['बैशाख वैशाख','जेठ जेष्ठ ज्येष्ठ','असार आषाढ','साउन श्रावण','भदौ भाद्र','असोज आश्विन','कात्तिक कार्तिक','मंसिर मङ्सिर मार्ग','पुस पुष पौष','माघ','फागुन फाल्गुन','चैत चैत्र'];
const byline={
 'ujyalo-ne':/<span\b[^>]*class=['"][^'"]*\bdate-line\b[^'"]*['"][^>]*>([\s\S]{1,180}?)<\/span>/iu,
 'ukeraa-ne':/<p\b[^>]*class=['"][^'"]*\bdetail__para-date\b[^'"]*['"][^>]*>([\s\S]{1,280}?)<\/p>/iu
};
export const hasPublisherByline=source=>Object.hasOwn(byline,source?.id);
export function sourceBylineTimestamp(source,html){
 if(!hasPublisherByline(source))return NaN;
 const matched=String(html||'').match(byline[source.id]);
 if(!matched)return NaN;
 const clean=decodeXml(matched[1]).normalize('NFC').replace(/[०-९]/gu,d=>'०१२३४५६७८९'.indexOf(d));
 const date=clean.match(/(?:^|[\s,])([\p{L}\p{M}]+)\s+(\d{1,2})\s*,?\s*(20\d{2})(?:\s*,?\s*[\p{L}\p{M}]+)?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?(?=\D|$)/u);
 if(!date)return NaN;
 const [,name,day,year,h,m,s='0']=date,month=months.findIndex(x=>x.split(' ').includes(name));
 if(month<0||Number(day)<1||Number(day)>32||Number(h)>23||Number(m)>59||Number(s)>59)return NaN;
 try{
  const bs=new NepaliDate(Number(year),month,Number(day)),back=bs.getBS(),ad=bs.getAD();
  if(back.year!==Number(year)||back.month!==month||back.date!==Number(day))return NaN;
  return (Date.UTC(ad.year,ad.month,ad.date,Number(h),Number(m),Number(s))-20_700_000)/1000;
 }catch{return NaN}
}
