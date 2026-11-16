import { render } from '@testing-library/react';
import StyledComponentsRegistry from '../src/components/AntdRegistry';
import { describe, it, expect } from 'vitest';

describe('AntdRegistry', () => {
  it('renders children without crashing', () => {
    const { getByText } = render(
      <StyledComponentsRegistry>
        <div>Test Child</div>
      </StyledComponentsRegistry>
    );
    expect(getByText('Test Child')).toBeDefined();
  });
});
