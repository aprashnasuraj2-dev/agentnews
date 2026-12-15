import type {Config} from 'tailwindcss';
const config: Config = {
  content:['./app/**/*.{ts,tsx}','./components/**/*.{ts,tsx}'],
  darkMode:['selector','[data-theme="dark"]'],
  theme:{extend:{colors:{paper:'var(--paper)',ink:'var(--ink)',brand:'var(--brand)',line:'var(--line)'},fontFamily:{serif:['var(--font-ne-serif)','var(--font-serif)','serif'],sans:['var(--font-ne-sans)','var(--font-sans)','sans-serif']},maxWidth:{editorial:'1440px',reading:'760px'}}},
  plugins:[]
};
export default config;
