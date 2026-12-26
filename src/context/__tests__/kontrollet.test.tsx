import { act, type ReactElement } from 'react';
import { createRoot } from 'test-renderer';

import QuantityStepper from '@/components/ui/QuantityStepper';
import SegmentedControl from '@/components/ui/SegmentedControl';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

async function vizato(element: ReactElement) {
  const root = createRoot();
  await act(async () => {
    root.render(element);
  });
  return root;
}

function gjendja(root: Awaited<ReturnType<typeof vizato>>, etiketa: string) {
  const [elementi] = root.container.queryAll(node => node.props.accessibilityLabel === etiketa);
  return elementi?.props.accessibilityState;
}

describe('QuantityStepper', () => {
  it('te kufiri i sipërm bllokon vetëm shtimin', async () => {
    const root = await vizato(
      <QuantityStepper value={20} onDecrease={() => {}} onIncrease={() => {}} increaseDisabled />
    );

    expect(gjendja(root, 'Rrit sasinë')).toMatchObject({ disabled: true });
    expect(gjendja(root, 'Zvogëlo sasinë')).toMatchObject({ disabled: false });
  });
});

describe('SegmentedControl', () => {
  it('shënon vetëm zgjedhjen aktive', async () => {
    const root = await vizato(
      <SegmentedControl
        options={[
          { value: 'delivery', label: 'Dërgesë' },
          { value: 'pickup', label: 'Marrje në lokal' },
        ]}
        value="pickup"
        onChange={() => {}}
      />
    );

    expect(gjendja(root, 'Dërgesë')).toMatchObject({ checked: false });
    expect(gjendja(root, 'Marrje në lokal')).toMatchObject({ checked: true });
  });
});
