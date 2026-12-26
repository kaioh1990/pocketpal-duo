import React from 'react';
import {Text} from 'react-native';
import {act, render, renderHook} from '@testing-library/react-native';
import native, {type Regions} from '../../../specs/NativeReservedRegions';
import {
  AdaptiveArrangement,
  AdaptiveArrangementMode,
} from '../AdaptiveArrangement';
import {useReservedRegions} from '../useReservedRegions';

jest.mock('../../../specs/NativeReservedRegions', () => ({
  getRegions: jest.fn(),
  reservedRegionsChanged: jest.fn(),
}));

const screen = {x: 0, y: 0, width: 800, height: 600};
const open: Regions = {screen, division: [], occlusion: []};
const book = {...open, division: [{...screen, x: 390, width: 20}]};
const table = {...open, division: [{...screen, y: 290, height: 20}]};

it('subscribes once per mount, updates on native events and cleans up', () => {
  const remove = jest.fn();
  const subscribe = jest.mocked(native!.reservedRegionsChanged);
  subscribe.mockReturnValue({remove});
  jest.mocked(native!.getRegions).mockReturnValue(open);
  const hook = renderHook(() => useReservedRegions());
  expect(hook.result.current.division).toEqual([]);
  act(() => subscribe.mock.calls[0][0](book));
  expect(hook.result.current).toEqual(book);
  hook.unmount();
  expect(remove).toHaveBeenCalledTimes(1);
});

it('preserves both subtrees through all three modes', () => {
  const mounted = jest.fn();
  function Pane() {
    const mode = React.useContext(AdaptiveArrangementMode);
    React.useEffect(() => {
      mounted();
    }, []);
    return <Text>{mode}</Text>;
  }
  const tree = (regions: Regions) => (
    <AdaptiveArrangement
      regions={regions}
      primary={() => <Pane />}
      secondary={() => <Pane />}
    />
  );
  const view = render(tree(open));
  expect(view.getAllByText('unfolded')).toHaveLength(2);
  view.rerender(tree(book));
  expect(view.getAllByText('book')).toHaveLength(2);
  view.rerender(tree(table));
  expect(view.getAllByText('tabletop')).toHaveLength(2);
  expect(mounted).toHaveBeenCalledTimes(2);
});
