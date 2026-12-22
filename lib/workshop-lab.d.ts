export type NetworkSpec={weights:number[][];bias:number[];steps:number;clamp:{node:number;value:0|1}};
export type NetworkMetrics={distinctFinalStates:number;fixedPoints:number;meanSingleBitSensitivity:number};
export type NetworkResult={engine:'binary-network-v1';nodes:number;initialStates:number;steps:number;baseline:NetworkMetrics;intervention:NetworkMetrics;meanInterventionEffect:number};
export function validateNetworkSpec(value:unknown):NetworkSpec;
export function runNetworkExperiment(input:unknown):NetworkResult;
