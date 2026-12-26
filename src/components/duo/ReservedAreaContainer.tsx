import React from 'react';
import {
  I18nManager,
  Keyboard,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import type {Rect} from '../../specs/NativeReservedRegions';
import {usePaneRegions} from './AdaptiveArrangement';
import {place, type Edge} from './geometry';

type Props = React.PropsWithChildren<{
  edge?: Edge;
  margin?: number;
  // ChatView already animates the home-indicator inset with the keyboard.
  edgeInsetHandled?: boolean;
}>;

export function ReservedAreaContainer({
  children,
  edge = 'bottom',
  margin = 20,
  edgeInsetHandled = false,
}: Props) {
  const regions = usePaneRegions();
  const insets = useSafeAreaInsets();
  const root = React.useRef<React.ComponentRef<typeof View>>(null);
  const [bounds, setBounds] = React.useState<Rect>();
  const [child, setChild] = React.useState({width: 0, height: 0, pass: 0});
  const {height} = child;
  const active = !!(regions.occlusion.length || regions.division.length);
  const measure = React.useCallback(() => {
    if (!active) {
      return;
    }
    root.current?.measureInWindow((x, y, width, h) => {
      if (!width) {
        return;
      }
      // The outside edge stays fixed as padding and line wrapping move the
      // opposite edge. Use window coordinates even inside a trailing pane.
      const top = edge === 'top' ? y : regions.screen.y;
      const end =
        edge === 'bottom' ? y + h : regions.screen.y + regions.screen.height;
      setBounds({x, y: top, width, height: end - top});
    });
  }, [active, edge, regions]);
  React.useLayoutEffect(() => {
    measure();
    if (!active) {
      return;
    }
    const show = Keyboard.addListener('keyboardDidShow', measure);
    const hide = Keyboard.addListener('keyboardDidHide', measure);
    return () => {
      show.remove();
      hide.remove();
    };
  }, [active, measure]);

  // Each narrower proposal triggers a real Yoga measurement. Cap consecutive
  // width changes, but allow later edits at the settled width to reflow.
  const onLayout = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout;
    setChild(previous => ({
      width: next.width,
      height: next.height,
      pass: next.width === previous.width ? 0 : previous.pass + 1,
    }));
  };
  React.useLayoutEffect(() => {
    setChild(previous => (previous.pass ? {...previous, pass: 0} : previous));
  }, [regions, edge, margin, bounds?.width]);
  const inset = edgeInsetHandled ? 0 : insets[edge];
  const safe = bounds && {
    x: Math.max(bounds.x, regions.screen.x + insets.left),
    y: bounds.y + (edge === 'top' ? inset : 0),
    width:
      Math.min(
        bounds.x + bounds.width,
        regions.screen.x + regions.screen.width - insets.right,
      ) - Math.max(bounds.x, regions.screen.x + insets.left),
    height: bounds.height - inset,
  };
  const target =
    active && safe && height
      ? place(
          safe,
          height,
          [...regions.occlusion, ...regions.division],
          edge,
          margin,
        )
      : undefined;
  const offset =
    target && safe
      ? edge === 'bottom'
        ? safe.y + safe.height - target.y - height
        : target.y - safe.y
      : 0;
  const left = bounds && target ? target.x - bounds.x : insets.left;
  const right =
    bounds && target ? bounds.width - left - target.width : insets.right;
  return (
    <View
      ref={root}
      collapsable={false}
      onLayout={measure}
      style={{
        [edge === 'top' ? 'paddingTop' : 'paddingBottom']: inset + offset,
        paddingStart: I18nManager.isRTL ? right : left,
        paddingEnd: I18nManager.isRTL ? left : right,
      }}>
      <View
        onLayout={onLayout}
        style={{
          maxWidth: active && child.pass >= 4 ? child.width : undefined,
        }}>
        {children}
      </View>
    </View>
  );
}
