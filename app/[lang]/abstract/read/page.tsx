import {Suspense} from 'react';
import {AbstractReader} from '@/components/abstract-articles';
import type {Metadata} from 'next';

export const metadata:Metadata={title:'Abstract Articles · विचार प्रयोग',robots:{index:false,follow:true}};
export default function AbstractReadPage(){return <Suspense fallback={<div className="resource-state" aria-busy="true"/>}><AbstractReader/></Suspense>}
