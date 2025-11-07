import { render, screen } from '@testing-library/react';
import App from './App';

test('renders Ja mmming heading', () => {
  render(<App />);
  const heading = screen.getByText(/Ja.*ing/i);
  expect(heading).toBeInTheDocument();
});
