import { render } from '@testing-library/react';
import AntdRegistry from '../src/components/AntdRegistry';
import { describe, it, expect } from 'vitest';

describe('AntdRegistry', () => {
  it('renders children without crashing', () => {
    const { getByText } = render(
      <AntdRegistry>
        <div>Test Child</div>
      </AntdRegistry>
    );
    expect(getByText('Test Child')).toBeDefined();
  });
});
