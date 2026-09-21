import { Module } from '@nestjs/common';
import { VodService } from './services/vod.service';
import { LibraryService } from './services/library.service';
import { DeliveryController } from './controllers/delivery.controller';

/**
 * ContentModule — Encrypted VOD & Watermarked Digital Library (Phase 5)
 *
 * File uploads are handled directly via @fastify/multipart which is registered
 * globally in main.ts using app.register(). The controller streams parts()
 * from the FastifyRequest in-process — no Multer needed on Fastify.
 */
@Module({
  controllers: [DeliveryController],
  providers: [VodService, LibraryService],
  exports: [VodService, LibraryService],
})
export class ContentModule {}
