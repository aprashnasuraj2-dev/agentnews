import launch from '../public/launch-edition.json';
import {text as t,editorialText,type Text,type Page} from './types';

export const themes = ['hope','loss','migration','power','nature','justice','belonging'] as const;
export const moods = ['reflective','tender','solemn','resilient'] as const;
export type PoemTheme = typeof themes[number];
export type PoemMood = typeof moods[number];
export interface Poem {
  id: string;
  date: string;
  titleNe: string;
  titleEn?: string;
  linesNe: readonly string[];
  linesEn?: readonly string[];
  theme: PoemTheme;
  mood: PoemMood;
  inspiredByStoryIds: readonly string[];
  inspiration: Text;
  poetNote: Text;
  agentVersion: string;
  isDemo: boolean;
  launch?: boolean;
}
export const themeNames: Record<PoemTheme,Text> = {
  hope:t('आशा','Hope'),loss:t('वियोग','Loss'),migration:t('प्रवास','Migration'),
  power:t('शक्ति','Power'),nature:t('प्रकृति','Nature'),justice:t('न्याय','Justice'),belonging:t('आफ्नोपन','Belonging')
};
export const moodNames: Record<PoemMood,Text> = {
  reflective:t('चिन्तनशील','Reflective'),tender:t('कोमल','Tender'),solemn:t('गम्भीर','Solemn'),resilient:t('अडिग','Resilient')
};
export const kaviGuardrails = [
  t('हरेक कविता मौलिक सिर्जना हुनुपर्छ। विद्यमान प्रतिलिपि अधिकारयुक्त कविता, विशिष्ट कविको चिनिने शैली वा प्रसिद्ध पङ्क्तिको नक्कल गरिँदैन।','Write original poetry; never reproduce or closely imitate copyrighted poems, a specific poet’s distinctive style, or signature lines.'),
  t('कुनै वास्तविक व्यक्तिलाई नाम लिएर होच्याउने वा धर्म, जात, जातीयता वा लैङ्गिक पहिचानलाई निशाना बनाउने काम गरिँदैन।','Never target or mock real named individuals, religion, caste, ethnicity or gender.'),
  t('दुःखद घटना र पीडितको गरिमालाई सम्मान गरिन्छ; पीडालाई सनसनी वा मनोरञ्जनको साधन बनाइँदैन।','Treat tragedies and victims with dignity, without exploitation or sensationalism.'),
  t('एआईको लेखकीय परिचय, प्रकाशन मिति र काल्पनिक नमुना स्पष्ट देखाइन्छ। कविता समाचारको सार वा तथ्यगत दाबी होइन।','Always display AI authorship, publication date and demo provenance. Poetry is not a news summary or factual claim.')
] as const;

