import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';

function makeHost(req: any = {}) {
  const res = {
    header: jest.fn(),
    status: jest.fn().mockReturnThis(),
    send: jest.fn(),
  };
  const host = {
    switchToHttp: () => ({
      getResponse: () => res,
      getRequest: () => ({
        method: 'GET',
        url: '/api/v1/test',
        headers: {},
        ...req,
      }),
    }),
  } as unknown as ArgumentsHost;
  return { host, res };
}

function makeFilter(nodeEnv: string) {
  const config: any = { get: (k: string) => (k === 'app.nodeEnv' ? nodeEnv : undefined) };
  return new AllExceptionsFilter(config);
}

describe('AllExceptionsFilter', () => {
  it('production 500 returns a generic message + request id, never internals', () => {
    const filter = makeFilter('production');
    const { host, res } = makeHost({ id: 'req-123' });
    const prismaError = new Error(
      'PrismaClientKnownRequestError: Invalid `prisma.wallet.findFirst()` invocation — column "secret_col" does not exist',
    );
    filter.catch(prismaError, host);

    expect(res.status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    const body = res.send.mock.calls[0][0];
    expect(body).toEqual({
      statusCode: 500,
      message: 'Internal server error',
      requestId: 'req-123',
    });
    expect(JSON.stringify(body)).not.toContain('secret_col');
    expect(res.header).toHaveBeenCalledWith('x-request-id', 'req-123');
  });

  it('development 500 keeps the error detail for debugging', () => {
    const filter = makeFilter('development');
    const { host, res } = makeHost();
    filter.catch(new Error('boom-detail'), host);
    const body = res.send.mock.calls[0][0];
    expect(body.message).toBe('boom-detail');
    expect(body.stack).toBeDefined();
    expect(body.requestId).toBeDefined();
  });

  it('4xx HttpExceptions pass their response through unchanged', () => {
    const filter = makeFilter('production');
    const { host, res } = makeHost();
    filter.catch(
      new HttpException({ message: 'Validation failed', field: 'email' }, HttpStatus.BAD_REQUEST),
      host,
    );
    expect(res.status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(res.send).toHaveBeenCalledWith({
      message: 'Validation failed',
      field: 'email',
    });
  });
});
