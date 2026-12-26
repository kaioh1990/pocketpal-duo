import React from 'react';
import {I18nManager, StyleSheet, View} from 'react-native';
import type {Rect, Regions} from '../../specs/NativeReservedRegions';
import {arrange, type BookEdge, type Edge, type Mode} from './geometry';
import {useReservedRegions} from './useReservedRegions';

export const AdaptiveArrangementMode = React.createContext<Mode>('unfolded');
const WindowRegions = React.createContext<Regions | undefined>(undefined);

export function usePaneRegions() {
  const inherited = React.useContext(WindowRegions);
  return useReservedRegions(inherited);
}

type Layout = ReturnType<typeof arrange>;
type Props = {
  primary: (layout: Layout) => React.ReactNode;
  secondary: (layout: Layout) => React.ReactNode;
  bookPrimaryEdge?: BookEdge;
  tabletopPrimaryEdge?: Edge;
  regions?: Regions;
};

function frame(rect: Rect, parent: Rect) {
  return {
    start: I18nManager.isRTL
      ? parent.x + parent.width - rect.x - rect.width
      : rect.x - parent.x,
    top: rect.y - parent.y,
    width: rect.width,
    height: rect.height,
  };
}

export function AdaptiveArrangement({
  primary,
  secondary,
  bookPrimaryEdge = 'trailing',
  tabletopPrimaryEdge,
  regions: provided,
}: Props) {
  const regions = useReservedRegions(provided);
  const ref = React.useRef<React.ComponentRef<typeof View>>(null);
  const [measured, setMeasured] = React.useState<Rect>();
  const measure = React.useCallback(() => {
    ref.current?.measureInWindow((x, y, width, height) => {
      if (width && height) {
        setMeasured({x, y, width, height});
      }
    });
  }, []);
  React.useLayoutEffect(measure, [measure, regions]);
  const bounds = measured ?? regions.screen;
  const book = I18nManager.isRTL
    ? bookPrimaryEdge === 'trailing'
      ? 'leading'
      : 'trailing'
    : bookPrimaryEdge;
  const layout = arrange(bounds, regions.division, book, tabletopPrimaryEdge);
  const style = (rect: Rect) =>
    layout.mode === 'unfolded'
      ? StyleSheet.absoluteFill
      : [styles.pane, frame(rect, bounds)];
  return (
    <WindowRegions.Provider value={regions}>
      <AdaptiveArrangementMode.Provider value={layout.mode}>
        <View
          style={styles.root}
          ref={ref}
          collapsable={false}
          onLayout={measure}>
          <View style={style(layout.secondary)}>{secondary(layout)}</View>
          <View pointerEvents="box-none" style={style(layout.primary)}>
            {primary(layout)}
          </View>
        </View>
      </AdaptiveArrangementMode.Provider>
    </WindowRegions.Provider>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  pane: {position: 'absolute', overflow: 'hidden'},
});