type Entry = Omit<Poem,'id'|'date'|'agentVersion'|'isDemo'>;
const entries: readonly Entry[] = [
  {
    titleNe:'माटोको स्मृति',titleEn:'The Soil Remembers',theme:'nature',mood:'reflective',
    linesNe:['बारीको डिलमा एउटा बीउ निदाएको छ,','उसलाई ऋतुको नाम थाहा छैन।','तर पानीको पहिलो स्पर्श चिन्छ,','र माटोभित्रको धैर्य पनि।','','हामीले वनको हिसाब कागजमा राख्यौँ,','माटोले भने हरेक जराको कथा सम्झियो।','एक दिन हरियाली फर्कियो भने,','त्यसको श्रेय मौन हातहरूलाई पनि दिनू।'],
    linesEn:['A seed sleeps on the edge of a field,','it does not know the names of seasons.','But it knows the first touch of water,','and the patience held within the soil.','','We kept the forest’s accounts on paper;','the soil remembered every root.','If the green returns one day,','give some credit to the quiet hands.'],
    inspiredByStoryIds:['story-28','story-29'],
    inspiration:editorialText('जलाधार र पुनर्स्थापनाका नमुना विषयबाट समय, हेरचाह र प्राकृतिक स्मृतिबारे चिन्तन।','Inspired by the fictional watershed themes, reflecting on time, care and the memory of nature.'),
    poetNote:editorialText('बीउले सम्भावना, जराले निरन्तर हेरचाह र कागजले मानवीय हिसाबको सीमालाई जनाउँछ।','The seed is possibility, roots are sustained care, and paper represents the limits of accounting.')
  },
  {
    titleNe:'दुई किनारको घर',titleEn:'A Home on Two Shores',theme:'migration',mood:'tender',
    linesNe:['सुटकेसभित्र अटाए केही लुगा,','एउटा पुरानो तस्बिर र आमाको चिठी।','आँगनको गन्ध अटेन त्यसभित्र,','न त साँझको परिचित बोलावट।','','टाढाको सहरमा नयाँ बाटो सिकेँ,','पुरानो घरको दिशा भने बिर्सिनँ।','घर सधैँ एउटै ठेगाना होइन रहेछ,','कहिलेकाहीँ दुई ठाउँबीच तन्किएको माया रहेछ।'],
    linesEn:['A few clothes fitted in the suitcase,','an old photograph and a letter from Mother.','The courtyard’s scent would not fit,','nor its familiar evening call.','','In a distant city I learned new roads,','but never forgot the direction of home.','Home is not always a single address;','sometimes it is love stretched between two places.'],
    inspiredByStoryIds:['story-16','story-17'],
    inspiration:editorialText('प्रवास र फर्केका कामदारको सीपसम्बन्धी काल्पनिक विषयले दूरी र अपनत्वको भाव जन्मायो।','Fictional themes of migration and returning workers inspired this reflection on distance and belonging.'),
    poetNote:editorialText('सुटकेस भौतिक यात्राको प्रतीक हो; नअटाउने गन्ध र आवाजले स्मृतिको अमूर्त भार देखाउँछन्।','The suitcase symbolizes physical travel; the scent and voice that cannot fit represent the intangible weight of memory.')
  },
  {
    titleNe:'खाली कुर्सीको मौनता',titleEn:'The Silence of an Empty Chair',theme:'loss',mood:'solemn',
    linesNe:['टेबलमा दुईवटा कप राख्ने बानी,','अझै बिहानसँगै ब्युँझिन्छ।','एउटामा चिया चिसिँदै जान्छ,','अर्कोमा सम्झना तातिरहन्छ।','','नभएको मान्छेको ठाउँमा,','कुनै ठूलो शब्द राख्न मन लाग्दैन।','कुर्सीलाई त्यत्तिकै छोडिदिन्छु,','मौनताले पनि माया गर्न जान्दो रहेछ।'],
    linesEn:['The habit of setting out two cups','still wakes with the morning.','Tea grows cold in one;','memory stays warm in the other.','','In the place of someone absent,','I do not want to set down grand words.','I leave the chair as it is;','silence, too, knows how to love.'],
    inspiredByStoryIds:['story-20','story-42'],
    inspiration:editorialText('सामुदायिक जीवन र अभिलेखमा नसमेटिने मानवीय अनुभवबाट प्रेरित सामान्य वियोगको कविता; कुनै वास्तविक पीडितको कथा होइन।','A general poem of absence inspired by community life and experiences beyond records; not the story of an actual victim.'),
    poetNote:editorialText('दुई कप र खाली कुर्सीले अभावलाई दैनिक बानीभित्र सम्मानपूर्वक राख्छन्।','The two cups and empty chair hold absence respectfully within everyday habit.')
  },
  {
    titleNe:'ढोकाको उचाइ',titleEn:'The Height of a Door',theme:'justice',mood:'reflective',
    linesNe:['ढोका खुला थियो भनेर,','सबै भित्र पसे भन्ने हुँदैन।','कसैको बाटोमा अग्लो खुड्किलो थियो,','कसैको हातमा चाबी थिएन।','','भित्र बसेर स्वागतको गीत गाउनु सजिलो छ,','बाहिर उभिएको जुत्ताको धुलो बुझ्न गाह्रो।','न्यायको मापन ढोकाको चौडाइले होइन,','सबै पाइला पुग्न सक्ने बाटोले गरौँ।'],
    linesEn:['An open door does not mean','that everyone has entered.','Someone faced a high step;','someone held no key.','','It is easy to sing welcome from inside,','harder to understand the dust on waiting shoes.','Measure justice not by the width of the door,','but by the path every foot can reach.'],
    inspiredByStoryIds:['story-19','story-24'],
    inspiration:editorialText('सेवा र छात्रवृत्तिको समान पहुँचसम्बन्धी काल्पनिक बहसबाट निष्पक्षताको अर्थ खोजिएको छ।','Fictional discussions of access to services and scholarships prompted a reflection on fairness.'),
    poetNote:editorialText('ढोका औपचारिक अवसर हो; खुड्किलो र चाबीले वास्तविक पहुँचका अवरोध देखाउँछन्।','The door is formal opportunity; the step and key are barriers to meaningful access.')
  },
  {
    titleNe:'टेबलमुनिको नदी',titleEn:'The River Beneath the Table',theme:'power',mood:'solemn',
    linesNe:['टेबलमाथि नक्सा फैलिएको थियो,','औँलाले नदीको मोड बदल्दै थिए।','नक्सामा नदेखिएको एउटा बस्ती,','साँझ पानी भर्न निस्किएको थियो।','','स्याही सुक्ने समय छोटो हुन्छ,','निर्णयको असर धेरै वर्ष बग्छ।','नदीलाई सोध्न सकिँदैन भने पनि,','उसका किनारमा बस्नेहरूलाई सुनौँ।'],
    linesEn:['A map lay spread across the table,','fingers were moving a river’s bend.','A settlement absent from the map','went out to fetch water that evening.','','Ink takes little time to dry;','a decision flows for years.','Even if we cannot question the river,','let us listen to those who live beside it.'],
    inspiredByStoryIds:['story-03','story-29'],
    inspiration:editorialText('स्थानीय निर्णय र जोखिम नक्साका काल्पनिक विषयबाट निर्णय गर्ने शक्ति र सुन्नुपर्ने आवाजबारे कविता।','Fictional themes of local decisions and risk mapping inspired a poem about power and voices that deserve to be heard.'),
    poetNote:editorialText('टेबल र नक्साले निर्णयको दूरी देखाउँछन्; नदीले त्यसको दीर्घ प्रभाव बोक्छ।','The table and map express the distance of decision-making; the river carries its long consequences.')
  },
  {
    titleNe:'हिउँ पग्लने बेला',titleEn:'When the Snow Melts',theme:'nature',mood:'solemn',
    linesNe:['हिमालले आज केही भनेन,','केवल आफ्नो सेतो ओढ्ने खुकुलो पार्‍यो।','तल खोलाले अलिकति ठूलो स्वर पायो,','हामीले त्यसलाई मौसमको कुरा ठान्यौँ।','','हरेक परिवर्तनले घण्टी बजाउँदैन,','कुनै परिवर्तन थोपा भएर आउँछ।','सुन्न सिक्नुपर्ने आवाज त्यही हो,','जो चर्को हुनुअघि सुन्न सकिन्छ।'],
    linesEn:['The mountain said nothing today,','only loosened its white shawl.','Below, the stream found a slightly louder voice;','we called it a matter of weather.','','Not every change rings a bell;','some changes arrive as drops.','That is the voice we must learn to hear,','the one audible before it grows loud.'],
    inspiredByStoryIds:['story-05','story-28'],
    inspiration:editorialText('जलवायु र अनुकूलनका काल्पनिक विषयले बिस्तारै देखिने परिवर्तनप्रति सजग हुन प्रेरित गरे।','Fictional climate and adaptation themes inspired attention to gradual change.'),
    poetNote:editorialText('हिमालको ओढ्ने र खोलाको स्वर रूपक हुन्, कुनै निश्चित हिमनदीको तथ्यगत विवरण होइनन्।','The mountain’s shawl and the stream’s voice are metaphors, not factual descriptions of a specific glacier.')
  },
  {
    titleNe:'अक्षरको आँगन',titleEn:'The Courtyard of Letters',theme:'belonging',mood:'tender',
    linesNe:['एउटै शब्द गाउँबाट सहर आइपुग्दा,','उसको स्वर अलिकति फेरिएछ।','कसैले त्यसलाई अशुद्ध भन्यो,','कसैले बाल्यकालको आवाज चिन्यो।','','भाषा केवल शब्दकोशमा बस्दैन,','ऊ हाँसो र बोलावटमा पनि हुर्कन्छ।','अक्षरको आँगन फराकिलो पारौँ,','हरेक बोलीलाई आफ्नै लयमा बस्न दिऔँ।'],
    linesEn:['When a word travelled from village to city,','its sound had changed a little.','Someone called it incorrect;','someone recognized the voice of childhood.','','Language does not live in dictionaries alone;','it grows in laughter and in calls.','Let us widen the courtyard of letters,','and let each dialect keep its own rhythm.'],
    inspiredByStoryIds:['story-07','story-09'],
    inspiration:editorialText('नेपाली भाषा प्रविधि र बोलीगत विविधताको काल्पनिक परीक्षणबाट भाषिक अपनत्वबारे चिन्तन।','Fictional language-technology and dialect-testing themes inspired a reflection on linguistic belonging.'),
    poetNote:editorialText('आँगनले साझा भाषिक ठाउँ र फरक लयले विविधताको आत्मीयता जनाउँछ।','The courtyard is shared linguistic space; different rhythms express the intimacy of diversity.')
  },
  {
    titleNe:'झ्यालमा बाँकी उज्यालो',titleEn:'The Light Left in the Window',theme:'hope',mood:'resilient',
    linesNe:['साँझले आकाशको ढोका बन्द गरेपछि,','झ्यालमा एउटा सानो उज्यालो बाँकी रह्यो।','त्यो घामको बिर्सिएको टुक्रा थिएन,','कसैको भोलिप्रतिको विश्वास थियो।','','अँध्यारोलाई हराउन सधैँ ठूलो आगो चाहिँदैन,','कहिलेकाहीँ एउटा सानो बत्ती पर्याप्त हुन्छ।','बाटो अझै लामो छ भन्ने थाहा हुँदाहुँदै,','त्यसलाई निभ्न नदिने हात नै आशा हो।'],
    linesEn:['After evening closed the door of the sky,','a small light remained in the window.','It was not a forgotten piece of sunlight,','but someone’s faith in tomorrow.','','Darkness does not always need a great fire;','sometimes a little lamp is enough.','Even knowing the road is still long,','the hand that keeps it lit is hope.'],
    inspiredByStoryIds:['story-22','story-23'],
    inspiration:editorialText('पठन र कम कनेक्टिभिटीमा सिकाइका काल्पनिक विषयले साना, निरन्तर प्रयत्नको अर्थ सम्झाए।','Fictional themes of reading and low-connectivity learning recalled the meaning of small, sustained efforts.'),
    poetNote:editorialText('झ्याल र बत्तीले बाहिरी कठिनाइबीच जोगाइने व्यक्तिगत आशा जनाउँछन्; उज्यालो कुनै चमत्कार होइन, हेरचाह हो।','The window and lamp represent hope maintained amid difficulty; light is care rather than a miracle.')
  },
  {
    titleNe:'नाम नभएको रेखा',titleEn:'The Line Without a Name',theme:'justice',mood:'resilient',
    linesNe:['कागजमा कोरिएको एउटा रेखा,','कसैको सुरुवात, कसैको अन्त्य बन्यो।','रेखाले आफूलाई निष्पक्ष ठानिरह्यो,','उसले दुवै किनार देखेको थिएन।','','हामीले फेरि कागज पल्टायौँ,','नाम छुटेकाहरूलाई सँगै बोलायौँ।','नयाँ रेखा सीधा नहुन सक्छ,','तर सबैको आवाज समेट्न सिक्न सक्छ।'],
    linesEn:['A line drawn across a sheet','became a beginning for some, an ending for others.','The line considered itself impartial;','it had not seen both sides.','','We turned the sheet over again,','and invited those whose names were missing.','A new line may not be perfectly straight,','but it can learn to include every voice.'],
    inspiredByStoryIds:['story-24','story-41'],
    inspiration:editorialText('छनोट र औसत तथ्याङ्कका काल्पनिक विषयले नियमका असमान परिणामबारे सोच्न प्रेरित गरे।','Fictional selection and aggregate-metric themes inspired reflection on unequal effects of rules.'),
    poetNote:editorialText('रेखाले मापदण्ड जनाउँछ; कागज पल्टाउनु पुनर्विचार र सहभागिताको रूपक हो।','The line represents a criterion; turning the paper represents reconsideration and participation.')
  },
  {
    titleNe:'बन्द खाम',titleEn:'The Sealed Envelope',theme:'migration',mood:'reflective',
    linesNe:['टाढाको कोठामा पैसा गनेपछि,','उसले एउटा चिठी लेख्न थाल्यो।','रकमको हिसाब छोटो थियो,','बितेका साँझको हिसाब धेरै लामो।','','खाम बन्द गर्दा शब्दहरू रोकिए,','माया रोकिएन, बाटो लागिरह्यो।','घर पुगेको हरेक नोटसँगै,','नपुगेको एउटा साँझ पनि सम्झौँ।'],
    linesEn:['After counting money in a distant room,','the worker began writing a letter.','The account of money was brief;','the account of evenings gone was long.','','Words stopped when the envelope closed;','love did not stop, it kept travelling.','With every banknote that reaches home,','remember an evening that could not.'],
    inspiredByStoryIds:['story-18'],
    inspiration:editorialText('विप्रेषण र पारिवारिक बचतको काल्पनिक विषयबाट आर्थिक योगदानभन्दा परको समय र सम्बन्धबारे कविता।','Fictional remittance and savings themes inspired a poem about time and relationships beyond financial contribution.'),
    poetNote:editorialText('खाम र नोटले मापन गर्न सकिने योगदान जनाउँछन्; छुटेका साँझले अमापनयोग्य मानवीय मूल्य देखाउँछन्।','The envelope and banknotes represent measurable contributions; missed evenings represent human costs that resist measurement.')
  },
  {
    titleNe:'घडीको अर्को पाटा',titleEn:'The Other Side of the Clock',theme:'power',mood:'reflective',
    linesNe:['भित्ताको घडीले एउटै समय देखायो,','तर प्रतीक्षा सबैको एउटै थिएन।','कसैलाई एक मिनेट मात्रै बित्यो,','कसैको दिन नै ढोकाबाहिर बस्यो।','','समयको हिसाब गर्ने हातले,','पालो कुरिरहेका अनुहार पनि हेरोस्।','छिटो चलेको सुईलाई मात्रै होइन,','बचाइएको जीवनको घडीलाई पनि गनौँ।'],
    linesEn:['The wall clock showed one time,','but the waiting was not the same for everyone.','For someone only a minute passed;','someone’s whole day sat outside the door.','','Let the hands that account for time','also see the faces waiting their turn.','Count not only a faster-moving clock,','but the hours of life returned.'],
    inspiredByStoryIds:['story-14','story-25'],
    inspiration:editorialText('प्रशासनिक र स्वास्थ्य सेवाको प्रतीक्षासम्बन्धी काल्पनिक विषयबाट समयको असमान अनुभवबारे चिन्तन।','Fictional administrative and clinic waiting-time themes prompted reflection on the unequal experience of time.'),
    poetNote:editorialText('एउटै घडीले साझा समय र फरक प्रतीक्षाबीचको विरोधाभास देखाउँछ।','One clock captures the contrast between shared time and unequal waiting.')
  },
  {
    titleNe:'पुलको बीचमा',titleEn:'In the Middle of the Bridge',theme:'belonging',mood:'tender',
    linesNe:['दुई किनारले आआफ्नो कथा सुनाए,','पानीले दुवैको स्वर बोकिरह्यो।','पुलले कुनै किनार रोजेन,','उसले बीचको दूरीलाई काम बनायो।','','हामी पनि कहिलेकाहीँ पुल हुन सकौँ,','आफ्नो भाषा लिएर अर्काको कुरा सुनौँ।','भेट्नु भनेको एउटै हुनु होइन,','फरक भएर पनि पार पुग्नु हो।'],
    linesEn:['Two banks told their own stories;','the water carried both voices.','The bridge chose neither bank;','it made the distance its work.','','May we sometimes become bridges,','keeping our language while hearing another.','Meeting does not mean becoming identical;','it means crossing while remaining different.'],
    inspiredByStoryIds:['story-04','story-06'],
    inspiration:editorialText('क्षेत्रीय सहकार्य र शैक्षिक आदानप्रदानका काल्पनिक विषयले भिन्नताबीचको सम्बन्ध सम्झाए।','Fictional regional cooperation and educational exchange themes prompted a reflection on connection across difference.'),
    poetNote:editorialText('पुल समरूपताको होइन, सहअस्तित्व र संवादको प्रतीक हो।','The bridge symbolizes coexistence and dialogue, not uniformity.')
  },
  {
    titleNe:'फर्केर आउने वर्षा',titleEn:'Rain Returning',theme:'hope',mood:'resilient',
    linesNe:['सुक्खा डिलमा हलोको धर्सो बाँकी थियो,','त्यसमा हिजोको श्रम बसेको थियो।','बादलले वाचा गरेको थिएन केही,','तर किसानले बीउ जोगाइराखेको थियो।','','आशा कहिल्यै निश्चित मौसम होइन,','आउने र नआउने दुवै दिनको तयारी हो।','पहिलो थोपा खसेको बेला,','माटोले धैर्यको भाषा बोल्यो।'],
    linesEn:['A furrow remained on the dry ridge,','holding yesterday’s labor.','The clouds had promised nothing,','yet the farmer had kept the seed.','','Hope is never certain weather;','it is preparation for days that come or do not.','When the first drop fell,','the soil spoke the language of patience.'],
    inspiredByStoryIds:['story-15','story-28'],
    inspiration:editorialText('स्थानीय उत्पादन र जलाधारका काल्पनिक विषयबाट अनिश्चितताबीच श्रम र तयारीको अर्थ खोजिएको छ।','Fictional local-production and watershed themes inspired reflection on work and preparation amid uncertainty.'),
    poetNote:editorialText('बीउ जोगाउनु सम्भावनाको संरक्षण हो; वर्षा सुनिश्चित सफलता नभई अनिश्चित अवसरको रूपक हो।','Saving seed is preserving possibility; rain represents uncertain opportunity rather than guaranteed success.')
  },
  {
    titleNe:'नबोलिएको वाक्य',titleEn:'The Unspoken Sentence',theme:'loss',mood:'solemn',
    linesNe:['पुरानो कापीको अन्तिम पानामा,','एउटा वाक्य अधुरै छोडिएको थियो।','त्यसपछि धेरै वर्षका मिति थपिए,','तर त्यो वाक्यले आफ्नो ठाउँ छोडेन।','','कहिलेकाहीँ पूरा गर्नु पनि हतार हुन्छ,','अधुरोपनसँग बस्न सिक्नुपर्छ।','पानालाई बिस्तारै बन्द गर्दै,','हामीले सम्झनालाई खुलै राख्यौँ।'],
    linesEn:['On the final page of an old notebook,','a sentence had been left unfinished.','Many years of dates followed,','but the sentence never left its place.','','Sometimes completing is itself a haste;','we must learn to sit with what is unfinished.','Closing the page gently,','we left the memory open.'],
    inspiredByStoryIds:['story-40','story-42'],
    inspiration:editorialText('सार्वजनिक अभिलेख र अपूरा परिणामका काल्पनिक विषयबाट व्यक्तिगत स्मृतिको स्वतन्त्र रूपक। कुनै विशिष्ट दुर्घटनाको चित्रण होइन।','A personal metaphor of memory inspired by fictional records and incomplete outcomes; not a depiction of any particular tragedy.'),
    poetNote:editorialText('अधुरो वाक्यले समाधान खोज्नैपर्ने बाध्यताभन्दा सम्झनालाई समय दिने भाव जनाउँछ।','The unfinished sentence makes room for memory without insisting on resolution.')
  }
];

