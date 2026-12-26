import React from 'react';
import {Text, View} from 'react-native';
import {fireEvent, render, renderHook} from '@testing-library/react-native';
import {AdaptiveArrangement} from '../AdaptiveArrangement';
import {ReservedAreaContainer} from '../ReservedAreaContainer';
import {useReservedRegions} from '../useReservedRegions';

jest.mock('../../../specs/NativeReservedRegions', () => null);

it('uses window dimensions without a native module', () => {
  const hook = renderHook(() => useReservedRegions());
  expect(hook.result.current.division).toEqual([]);
  expect(hook.result.current.occlusion).toEqual([]);
  expect(hook.result.current.screen.width).toBeGreaterThan(0);
});

it('remeasures a wrapping bar against a second cutout and restores full width when clear', () => {
  const screen = {x: 0, y: 0, width: 800, height: 600};
  const tree = (occlusion: (typeof screen)[]) => (
    <AdaptiveArrangement
      regions={{screen, division: [], occlusion}}
      secondary={() => null}
      primary={() => (
        <ReservedAreaContainer margin={0}>
          <Text>Bar</Text>
        </ReservedAreaContainer>
      )}
    />
  );
  const view = render(
    tree([
      {x: 0, y: 570, width: 200, height: 30},
      {x: 600, y: 510, width: 200, height: 40},
    ]),
  );
  const bar = () => view.UNSAFE_getAllByType(View).slice(-2);
  bar()[0].instance.measureInWindow.mockImplementation(
    (callback: (x: number, y: number, width: number, height: number) => void) =>
      callback(0, 0, 800, 600),
  );
  fireEvent(bar()[0], 'layout');
  const layout = (width: number, height: number) =>
    fireEvent(bar()[1], 'layout', {nativeEvent: {layout: {width, height}}});
  layout(800, 40);
  expect(bar()[0].props.style).toMatchObject({
    paddingStart: 200,
    paddingEnd: 0,
  });
  layout(600, 80);
  expect(bar()[0].props.style).toMatchObject({
    paddingStart: 200,
    paddingEnd: 200,
  });
  view.rerender(tree([]));
  expect(bar()[0].props.style).toMatchObject({paddingStart: 0, paddingEnd: 0});
});
