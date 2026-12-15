import {Inter,Noto_Serif,Noto_Sans_Devanagari,Noto_Serif_Devanagari} from 'next/font/google';
export const inter=Inter({subsets:['latin'],display:'swap',variable:'--font-sans'});
export const serif=Noto_Serif({subsets:['latin'],display:'swap',variable:'--font-serif'});
export const neSans=Noto_Sans_Devanagari({subsets:['devanagari','latin'],display:'swap',variable:'--font-ne-sans'});
export const neSerif=Noto_Serif_Devanagari({subsets:['devanagari','latin'],display:'swap',variable:'--font-ne-serif'});
