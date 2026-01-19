export class AxiosError extends Error {
  response?: unknown;

  constructor(message?: string, response?: unknown) {
    super(message);
    this.name = 'AxiosError';
    this.response = response;
  }
}

type AxiosInstance = {
  create: () => AxiosInstance;
  post: (...args: unknown[]) => Promise<unknown>;
  get: (...args: unknown[]) => Promise<unknown>;
};

const axios: AxiosInstance = {
  create: () => axios,
  post: async () => {
    throw new AxiosError('axiosStub: post() not mocked');
  },
  get: async () => {
    throw new AxiosError('axiosStub: get() not mocked');
  },
};

export default axios;
