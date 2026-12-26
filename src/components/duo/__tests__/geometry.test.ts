import {arrange, place} from '../geometry';

const screen = {x: 10, y: 60, width: 800, height: 600};
const book = {x: 390, y: 0, width: 20, height: 700};
const tabletop = {x: 0, y: 320, width: 820, height: 20};

it('overlays both views without an intersecting division', () => {
  expect(arrange(screen, [])).toEqual({
    mode: 'unfolded',
    primary: screen,
    secondary: screen,
    transcript: screen,
  });
  expect(arrange(screen, [{...book, x: 810}]).mode).toBe('unfolded');
});

it('keeps the book background full frame and text opposite the controls', () => {
  const layout = arrange(screen, [{...book, x: -40}, book, tabletop]);
  expect(layout.mode).toBe('book');
  expect(layout.primary).toEqual({...screen, x: 410, width: 400});
  expect(layout.secondary).toEqual(screen);
  expect(layout.transcript).toEqual({...screen, width: 380});
  expect(arrange(screen, [book], 'leading').primary).toEqual(layout.transcript);
});

it('splits above and below a tabletop hinge in window coordinates', () => {
  const layout = arrange(screen, [tabletop]);
  expect(layout.mode).toBe('tabletop');
  expect(layout.primary).toEqual({...screen, y: 340, height: 320});
  expect(layout.secondary).toEqual({...screen, height: 260});
  expect(arrange(screen, [tabletop], 'leading', 'top').primary).toEqual(
    layout.secondary,
  );
});

it('merges overlapping cutouts and chooses the widest gap with margins', () => {
  const cutout = {x: 200, y: 610, width: 70, height: 50};
  expect(place(screen, 60, [{...cutout, x: 250}, cutout])).toEqual({
    x: 340,
    y: 600,
    width: 470,
    height: 60,
  });
  expect(place(screen, 30, [book], 'bottom', 0)).toEqual({
    x: 410,
    y: 630,
    width: 400,
    height: 30,
  });
});

it('moves inward across blocked rows from either edge', () => {
  expect(
    place(screen, 60, [
      {...tabletop, y: 640},
      {...tabletop, y: 570},
    ])?.y,
  ).toBe(490);
  expect(place(screen, 60, [{...tabletop, y: 60}], 'top')?.y).toBe(100);
  expect(place(screen, 60, [screen])).toBeUndefined();
});
