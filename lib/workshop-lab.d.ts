export type NumericTest={metric:'baselineStates'|'clampedStates'|'clampEffect'|'pulseTargetEffect'|'pulseControlEffect'|'pulseContrast'|'targetReadoutChange';op:'gte'|'lte';threshold:number};
export type NetworkSpec={weights:number[][];bias:number[];steps:number;clamp:{node:number;value:0|1}}&({protocol?:undefined}|{protocol:'pulse-sweep-v2';controlNode:number;readout:number;test:NumericTest});
export type NetworkMetrics={distinctFinalStates:number;fixedPoints:number;meanSingleBitSensitivity:number};
export type NetworkResult={engine:'binary-network-v1'|'binary-network-v2';nodes:number;initialStates:number;steps:number;baseline:NetworkMetrics;intervention:NetworkMetrics;meanInterventionEffect:number;sweep?:{times:number[];target:PulseMetrics;control:PulseMetrics;trials:number};predictionTest?:NumericTest&{observed:number;met:boolean}};
export type PulseMetrics={trials:number;meanEffect:number;readoutChangedFraction:number;recoveredFraction:number};
export function validateNetworkSpec(value:unknown):NetworkSpec;
export function runNetworkExperiment(input:unknown):NetworkResult;
