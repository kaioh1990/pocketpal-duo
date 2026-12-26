import type {CodegenTypes, TurboModule} from 'react-native';
import {Platform, TurboModuleRegistry} from 'react-native';

export type Rect = {x: number; y: number; width: number; height: number};
export type Regions = {
  occlusion: Rect[];
  division: Rect[];
  screen: Rect;
};

export interface Spec extends TurboModule {
  getRegions(): Regions;
  readonly reservedRegionsChanged: CodegenTypes.EventEmitter<Regions>;
}

export default Platform.OS === 'ios'
  ? TurboModuleRegistry.get<Spec>('ReservedRegions')
  : null;
