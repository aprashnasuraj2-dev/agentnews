'use client';
import Link from 'next/link';
import {Suspense} from 'react';
import {useSearchParams} from 'next/navigation';
import {useEdition} from './preferences';
import {articleEditionUrl} from '@/lib/reader-trust';
import {abstractPath} from '@/lib/abstract-articles';
import type {Language} from '@/lib/types';

function EditionLink({href,other}:{href:string;other:Language}){
  return <Link href={href} className="quiet-button" hrefLang={other}>{other==='en'?'English':'नेपाली'}</Link>;
}
function ArticleEditionLink({path,other}:{path:string;other:Language}){
  const id=useSearchParams().get('id');
  return <EditionLink href={/\/abstract\/read\/?$/.test(path)?abstractPath(other,id||undefined):articleEditionUrl(path,other,id)} other={other}/>;
}
export function LanguageSwitcher({path}:{path:string}){
  const {lang}=useEdition();
  const other=lang==='ne'?'en':'ne';
  return /^\/(?:ne|en)\/(?:story|abstract)\/read\/?$/.test(path)
    ? <Suspense fallback={null}><ArticleEditionLink path={path} other={other}/></Suspense>
    : <EditionLink href={articleEditionUrl(path,other)} other={other}/>;
}
