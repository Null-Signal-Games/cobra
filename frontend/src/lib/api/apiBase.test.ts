import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { authStore } from '#lib/utils/auth.svelte.ts';
import { ApiBase } from '#lib/api/apiBase.ts';
import { ok, err, type StatusOr } from '#lib/api/statusOr.ts';
import { ValidationError } from '#lib/utils/errors.ts';
import { globalMessages } from '#lib/utils/GlobalMessageState.svelte.ts';

describe('ApiBase with StatusOr', () => {
	const mockFetch = vi.fn<typeof fetch>();
	let api: ApiBase;

	function getFetchCall(callIndex = 0) {
		const [input, requestOptions] = mockFetch.mock.calls[callIndex];
		const url =
			typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
		const headers = (requestOptions?.headers ?? {}) as Record<string, string>;
		const body =
			typeof requestOptions?.body === 'string'
				? (JSON.parse(requestOptions.body) as Record<string, unknown>)
				: requestOptions?.body;
		return { url, requestOptions, headers, body };
	}

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	beforeEach(() => {
		// globalMessages are only written in the browser.
		vi.stubGlobal('window', {});
		vi.resetAllMocks();
		vi.spyOn(authStore, 'getCsrfToken').mockResolvedValue('mock-csrf-token');
		globalMessages.warnings = [];
		api = new ApiBase('https://tournaments.nullsignal.games', mockFetch);
	});

	describe('StatusOr constructors', () => {
		it('creates ok status', () => {
			const res = ok({ id: 1 }, 201);
			expect(res.ok).toBe(true);
			expect(res.status).toBe(201);
			expect(res.data).toEqual({ id: 1 });
			expect(res.error).toBeUndefined();
		});

		it('creates err status', () => {
			const error = new Error('Something went wrong');
			const res = err(error, 404);
			expect(res.ok).toBe(false);
			expect(res.status).toBe(404);
			expect(res.error).toBe(error);
			expect(res.data).toBeUndefined();
		});
	});

	describe('URL resolution', () => {
		it.each([
			{ baseUrl: 'https://tournaments.nullsignal.games/', path: '/test/path' },
			{ baseUrl: 'https://tournaments.nullsignal.games/', path: 'test/path' },
			{ baseUrl: 'https://tournaments.nullsignal.games', path: '/test/path' },
			{ baseUrl: 'https://tournaments.nullsignal.games', path: 'test/path' }
		])('resolves $baseUrl with $path correctly', async ({ baseUrl, path }) => {
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify({ ok: true }), { status: 200 })
			);
			const apiInstance = new ApiBase(baseUrl, mockFetch);
			const res = await apiInstance.get(path);
			expect(res.ok).toBe(true);
			const { url } = getFetchCall(0);
			expect(url).toBe('https://tournaments.nullsignal.games/test/path');
		});

		it.each(['http://example.com/api/test', 'https://example.com/api/test'])(
			'preserves absolute URL %s',
			async (absoluteUrl) => {
				mockFetch.mockResolvedValueOnce(
					new Response(JSON.stringify({ ok: true }), { status: 200 })
				);
				const res = await api.get(absoluteUrl);
				expect(res.ok).toBe(true);
				const { url } = getFetchCall(0);
				expect(url).toBe(absoluteUrl);
			}
		);
	});

	describe('get', () => {
		it('returns StatusOr with data on 200', async () => {
			const data = { id: 1, name: 'Test' };
			mockFetch.mockResolvedValueOnce(new Response(JSON.stringify(data), { status: 200 }));

			const res: StatusOr<typeof data> = await api.get<typeof data>('/items/1');

			expect(res.ok).toBe(true);
			expect(res.status).toBe(200);
			expect(res.data).toEqual(data);
			expect(mockFetch).toHaveBeenCalledTimes(1);
			const { url, requestOptions, headers } = getFetchCall();
			expect(url).toBe('https://tournaments.nullsignal.games/items/1');
			expect(requestOptions?.method).toBe('GET');
			expect(requestOptions?.credentials).toBe('include');
			expect(headers.Accept).toBe('application/json');
			expect(headers['X-CSRF-Token']).toBeUndefined();
		});

		it('returns StatusOr with error on bad JSON data', async () => {
			mockFetch.mockResolvedValueOnce(new Response('i am not JSON', { status: 200 }));

			const res = await api.get('/items/1');

			expect(res.ok).toBe(false);
			expect(res.status).toBe(200);
			expect(res.error).toBeDefined();
			expect(res.error?.message).toContain('is not valid JSON');
			expect(res.data).toBeUndefined();
		});

		it('returns StatusOr with error on 404 without throwing', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response('Item not found', { status: 404, statusText: 'Not Found' })
			);

			const res = await api.get('/items/999');

			expect(res.ok).toBe(false);
			expect(res.status).toBe(404);
			expect(res.error?.message).toContain('Item not found');
			expect(res.data).toBeUndefined();
		});

		it('handles network failure gracefully', async () => {
			mockFetch.mockRejectedValueOnce(new Error('Network failed'));

			const res = await api.get('/items');

			expect(res.ok).toBe(false);
			expect(res.status).toBe(0);
			expect(res.error?.message).toBe('Network failed');
		});

		it('uses JSON:API error details in the message', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(
					JSON.stringify({
						errors: [
							{
								status: '404',
								title: 'Graphiti::Errors::RecordNotFound',
								detail: 'Specified Record Not Found'
							}
						]
					}),
					{ status: 404 }
				)
			);
			const res = await api.get('/api/v1/public/tournaments/1');
			expect(res.ok).toBe(false);
			expect(res.error?.message).toBe('Specified Record Not Found');
		});

		it('uses JSON:API error details in 422 validation errors', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(
					JSON.stringify({
						errors: [
							{
								status: '422',
								title: 'Validation Error',
								detail: "Name can't be blank"
							},
							{ status: '422', title: 'Validation Error' }
						]
					}),
					{ status: 422 }
				)
			);
			const res = await api.get('/api/v1/public/tournaments/1');
			expect(res.error?.message).toBe("Name can't be blank, Validation Error");
			expect((res.error as ValidationError).errors.base).toEqual([
				"Name can't be blank",
				'Validation Error'
			]);
		});

		it('uses beta error details in the message', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(
					JSON.stringify({
						errors: ['error 1', 'error 2']
					}),
					{ status: 404 }
				)
			);
			const res = await api.get('/api/v1/public/tournaments/1');
			expect(res.ok).toBe(false);
			expect(res.error?.message).toBe('error 1, error 2');
		});
	});

	describe('getOrThrow', () => {
		it('returns parsed data directly on 200', async () => {
			const data = { id: 1, name: 'Test' };
			mockFetch.mockResolvedValueOnce(new Response(JSON.stringify(data), { status: 200 }));

			const result = await api.getOrThrow<typeof data>('/items/1');

			expect(result).toEqual(data);
		});

		it('accepts an altFetch function directly', async () => {
			const perRequestFetch = vi
				.fn<typeof fetch>()
				.mockResolvedValueOnce(
					new Response(JSON.stringify({ custom: true }), { status: 200 })
				);

			const result = await api.getOrThrow<{ custom: boolean }>('/custom', perRequestFetch);

			expect(result).toEqual({ custom: true });
			expect(perRequestFetch).toHaveBeenCalledTimes(1);
			expect(mockFetch).not.toHaveBeenCalled();
		});

		it('throws Error on non-ok status', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response('Not found', { status: 404, statusText: 'Not Found' })
			);

			await expect(api.getOrThrow('/items/999')).rejects.toThrow('Not found');
		});

		it('throws Error with prefix when provided', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response('Server exploded', {
					status: 500,
					statusText: 'Internal Server Error'
				})
			);

			await expect(
				api.getOrThrow('/items/500', undefined, 'Failed to load item')
			).rejects.toThrow('Failed to load item: Server exploded');
		});
	});

	describe('mutating requests (post, patch, delete)', () => {
		it('returns StatusOr on POST with serialized JSON body and auto CSRF token', async () => {
			const payload = { name: 'Tournament 1' };
			const responseData = { id: 10, ...payload };
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify(responseData), { status: 201 })
			);

			const res = await api.post<typeof responseData>('/tournaments', payload);

			expect(res.ok).toBe(true);
			expect(res.status).toBe(201);
			expect(res.data).toEqual(responseData);
			const { requestOptions, headers, body } = getFetchCall();
			expect(requestOptions?.method).toBe('POST');
			expect(requestOptions?.credentials).toBe('include');
			expect(headers['Content-Type']).toBe('application/json');
			expect(headers.Accept).toBe('application/json');
			expect(headers['X-CSRF-Token']).toBe('mock-csrf-token');
			expect(body).toEqual(payload);
		});

		it('extracts JSON error message on 422 validation failure', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(
					JSON.stringify({
						error: 'Confirmation name does not match the tournament name'
					}),
					{ status: 422, statusText: 'Unprocessable Entity' }
				)
			);

			const res = await api.delete('/tournaments/42');

			expect(res.ok).toBe(false);
			expect(res.status).toBe(422);
			expect(res.error?.message).toBe('Confirmation name does not match the tournament name');
			expect(res.error).toBeInstanceOf(ValidationError);
			expect((res.error as ValidationError).errors).toEqual({
				base: ['Confirmation name does not match the tournament name']
			});
		});

		it('extracts structured validation errors on 422', async () => {
			const validationPayload = {
				errors: {
					name: ["can't be blank"],
					format: ['is invalid']
				}
			};
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify(validationPayload), {
					status: 422,
					statusText: 'Unprocessable Entity'
				})
			);

			const res = await api.post('/tournaments', { tournament: {} });

			expect(res.ok).toBe(false);
			expect(res.status).toBe(422);
			expect(res.error).toBeInstanceOf(ValidationError);
			const valErr = res.error as ValidationError;
			expect(valErr.errors).toEqual({
				name: ["can't be blank"],
				format: ['is invalid']
			});
			expect(valErr.message).toContain("name can't be blank");
			expect(valErr.message).toContain('format is invalid');
		});

		it('handles 204 No Content with undefined data', async () => {
			mockFetch.mockResolvedValueOnce(new Response(null, { status: 204 }));

			const res = await api.delete('/tournaments/42');

			expect(res.ok).toBe(true);
			expect(res.status).toBe(204);
			expect(res.data).toBeUndefined();
		});
	});

	describe('action methods (boolean status)', () => {
		it('postAction returns true on 200 and false on error status', async () => {
			mockFetch.mockResolvedValueOnce(new Response(null, { status: 200 }));
			const success = await api.postAction('/rounds/pair');
			expect(success).toBe(true);

			mockFetch.mockResolvedValueOnce(new Response(null, { status: 500 }));
			const failure = await api.postAction('/rounds/pair');
			expect(failure).toBe(false);
		});

		it('patchAction returns true on 200 and false on error status', async () => {
			mockFetch.mockResolvedValueOnce(new Response(null, { status: 200 }));
			const success = await api.patchAction('/players/1/reinstate', { player: { id: 1 } });
			expect(success).toBe(true);
			const { requestOptions, body } = getFetchCall(0);
			expect(requestOptions?.method).toBe('PATCH');
			expect(body).toEqual({ player: { id: 1 } });

			mockFetch.mockResolvedValueOnce(new Response(null, { status: 422 }));
			const failure = await api.patchAction('/players/1/reinstate');
			expect(failure).toBe(false);
		});

		it('deleteAction returns true on 200 and false on error status', async () => {
			mockFetch.mockResolvedValueOnce(new Response(null, { status: 200 }));
			const success = await api.deleteAction('/players/1');
			expect(success).toBe(true);
			const { requestOptions } = getFetchCall(0);
			expect(requestOptions?.method).toBe('DELETE');

			mockFetch.mockResolvedValueOnce(new Response(null, { status: 404 }));
			const failure = await api.deleteAction('/players/1');
			expect(failure).toBe(false);
		});
	});

	describe('custom fetch per request', () => {
		it('allows passing a custom fetch function in options', async () => {
			const perRequestFetch = vi
				.fn<typeof fetch>()
				.mockResolvedValueOnce(
					new Response(JSON.stringify({ custom: true }), { status: 200 })
				);

			const res = await api.get<{ custom: boolean }>('/custom', {
				altFetch: perRequestFetch
			});

			expect(res.ok).toBe(true);
			expect(res.data).toEqual({ custom: true });
			expect(perRequestFetch).toHaveBeenCalledTimes(1);
			expect(mockFetch).not.toHaveBeenCalled();
		});
	});

	describe('mutation OrThrow methods', () => {
		it('postOrThrow returns parsed data on success', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify({ id: 10, name: 'New Tournament' }), { status: 201 })
			);

			const data = await api.postOrThrow<{ id: number; name: string }>('/tournaments', {
				name: 'New Tournament'
			});

			expect(data).toEqual({ id: 10, name: 'New Tournament' });
		});

		it('postOrThrow throws ValidationError on 422 with structured errors', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(
					JSON.stringify({
						errors: { name: ["can't be blank"] }
					}),
					{ status: 422 }
				)
			);

			await expect(api.postOrThrow('/tournaments', {})).rejects.toThrow(ValidationError);
		});

		it('patchOrThrow throws ValidationError on 422 with structured errors', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(
					JSON.stringify({
						errors: { format: ['is invalid'] }
					}),
					{ status: 422 }
				)
			);

			await expect(api.patchOrThrow('/tournaments/1', {})).rejects.toThrow(ValidationError);
		});

		it('deleteOrThrow throws generic Error on non-422 failure', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(null, { status: 500, statusText: 'Server Error' })
			);

			await expect(api.deleteOrThrow('/tournaments/1')).rejects.toThrow(
				'HTTP 500: Server Error'
			);
		});
	});

	describe('warning normalization and synchronization', () => {
		it('synchronizes plural warnings array to globalMessages.warnings', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify({ warnings: ['Warning 1', 'Warning 2'] }), {
					status: 200
				})
			);
			await api.get('/test');
			expect(globalMessages.warnings).toEqual(['Warning 1', 'Warning 2']);
		});

		it('normalizes singular warning string to globalMessages.warnings array', async () => {
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify({ warning: 'Single warning' }), { status: 200 })
			);
			await api.get('/test');
			expect(globalMessages.warnings).toEqual(['Single warning']);
		});

		it('clears warnings when an empty warnings array arrives', async () => {
			globalMessages.warnings = ['Old warning'];
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify({ warnings: [] }), { status: 200 })
			);
			await api.get('/test');
			expect(globalMessages.warnings).toEqual([]);
		});

		it('does not overwrite warnings when neither warning nor warnings is present', async () => {
			globalMessages.warnings = ['Preserved warning'];
			mockFetch.mockResolvedValueOnce(
				new Response(JSON.stringify({ id: 1 }), { status: 200 })
			);
			await api.get('/test');
			expect(globalMessages.warnings).toEqual(['Preserved warning']);
		});
	});
});
