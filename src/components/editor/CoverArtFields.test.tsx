// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import { CoverArtFields } from './CoverArtFields';

afterEach(cleanup);

test('the same image can be chosen again after removing it', async () => {
  const user = userEvent.setup();
  const onSelect = vi.fn();
  render(<CoverArtFields preview={null} onSelect={onSelect} onRemove={vi.fn()} />);
  const input = screen.getByLabelText<HTMLInputElement>(/browse/i);
  const file = new File(['x'], 'cover.png', { type: 'image/png' });

  await user.upload(input, file);
  expect(onSelect).toHaveBeenCalledWith(file);
  // Browsers only report a change when the input does not hold that file yet.
  expect(input.value).toBe('');
});
