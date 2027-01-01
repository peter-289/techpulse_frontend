import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { server } from '@/mocks/server';
import { RegisterRoutePage } from './register-route-page';

function setup() {
  const handlers = { onBack: vi.fn(), onLogin: vi.fn() };
  render(
    <MemoryRouter>
      <RegisterRoutePage {...handlers} />
    </MemoryRouter>,
  );
  return handlers;
}

function fillValidForm() {
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Ada Lovelace' } });
  fireEvent.change(screen.getByLabelText('Username'), { target: { value: 'ada' } });
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'ada@example.test' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'StrongPass1' } });
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'StrongPass1' } });
}

describe('RegisterRoutePage', () => {
  it('validates required fields', async () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText('Full name is required')).toBeInTheDocument();
  });

  it('registers and shows the verification step', async () => {
    setup();
    fillValidForm();
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByText('Account created')).toBeInTheDocument();
    expect(screen.getByText('Check your inbox')).toBeInTheDocument();
  });

  it('reports an existing account', async () => {
    server.use(
      http.post('/api/v1/users', () =>
        HttpResponse.json({ detail: 'User already exists' }, { status: 409 }),
      ),
    );
    setup();
    fillValidForm();
    fireEvent.click(screen.getByRole('button', { name: /create account/i }));
    await waitFor(() =>
      expect(
        screen.getByText('An account with these details already exists.'),
      ).toBeInTheDocument(),
    );
  });
});
