export const TOOL_FAMILIES: readonly string[];
export function computeExperiment(family:string,params:unknown[]):{family:string;metric:number;limits:number[];labels:string[];rows:number[][];synthetic:boolean};
export function validatePrediction(result:ReturnType<typeof computeExperiment>,op:string,threshold:number):{op:string;threshold:number;observed:number;met:boolean};
export function compileFormula(formula:string):string[];
export function evaluateFormula(formula:string,x:number,y:number):number|null;
export function testCalculator(formula:string):{rows:(number|null)[][];labels:string[];defined:number};
