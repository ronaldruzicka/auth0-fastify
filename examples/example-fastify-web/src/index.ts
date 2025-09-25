import Fastify, { FastifyReply, FastifyRequest } from 'fastify';
import fastifyStatic from '@fastify/static';
import fastifyView from '@fastify/view';
import fastifyAuth0, { Auth0FastifyOptions } from '@auth0/auth0-fastify';
import ejs from 'ejs';
import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from '@fastify/cors';

type QueryParams = { Querystring: { returnTo?: string } };

const APP_BASE_URL = process.env.APP_BASE_URL ?? 'http://localhost:3000';
const ALLOWED_ORIGINS = ['http://localhost:5173'];
const COOKIE_SECURE = process.env.NODE_ENV !== 'development';

function getReturnToURL(request: FastifyRequest<QueryParams>) {
  const maybeParam = request.query.returnTo;
  const requested = typeof maybeParam === 'string' ? maybeParam : undefined;

  const returnTo =
    requested && ALLOWED_ORIGINS.some((origin) => requested?.includes(origin))
      ? requested
      : APP_BASE_URL;

  return returnTo;
}

const fastify = Fastify({
  logger: false,
});

await fastify.register(cors, {
  origin: ALLOWED_ORIGINS,
  credentials: true,
});

// Fix to use __dirname in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

fastify.register(fastifyStatic, {
  root: path.join(__dirname, '../public'),
});

fastify.register(fastifyView, {
  engine: {
    ejs: ejs,
  },
  root: './views',
  layout: 'layout.ejs',
});

const options = {
  domain: process.env.AUTH0_DOMAIN as string,
  clientId: process.env.AUTH0_CLIENT_ID as string,
  clientSecret: process.env.AUTH0_CLIENT_SECRET as string,
  appBaseUrl: process.env.APP_BASE_URL as string,
  sessionSecret: process.env.AUTH0_SESSION_SECRET as string,
  sessionConfiguration: {
    rolling: true,
    cookie: {
      sameSite: 'lax',
      secure: COOKIE_SECURE,
    },
  },
  // If false -> we can create custom routes for login, logout, callback and profile.
  mountRoutes: false,
} as Auth0FastifyOptions;

fastify.register(fastifyAuth0, options);

fastify.get('/', async (request, reply) => {
  const user = await fastify.auth0Client!.getUser({ request, reply });

  return reply.viewAsync('index.ejs', { isLoggedIn: !!user, user: user });
});

fastify.get('/auth/profile', async (request, reply) => {
  const user = await fastify.auth0Client!.getUser({ request, reply });

  return { isLoggedIn: !!user, user };
});

fastify.get<QueryParams>('/auth/login', async (request, reply) => {
  const returnTo = getReturnToURL(request);

  const authorizationURL = await fastify.auth0Client!.startInteractiveLogin(
    {
      appState: { returnTo },
    },
    { request, reply },
  );

  return reply.redirect(authorizationURL.href);
});

fastify.get('/auth/callback', async (request, reply) => {
  const { appState } = await fastify.auth0Client!.completeInteractiveLogin<
    { returnTo: string } | undefined
  >(new URL(request.url, options.appBaseUrl), { request, reply });

  reply.redirect(appState?.returnTo ?? options.appBaseUrl);
});

fastify.get<QueryParams>('/auth/logout', async (request, reply) => {
  const returnTo = getReturnToURL(request);

  const logoutUrl = await fastify.auth0Client!.logout(
    { returnTo: returnTo.toString() },
    { request, reply },
  );

  reply.redirect(logoutUrl.href);
});

fastify.get('/public', async (request, reply) => {
  const user = await fastify.auth0Client!.getUser({ request, reply });

  return {
    isLoggedIn: !!user,
    user,
  };
});

async function hasSessionPreHandler(request: FastifyRequest<QueryParams>, reply: FastifyReply) {
  const session = await fastify.auth0Client!.getSession({ request, reply });

  if (!session) {
    const returnTo = getReturnToURL(request);

    reply.redirect(`/auth/login?returnTo=${returnTo}`);
  }
}

fastify.get(
  '/private',
  {
    preHandler: hasSessionPreHandler,
  },
  async (request, reply) => {
    const user = await fastify.auth0Client!.getUser({ request, reply });

    return {
      isLoggedIn: !!user,
      user,
    };
  },
);

const start = async () => {
  try {
    await fastify.listen({ port: 3000 });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
