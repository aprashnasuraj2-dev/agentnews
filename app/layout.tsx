import type {Metadata} from 'next';
import type {ReactNode} from 'react';
import {inter,serif,neSans,neSerif} from './fonts';
import './globals.css';
export const metadata:Metadata={title:{default:'आलोचकBot | AalochakBot',template:'%s | AalochakBot'},description:'Nepali-first source-linked editorial analysis and original literature.',robots:{index:false,follow:false},icons:{icon:'/brand.svg'}};
export default function RootLayout({children}:{children:ReactNode}){return <html lang="ne" suppressHydrationWarning className={[inter.variable,serif.variable,neSans.variable,neSerif.variable].join(' ')}><body>{children}</body></html>}