const DAY=86400000;
const NEPAL_OFFSET=20700000;
const START=Date.UTC(2026,11,8);
export const poems:readonly Poem[]=entries.map((entry,i)=>({
  ...entry,id:'kavi-'+String(i+1).padStart(2,'0'),date:new Date(START+i*DAY).toISOString().slice(0,10),
  agentVersion:'Kavi Agent v1.0 · prewritten demo',isDemo:true
}));
export function kathmanduPoemDate(now=Date.now()):string {
  return new Date(now+NEPAL_OFFSET).toISOString().slice(0,10);
}
export function getTodayPoem(now=Date.now()):Poem|null {
  return poems.find(p=>p.date===kathmanduPoemDate(now))??null;
}
export function getNextPoem(now=Date.now()):Poem|null {
  const day=kathmanduPoemDate(now);
  return poems.find(p=>p.date>day)??null;
}
export function poemReleaseTime(poem:Poem):number {
  return Date.parse(poem.date+'T00:00:00+05:45');
}
export type ArchiveQuery={theme?:PoemTheme;mood?:PoemMood;date?:string;page?:number;pageSize?:number;ids?:readonly string[]};
export function queryPoems(query:ArchiveQuery={},now=Date.now()):Page<Poem>{
  const day=kathmanduPoemDate(now);
  const items=poems.filter(p=>(p.date<day||(query.ids!==undefined&&p.date===day))&&(!query.theme||p.theme===query.theme)&&(!query.mood||p.mood===query.mood)&&(!query.date||p.date===query.date)&&(!query.ids||query.ids.includes(p.id))).slice().reverse();
  const pageSize=Number.isFinite(query.pageSize)?Math.max(1,Math.min(28,Math.floor(query.pageSize!))):6;
  const pages=Math.max(1,Math.ceil(items.length/pageSize));
  const page=Number.isFinite(query.page)?Math.max(1,Math.min(pages,Math.floor(query.page!))):1;
  return {items:items.slice((page-1)*pageSize,page*pageSize),total:items.length,page,pageSize,pages};
}
export const poemEndpoints={today:'/api/poem/today',archive:'/api/poem/archive?theme=&page=',detail:'/api/poem/:id'} as const;
export interface PoemApi{
  today(signal?:AbortSignal):Promise<Poem|null>;
  archive(query?:ArchiveQuery,signal?:AbortSignal):Promise<Page<Poem>>;
  byId(id:string,signal?:AbortSignal):Promise<Poem|null>;
}
export function createPoemApi(clock:()=>number=Date.now):PoemApi{
  function wait(signal?:AbortSignal){return new Promise<void>((resolve,reject)=>{
    if(signal?.aborted){reject(new DOMException('Aborted','AbortError'));return}
    const stop=()=>{clearTimeout(timer);reject(new DOMException('Aborted','AbortError'))};
    const timer=setTimeout(()=>{signal?.removeEventListener('abort',stop);resolve()},100);
    signal?.addEventListener('abort',stop,{once:true});
  })}
  return {
    async today(signal){await wait(signal);return getTodayPoem(clock())},
    async archive(query,signal){await wait(signal);return queryPoems(query,clock())},
    async byId(id,signal){await wait(signal);return poems.find(p=>p.id===id&&p.date<=kathmanduPoemDate(clock()))??null}
  };
}
type LivePoem={id:string;published_date:string;title_ne:string;lines:string[];theme:string;mood:string;inspiration_ne:string;poet_note_ne:string;inspired_story_ids:string[];agent_version:string;is_demo?:number};
function mapPublishedPoem(p:LivePoem):Poem{return {id:p.id,date:p.published_date,titleNe:p.title_ne,linesNe:p.lines,theme:themes.includes(p.theme as PoemTheme)?p.theme as PoemTheme:'belonging',mood:moods.includes(p.mood as PoemMood)?p.mood as PoemMood:'reflective',inspiredByStoryIds:p.inspired_story_ids||[],inspiration:editorialText(p.inspiration_ne),poetNote:editorialText(p.poet_note_ne),agentVersion:p.agent_version,isDemo:Boolean(p.is_demo),launch:p.id==='launch-poem'}}
export const launchPoem=mapPublishedPoem(launch.poem);
async function publishedPoems(signal?:AbortSignal):Promise<Poem[]>{try{const r=await fetch('/api/public/poems',{signal});if(!r.ok)throw new Error('snapshot missing');const data=await r.json() as {items:LivePoem[]};return data.items.map(mapPublishedPoem)}catch(e){if(signal?.aborted)throw e;return []}}
export const poemApi:PoemApi={
 async today(signal){const all=await publishedPoems(signal);return all.find(p=>p.date===kathmanduPoemDate())||all[0]||launchPoem},
 async archive(q={},signal){const all=[...await publishedPoems(signal),launchPoem].filter(p=>(!q.theme||p.theme===q.theme)&&(!q.mood||p.mood===q.mood)&&(!q.date||p.date===q.date)&&(!q.ids||q.ids.includes(p.id)));const size=Math.max(1,Math.min(28,q.pageSize||6)),pages=Math.max(1,Math.ceil(all.length/size)),page=Math.max(1,Math.min(pages,q.page||1));return {items:all.slice((page-1)*size,page*size),total:all.length,page,pageSize:size,pages}},
 async byId(id,signal){if(id===launchPoem.id)return launchPoem;const demo=poems.find(p=>p.id===id);if(demo)return demo;try{const r=await fetch('/api/public/poem/'+encodeURIComponent(id),{signal});if(!r.ok)return null;const x=await r.json() as {poem:LivePoem};return mapPublishedPoem(x.poem)}catch(e){if(signal?.aborted)throw e;return null}}
};
