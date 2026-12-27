export type NumericTest={metric:'baselineStates'|'clampedStates'|'clampEffect'|'pulseTargetEffect'|'pulseControlEffect'|'pulseContrast'|'targetReadoutChange'|'pairedRemoteContrast'|'maxRemoteContrast'|'baselineReadoutMatch';op:'gte'|'lte';threshold:number};
export type NetworkSpec={weights:number[][];bias:number[];steps:number;clamp:{node:number;value:0|1}}&({protocol?:undefined}|{protocol:'pulse-sweep-v2';controlNode:number;readout:number;test:NumericTest}|{protocol:'paired-relay-v3';controlNode:number;readouts:number[];rivalWeights:number[][];test:NumericTest});
export type NetworkMetrics={distinctFinalStates:number;fixedPoints:number;meanSingleBitSensitivity:number};
export type NetworkResult={engine:'binary-network-v1'|'binary-network-v2'|'binary-network-v3';nodes:number;initialStates:number;steps:number;baseline:NetworkMetrics;intervention:NetworkMetrics;meanInterventionEffect:number;sweep?:{times:number[];target:PulseMetrics;control:PulseMetrics;trials:number};paired?:PairedMetrics;predictionTest?:NumericTest&{observed:number;met:boolean|null;reason?:'unmatched_baseline'}};
export type PulseMetrics={trials:number;meanEffect:number;readoutChangedFraction:number;recoveredFraction:number};
export function validateNetworkSpec(value:unknown):NetworkSpec;
export function runNetworkExperiment(input:unknown):NetworkResult;

export type ReadoutLag={lag:number;readouts:{node:number;changedFraction:number;signedActivationDelta:number}[]};
export type PulseLag={time:number;trials:number;lags:ReadoutLag[]};
export type PairedArm={baseline:NetworkMetrics;intervention:NetworkMetrics;meanInterventionEffect:number;target:PulseLag[];control:PulseLag[];remoteContrast:number;maxRemoteContrast:number};
export type PairedMetrics={baselineReadoutMatch:number;readouts:number[];primary:PairedArm;rival:PairedArm;remoteContrast:number;maxRemoteContrast:number;trials:number};
export const NETWORK_LIMITS:Readonly<{minNodes:number;maxNodes:number;minSteps:number;maxSteps:number;maxReadouts:number}>;
export function independentlyReplayNetwork(input:unknown):NetworkResult;

