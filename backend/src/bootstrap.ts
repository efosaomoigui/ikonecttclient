import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { randomUUID } from 'node:crypto';
import { json, Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { Config } from './core/config';
import { Errors, schema } from './core/http';
import { API_VERSION, ErrorResponse } from '../../contracts';

export async function createApp(quiet = false) {
  const app = await NestFactory.create(AppModule, { bodyParser: false, ...(quiet ? { logger: false as const } : {}) });
  const config = app.get(Config);
  app.setGlobalPrefix('api/v1');
  if(config.values.TRUST_LOOPBACK_PROXY==='true')app.getHttpAdapter().getInstance().set('trust proxy','loopback');
  app.use(helmet());
  app.use((req: Request & { requestId?: string }, res: Response, next: NextFunction) => {
    req.requestId = randomUUID(); res.setHeader('X-Request-Id', req.requestId); res.setHeader('Cache-Control', 'no-store'); next();
  });
  app.use('/api/v1/admin/promotion',json({limit:'2mb'}));
  app.use(json({ limit: '32kb' }));
  app.use((req:Request,res:Response,next:NextFunction)=>{
    const financialPath=/^\/api\/v1\/(?:admin|me)\/(?:orders|payments|provisioning|subscriptions|wallet(?:-[a-z]+)*)(?:\/|$)/.test(req.path)||/^\/api\/v1\/admin\/customers\/[^/]+\/wallet(?:\/|$)/.test(req.path);
    if(config.values.LOCAL_FINANCIAL_OPERATIONS==='disabled'&&financialPath&&['POST','PATCH'].includes(req.method)){
      res.status(503).json({statusCode:503,code:'HTTP_503',message:'Local financial operations are not enabled for this deployment',requestId:(req as any).requestId});return;
    }
    next();
  });
  app.use((req:Request,res:Response,next:NextFunction)=>{
    const enabled=config.values.CUSTOMER_PORTAL_ENABLED==='true'||(config.values.CUSTOMER_PORTAL_ENABLED!=='false'&&config.values.NODE_ENV!=='production');
    if(!enabled&&(/^\/api\/v1\/me(?:\/|$)/.test(req.path)||/^\/api\/v1\/auth\/(?:login|recovery)$/.test(req.path))){res.status(404).json({statusCode:404,code:'NOT_FOUND',message:'Customer portal is not available',requestId:(req as any).requestId});return}next();
  });
  app.enableCors({ origin: config.values.CORS_ORIGINS.split(',').map(value => value.trim()), allowedHeaders: ['Authorization', 'Content-Type'], methods: ['GET', 'POST', 'PATCH', 'OPTIONS'], credentials: false });
  app.useGlobalFilters(new Errors());
  app.enableShutdownHooks();
  return app;
}
export function openApi(app: Awaited<ReturnType<typeof createApp>>) {
  const document = SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Ikonectt Core API').setDescription('Public Website, My Ikonectt and Admin/CRM. No public registration. Money in NGN minor units. All writes return HTTP 200.').setVersion(API_VERSION).addBearerAuth().build());
  document.servers = [{ url: 'http://localhost:4000', description: 'Development; configure the frontend base URL per environment' }];
  document.components ||= {};
  document.components.schemas ||= {};
  document.components.schemas.ApiError = schema(ErrorResponse);
  // Nest includes class bearer metadata on anonymous authentication handlers; remove it there.
  const publicPaths = new Set(['/api/v1/auth/login','/api/v1/auth/staff/login','/api/v1/auth/recovery','/api/v1/auth/staff/recovery','/api/v1/auth/reset-password','/api/v1/plans','/api/v1/plans/{id}','/api/v1/coverage/locations','/api/v1/coverage/check','/api/v1/leads','/api/v1/assistant/guidance','/api/v1/capabilities','/api/v1/health','/api/v1/contact-settings','/api/v1/coverage/service-areas','/api/v1/knowledge','/api/v1/promotions/active']);
  for (const [path, operations] of Object.entries(document.paths)) {
    for (const [method, operation] of Object.entries(operations)) {
      if (!['get','post','patch'].includes(method) || !operation || typeof operation !== 'object') continue;
      const op = operation as any;
      op.security = publicPaths.has(path) ? [] : [{ bearer: [] }];
      for (const status of ['400', '401', '403', '404', '409', '413', '429', '500']) op.responses[status] = { description: { '400':'Invalid request', '401':'Invalid session', '403':'Permission denied', '404':'Record not found', '409':'State conflict', '413':'Request body too large', '429':'Rate limit exceeded', '500':'Internal error' }[status], content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } } };
      // Every UUID route parameter is a string (Nest cannot infer parameter pipes).
      for (const parameter of op.parameters || []) if (parameter.in === 'path') parameter.schema = { type: 'string', format: 'uuid' };
    }
  }
  return document;
}
