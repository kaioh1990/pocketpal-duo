import React from 'react';
import {useWindowDimensions} from 'react-native';
import native, {type Regions} from '../../specs/NativeReservedRegions';

export function useReservedRegions(provided?: Regions): Regions {
  const {width, height} = useWindowDimensions();
  const [snapshot, setSnapshot] = React.useState<Regions | undefined>(
    () => provided ?? native?.getRegions(),
  );
  React.useEffect(() => {
    if (provided || !native) {
      return;
    }
    const subscription = native.reservedRegionsChanged(setSnapshot);
    // Re-read after subscribing to close the render-to-effect race.
    setSnapshot(native.getRegions());
    return () => subscription.remove();
  }, [provided, width, height]);
  return React.useMemo(
    () =>
      provided ??
      (snapshot && (snapshot.division.length || snapshot.occlusion.length)
        ? snapshot
        : {screen: {x: 0, y: 0, width, height}, division: [], occlusion: []}),
    [provided, snapshot, width, height],
  );
}
