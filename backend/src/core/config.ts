import 'dotenv/config';
import { Global, Injectable, Module } from '@nestjs/common';
import { z } from 'zod';

const Environment = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  DATABASE_URL: z.string().url(),
  DATABASE_PROVIDER: z.enum(['postgresql', 'mariadb']).default('postgresql'),
  LOCAL_FINANCIAL_OPERATIONS: z.enum(['enabled', 'disabled']).default('enabled'),
  IKONECTT_CATALOGUE_PROVIDER:z.enum(['internal','client']).optional(),
  WEBSITE_API_KEY:z.string().min(10).optional(),
  TRUST_LOOPBACK_PROXY: z.enum(['true','false']).default('false'),
  PORT: z.coerce.number().int().min(0).max(65535).default(4000),
  HOST: z.string().default('127.0.0.1'),
  CORS_ORIGINS: z.string().default('http://localhost:3000,http://localhost:3001,http://127.0.0.1:4175'),
  SESSION_HOURS: z.coerce.number().int().min(1).max(24).default(8),
  NOTIFICATION_ENCRYPTION_KEY: z.string().regex(/^[0-9a-f]{64}$/i),
  AI_ENCRYPTION_KEY: z.string().regex(/^[0-9a-f]{64}$/i).optional(),
  OPENAI_API_KEY: z.string().min(10).optional(),
  CUSTOMER_PORTAL_ENABLED: z.enum(['true','false']).optional(),
  WALLET_AUTHORITY: z.enum(['local', 'client']).default('local'),
  PAYMENT_ADAPTER: z.enum(['manual', 'disabled', 'simulated']).default('manual'),
  COVERAGE_ADAPTER: z.enum(['native', 'disabled', 'simulated']).default('native'),
  PROVISIONING_ADAPTER: z.enum(['manual', 'disabled', 'simulated']).default('manual'),
  LEGACY_ADAPTER: z.enum(['disabled', 'simulated']).default('disabled'),
  EMAIL_ADAPTER: z.enum(['disabled', 'simulated', 'smtp']).default('disabled'),
  SMTP_HOST: z.string().min(1).optional(),
  SMTP_PORT: z.coerce.number().int().refine(value=>value===465||value===587).default(465),
  SMTP_SECURE: z.enum(['true','false']).default('true'),
  SMTP_USER: z.string().email().optional(),
  SMTP_PASSWORD: z.string().min(12).optional(),
  SMTP_FROM: z.string().email().optional(),
  WEBSITE_ENQUIRY_TO: z.string().email().optional(),
  WEBSITE_ENQUIRY_CC: z.string().email().optional(),
  SMS_ADAPTER: z.enum(['disabled', 'simulated']).default('disabled'),
  SIMULATOR_SCENARIO: z.enum(['success', 'failure', 'timeout']).default('success'),
});
@Injectable()
export class Config {
  readonly values = Environment.parse(process.env);
  constructor() {
    if(this.values.EMAIL_ADAPTER==='smtp'){
      if(!this.values.SMTP_HOST||!this.values.SMTP_USER||!this.values.SMTP_PASSWORD||!this.values.SMTP_FROM||!this.values.WEBSITE_ENQUIRY_TO||!this.values.WEBSITE_ENQUIRY_CC)throw new Error('SMTP requires explicit server credentials and website enquiry recipients');
      if((this.values.SMTP_PORT===465)!==(this.values.SMTP_SECURE==='true'))throw new Error('Use implicit TLS on 465 or STARTTLS on 587');
    }
    const protocol = new URL(this.values.DATABASE_URL).protocol;
    if (this.values.DATABASE_PROVIDER === 'mariadb') {
      if (protocol !== 'mysql:') throw new Error('MariaDB requires a mysql connection URL');
      if (this.values.LOCAL_FINANCIAL_OPERATIONS !== 'disabled' || this.values.WALLET_AUTHORITY !== 'client') {
        throw new Error('MariaDB currently requires LOCAL_FINANCIAL_OPERATIONS=disabled and WALLET_AUTHORITY=client');
      }
    } else if (!['postgres:', 'postgresql:'].includes(protocol)) throw new Error('PostgreSQL requires a PostgreSQL connection URL');
    if (['staging', 'production'].includes(this.values.NODE_ENV) && Object.entries(this.values).some(([key, value]) => key.endsWith('_ADAPTER') && value === 'simulated')) {
      throw new Error('Simulated adapters are restricted to development and test');
    }
    if (this.values.NODE_ENV === 'production' && this.values.CUSTOMER_PORTAL_ENABLED === 'true' && this.values.WALLET_AUTHORITY !== 'client') {
      throw new Error('Production requires WALLET_AUTHORITY=client; the local ledger is not the client wallet');
    }
    if (this.values.CORS_ORIGINS.split(',').some(origin => origin.trim() === '*')) throw new Error('Explicit CORS origins are required');
    if (this.values.NODE_ENV === 'production' && this.values.CORS_ORIGINS.split(',').some(origin => !origin.trim().startsWith('https://'))) throw new Error('Production CORS origins must use HTTPS');
  }
}
@Global()
@Module({ providers: [Config], exports: [Config] })
export class ConfigModule {}
